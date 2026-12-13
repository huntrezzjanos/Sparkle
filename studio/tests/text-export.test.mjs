import {after,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
import {unzipSync,zipSync,strFromU8} from 'fflate';
import {splitGlbSurfaces} from '../src/glb-surfaces.mjs';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
const original=globalThis.fetch;
globalThis.fetch=async(url,...args)=>{
  const path=new URL(String(url),'http://localhost/').pathname;
  if(!/^\/src\/v181-compiler\/[a-z-]+\.wasm$/.test(path))return original(url,...args);
  return new Response(await readFile('.'+path),{headers:{'content-type':'application/wasm'}});
};
after(()=>{globalThis.fetch=original;return server.close();});
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const {createMaterial,insertSceneObject,newSparkDocument}=await server.ssrLoadModule('/src/spark-authoring.ts');
const {loadSourceTextExtrusion}=await server.ssrLoadModule('/src/text-extrusion.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const json=b=>JSON.parse(strFromU8(b));
const byType=(p,model)=>p.nodes.find(n=>n.model===model);
function change(p,n,fields){
  const edits=[...p.edits,{document:n.document,pointer:n.pointer,properties_json:JSON.stringify(fields)}];
  return core.import(new TextEncoder().encode(JSON.stringify({...p,edits})));
}
function* walk(n){
  yield n;
  for(const c of n.children??[])yield* walk(c);
}

async function exportCase(depth,splitMaterials,pkg){
  let p=insertSceneObject(core,newSparkDocument(core),'','3D Text').project;
  p=change(p,byType(p,'text_extrusion_model'),{text:'Go!\nAR',letterSpacing:1,depth});
  if(splitMaterials){
    for(const part of ['side','back'])p=createMaterial(core,p,byType(p,'text_extrusion_'+part+'_model')).project;
  }
  const saved=core.exportNative(p);
  const input=pkg?zipSync({'Artwork.arproj':saved.bytes}):saved.bytes;
  const edit=core.import(input,pkg?'Artwork.arprojpkg':'Artwork.arproj');
  const node=byType(edit,'text_extrusion_model');
  const expected=await loadSourceTextExtrusion(edit,node);
  const triangles=(expected.index?.count??expected.getAttribute('position').count)/3;
  expected.dispose();
  const result=await core.compileEffect(edit);
  assert.equal(result.sha256,digest(result.bytes));
  const zip=unzipSync(result.bytes),files=json(zip['export.json']).files;
  const pkgBytes=zip[files.project],sources=unzipSync(pkgBytes);
  if(pkg)assert.equal(digest(pkgBytes),digest(core.exportNative(edit).bytes));
  const restored=Object.keys(sources).find(n=>n.endsWith('.arproj'));
  assert.equal(digest(sources[restored]),digest(saved.bytes));
  const reopened=core.import(pkgBytes,files.project);
  assert.equal(JSON.parse(byType(reopened,'text_extrusion_model').properties_json).text,'Go!\nAR');
  const font=JSON.parse(byType(reopened,'local_font_model').properties_json);
  assert.ok(unzipSync(sources[restored])[font.assetLocator].length>0);
  for(const profile of ['basic','etc','pvr']){
    const device=unzipSync(zip[files[profile]]);
    const rows=[...walk(json(device['main.json']))];
    const mesh=rows.find(r=>r.identifier===node.identifier);
    assert.equal(mesh?.modelName,'mesh');
    const prefab=rows.find(r=>r.identifier===mesh.prefabIdentifier);
    assert.equal(prefab.modelName,'gltf');
    const parts=splitGlbSurfaces(device[prefab.fileName]);
    assert.equal(parts.length,splitMaterials?3:1);
    assert.equal(mesh.surfaces.length,parts.length);
    assert.equal(parts.reduce((sum,b)=>sum+core.mesh(b).triangle_count,0),triangles);
    const refs=mesh.surfaces.map(s=>s.materialIdentifier);
    assert.equal(new Set(refs).size,parts.length);
    assert.ok(refs.every(ref=>rows.some(r=>r.modelName==='defaultMaterial'&&r.identifier===ref)));
  }
  return reopened;
}

test('editable multiline lettering exports matching 3D surface geometry to all profiles',async()=>{
  const reopened=await exportCase(12,true,true);
  const edited=change(reopened,byType(reopened,'text_extrusion_model'),{text:'Updated'});
  const result=await core.compileEffect(edited);
  const zip=unzipSync(result.bytes),name=json(zip['export.json']).files.project;
  const restored=core.import(zip[name],name);
  assert.equal(JSON.parse(byType(restored,'text_extrusion_model').properties_json).text,'Updated');
});
test('flat text retains its indexed front surface',()=>exportCase(0,false,false));
test('editable or dynamic input is never silently frozen',async()=>{
  for(const kind of ['2D Text','3D Text']){
    const p=insertSceneObject(core,newSparkDocument(core),'',kind).project;
    const node=byType(p,kind==='2D Text'?'2_d_text_model':'text_extrusion_model');
    for(const field of ['editable','isDynamicText']){
      await assert.rejects(core.compileEffect(change(p,node,{[field]:true})),/static, uniquely identified text/);
    }
  }
});
