import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Group} from 'three';
import {createServer} from 'vite';
import {unzipSync,zipSync,strFromU8,strToU8} from 'fflate';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const load=n=>server.ssrLoadModule('/src/'+n+'.ts');
const {CompatibilityCore}=await load('core');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const {placeStudioAsset}=await load('quick-animation');
const {newSparkDocument,insertSceneObject}=await load('spark-authoring');
const {modernInputs,editModernInput}=await load('modern-block-inputs');
const {openTransformPatch}=await load('transform-patches');
const {modernGestureTransformRoutes:routes,ModernGestureTransforms}=await load('modern-gesture-transforms');
const {connectVariadicMathInput:connect,setPatchGroupValue:setValue,disconnectDynamicWire:disconnect}=await load('variadic-patch-authoring');
const {modernPatchPorts,modernPatchValues,collectGraphs}=await load('patch-graph-view');
const fixture=key=>readFile('src/artwork/templates/'+key+'.arprojpkg');
const reopen=p=>core.import(core.exportNative(p).bytes,'Saved.arprojpkg');
const master=async name=>unzipSync(await fixture(name))['blocks/block0/patches/Quick Animation.arp'];
const current=(p,id)=>p.nodes.find(n=>n.id===id);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
function importAsset(p,bytes){
  return core.authorAsset(p,{action:'import',filename:'Quick Animation.arp',data_hex:Buffer.from(bytes).toString('hex')});
}
function place(p,bytes){
  const added=importAsset(p,bytes),key=collectGraphs(added.project,core)[0].key;
  const placed=placeStudioAsset(core,added.project,added.select,key,[180,210]);
  const group=current(placed.project,placed.select),[doc,graph]=key.split('#/visual_programming@');
  const ports=modernPatchPorts(placed.project,group,core);
  return {project:placed.project,group,doc,graph,ports};
}
test('library .arp becomes an editable native group and drives a new Plane after save and reopen',async()=>{
  const bytes=await master('3dstickers'),added=insertSceneObject(core,newSparkDocument(core),'','Plane');
  const {project,group,doc,graph,ports}=place(added.project,bytes);
  assert.equal(ports.length,12);
  assert.deepEqual(ports.filter(p=>!p.input).map(p=>p.label),['Position','Scale','Rotation']);
  assert.equal(modernPatchValues(project,group).length,9);
  assert.equal(ports.find(p=>p.label==='Speed').id,'113227795496725373');
  assert.equal(ports.find(p=>p.label==='Pulsing On/Off').id,'18003307822952337728');
  assert.deepEqual(collectGraphs(project,core).map(g=>[g.patches.length,g.unresolved]),[[1,0],[30,0]]);
  let p=project;
  for(const port of ports.filter(p=>!p.input)){
    const sink=openTransformPatch(core,p,current(p,added.select),port.label.toLowerCase());
    const id=current(sink.project,sink.select).identifier;
    p=connect(core,sink.project,doc,graph,{fromPatch:group.identifier,fromPort:port.id,toPatch:id,toPort:'101'});
  }
  const set=(label,t,v)=>{p=setValue(core,p,p.nodes.find(n=>n.identifier===group.identifier).document,graph,group.identifier,ports.find(r=>r.label===label).id,{t,v});};
  assert.deepEqual(routes(p,core).find(r=>r.field==='rotation').block.sample(.5),[0,0,0]);
  set('Speed','double',1);
  const saved=core.exportNative(p);
  assert.deepEqual(unzipSync(saved.bytes)['patches/Quick Animation.arp'],bytes);
  p=reopen(p);
  const active=routes(p,core);
  assert.equal(active.length,3);
  const plane=p.nodes.find(n=>n.identifier===current(added.project,added.select).identifier);
  assert.ok(active.every(r=>r.node.id===plane.id));
  const object=new Group(),clock=new ModernGestureTransforms(active,new Map([[plane.id,object]]),core);
  clock.restart();
  for(const [sec,y,scale,angle] of [[0,1,1,0],[.5,0,1.25,89.75],[1,-1,1.5,179.5],[1.5,0,1.25,269.25],[.5,0,1.25,89.75]]){
    clock.step(sec);
    const expected=core.sceneTransform({position:[0,y,0],rotation:[0,angle*Math.PI/180,0],scale:[scale,scale,scale]});
    object.matrix.elements.forEach((value,i)=>close(value,expected[i]));
  }
  set('Reverse','bool',true);
  set('Pulsing On/Off','bool',false);
  const edited=routes(reopen(p),core);
  close(edited.find(r=>r.field==='rotation').block.sample(.5)[1],-89.75);
  assert.deepEqual(edited.find(r=>r.field==='scale').block.sample(1),[1,1,1]);
  const rotation=p.nodes.find(n=>n.model==='consumer_patch_model'&&n.name==='Rotation');
  assert.ok(rotation);
  p=disconnect(core,p,rotation.document,graph,rotation.identifier,'101');
  assert.equal(routes(reopen(p),core).some(r=>r.field==='rotation'),false);
});
test('the separate World Object master retains its own signed port numbers. A missing inner wire fails closed',async()=>{
  const bytes=await master('worldobject');
  const {ports}=place(newSparkDocument(core),bytes);
  assert.equal(ports.find(p=>p.label==='Pulsing On/Off').id,'18003307822952337699');
  const inner=unzipSync(bytes),graph=JSON.parse(strFromU8(inner['Quick Animation.arp']));
  const members=graph.children[0].children.find(r=>r.modelName==='patches_model').children;
  const loop=members.find(p=>p.prototype==='builtin.group.loopAnimation');
  loop.children.find(r=>r.modelName==='connections_model').children.pop();
  const tampered=zipSync({'Quick Animation.arp':strToU8(JSON.stringify(graph))});
  assert.throws(()=>place(newSparkDocument(core),tampered),/wiring/);
});
test('zero speed and frequency keep the stock block outputs bound in all four templates',async()=>{
  for(const name of ['worldobject','2dstickers','3dstickers','objectreveal']){
    let p=core.import(await fixture(name),name+'.arprojpkg');
    const host=p.nodes.find(n=>n.model==='block_scene_model'&&modernInputs(core,p,n).some(i=>i.name==='Speed'));
    for(const [label,next] of [['Spinning On/Off',true],['Pulsing On/Off',true],['Floating On/Off',true],['Speed',0],['P Frequency',0],['F Frequency',0]]){
      const binding=modernInputs(core,p,current(p,host.id)).find(i=>i.name===label);
      if(binding.current.value!==next)p=editModernInput(core,p,binding,next).project;
    }
    const active=routes(reopen(p),core).filter(r=>r.node.id===host.id);
    assert.equal(active.length,3,name);
    const get=field=>active.find(r=>r.field===field).block;
    assert.deepEqual(get('rotation').sample(100),[0,0,0]);
    assert.deepEqual(get('scale').sample(100),[.95,.95,.95]);
    close(get('position').sample(2)[1],name==='2dstickers'?.2:name==='objectreveal'?.30:.05);
    if(name==='worldobject'||name==='3dstickers'){
      const object=new Group(),clock=new ModernGestureTransforms(active,new Map([[host.id,object]]),core);
      clock.restart();clock.update(2,0);clock.pan(100,30);
      close(object.matrix.elements[0],1.9);close(object.matrix.elements[12],.05);close(object.matrix.elements[14],.015);
    }
  }
});
