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
const {landmarkRoutes}=await server.ssrLoadModule('/src/compiled-landmarks.ts');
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
// Exercise the same top-level dispatch as File > Export Effect. A host
// can contain both a passive v95 object and a live v171 landmark graph.
for(const [name,vertex,offset] of [['facedecoration',239,[0,0,0]],['headdecoration',347,[0,.06,-.1]]]){
  test(name+' exports edited geometry with live tracking on every profile through the Studio command',async()=>{
    const p=core.import(await fixture(name),name+'.arprojpkg');
    const block=p.nodes.find(n=>n.model==='block_scene_model');
    const transform={...JSON.parse(block.properties_json).transform,x:.027};
    const saved=core.exportNative(core.edit(p,block.id,JSON.stringify({transform})));
    const reopened=core.import(saved.bytes,'Reopened.arprojpkg');
    const output=unzipSync((await core.compileEffect(reopened)).bytes);
    const header=read(output['export.json']);
    assert.deepEqual(output[header.files.project],saved.bytes);
    for(const profile of ['basic','pvr','etc']){
      const files=unzipSync(output[header.files[profile]]);
      const main=read(files['main.json']),manifest=read(files['manifest.json']);
      near(byId(main,block.identifier).transform.x,.027);
      for(const flag of ['faceTracker','facialGestureRecognition','variadicMath','componentEvaluation']){
        assert.ok(header.capabilities.includes(flag),flag);
        assert.ok(manifest.capabilities.some(c=>c.name===flag),flag);
      }
      const routes=landmarkRoutes(find(main,'components').children);
      assert.equal(routes.length,2);
      const motion=routes.find(r=>r.field==='Position'),size=routes.find(r=>r.field==='Scale');
      const points=new Float32Array(1293*3);
      points[1264*3]=-1;points[1284*3]=1;
      for(const gap of [0,1,2,0]){
        const value=[.01+gap*.05,-.022,.006];
        points.set(value,vertex*3);points[3*3+1]=gap;
        motion.signal.sample(points).forEach((n,i)=>near(n,value[i]+offset[i]));
        size.signal.sample(points).forEach((n,i)=>near(n,(i?1.1:1.15)-gap*.05));
      }
    }
  });
}

test('following the decoration guide keeps the imported model live and the unused placeholder editable',async t=>{
  // The OBJ importer uses the browser FileReader contract via GLTFExporter.
  const globals=['window','FileReader'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]);
  t.after(()=>{for(const [key,desc] of globals)if(desc)Object.defineProperty(globalThis,key,desc);else delete globalThis[key];});
  globalThis.window={};
  globalThis.FileReader=class {async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend?.();}};
  const {importModelFile,instantiateModel}=await server.ssrLoadModule('/src/captured-model-import.ts');
  const {editSceneObject}=await server.ssrLoadModule('/src/scene-edit.ts');
  const {vectorTargets}=await server.ssrLoadModule('/src/script-vector-patches.ts');
  for(const name of ['facedecoration','headdecoration','neckdecoration']){
    const original=core.import(await fixture(name),name+'.arprojpkg');
    const obj='o Sample\nv 0 0 .02\nv .04 0 .02\nv 0 .04 .02\nf 1 2 3\n';
    const {project:library,select}=await importModelFile(core,original,new File([obj],'Sample.obj'),false);
    const master=library.nodes.find(n=>n.id===select),parent=library.nodes.find(n=>n.name==='dragHere');
    const {project:placed}=instantiateModel(core,library,master,parent.id);
    const old=placed.nodes.find(n=>n.name==='deleteMe');
    const {project:edited}=editSceneObject(core,placed,old,'delete');
    const saved=core.exportNative(edited),p=core.import(saved.bytes,'Reopened.arprojpkg');
    const replacement=p.nodes.find(n=>n.model==='3_d_object_instance_model'&&n.name==='Sample');
    assert.ok(replacement);
    assert.equal(p.nodes.find(n=>n.id===replacement.parent).identifier,parent.identifier);
    assert.ok(p.nodes.some(n=>n.model==='block_model'&&JSON.parse(n.properties_json).instances.length===0));
    const source=unzipSync(saved.bytes);
    assert.equal(strFromU8(source['objects/Sample/Sample.obj']),obj);
    const archived=Object.keys(source).find(key=>key.endsWith('.arblock'));
    assert.deepEqual(source[archived],unzipSync(await fixture(name))[archived]);
    const result=unzipSync((await core.compileEffect(p)).bytes),header=read(result['export.json']);
    assert.deepEqual(result[header.files.project],saved.bytes);
    for(const target of ['basic','pvr','etc']){
      const device=unzipSync(result[header.files[target]]),scene=read(device['main.json']);
      assert.equal(byId(scene,old.identifier),undefined);
      const model=byId(byId(scene,parent.identifier),replacement.identifier);
      assert.ok(device[byId(scene,find(model,'mesh').prefabIdentifier).fileName]);
      const motion=landmarkRoutes(find(scene,'components').children);
      if(name==='neckdecoration'){
        assert.equal(motion.length,6);
        assert.equal(vectorTargets(find(scene,'components').children).get(parent.identifier),'neck');
        assert.ok(motion.some(r=>r.id===parent.identifier&&r.field==='Rotation'));
        assert.ok(device[find(scene,'script').fileName]);
        assert.equal(find(scene,'blockPrototype'),undefined);
      }else{
        assert.equal(motion.length,2);
        assert.ok(motion.some(r=>r.id===parent.identifier&&r.field==='Position'));
      }
    }
    // A stale instance list must not be used to decide that the block is unused.
    const key=Object.keys(source).find(k=>k.endsWith('.arproj'));
    const packed=unzipSync(source[key]),root=read(packed['main.json']);
    find(root,'block_model').instances=[old.identifier];
    packed['main.json']=strToU8(JSON.stringify(root));source[key]=zipSync(packed);
    assert.equal(await compileDeclarationScene(core,core.import(zipSync(source),'Stale.arprojpkg')),undefined);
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
