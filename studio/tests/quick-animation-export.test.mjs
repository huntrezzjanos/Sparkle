import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Group} from 'three';
import {createServer} from 'vite';
import {unzipSync,strFromU8} from 'fflate';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
const oldFetch=globalThis.fetch;
globalThis.fetch=async url=>{
  const path=new URL(String(url),'http://localhost').pathname;
  assert.match(path,/^\/src\/v181-compiler\/[a-z-]+\.wasm$/);
  return new Response(await readFile('.'+path),{headers:{'content-type':'application/wasm'}});
};
after(()=>{globalThis.fetch=oldFetch;return server.close();});
const load=n=>server.ssrLoadModule('/src/'+n+'.ts');
const {CompatibilityCore}=await load('core');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const {placeStudioAsset}=await load('quick-animation');
const {compileQuickAnimation}=await load('quick-animation-export');
const {NativeTransformAnimation}=await load('native-transform-animation');
const {openViewerFile}=await load('export-playback');
const {newSparkDocument,insertSceneObject}=await load('spark-authoring');
const {openTransformPatch}=await load('transform-patches');
const {modernGestureTransformRoutes,ModernGestureTransforms}=await load('modern-gesture-transforms');
const {connectVariadicMathInput:connect,setPatchGroupValue:setValue}=await load('variadic-patch-authoring');
const {modernPatchPorts,collectGraphs}=await load('patch-graph-view');
const decode=raw=>JSON.parse(strFromU8(raw));
const byID=(p,id)=>p.nodes.find(n=>n.id===id);
const bytes=unzipSync(await readFile('src/artwork/templates/3dstickers.arprojpkg'))['blocks/block0/patches/Quick Animation.arp'];
function fixture(speed){
  const plane=insertSceneObject(core,newSparkDocument(core),'','Plane');
  const imported=core.authorAsset(plane.project,{action:'import',filename:'Quick Animation.arp',data_hex:Buffer.from(bytes).toString('hex')});
  const key=collectGraphs(imported.project,core)[0].key;
  const [doc,graph]=key.split('#/visual_programming@');
  const placed=placeStudioAsset(core,imported.project,imported.select,key,[10,20]);
  let p=placed.project;
  const group=byID(p,placed.select),ports=modernPatchPorts(p,group,core);
  for(const socket of ports.filter(r=>!r.input)){
    const sink=openTransformPatch(core,p,byID(p,plane.select),socket.label.toLowerCase());
    p=connect(core,sink.project,doc,graph,{fromPatch:group.identifier,fromPort:socket.id,toPatch:byID(sink.project,sink.select).identifier,toPort:'101'});
  }
  if(speed!==0)p=setValue(core,p,doc,graph,group.identifier,ports.find(r=>r.label==='Speed').id,{t:'double',v:speed});
  return core.import(core.exportNative(p).bytes,'Reopened.arprojpkg');
}

test('Quick Animation stays live across device archives and Viewer. Recovered source retains the full graph',async()=>{
  const p=fixture(1),before=core.exportNative(p);
  const out=await core.compileEffect(p);
  assert.equal(out.extension,'arexport');
  const outer=unzipSync(out.bytes),meta=decode(outer['export.json']);
  assert.deepEqual(outer[meta.files.project],before.bytes);
  assert.deepEqual(core.exportNative(p).bytes,before.bytes);
  const editor=core.import(outer[meta.files.project],meta.files.project);
  const routes=modernGestureTransformRoutes(editor,core);
  assert.equal(routes.length,3);
  const source=new Group(),clock=new ModernGestureTransforms(routes,new Map([[routes[0].node.id,source]]),core);
  const viewer=await openViewerFile(core,new File([out.bytes],'Quick.arexport'),()=>{});
  assert.equal(viewer.source,'compiled');
  assert.deepEqual(viewer.omitted,[]);
  const devices=['basic','etc','pvr'].map(profile=>{
    const member=meta.files[profile],inner=unzipSync(outer[member]);
    assert.ok(inner['manifest.json']);
    return core.import(outer[member],member);
  });
  for(const device of [...devices,viewer.project]){
    const animation=NativeTransformAnimation.load(device);
    assert.ok(animation);
    const tracks=animation.sample(250);
    assert.equal(tracks.length,3);
    assert.deepEqual(tracks.map(r=>r.curve).sort(),[0,6,6]);
    assert.equal(tracks.find(r=>r.field==='position').value[1],.75);
    const object=new Group(),targets=new Map([[tracks[0].previewNodeId,object]]);
    clock.restart();
    for(const ms of [0,250,500,750,1000,1500,2000,375]){
      clock.step(ms/1000);animation.apply(targets,core,ms);
      object.matrix.elements.forEach((v,i)=>assert.ok(Math.abs(v-source.matrix.elements[i])<2e-6,
        'Different transform at '+ms+'ms, column '+i));
    }
  }
});
test('zero speed keeps both remaining loops. Unsupported graph inputs are never replaced by a static pose',async()=>{
  const p=fixture(0),out=await core.compileEffect(p),outer=unzipSync(out.bytes);
  const name=decode(outer['export.json']).files.basic,device=core.import(outer[name],name);
  const animated=NativeTransformAnimation.load(device);
  assert.deepEqual(animated.sample(250).map(r=>r.field).sort(),['position','scale']);
  assert.notDeepEqual(animated.sample(250),animated.sample(750));
  const owner=p.nodes.find(n=>n.model==='document'&&!n.pointer);
  const program=JSON.parse(owner.properties_json).visual_programming;
  const rotate=program.patches.find(r=>r.templateId==='builtin.group.loopAnimation');
  rotate.templateId='builtin.touchGesture';
  const altered=core.edit(p,owner.id,JSON.stringify({visual_programming:program}));
  assert.equal(await compileQuickAnimation(core,altered),undefined);
});
