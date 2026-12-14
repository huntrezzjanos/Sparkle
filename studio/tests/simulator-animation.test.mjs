import {after,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Group,PerspectiveCamera} from 'three';
import {createServer} from 'vite';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const {NativeTransformAnimation}=await server.ssrLoadModule('/src/native-transform-animation.ts');
const {SourceCameraVisibility,sourceCameraRestrictions,recordedPlane,pointAtDepth}=await server.ssrLoadModule('/src/source-camera-visibility.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
async function open(name){
  return core.import(await readFile('src/artwork/templates/'+name+'.arprojpkg'),name+'.arprojpkg');
}
const poster=await open('3danimatedposter');
function modifyGraph(update){
  const owner=poster.nodes.find(n=>n.model==='document'&&!n.pointer);
  const graph=JSON.parse(owner.properties_json).visual_programming;
  const sink=graph.patches.find(n=>n.modelName==='consumer_patch_model'&&n.objectProperty===3);
  const upstream=patch=>graph.patches.find(n=>n.identifier===graph.connections.find(w=>w.toPatch===patch.identifier).fromPatch);
  const transition=upstream(sink),driver=upstream(transition);
  update({graph,sink,transition,driver});
  const edit={document:owner.document,pointer:'',properties_json:JSON.stringify({visual_programming:graph})};
  return core.import(new TextEncoder().encode(JSON.stringify({...poster,edits:[edit]})));
}
test('the stock poster rotation is independent of nested material patches, and follows recorded time',()=>{
  const tracks=NativeTransformAnimation.load(poster);
  assert.ok(tracks);
  const [start]=tracks.sample(0);
  assert.equal(start.name,'Icosahedron');
  assert.equal(start.field,'rotation');
  assert.equal(start.durationSeconds,3);
  assert.deepEqual(start.start,[0,0,0]);
  assert.deepEqual(start.end,[0,-359,0]);
  const [half]=tracks.sample(1500);
  assert.ok(Math.abs(half.value[1]+179.5*Math.PI/180)<1e-6);
  assert.deepEqual(tracks.sample(3000),tracks.sample(0));
  assert.deepEqual(tracks.sample(4500),[half]);
  const object=new Group(),groups=new Map([[start.previewNodeId,object]]);
  tracks.apply(groups,core,750);
  const first=object.matrix.clone();
  tracks.apply(groups,core,1360);
  assert.ok(!first.equals(object.matrix));
  tracks.apply(groups,core,750);
  assert.ok(first.equals(object.matrix));
});
test('an edited, saved and reopened graph drives the same object from its own values',()=>{
  const edited=modifyGraph(({driver,transition})=>{
    driver.values.find(n=>n.port==='102').value.v=8;
    transition.values.push({port:'102',value:{t:'vec3',v:[12,0,0]}});
    transition.values.find(n=>n.port==='103').value.v=[36,0,0];
  });
  const saved=core.exportNative(edited);
  for(const project of [edited,core.import(saved.bytes,'Edited.'+saved.extension)]){
    const [frame]=NativeTransformAnimation.load(project).sample(4000);
    assert.equal(frame.durationSeconds,8);
    assert.ok(Math.abs(frame.value[0]-24*Math.PI/180)<1e-6);
    assert.equal(frame.value[1],0);
  }
});
test('the poster preserves a selected easing curve across save, reopen, pause and seek',()=>{
  const curve=6;
  const edited=modifyGraph(({transition})=>transition.values.push({port:'104',value:{t:'int',v:curve}}));
  const saved=core.exportNative(edited),reopened=core.import(saved.bytes,'Edited.'+saved.extension);
  for(const project of [edited,reopened]){
    const animation=NativeTransformAnimation.load(project);
    const start=animation.sample(0)[0];
    const t=start.durationSeconds*250;
    const a=animation.sample(t)[0];
    assert.equal(a.curve,curve);
    assert.notEqual(a.progress,.25);
    assert.equal(animation.sample(0)[0].progress,0);
    assert.deepEqual(animation.sample(t)[0],a);
  }
});
test('ambiguous drivers and unknown curves do not acquire a linear rotation',()=>{
  for(const alter of [
    ({graph,sink})=>graph.connections.push({...graph.connections.find(w=>w.toPatch===sink.identifier),identifier:'patch_connection_model:second'}),
    ({transition})=>transition.values.push({port:'104',value:{t:'int',v:1000}}),
    ({driver})=>driver.values.find(n=>n.port==='102').value.v=0,
    ({sink})=>sink.values[0].value.v=[0,25,0]
  ])assert.equal(NativeTransformAnimation.load(modifyGraph(alter)),null);
});
test('a back-only tracker does not overwrite its own or its children’s visibility',async()=>{
  for(const name of ['3danimatedposter','worldobject','objectreveal','2dstickers','3dstickers']){
    const project=await open(name);
    const camera=new SourceCameraVisibility();
    const masks=sourceCameraRestrictions(project);
    const n=project.nodes.find(n=>n.model==='moving_target_tracker_model'||n.model==='plane_tracker_model');
    assert.equal(masks.get(n.id)?.mask,1);
    const parent=new Group(),obj=new Group(),child=new Group();
    child.visible=false;obj.add(child);
    camera.attach(parent,obj,masks.get(n.id));
    const gate=obj.parent;
    assert.equal(gate.visible,false);
    camera.setSide('back');
    assert.equal(gate.visible,true);
    assert.equal(child.visible,false);
    obj.visible=false;
    camera.setSide('front');
    camera.setSide('back');
    assert.equal(obj.visible,false);
  }
});
test('recorded placement follows tracker mode and focal distance, without changing authored transforms',async()=>{
  assert.equal(recordedPlane(poster),undefined);
  const view=new PerspectiveCamera(52,.63,.001,500);
  assert.equal(pointAtDepth(view,NaN,0,.5),undefined);
  assert.equal(pointAtDepth(view,0,0,-.5),undefined);
  for(const [name,automatic] of [['worldobject',true],['objectreveal',true],['2dstickers',false],['3dstickers',false]]){
    const project=await open(name),before=core.exportNative(project);
    const {id,depth,automatic:drop}=recordedPlane(project);
    assert.equal(drop,automatic);
    assert.ok(Math.abs(depth-.53612667322)<1e-6);
    const pose=pointAtDepth(view,.2,-.5,depth);
    const screen=pose.clone().project(view);
    assert.ok(Math.abs(screen.x-.2)<1e-6&&Math.abs(screen.y+.5)<1e-6);
    const parent=new Group(),obj=new Group(),camera=new SourceCameraVisibility();
    obj.position.set(.01,.05,.02);
    camera.attach(parent,obj,sourceCameraRestrictions(project).get(id));
    const gate=obj.parent;
    camera.setSide('back');
    camera.place(obj);
    assert.equal(gate.visible,false);
    camera.place(obj,pose);
    assert.ok(gate.visible&&gate.position.equals(pose));
    assert.deepEqual(obj.position.toArray(),[.01,.05,.02]);
    camera.place();
    assert.equal(gate.visible,true);
    assert.equal(gate.position.length(),0);
    camera.place(obj,pose);
    camera.setSide('front');
    assert.equal(gate.visible,false);
    assert.equal(gate.position.length(),0);
    assert.deepEqual(core.exportNative(project).bytes,before.bytes);
  }
});
