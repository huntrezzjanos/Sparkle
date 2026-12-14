import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {zipSync,unzipSync,strToU8,strFromU8} from 'fflate';
import {createServer} from 'vite';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const load=name=>server.ssrLoadModule('/src/'+name+'.ts');
const {CompatibilityCore}=await load('core');
const {newSparkDocument,insertSceneObject,createMaterial}=await load('spark-authoring');
const {withoutDetachedShader,wrapJsonPatchLibraries}=await load('detached-shader-export');
const {openViewerFile}=await load('export-playback');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const decode=b=>JSON.parse(strFromU8(b));
const encode=n=>strToU8(JSON.stringify(n));
const makeup=await readFile('src/artwork/templates/makeup.arprojpkg');
const stock=decode(unzipSync(unzipSync(makeup)['Makeup.arproj'])['main.json']);
const section=d=>d.children.find(n=>n.modelName==='components_model');
const components=section(stock).children;
const owner=components.find(n=>n.dataModelIdentifier).dataModelIdentifier;
const output=components.flatMap(n=>n.children.find(k=>k.modelName==='output_ports_model').children??[])[0];
function localCompiler(t){
  t.mock.method(globalThis,'fetch',async url=>{
    const path=new URL(String(url),'http://localhost').pathname;
    if(!/^\/src\/v181-compiler\/[a-z-]+\.wasm$/.test(path))throw Error('Unexpected compiler dependency');
    return new Response(await readFile('.'+path),{headers:{'content-type':'application/wasm'}});
  });
}
test('the unused composed-material graph is separate from all live patch bindings',()=>{
  assert.equal(components.length,292);
  const text=JSON.stringify(stock);
  const out=JSON.parse(withoutDetachedShader(text,[]));
  const expected=structuredClone(stock);
  delete section(expected).children;
  assert.deepEqual(out,expected);
  const split=structuredClone(stock);
  split.version.prod=178;
  const raw=JSON.stringify(split).replace('{','{"exampleTag":18446744073709551614,');
  assert.match(withoutDetachedShader(raw,[]),/"exampleTag":18446744073709551614/);
  assert.equal(withoutDetachedShader(raw,[JSON.stringify({identifier:owner})]),undefined);
  assert.equal(withoutDetachedShader(raw,[JSON.stringify({ref:output.identifier})]),undefined);
});

test('live owners, unknown operations, broken links and cyclic components are never pruned',()=>{
  for(const mode of ['owner','operation','broken','cycle','script']){
    const doc=structuredClone(stock),nodes=section(doc).children;
    const op=nodes.find(n=>n.children[0].children?.length&&n.children[1].children?.length);
    if(mode==='owner')doc.children.find(n=>n.modelName==='materials').children.push({modelName:'composedMaterial',identifier:owner});
    if(mode==='operation')op.type='builtin.writeValue';
    if(mode==='broken')op.children[0].children[0].connectedOutputPortIdentifier='missing';
    if(mode==='cycle')op.children[0].children[0].connectedOutputPortIdentifier=op.children[1].children[0].identifier;
    if(mode==='script')doc.script=JSON.stringify({ref:op.canvasIdentifier});
    assert.equal(withoutDetachedShader(JSON.stringify(doc),[]),undefined,mode);
  }
});
function scene(){
  const p=insertSceneObject(core,newSparkDocument(core),'','Plane');
  const plane=p.project.nodes.find(n=>n.id===p.select);
  const withMaterial=createMaterial(core,p.project,plane).project;
  const saved=core.exportNative(withMaterial);
  const inner=unzipSync(saved.bytes);
  const doc=decode(inner['main.json']);
  section(doc).children=components;
  inner['main.json']=encode(doc);
  return zipSync(inner);
}

const arpPath='patches/Swatch.arp';
const md5=bytes=>createHash('md5').update(bytes).digest('hex');
function customPatch(){
  const inner=unzipSync(scene()),doc=decode(inner['main.json']);
  const asset=encode({version:doc.version,usingPatchesV2:true,objects:[],visual_programming:{
    patches:[{modelName:'patch_group_model',identifier:'patch_group_model:1',name:'Swatch',inputPorts:[],outputPorts:[],subpatches:[]}],
    connections:[],ports:[]
  }});
  doc.children.find(n=>n.modelName==='patch_assets_model').children=[{
    modelName:'patch_data_base_model',identifier:'patch_data_base_model:1',name:'Swatch',isExternalAsset:true,
    excludeDuringExport:false,excludeFromPackage:false,assetLocator:arpPath,assetDataHash:md5(asset)
  }];
  inner['main.json']=encode(doc);
  return {inner,doc,asset};
}

for(const withGraph of [false,true])test('a valid JSON .arp survives exact source recovery '+(withGraph?'with':'without')+' a detached graph',async t=>{
  localCompiler(t);
  const {inner,doc,asset}=customPatch();
  if(!withGraph){
    delete section(doc).children;
    inner['main.json']=encode(doc);
  }
  const members={[arpPath]:asset};
  const wrapped=JSON.parse(wrapJsonPatchLibraries(JSON.stringify(doc),members));
  assert.deepEqual(unzipSync(members[arpPath])['Swatch.arp'],asset);
  assert.equal(wrapped.children.find(n=>n.modelName==='patch_assets_model').children[0].assetDataHash,md5(members[arpPath]));
  const source=zipSync({'Brush.arproj':zipSync(inner),[arpPath]:asset});
  const project=core.import(source,'Brush.arprojpkg');
  const before=core.exportNative(project);
  const result=await core.compileEffect(project);
  const files=unzipSync(result.bytes),header=decode(files['export.json']);
  assert.deepEqual(files[header.files.project],before.bytes);
  assert.deepEqual(unzipSync(files[header.files.project])[arpPath],asset);
  const reopened=core.import(files[header.files.project],header.files.project);
  assert.equal(reopened.nodes.filter(n=>n.model==='component_model').length,withGraph?292:0);
  const {project:playback}=await openViewerFile(core,new File([result.bytes],'Sample.arexport'),()=>{});
  assert.ok(playback.preview.nodes.some(n=>n.model==='plane'));
});
test('an actual checksum mismatch, malformed graph or ambiguous source remains blocked',()=>{
  const {doc,asset}=customPatch(),text=JSON.stringify(doc);
  const bad=encode({...decode(asset),visual_programming:{connections:[]}});
  assert.equal(wrapJsonPatchLibraries(text,{[arpPath]:bad}),undefined);
  assert.equal(wrapJsonPatchLibraries(text.replace(md5(asset),md5(bad)),{[arpPath]:bad}),undefined);
  assert.equal(wrapJsonPatchLibraries(text,{[arpPath]:asset,['internal/'+arpPath]:asset}),undefined);
  assert.equal(wrapJsonPatchLibraries(text,{[arpPath]:asset},{[arpPath]:asset}),undefined);
});
for(const packaged of [false,true]){
  test('fresh device export after a scene edit preserves '+(packaged?'packaged':'standalone')+' source and the dormant graph',async t=>{
    localCompiler(t);
    const bytes=scene();
    const project=core.import(packaged?zipSync({'Example.arproj':bytes}):bytes,packaged?'Example.arprojpkg':'Example.arproj');
    const plane=project.nodes.find(n=>n.model==='plane');
    const pos=JSON.parse(plane.properties_json).transform;
    const edited=core.edit(project,plane.id,JSON.stringify({name:'Sample plane',transform:{...pos,x:.024}}));
    const before=core.exportNative(edited);
    const out=await core.compileEffect(edited);
    assert.equal(out.extension,'arexport');
    assert.equal(out.sha256,createHash('sha256').update(out.bytes).digest('hex'));
    const files=unzipSync(out.bytes),headers=decode(files['export.json']).files;
    const editable=files[headers.project];
    if(packaged)assert.deepEqual(editable,before.bytes);
    else assert.deepEqual(Object.values(unzipSync(editable))[0],before.bytes);
    assert.deepEqual(core.exportNative(edited).bytes,before.bytes);
    const reopened=core.import(editable,headers.project);
    assert.equal(reopened.nodes.filter(n=>n.model==='component_model').length,292);
    for(const k of ['basic','etc','pvr']){
      const scene=decode(unzipSync(files[headers[k]])['main.json']);
      assert.ok(!JSON.stringify(scene).includes(owner));
      assert.ok(JSON.stringify(scene).includes('Sample plane'));
    }
    const {project:playback}=await openViewerFile(core,new File([out.bytes],'sample.arexport'),()=>{});
    const actual=playback.preview.nodes.find(n=>n.name==='Sample plane');
    assert.ok(actual&&Math.abs(actual.transform.position[0]-.024)<1e-5);
  });
}
