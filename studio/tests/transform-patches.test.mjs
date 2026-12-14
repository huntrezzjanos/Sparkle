import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {unzipSync,strFromU8} from 'fflate';
import {makeDanceProject} from './fixtures/dance-project.mjs';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
const originalFetch=globalThis.fetch;
globalThis.fetch=async(url,...args)=>{
  const path=new URL(String(url),'http://localhost/').pathname;
  if(!/^\/src\/v181-compiler\/[a-z-]+\.wasm$/.test(path))return originalFetch(url,...args);
  return new Response(await readFile('.'+path),{headers:{'content-type':'application/wasm'}});
};
after(()=>{globalThis.fetch=originalFetch;return server.close();});
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const {newSparkDocument,insertSceneObject,createMaterial}=await server.ssrLoadModule('/src/spark-authoring.ts');
const {openTransformPatch,editTransformPort,editLocalTransform,transformOptions}=await server.ssrLoadModule('/src/transform-patches.ts');
const {insertPatch,connectVariadicMathInput,editableGraph}=await server.ssrLoadModule('/src/variadic-patch-authoring.ts');
const {compileConstantTransforms}=await server.ssrLoadModule('/src/static-transform-export.ts');
const {modernGestureTransformRoutes}=await server.ssrLoadModule('/src/modern-gesture-transforms.ts');
const {modernPatchValues}=await server.ssrLoadModule('/src/patch-graph-view.ts');
const lookup=(p,id)=>p.nodes.find(n=>n.id===id);
const decode=b=>JSON.parse(strFromU8(b));
function* walk(n){yield n;for(const c of n.children??[])yield* walk(c);}
const close=(n,expected)=>assert.ok(Math.abs(n-expected)<1e-6,String(n)+' expected '+expected);

function graph(project,id){
  for(const [key,v] of [['position',[.015,.02,0]],['scale',[.6,1.4,1]],['rotation',[0,0,45]]]){
    const opened=openTransformPatch(core,project,lookup(project,id),key);
    project=opened.project;
    const again=openTransformPatch(core,project,lookup(project,id),key);
    assert.equal(again.project,project);
    assert.equal(again.select,opened.select);
    project=editTransformPort(core,project,lookup(project,opened.select),v);
  }
  const plane=lookup(project,id);
  const base=JSON.parse(plane.properties_json).transform;
  close(base.rz,Math.PI/4);close(base.sx,.6);close(base.sy,1.4);close(base.y,.02);
  project=editLocalTransform(core,project,id,{transform:{...base,y:.031}});
  const dest=transformOptions(project,lookup(project,id)).get('position');
  const {document,graph}=dest;
  const value=modernPatchValues(project,dest.node)[0].value;
  assert.equal(value.t,'vec3');close(value.v[1],.031);
  const added=insertPatch(core,project,document,graph,'builtin.group.pack',[20,240]);
  const pack=lookup(added.project,added.select);
  project=core.authorAsset(added.project,{action:'set_modern_value',document,graph,patch:pack.identifier,port:'1',value:{t:'double',v:.041}}).project;
  project=connectVariadicMathInput(core,project,document,graph,{fromPatch:pack.identifier,fromPort:'100',toPatch:dest.node.identifier,toPort:'101'});
  assert.throws(()=>editLocalTransform(core,project,id,{transform:base}),/Disconnect/);
  assert.equal(transformOptions(project,lookup(project,id)).get('position').wired,true);
  return {project,document,graph,plane};
}

async function roundtrip({project,plane}){
  const saved=core.exportNative(project);
  const reopened=core.import(saved.bytes,'Edited.'+saved.extension);
  const pos=modernGestureTransformRoutes(reopened,core).find(r=>r.field==='position');
  assert.deepEqual(pos.block.sample(0),[.041,0,0]);
  const before=core.exportNative(reopened);
  const out=await core.compileEffect(reopened);
  assert.deepEqual(core.exportNative(reopened).bytes,before.bytes);
  const files=unzipSync(out.bytes),names=decode(files['export.json']).files;
  const recovery=files[names.project];
  if(before.extension==='arprojpkg')assert.deepEqual(recovery,before.bytes);
  else assert.deepEqual(Object.entries(unzipSync(recovery)).find(([k])=>k.endsWith('.arproj'))[1],before.bytes);
  for(const profile of ['basic','etc','pvr']){
    const entry=unzipSync(files[names[profile]]);
    const t=[...walk(decode(entry['main.json']))].find(n=>n.identifier===plane.identifier).transform;
    close(t.x,.041);close(t.y??0,0);close(t.scaleX,.6);close(t.scaleY,1.4);close(t.rotationZ,Math.PI/4);
  }
}
function blank(){
  const change=insertSceneObject(core,newSparkDocument(core),'','Plane');
  const withMaterial=createMaterial(core,change.project,lookup(change.project,change.select));
  return graph(withMaterial.project,change.select);
}
test('v171 blank scene keeps the authored graph and compiles the connected values',()=>roundtrip(blank()));
test('v181 empty external patch section round-trips through three device profiles',{skip:!process.env.SPARKLE_SPLIT_PROJECT},async()=>{
  const p=core.import(await readFile(process.env.SPARKLE_SPLIT_PROJECT),'Native split.arprojpkg');
  const g=graph(p,p.nodes.find(n=>n.model==='plane').id);
  assert.match(g.document,/\.patches$/);
  await roundtrip(g);
});
test('the static exporter declines body motion, conflicting writers, unknown nodes and duplicate inputs',async()=>{
  const dance=core.import(await makeDanceProject(server,core),'Dance.arproj');
  assert.equal(await compileConstantTransforms(core,dance),undefined);
  const state=blank();
  for(const mode of ['unknown','duplicate','writer']){
    const {vp,save,owner}=editableGraph(state.project,state.document,state.graph);
    if(mode==='unknown')vp.patches.find(n=>n.templateId).templateId='builtin.runtime';
    else if(mode==='duplicate')vp.connections.push({...vp.connections[0],identifier:'patch_connection_model:2-copy'});
    else{
      const sink=vp.patches.find(n=>n.modelName==='consumer_patch_model');
      const id='consumer_patch_model:2-copy';
      vp.patches.push({...sink,identifier:id});owner.subpatches.push(id);
    }
    assert.equal(await compileConstantTransforms(core,save(core)),undefined,mode);
  }
});
