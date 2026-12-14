import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {unzipSync,zipSync,strFromU8,strToU8} from 'fflate';
import {createServer} from 'vite';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
const originalFetch=globalThis.fetch;
globalThis.fetch=async url=>{
  const path=new URL(String(url),'http://localhost/').pathname;
  if(!/^\/src\/v181-compiler\/[a-z-]+\.wasm$/.test(path))throw Error('Unexpected compiler resource');
  return new Response(await readFile('.'+path),{headers:{'content-type':'application/wasm'}});
};
after(()=>{globalThis.fetch=originalFetch;return server.close();});
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const {compileDeclarationScene}=await server.ssrLoadModule('/src/declaration-scene.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const read=b=>JSON.parse(strFromU8(b));
const fixture=async name=>readFile('src/artwork/templates/'+name+'.arprojpkg');
function* walk(n){yield n;for(const c of n.children??[])yield*walk(c);}
const find=(doc,model)=>[...walk(doc)].find(n=>n.modelName===model);
const byId=(doc,id)=>[...walk(doc)].find(n=>n.identifier===id);
const near=(n,v)=>assert.ok(Math.abs(n-v)<1e-6,String(n)+' vs '+v);

// This stage is intentionally tested before the graph writer. Verify
// geometry, materials, layer assignment and recovery rather than motion.
for(const name of ['facedecoration','headdecoration'])test(name+' lowers the v95 block and carries local transforms and surfaces into all profiles',async()=>{
  const source=await fixture(name),files=unzipSync(source);
  const key=Object.keys(files).find(k=>k.endsWith('.arblock'));
  const block=unzipSync(files[key]),doc=read(block['main.json']);
  const mount=find(doc,'block_root_object_model'),mesh=find(mount,'mesh');
  const material=byId(doc,find(mesh,'surface').materialIdentifier),prefab=byId(doc,mesh.prefabIdentifier);
  const p=core.import(source,name+'.arprojpkg');
  const instance=p.nodes.find(n=>n.model==='block_scene_model');
  const transform={...JSON.parse(instance.properties_json).transform,sx:.9,x:.027};
  const edited=core.edit(p,instance.id,JSON.stringify({transform}));
  const before=core.exportNative(edited);
  const result=await compileDeclarationScene(core,edited);
  assert.equal(result.extension,'arexport');
  const outer=unzipSync(result.bytes),names=read(outer['export.json']).files;
  assert.deepEqual(outer[names.project],before.bytes);
  assert.deepEqual(core.exportNative(edited).bytes,before.bytes);
  for(const profile of ['basic','etc','pvr']){
    const scene=unzipSync(outer[names[profile]]),root=read(scene['main.json']);
    const host=byId(root,instance.identifier);
    near(host.transform.scaleX,.9);near(host.transform.x,.027);
    const target=byId(host,mesh.identifier),color=byId(root,material.identifier);
    assert.equal(target.layerIdentifier,host.layerIdentifier);
    assert.equal(target.surfaces[0].materialIdentifier,material.identifier);
    near(color.opacity,material.transparency);
    assert.equal(color.shadingParams.diffuseFactor,material.diffuseFactor+0xff000000);
    assert.equal(color.shadingParams.emissiveFactor,material.emissiveFactor);
    assert.deepEqual(scene[byId(root,target.prefabIdentifier).fileName],block[prefab.assetLocator]);
    for(const n of edited.nodes.filter(n=>n.model==='consumer_patch_model')){
      assert.ok(byId(root,JSON.parse(n.properties_json).object),'Graph target missing');
    }
    const mask=byId(root,find(root,'facehigh').materialIdentifier);
    assert.equal(mask.opacity,0);assert.equal(mask.depthWriteEnabled,true);
    if(material.diffuseTextureName){
      const tex=byId(root,color.diffuseTextureIdentifier);
      assert.equal(tex.identifier,material.diffuseTextureName);
      const src=byId(doc,tex.identifier);
      assert.deepEqual(scene[tex.fileName],files[key.slice(0,key.lastIndexOf('/')+1)+src.assetLocator]);
    }
  }
});
test('a live script reference, interactive block or unavailable JPEG must never be dropped',async()=>{
  const source=await fixture('headdecoration');
  for(const invalid of ['bridge','patch','input','missing']){
    const outer=unzipSync(source),key=Object.keys(outer).find(k=>k.endsWith(invalid==='bridge'?'.arproj':'.arblock'));
    const inner=unzipSync(outer[key]),doc=read(inner['main.json']);
    if(invalid==='bridge')doc.visual_programming.patches[0].object=find(doc,'script_bridging_variables_model').identifier;
    if(invalid==='patch')find(doc,'patches_model').children=[{modelName:'patch_model',name:'live',identifier:'p'}];
    if(invalid==='input')find(doc,'block_inputs_model').children=[{modelName:'block_input_port_model',identifier:'live'}];
    if(invalid==='missing')delete outer[Object.keys(outer).find(k=>k.endsWith('.jpg'))];
    inner['main.json']=strToU8(JSON.stringify(doc));outer[key]=zipSync(inner,{level:0});
    const p=core.import(zipSync(outer,{level:0}),'Edited.arprojpkg');
    assert.equal(await compileDeclarationScene(core,p),undefined,invalid);
  }
  for(const name of ['neckdecoration','2dstickers','3dstickers']){
    const p=core.import(await fixture(name),name+'.arprojpkg');
    assert.equal(await compileDeclarationScene(core,p),undefined,name);
  }
});
