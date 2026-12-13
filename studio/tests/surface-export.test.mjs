import {after, test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
import {unzipSync,zipSync,strFromU8} from 'fflate';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
const fetchOriginal=globalThis.fetch;
globalThis.fetch=async(url,...args)=>{
  const path=new URL(String(url),'http://localhost/').pathname;
  if(!/^\/src\/v181-compiler\/[a-z-]+\.wasm$/.test(path))return fetchOriginal(url,...args);
  return new Response(await readFile('.'+path),{headers:{'content-type':'application/wasm'}});
};
after(()=>{globalThis.fetch=fetchOriginal;return server.close();});
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const {createMaterial,insertSceneObject,newSparkDocument,bindPreviewSurfaces}=await server.ssrLoadModule('/src/spark-authoring.ts');
const {sparkFallbackPixels}=await server.ssrLoadModule('/src/fallback-surface.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const hash=data=>createHash('sha256').update(data).digest('hex');
const json=bytes=>JSON.parse(strFromU8(bytes));
function* walk(n){
  yield n;
  for(const child of n.children??[])yield* walk(child);
}
function insert(project,type){
  const change=insertSceneObject(core,project,'',type);
  const selected=change.project.nodes.find(n=>n.id===change.select);
  assert.ok(selected?.identifier);
  return {project:change.project,selected};
}
async function check(project,unbound,assigned=[],packaged=false){
  const saved=core.exportNative(project);
  const original=packaged?zipSync({'Case.arproj':saved.bytes}):saved.bytes;
  const reopened=core.import(original,packaged?'Case.arprojpkg':'Case.arproj');
  const before=core.exportNative(reopened);
  const exported=await core.compileEffect(reopened);
  assert.equal(exported.sha256,hash(exported.bytes));
  const archive=unzipSync(exported.bytes);
  const files=json(archive['export.json']).files;
  const restored=unzipSync(archive[files.project]);
  if(packaged)assert.equal(hash(archive[files.project]),hash(before.bytes));
  const source=Object.keys(restored).find(name=>name.endsWith('.arproj'));
  assert.ok(source);
  assert.equal(hash(restored[source]),hash(saved.bytes));
  assert.equal(hash(core.exportNative(reopened).bytes),hash(before.bytes));
  for(const profile of ['basic','pvr','etc']){
    const device=unzipSync(archive[files[profile]]);
    const rows=Array.from(walk(json(device['main.json'])));
    const textures=rows.filter(n=>n.modelName==='texture');
    assert.equal(textures.length,unbound.length?1:0);
    for(const [id,material] of assigned){
      assert.equal(rows.find(r=>r.identifier===id)?.materialIdentifier,material);
      assert.ok(rows.some(r=>r.identifier===material&&r.modelName==='defaultMaterial'));
    }
    if(!unbound.length)continue;
    const texture=textures[0],image=device[texture.fileName];
    assert.equal(texture.filter,'nearest');
    assert.equal(texture.fileName,createHash('md5').update(image).digest('hex')+'.png');
    assert.equal(hash(Uint8Array.from(core.png(image).rgba)),hash(sparkFallbackPixels()));
    for(const [id,type] of unbound){
      const surface=rows.find(n=>n.identifier===id);
      assert.equal(surface?.modelName,type);
      const material=rows.find(n=>n.identifier===surface.materialIdentifier);
      assert.equal(material?.diffuseTextureIdentifier,texture.identifier);
      assert.ok(!material.lightingEnabled);
    }
  }
}
for(const [type,model] of [['Plane','plane'],['Rectangle','image'],['Face Mesh','facehigh']]){
  test(type+' exports the default surface but leaves the project slot empty',async()=>{
    const {project,selected}=insert(newSparkDocument(core),type);
    await check(project,[[selected.identifier,model]]);
  });
}
test('a mixed package shares one fallback and keeps its authored material and source',async()=>{
  const a=insert(newSparkDocument(core),'Plane');
  const assigned=createMaterial(core,a.project,a.selected).project;
  const id=assigned.nodes.find(n=>n.model==='defaultMaterial').identifier;
  await check(assigned,[],[[a.selected.identifier,id]]);
  const face=insert(assigned,'Face Mesh'),rect=insert(face.project,'Rectangle');
  await check(rect.project,[[face.selected.identifier,'facehigh'],[rect.selected.identifier,'image']],[[a.selected.identifier,id]],true);
});
test('a missing referenced material or texture extraction never becomes a checker',()=>{
  const a=insert(newSparkDocument(core),'Face Mesh');
  const withFields=fields=>({...a.project,nodes:a.project.nodes.map(n=>n!==a.selected?n:
    {...n,properties_json:JSON.stringify({...JSON.parse(n.properties_json),...fields})})});
  assert.equal(bindPreviewSurfaces(core,withFields({materialIdentifier:'missing'})),undefined);
  assert.equal(bindPreviewSurfaces(core,withFields({extractedTextureIdentifiers:['faceTexture']})),undefined);
});
