import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {unzipSync,strFromU8,strToU8,zipSync} from 'fflate';
import {createServer} from 'vite';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
const initial=globalThis.fetch;
globalThis.fetch=async url=>{
  const path=new URL(String(url),'http://localhost/').pathname;
  if(!/^\/src\/v181-compiler\/[a-z-]+\.wasm$/.test(path))throw Error('Unexpected compiler resource');
  return new Response(await readFile('.'+path),{headers:{'content-type':'application/wasm'}});
};
after(()=>{globalThis.fetch=initial;return server.close();});
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const {newSparkDocument,insertSceneObject,createMaterial}=await server.ssrLoadModule('/src/spark-authoring.ts');
const {RecoveredEffects,replaySavedEdits}=await server.ssrLoadModule('/src/recovered-effect.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const decode=b=>JSON.parse(strFromU8(b));
const unpack=b=>{
 const files=unzipSync(b),names=decode(files['export.json']).files;
 return {source:files[names.project],profiles:['basic','etc','pvr'].map(k=>unzipSync(files[names[k]]))};
};
function* walk(row){yield row;for(const c of row.children??[])yield*walk(c);}
const at=(p,m)=>p.nodes.find(n=>n.model===m);
const project=()=>newSparkDocument(core);
const hand=insertSceneObject(core,project(),'','Hand Tracker');
const prop=insertSceneObject(core,hand.project,hand.select,'Plane');
const authored=createMaterial(core,prop.project,at(prop.project,'plane')).project;
const effect=await core.compileEffect(authored);
const file=new File([effect.bytes],'Example.arexport');
const original=unpack(effect.bytes);
const base=core.import(original.source,'Example.arprojpkg');
function edit(p,model,fields){
 const node=at(p,model);
 return core.edit(p,node.id,JSON.stringify({transform:{...JSON.parse(node.properties_json).transform,...fields}}));
}
const update=edit(base,'plane',{sx:.83});
const save=core.exportNative(update);
const reloaded=core.import(save.bytes,'New Name.arprojpkg');
function verify(result,saved,hasHand){
 assert.equal(result.route,'updated');
 assert.equal(result.output.sha256,createHash('sha256').update(result.output.bytes).digest('hex'));
 const next=unpack(result.output.bytes);
 assert.deepEqual(next.source,saved.bytes,'editable package must retain the typed value exactly');
 for(const [index,profile] of next.profiles.entries()){
   const objects=[...walk(decode(profile['main.json']))];
   assert.equal(objects.find(o=>o.modelName==='plane').transform.scaleX,Math.fround(.83));
   if(hasHand)assert.equal(objects.find(o=>o.modelName==='handtracker').transform.scaleY,Math.fround(.6));
   for(const [key,b] of Object.entries(original.profiles[index]))if(key!=='main.json')assert.deepEqual(profile[key],b);
 }
}
test('recovery links survive save and renamed reopen without writing any original to the project',async()=>{
 const links=new RecoveredEffects();
 links.recovered(base,file);
 assert.equal(links.original(update),file);
 const before=await links.build(core,base);
 assert.equal(before.route,'original');
 assert.deepEqual(before.output.bytes,effect.bytes);
 links.saved(update,save);
 assert.equal(links.original(reloaded),file);
 verify(await links.build(core,reloaded),save,false);
});
test('original can be explicitly chosen again after a new session and used with another edit',async()=>{
 const links=new RecoveredEffects();
 const moved=edit(reloaded,'handtracker',{sy:.6});
 assert.equal(links.original(moved),undefined);
 verify(await links.build(core,moved,file),core.exportNative(moved),true);
 assert.equal(links.original(moved),file);
});
test('changed companion or document does not inherit the original profiles',async()=>{
 const renamed=core.edit(reloaded,at(reloaded,'plane').id,JSON.stringify({name:'wrong object'}));
 const other=core.import(zipSync({...unzipSync(save.bytes),'extra.txt':strToU8('After save')}),'Example.arprojpkg');
 for(const p of [renamed,other]){
  assert.throws(()=>replaySavedEdits(core,base,p),/outside/);
  await assert.rejects(()=>new RecoveredEffects().build(core,p,file),/outside/);
 }
});
test('linking is scoped to the project content, and unchanged files without a link still compile independently',async()=>{
 const links=new RecoveredEffects();
 links.recovered(base,file);
 assert.equal(links.original(reloaded),undefined);
 assert.equal((await links.build(core,authored)).route,'source');
});
test('preview, reopened save and export share a verified result without sharing mutable bytes',async()=>{
 const links=new RecoveredEffects();
 links.recovered(base,file);
 const [preview,concurrent]=await Promise.all([links.simulation(core,update),links.simulation(core,update)]);
 assert.equal(preview,concurrent);
 links.saved(update,save);
 assert.equal(await links.simulation(core,reloaded),preview);
 const first=await links.build(core,update);
 first.output.bytes.fill(0);
 const final=await links.build(core,reloaded);
 verify(final,save,false);
 assert.deepEqual(Buffer.from(await preview.arrayBuffer()),Buffer.from(final.output.bytes));
 assert.notEqual(await links.simulation(core,edit(reloaded,'plane',{sx:.43})),preview);
 assert.equal(await links.simulation(core,base),file);
 links.recovered(base,new File([effect.bytes],'Same project, different original.arexport'));
 assert.notEqual(await links.simulation(core,update),preview);
});
