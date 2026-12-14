import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
import {Group} from 'three';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {BodyGraph}=await server.ssrLoadModule('/src/body-graph.ts');
const {motionVideos}=await server.ssrLoadModule('/src/simulation-motion.ts');
const clips=new Map();
for(const [url,clip] of motionVideos)if(clip.bodies)clips.set(clip.label,await clip.bodies());

test('dance data belongs to these exact movies and counts every decoded frame',async()=>{
  assert.equal(clips.size,4);
  for(const [url,clip] of motionVideos){
    assert.equal(!!clip.bodies,clip.kind==='body');
    if(!clip.bodies)continue;
    const data=clips.get(clip.label);
    const digest=createHash('sha256').update(await readFile('.'+url)).digest('hex');
    assert.equal(data.sha256,digest);
    assert.equal(data.frames.length,clip.frames.length);
    assert.ok(data.frames.every(f=>f.length%24===0&&f.every(i=>Number.isInteger(i)&&i>=-4096&&i<=8192)));
  }
  assert.ok(clips.get('Charleston').frames.some(row=>row.length>=48));
  assert.ok(clips.get('Jumping jacks').frames.some(row=>row.length===0));
});

function fixture(slot=0){
  const nodes=[];
  function add(parent,model,properties={}){
    const id='p'+nodes.length;
    const n={id,identifier:id,model,document:'main.json',parent:parent?.id,properties_json:JSON.stringify(properties)};
    nodes.push(n);return n;
  }
  const root=add(null,'patch_graph_model');
  function op(key){
    const n=add(root,'patch_model',{prototype:'builtin.'+key});
    const inputs=add(n,'patch_input_ports_model'),outputs=add(n,'patch_output_ports_model');
    return {
      n,output:tag=>add(outputs,'port_model',{portTag:tag}),
      input:(tag,v)=>add(inputs,'port_model',{portTag:tag,defaultValue:{type:0,value:v}})
    };
  }
  function wire(src,a,dst,b){
    add(root,'connection_model',{fromPatch:src.n.id,fromPort:a.id,toPatch:dst.n.id,toPort:b.id});
  }
  const finder=op('bodyFinder'),select=op('bodySelect'),arm=op('bodyRightArm2D'),split=op('group.shaderVectorUnpack');
  wire(finder,finder.output(100),select,select.input(1,''));
  const index=select.input(2,0);
  root.properties_json=JSON.stringify({valuesMap:{[index.id]:{type:5,value:slot}}});
  wire(select,select.output(100),arm,arm.input(1,''));
  const wrist=arm.output(102),count=finder.output(101);
  wire(arm,wrist,split,split.input(1,[0,0]));
  const smooth=op('expSmoothScalar');
  wire(split,split.output(100),smooth,smooth.input(1,0));
  smooth.input(2,75);
  const output=smooth.output(100);
  const g=new BodyGraph({nodes},root,390,844);
  const bind=n=>g.bind(g.ports.pins.get(n.id));
  return {g,xy:bind(wrist),count:bind(count),value:bind(output)};
}

test('saved Body Select index, display-point crop, lost body and backward seek',()=>{
  const {g,xy,count,value}=fixture(1);
  const data={fps:24,frames:[0,1,2,3].map(i=>{
    if(i===2)return [];
    const row=Array(48).fill(0);
    row[24+4]=2048+i*256;row[24+5]=1024;return row;
  })};
  g.seek(data,1);
  assert.deepEqual(xy(),[247.75,211]);
  assert.deepEqual(count(),[2]);
  const expected=195+52.75*(1-Math.exp(-1000/(24*75)));
  assert.ok(Math.abs(value()[0]-expected)<1e-6);
  g.seek(data,2);assert.deepEqual(count(),[0]);assert.ok(xy().every(Number.isNaN));
  g.seek(data,3);assert.equal(value()[0],xy()[0]);
  g.seek(data,1);assert.ok(Math.abs(value()[0]-expected)<1e-6);
});

test('frame stepping, direct seek and replay agree on the recorded dancer',()=>{
  const {g,xy,value}=fixture(),data=clips.get('Robot dance');
  g.seek(data,24);
  assert.deepEqual(xy(),[195+(1545/4096-.5)*844,1194/4096*844]);
  const a=value()[0];g.seek(data,94);const b=value()[0];assert.notEqual(a,b);
  g.reset();for(let i=0;i<=94;i++)g.seek(data,i);
  assert.equal(value()[0],b);
  g.seek(data,24);assert.equal(value()[0],a);
});

async function authorMotion(split){
  const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
  const {newSparkDocument}=await server.ssrLoadModule('/src/spark-authoring.ts');
  const {currentPatchProgram}=await server.ssrLoadModule('/src/current-patch-program.ts');
  const {insertPatch,connectVariadicMathInput,setVariadicMathValue}=await server.ssrLoadModule('/src/variadic-patch-authoring.ts');
  const {modernPatchPorts}=await server.ssrLoadModule('/src/patch-graph-view.ts');
  const {preferredMotion}=await server.ssrLoadModule('/src/simulation-motion.ts');
  const {bodyReadouts}=await server.ssrLoadModule('/src/body-ports.ts');
  const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
  const start=split?core.import(await readFile(split),'separate.arprojpkg'):newSparkDocument(core);
  const doc=split?Object.keys(start.source_documents).find(k=>k.endsWith('.patches')):'main.json';
  const vp=p=>currentPatchProgram(p,doc);
  let project=start,graph=vp(start).graphs[0]?.identifier??'';
  assert.equal(preferredMotion(start),undefined);
  if(split)assert.equal(graph,'');
  const ids=[];
  for(const name of ['bodyFinder','bodySelect','bodyRightArm2D','bodyLeftArm2D']){
    const added=insertPatch(core,project,doc,graph,'builtin.'+name,[270*ids.length,0]);
    project=added.project;
    const node=project.nodes.find(n=>n.id===added.select);
    ids.push(node.identifier);
    assert.ok(modernPatchPorts(project,node).every(port=>port.enabled));
    assert.equal(vp(project).graphs.length,1);
    graph=vp(project).graphs[0].identifier;
    assert.equal(preferredMotion(project),'body');
  }
  assert.equal(vp(start).graphs.length,split?0:1);
  assert.throws(()=>insertPatch(core,project,doc,'','builtin.bodyFinder',[0,0]),/already has patch data/);
  const wire=(a,b)=>connectVariadicMathInput(core,project,doc,graph,{fromPatch:ids[a],fromPort:'100',toPatch:ids[b],toPort:'1'});
  assert.throws(()=>wire(0,2),/compatible/);
  project=wire(0,1);project=wire(1,2);project=wire(1,3);
  assert.equal(wire(1,3),project);
  const frame=clips.get('Charleston').frames[24];
  const values=(p,row=frame)=>bodyReadouts(p,doc+'#/visual_programming@'+graph,row,390,844);
  const wrist=p=>values(p).get(ids[2]+'/102')?.map(Math.round);
  assert.deepEqual(wrist(project),[228,383]);
  assert.equal(values(project).size,7);
  assert.deepEqual([...values(project,[]).values()],[[0]]);
  const choose=v=>setVariadicMathValue(core,project,doc,graph,ids[1],'2',{t:'int',v});
  for(const v of [-1,0.5])assert.throws(()=>choose(v),/nonnegative integer/);
  assert.equal(wrist(choose(9)),undefined);
  const changed=choose(1);
  assert.deepEqual(wrist(changed),[-30,325]);
  assert.deepEqual(wrist(project),[228,383]);
  const saved=core.exportNative(changed);
  const opened=core.import(saved.bytes,'Saved.'+saved.extension);
  assert.deepEqual(values(opened),values(changed));
  assert.equal(preferredMotion(opened),'body');
  assert.equal(vp(opened).connections.length,3);
  const removed=core.authorAsset(opened,{action:'disconnect_modern',document:doc,graph,to_patch:ids[2],to_port:'1'}).project;
  assert.equal(wrist(removed),undefined);
  assert.equal(values(removed).size,4);
}
test('a blank project can connect both arms, change dancer and reopen the saved graph',()=>authorMotion());
if(process.env.SPARKLE_SPLIT_PROJECT)test('add a first graph to an empty v181 companion, keeping the wiring after save',
  ()=>authorMotion(process.env.SPARKLE_SPLIT_PROJECT));

// Optional compatibility check with a separately obtained workshop package.
// No original project or model weights are bundled with these tests.
if(process.env.SPARKLE_BODY_PROJECT)test('editable workshop runs its saved transforms, material and timing after renaming',async()=>{
  const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
  const {BodyCanvas}=await server.ssrLoadModule('/src/body-canvas.ts');
  const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
  const project=core.import(await readFile(process.env.SPARKLE_BODY_PROJECT),'workshop.arprojpkg');
  const ns=project.preview.nodes;
  const groups=new Map(ns.map(n=>{const g=new Group();g.matrix.fromArray(n.local_matrix);return [n.id,g];}));
  for(const n of project.nodes)if(n.model==='plane'||n.model==='patch_model')n.name='row-'+n.id;
  const issues=[],canvas=BodyCanvas.load(project,core,groups,issues);
  const rect=project.nodes.find(n=>n.model==='rectangle_model');
  const mask=canvas.material(canvas.graph.records.get(JSON.parse(rect.properties_json).materialIdentifier));
  assert.ok(mask?.needsCamera);
  const overlays=canvas.overlays();
  assert.equal(overlays.length,4);
  assert.equal(canvas.positions.size,5);
  assert.equal(canvas.planes.size,5);
  const data=clips.get('Two-step');
  const sample=i=>{canvas.seek(data,i);return [...groups.values()].map(g=>g.matrix.toArray());};
  const a=sample(81),b=sample(94);
  assert.notDeepEqual(a,b);
  assert.deepEqual(sample(81),a);
  canvas.reset();
  for(const n of ns)assert.deepEqual(groups.get(n.id).matrix.toArray(),n.local_matrix);
  for(const p of canvas.materials)p.dispose();
  assert.deepEqual(issues,[]);
});
