import {after,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {Group,Mesh,PlaneGeometry,PerspectiveCamera} from 'three';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const {modernDiffuseProgram}=await server.ssrLoadModule('/src/modern-diffuse-program.ts');
const {PatchMaterial,isStaticSurfaceProgram}=await server.ssrLoadModule('/src/patch-material.ts');
const {PatchSignals,transitionProgress}=await server.ssrLoadModule('/src/patch-signals.ts');
const {initialRecordedSide,fitRecordedDepth,manualWorldOrder}=await server.ssrLoadModule('/src/source-camera-visibility.ts');
const {sourceDefaultMaterials}=await server.ssrLoadModule('/src/source-default-lighting.ts');
const {nativeSpecularColorTexture}=await server.ssrLoadModule('/src/source-file-textures.ts');
const {modernGestureTransformRoutes,ModernGestureTransforms}=await server.ssrLoadModule('/src/modern-gesture-transforms.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
async function open(name){
  return core.import(await readFile('src/artwork/templates/'+name+'.arprojpkg'),name+'.arprojpkg');
}
function program(project,name){
  const material=project.nodes.find(n=>n.model==='defaultMaterial'&&n.name===name);
  assert.ok(material);
  const result=modernDiffuseProgram(project,core,material);
  assert.equal(result.terms[result.output].width,4);
  return result;
}
const world=await open('worldobject');
test('a recording starts on the supported rear tracker only for rear-only projects',async()=>{
  for(const name of ['worldobject','2dstickers','3dstickers','objectreveal','3danimatedposter']){
    assert.equal(initialRecordedSide(await open(name)),'back',name);
  }
  for(const name of ['background','colorfilter','facemask','eyecolor','makeup','neckdecoration','facedecoration','headdecoration']){
    assert.equal(initialRecordedSide(await open(name)),'front',name);
  }
  const mixed=structuredClone(world);
  const visual=mixed.nodes.find(n=>n.model==='mesh'&&mixed.preview.nodes.some(p=>p.id===n.id));
  const root=mixed.nodes.find(n=>n.model==='plane_tracker_model');
  visual.pointer=root.pointer.replace(/\d+$/,'99');
  visual.parent=root.parent;
  assert.equal(initialRecordedSide(mixed),'front');
});
test('preview framing accounts for hidden sticker variants, ignores ground and preserves source poses',()=>{
  const camera=new PerspectiveCamera(50,9/16,.01,50),tracker=new Group(),gate=new Group();
  gate.add(tracker);
  const ground=new Mesh(new PlaneGeometry(20,20));
  ground.rotation.x=-Math.PI/2;
  tracker.add(ground);
  assert.equal(fitRecordedDepth(camera,tracker,.5),.5);
  const variant=new Mesh(new PlaneGeometry(.4,.4));
  variant.visible=false;variant.position.y=.3;tracker.add(variant);
  const distance=fitRecordedDepth(camera,tracker,.5);
  assert.ok(distance>.2*camera.projectionMatrix.elements[0]);
  gate.position.set(3,1,-4);
  assert.ok(Math.abs(fitRecordedDepth(camera,tracker,.5)-distance)<1e-6);
  assert.deepEqual(variant.position.toArray(),[0,.3,0]);
  const start=new Map([[variant,variant.matrix.clone()]]);
  variant.position.y=3;
  assert.ok(Math.abs(fitRecordedDepth(camera,tracker,.5,start)-distance)<1e-6);
});
test('block rotation composes with gesture and reset without overwriting authored transforms',async()=>{
  for(const project of [world,await open('3dstickers')]){
    const routes=modernGestureTransformRoutes(project,core);
    const source=routes.find(r=>r.field==='rotation').node;
    const previous=structuredClone(source.transform);
    const group=new Group();
    const transform=new ModernGestureTransforms(routes,new Map([[source.id,group]]),core);
    assert.ok(transform.animated&&transform.handlesPan&&transform.handlesGesture);
    transform.restart();
    const initial=group.matrix.clone();
    transform.step(1);
    transform.update(1.25,.25);
    transform.pan(100,30);
    const expected=core.sceneTransform({position:[.05,0,.015],scale:[1.25,1.25,1.25],rotation:[0,-89.75*Math.PI/180-.25,0]});
    assert.ok(group.matrix.elements.every((v,i)=>Math.abs(v-expected[i])<1e-6));
    assert.ok(transform.tap());
    assert.equal(group.matrix.elements[12],0);
    assert.equal(group.matrix.elements[14],0);
    transform.restart();
    assert.ok(group.matrix.equals(initial));
    assert.deepEqual(source.transform,previous);
  }
});
test('2D sticker block follows its authored vertical loop through seek',async()=>{
  const routes=modernGestureTransformRoutes(await open('2dstickers'),core);
  const position=routes.find(r=>r.field==='position'&&r.block);
  const group=new Group();
  const clock=new ModernGestureTransforms(routes,new Map([[position.node.id,group]]),core);
  clock.restart();
  for(const [seconds,y] of [[0,.2],[.5,.15],[1,.1],[2,.2],[.5,.15]]){
    clock.step(seconds);
    assert.ok(Math.abs(group.matrix.elements[13]-y)<1e-6);
  }
});
test('world and sticker materials use the connected shape, its actual UV transforms, timing and gesture inputs',async()=>{
  for(const project of [world,await open('objectreveal'),await open('2dstickers'),await open('3dstickers')]){
    const graph=program(project,'manip_ring_mat');
    const terms=graph.terms,ops=new Set(terms.map(t=>t.op));
    for(const op of ['sdfCircle','sdfRectangle','sdfRectangleSharp','sdfSampleRotate','sdfSampleScale','step','triggeredDriver','transitionProgress'])
      assert.ok(ops.has(op),op);
    assert.ok(!isStaticSurfaceProgram(graph));
    const patch=new PatchMaterial(core,project,graph,1);
    await patch.ready;
    assert.ok(patch.signals.handlesGestures&&patch.handlesTap);
    patch.signals.step(0);
    patch.signals.step(3);
    patch.tap();patch.signals.step(3);
    patch.signals.step(3.25);
    const inputs=terms.flatMap((t,i)=>t.op==='triggeredDriver'?[patch.signals.uniforms.get(i).value]:[]);
    assert.ok(inputs.some(v=>v>0&&v<1));
    patch.dispose();
  }
});
test('stock drop shadow uses a soft inverted circle and honors authored material tint',()=>{
  const graph=program(world,'drop_shadow_mat');
  const circle=graph.terms.find(t=>t.op==='sdfCircle');
  assert.deepEqual(graph.terms[circle.args[1]].values,[.5,.5]);
  assert.deepEqual(graph.terms[circle.args[2]].values,[.5]);
  const edge=graph.terms.find(t=>t.op==='smoothStep');
  assert.deepEqual(graph.terms[edge.args[2]].values,[.2]);
  assert.equal(graph.terms[graph.output].key,'111x');
  assert.ok(isStaticSurfaceProgram(graph));
});
test('the poster highlight and mesh share a delayed target signal, including seek and loss',async()=>{
  const project=await open('3danimatedposter');
  const target=project.nodes.find(n=>n.model==='moving_target_tracker_model').id;
  for(const name of ['highlight_mat','anchor_mat']){
    const graph=program(project,name);
    const terms=graph.terms;
    const signal=new PatchSignals(terms);
    const id=terms.findIndex(t=>t.op==='triggeredDriver');
    assert.ok(id>=0);
    signal.event('back',true);signal.event('target:'+target,true);
    const at=seconds=>{signal.step(seconds);return signal.uniforms.get(id).value;};
    assert.equal(at(1.9),0);
    assert.equal(at(2.75),.5);
    assert.equal(at(3.8),1);
    assert.equal(at(.2),0);
    assert.equal(at(2.75),.5);
    signal.event('target:'+target,false);
    assert.equal(at(2.75),.5);
    assert.equal(at(4.76),0);
  }
});
test('Transition curves reproduce the stored group order and preserve endpoints',()=>{
  for(let i=0;i<=30;i++){
    assert.equal(transitionProgress(0,i),0);
    assert.equal(transitionProgress(1,i),1);
  }
  assert.ok(Math.abs(transitionProgress(.25,3)-.1464466094)<1e-9);
  assert.equal(transitionProgress(.25,6),.125);
  assert.equal(transitionProgress(.25,24),-.1875);
  assert.equal(transitionProgress(.75,24),1.1875);
  assert.ok(Math.abs(transitionProgress(.5,29)-.71875)<1e-8);
  assert.throws(()=>transitionProgress(.5,31));
});
test('manual alpha order follows the scene tree and defers to automatic sorting when enabled',async()=>{
  const scene=await open('objectreveal');
  const keys=manualWorldOrder(scene);
  const order=name=>keys.get(scene.preview.nodes.find(o=>o.name===name).id);
  assert.ok(order('cap')<order('hole')&&order('hole')<order('manip_ring'));
  const automatic=structuredClone(scene),manifest=automatic.nodes.find(n=>n.model==='manifest');
  manifest.properties_json=JSON.stringify({...JSON.parse(manifest.properties_json),effectUsesAutomaticAlphaSort:true});
  assert.equal(manualWorldOrder(automatic).size,0);
});
test('stock solid materials use source lights only with resolved specular inputs',async()=>{
  for(const [name,count] of [['worldobject',1],['3dstickers',3],['3danimatedposter',1],['objectreveal',1],['facemask',0]]){
    const scene=await open(name),colors=new Map();
    for(const node of scene.nodes.filter(n=>n.model==='defaultMaterial')){
      const color=nativeSpecularColorTexture(scene,node.id);
      if(color)colors.set(node.id,color);
    }
    assert.equal(sourceDefaultMaterials(scene,colors).size,count,name);
  }
  assert.equal(sourceDefaultMaterials(world,new Map()).size,0);
});
test('Object Reveal projects the camera, opens the cutout first and reverses on a long press',async()=>{
  const scene=await open('objectreveal');
  const graph=program(scene,'cap_mat');
  assert.ok(graph.terms.some(t=>t.op==='camera'&&t.key==='topLeft'));
  assert.ok(graph.terms.some(t=>t.op==='clipPosition'));
  const signals=new PatchSignals(graph.terms);
  const id=graph.terms.findIndex(t=>t.op==='transitionProgress');
  const routes=modernGestureTransformRoutes(scene,core);
  const heart=routes.find(r=>r.field==='position'&&r.signals);
  const group=new Group();
  const clock=new ModernGestureTransforms(routes,new Map([[heart.node.id,group]]),core);
  clock.restart();
  const at=(seconds,open,y)=>{
    signals.step(seconds);clock.step(seconds);
    assert.ok(Math.abs(signals.uniforms.get(id).value-open)<1e-5,'radius at '+seconds);
    assert.ok(Math.abs(group.matrix.elements[13]-y)<1e-5,'heart at '+seconds);
  };
  const press=(down,t)=>{
    signals.event('longPress',down);signals.step(t);clock.event('longPress',down,t);
  };
  at(0,0,-.25);at(.5,.5,-.25);at(1.25,1,0);at(2,1,.25);
  press(true,2);press(false,2.1);
  at(2.5,1,.25);at(3,1,.34375);at(3.25,1.1875,0);at(4,0,-.25);
  at(0,0,-.25);at(2,1,.25);
});
