import {readFile,readdir,writeFile} from 'node:fs/promises';
import {join,basename} from 'node:path';
import {createServer} from 'vite';
import {unzipSync} from 'fflate';
import assert from 'node:assert/strict';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const {mainSourceScene}=await server.ssrLoadModule('/src/source-scene.ts');
const {editLocalTransform,transformOptions}=await server.ssrLoadModule('/src/transform-patches.ts');
const {modernPatchPorts}=await server.ssrLoadModule('/src/patch-graph-view.ts');
const {modernGestureTransformRoutes}=await server.ssrLoadModule('/src/modern-gesture-transforms.ts');
const {bodyPositions}=await server.ssrLoadModule('/src/body-position.ts');
const {preferredMotion}=await server.ssrLoadModule('/src/simulation-motion.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const checkCompiler=process.env.SPARKLE_AUDIT_EXPORT==='1';
if(checkCompiler)globalThis.fetch=async url=>{
  const path=new URL(String(url),'http://localhost/').pathname;
  if(!/^\/src\/v181-compiler\/[a-z-]+\.wasm$/.test(path))throw Error('Unexpected compiler resource');
  return new Response(await readFile('.'+path),{headers:{'content-type':'application/wasm'}});
};
async function exportAndRead(project){
  const output=await core.compileEffect(project);
  const outer=unzipSync(output.bytes);
  const manifest=JSON.parse(new TextDecoder().decode(outer['export.json']));
  const profiles=['basic','pvr','etc'];
  const present=profiles.filter(k=>outer[manifest.files[k]]);
  assert.ok(present.length,'No device profile');
  for(const key of present){
    const archive=unzipSync(outer[manifest.files[key]]);
    assert.ok(archive['main.json']?.length,'Missing scene in '+key);
  }
  // The outer archive contains an editable project for recovery. Playback
  // opens the device member directly, as openViewerFile does in Studio.
  const member=manifest.files[present[0]];
  const loaded=core.import(outer[member],member);
  assert.ok(loaded.preview.compiled_document,'No compiled scene selected');
  return {profiles:present,bytes:output.bytes.length,previewNodes:loaded.preview.nodes.length,source:!!outer[manifest.files.project]};
}
async function list(folder){
  return (await readdir(folder)).filter(name=>/\.arproj(pkg)?$/i.test(name)).map(name=>join(folder,name));
}
let paths=await list('src/artwork/templates');
for(const dir of process.argv.slice(2)){
 if(dir.endsWith('.arproj')||dir.endsWith('.arprojpkg'))paths.push(dir);
 else{
   paths.push(...await list(dir));
   for(const e of await readdir(dir,{withFileTypes:true}))if(e.isDirectory())paths.push(...await list(join(dir,e.name)));
 }
}
const rows=[];
let failures=0;
const only=process.env.SPARKLE_AUDIT_ONLY?.split('|');
try{
 for(const path of paths){
  if(only&&!only.includes(basename(path)))continue;
  const row={name:basename(path)};rows.push(row);
  try{
   const original=await readFile(path);
   const p=core.import(original,row.name);
   const root=mainSourceScene(p);
   row.versions=p.versions;row.nodes=p.nodes.length;
   row.graph=p.nodes.filter(n=>n.model==='template_patch_model').length;
   row.legacy=p.nodes.filter(n=>n.model==='patch_model').length;
   row.motion=preferredMotion(p);
   row.transforms=modernGestureTransformRoutes(p,core).length;
   const unsupported=new Set();
   for(const n of p.nodes.filter(n=>n.model==='template_patch_model')){
    const ports=modernPatchPorts(p,n);
    if(!ports.length||ports.some(p=>!p.enabled))unsupported.add(JSON.parse(n.properties_json).templateId);
   }
   row.partial=[...unsupported];
   bodyPositions(p,core,new Map());
   const present=new Set(p.preview.nodes.map(n=>n.id));
   const objects=p.nodes.filter(n=>n.identifier&&present.has(n.id)&&(!root||root.scene.document===n.document)&&n.properties_json.includes('"transform"')&&JSON.parse(n.properties_json).transform);
   const selected=['plane','sceneObject','3_d_object_instance_model','mesh','facehigh','block_scene_model','facetracker','rectangle_model','ambient_light_source_model','directional_light_source_model'].map(model=>{
     if(model==='rectangle_model')return p.nodes.find(n=>n.model===model&&n.identifier&&typeof JSON.parse(n.properties_json).scaleX==='number'&&(!root||n.document===root.scene.document));
     return objects.find(n=>n.model===model&&!transformOptions(p,n).get('position')?.wired);
   }).find(Boolean);
   if(!selected)throw Error('No editable object');
   row.target=selected.model;
   const rect=selected.model==='rectangle_model';
   const fields=JSON.parse(selected.properties_json);
   const t=fields.transform??{};
   const delta=rect?fields.scaleX*.75:(t.x??0)+.013;
   const changed=rect?core.edit(p,selected.id,JSON.stringify({scaleX:delta})):editLocalTransform(core,p,selected.id,{transform:{...t,x:delta}});
   const native=core.exportNative(changed);
   const reopened=core.import(native.bytes,'Saved.'+native.extension);
   const after=reopened.nodes.find(n=>n.identifier===selected.identifier&&n.model===selected.model&&n.document===selected.document);
   assert.ok(after,'Lost object identity');
   const result=JSON.parse(after.properties_json),xt=result.transform??{};
   assert.ok(Math.abs((rect?result.scaleX:xt.x)-delta)<1e-6,'Lost X edit');
   for(const k in t)if(rect||k!=='x')assert.deepEqual(xt[k],t[k],k);
   assert.deepEqual(p.versions,reopened.versions);
   assert.equal(reopened.nodes.length,p.nodes.length);
   if(original[0]===80&&original[1]===75){
    const files=unzipSync(original),saved=unzipSync(native.bytes);
    const payload=key=>!key.endsWith('/')&&!key.endsWith('.arproj')&&!key.endsWith('.scene')&&!key.endsWith('.patches')&&key!=='main.json';
    const members=Object.keys(files).filter(payload);
    row.payloads=members.length;
    for(const key of members)assert.ok(saved[key]&&Buffer.from(saved[key]).equals(files[key]),'Companion changed '+key);
   }
   row.passed=true;
   if(checkCompiler)try{row.exported=await exportAndRead(reopened);}
   catch(e){row.exportError=String(e).slice(0,410);}
  }catch(e){row.failed=String(e).slice(0,230);failures++;}
  console.log(row.name,row.versions?.join(),row.target,row.failed??'OK',checkCompiler?row.exported?'compiled':row.exportError?.slice(0,96):'');
  if(process.env.SPARKLE_AUDIT_RESULT&&checkCompiler)await writeFile(process.env.SPARKLE_AUDIT_RESULT,JSON.stringify(rows,null,2));
 }
 if(process.env.SPARKLE_AUDIT_RESULT)await writeFile(process.env.SPARKLE_AUDIT_RESULT,JSON.stringify(rows,null,2));
 if(checkCompiler)console.log('Compiled and imported',rows.filter(r=>r.exported).length,'/',rows.length);
 console.log('Saved and reopened',rows.length-failures,'/',rows.length,'Companions checked',rows.reduce((n,r)=>n+(r.payloads||0),0));
 if(failures)process.exitCode=1;
}finally{await server.close();}
