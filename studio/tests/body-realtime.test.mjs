import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {Group} from 'three';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {BodyGraph}=await server.ssrLoadModule('/src/body-graph.ts');
const {BodyCanvas}=await server.ssrLoadModule('/src/body-canvas.ts');

function fixture(){
  const nodes=[];
  function add(parent,model,fields={}){
    const id='item'+nodes.length;
    const n={id,identifier:id,document:'main.json',model,parent:parent?.id,properties_json:JSON.stringify(fields)};
    nodes.push(n);return n;
  }
  const root=add(null,'patch_graph_model');
  function op(key){
    const n=add(root,'patch_model',{prototype:'builtin.'+key});
    const a=add(n,'patch_input_ports_model'),b=add(n,'patch_output_ports_model');
    return {output:tag=>({owner:n,pin:add(b,'port_model',{portTag:tag})}),input:(tag,value,from)=>{
      const port=add(a,'port_model',{portTag:tag,defaultValue:{type:0,value}});
      if(from)add(root,'connection_model',{fromPatch:from.owner.id,fromPort:from.pin.id,toPatch:n.id,toPort:port.id});
    }};
  }
  const finder=op('bodyFinder'),select=op('bodySelect'),arm=op('bodyRightArm2D'),split=op('group.shaderVectorUnpack');
  const count=finder.output(101);
  select.input(1,'',finder.output(100));select.input(2,0);
  arm.input(1,'',select.output(100));
  const wrist=arm.output(102),elbow=arm.output(101);
  split.input(1,[0,0],wrist);
  const smooth=op('expSmoothScalar');
  smooth.input(1,0,split.output(100));smooth.input(2,100);
  const pulse=op('pulse');pulse.input(1,0,count);
  const trigger=pulse.output(100),delay=op('delay');
  delay.input(1,0,trigger);delay.input(2,.25);
  const flag=delay.output(100),animation=op('group.animation');
  animation.input(101,0,flag);animation.input(102,.5);
  for(const k of [103,104,105])animation.input(k,0);
  const pins={time:op('runtime').output(100),count,wrist,elbow,filtered:smooth.output(100),trigger,flag,phase:animation.output(1001)};
  const g=new BodyGraph({nodes},root,400,400);
  return {g,...Object.fromEntries(Object.entries(pins).map(([name,r])=>[name,g.bind(g.ports.pins.get(r.pin.id))]))};
}
function sample(x=1024){
  const points=Array(24).fill(2048);
  points[4]=x;
  return points;
}
function close(a,b){assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b);}

test('real-time pose follows the sample clock through irregular timestamps, delays and animation',()=>{
  const {g,filtered,time,trigger,flag,phase}=fixture();
  g.present(sample(),1);
  assert.deepEqual(time(),[1]);assert.deepEqual(trigger(),[1]);assert.deepEqual(flag(),[0]);
  assert.deepEqual(filtered(),[100]);
  g.present(sample(3072),1.05);
  close(filtered()[0],100+200*(1-Math.exp(-.5)));
  g.present(sample(3072),1.24);
  close(filtered()[0],100+200*(1-Math.exp(-2.4)));
  assert.deepEqual(flag(),[0]);assert.deepEqual(phase(),[0]);
  g.present(sample(3072),1.27);
  assert.deepEqual(flag(),[1]);
  g.present(sample(3072),1.27);
  assert.deepEqual(flag(),[1],'same frame is read once');
  g.present(sample(),1.47);
  close(phase()[0],.4);assert.deepEqual(flag(),[0]);
  for(const [time,reset] of [[.1,false],[4.2,true]]){
    g.present(sample(),time,reset);
    assert.deepEqual(phase(),[0]);assert.deepEqual(filtered(),[100]);
    g.present(sample(),time+.26);assert.deepEqual(flag(),[1]);
    g.present(sample(),time+.66);close(phase()[0],.8);
  }
});

test('a missing joint leaves other joints working, total loss cancels timers and seek restores the recording',()=>{
  const {g,wrist,elbow,count,filtered,flag,phase,time}=fixture();
  const pts=sample();
  g.present(pts,0);pts[4]=0;
  assert.deepEqual(wrist(),[100,200]);
  g.present(sample(NaN),.04);
  assert.deepEqual(count(),[1]);assert.deepEqual(elbow(),[200,200]);
  assert.ok(wrist().every(Number.isNaN));
  g.present(sample(3072),.08);assert.deepEqual(filtered(),[300]);
  g.present([],.1);assert.deepEqual(count(),[0]);
  g.present(sample(),.25);assert.deepEqual(flag(),[0]);assert.deepEqual(filtered(),[100]);
  g.present(sample(),.5);assert.deepEqual(flag(),[1]);
  g.present(sample(),.75);assert.deepEqual(phase(),[.5]);
  g.present(Array(24).fill(NaN),.8);assert.deepEqual(count(),[0]);assert.deepEqual(phase(),[0]);
  g.present([0,0],.9);assert.deepEqual(count(),[0]);
  g.present(sample(),Infinity);assert.deepEqual(count(),[0]);
  const recorded={frames:[sample(),sample(3072),sample(3072)],fps:10};
  g.seek(recorded,2);close(filtered()[0],100+200*(1-Math.exp(-2)));assert.deepEqual(time(),[.2]);
  g.present(sample(),.3);assert.deepEqual(filtered(),[100]);
  g.seek(recorded,1);close(filtered()[0],100+200*(1-Math.exp(-1)));
});

if(process.env.SPARKLE_BODY_PROJECT)test('a real workshop drives its mask and props through present, loss and replay',async()=>{
  const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
  const {motionVideos}=await server.ssrLoadModule('/src/simulation-motion.ts');
  const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
  const project=core.import(await readFile(process.env.SPARKLE_BODY_PROJECT),'workshop.arprojpkg');
  const groups=new Map(project.preview.nodes.map(n=>{const g=new Group();g.name=n.name;g.matrix.fromArray(n.local_matrix);return [n.id,g];}));
  const issues=[],canvas=BodyCanvas.load(project,core,groups,issues);
  const rect=project.nodes.find(n=>n.model==='rectangle_model');
  const mask=canvas.material(canvas.graph.records.get(JSON.parse(rect.properties_json).materialIdentifier));
  assert.ok(mask);
  const overlays=canvas.overlays();assert.equal(overlays.length,4);
  const track=await [...motionVideos.values()].find(m=>m.label==='Two-step').bodies();
  const state=()=>[...groups.values()].map(g=>[Number(g.visible),...g.matrix.elements]);
  const same=(a,b)=>a.forEach((row,i)=>row.forEach((value,k)=>close(value,b[i][k])));
  const uniforms=()=>Object.entries(mask.material.uniforms).filter(([name])=>name.startsWith('recorded')).map(([,u])=>[u.value].flat());
  const base=state();
  canvas.seek(track,94);const recorded=state(),paint=uniforms();
  assert.ok(paint.length);
  assert.notDeepEqual(recorded,base);
  for(let i=0;i<=94;i++)canvas.present(track.frames[i],i/track.fps,i===0);
  same(recorded,state());same(paint,uniforms());
  const hand=overlays.find(item=>item.obj.name==='Right Hand').obj;
  const other=overlays.find(item=>item.obj.name==='Left Hand').obj;
  assert.ok(hand.visible&&other.visible);
  const lost=track.frames[94].slice();lost[4]=NaN;
  canvas.present(lost,94.5/track.fps);
  assert.ok(!hand.visible&&other.visible);
  canvas.present([],95/track.fps);
  assert.ok(!hand.visible&&!other.visible);
  // The author directs two handles back to opposite sides on loss.
  const handles=overlays.filter(item=>item.obj.name.endsWith('handle'));
  assert.equal(handles.length,2);
  for(const {obj} of handles)assert.ok(obj.visible&&Math.abs(obj.matrix.elements[12])===canvas.graph.width/2);
  for(const row of state())assert.ok(row.every(Number.isFinite));
  canvas.seek(track,94);same(recorded,state());same(paint,uniforms());
  canvas.reset();same(base,state());assert.equal(canvas.active,false);
  assert.deepEqual(issues,[]);
  for(const p of canvas.materials)p.dispose();
});
