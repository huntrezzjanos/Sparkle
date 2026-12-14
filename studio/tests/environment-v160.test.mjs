import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {bindPackagedEnvironmentAssets}=await server.ssrLoadModule('/src/packaged-environments.ts');
const sha=b=>createHash('sha256').update(b).digest('hex');
const archiveMember=data=>({data_hex:Buffer.from(data).toString('hex'),sha256:sha(data)});
test('numeric inline projects without a format flag resolve assigned and scene lighting from their own document',async()=>{
 const transform={rotationX:0,rotationY:1,rotationZ:0};
 const records=[
  {modelName:'environment_texture_model',identifier:'sky',diffuseEnvironmentTextureIdentifier:'light',specularEnvironmentTextureIdentifier:'gloss'},
  {modelName:'environment_light_source_model',identifier:'lamp',isEnvironmentTextureIdentifierEnabled:true,environmentTextureName:'sky',environmentTextureTransform:transform},
  ...['light','gloss'].map((identifier,i)=>({modelName:'texture',identifier,assetLocator:identifier+'.png',height:1,width:2,colorEncoding:2,alphaPremultiplicationMode:1,coordMapping:1,uWrapMode:1,vWrapMode:0,filter:i?3:1})),
  ...['gold','blue'].map((identifier,i)=>({modelName:'metallicRoughnessPbrMaterial',identifier,environmentEnabled:true,...(i?{environmentTextureName:'sky'}:{})})),
 ];
 const main=JSON.stringify({modelName:'document',version:{prod:160},children:records});
 const root='art.arproj!/main.json';
 const project={versions:[160],source_sha256:'saved',preview:{},package:{sha256:'saved',root_document:root},
  source_documents:{[root]:{original_json:main,original_sha256:sha(main)}},
  nodes:records.map((v,i)=>({document:root,id:'item'+i,properties_json:JSON.stringify(v)}))};
 project.nodes.push({document:'nested',id:'shadow',properties_json:JSON.stringify(records[0])});
 const assets={'main.json':archiveMember(main),'light.png':archiveMember('l'),'gloss.png':archiveMember('g')};
 const core={packageAssets:()=>assets,png:b=>({width:2,height:1,rgba:[...b],source_sha256:sha(b)})};
 const result=await bindPackagedEnvironmentAssets(project,core);
 assert.deepEqual(result.issues,[]);
 assert.equal(result.materials.size,2);
 assert.equal(result.uniqueTextures,2);
 const [a,b]=[...result.materials.values()].map(m=>m.bindings);
 assert.equal(a.diffuse.pixels,b.diffuse.pixels);
 assert.equal(a.specular.filter,'trilinear');
 assert.equal(a.diffuse.filter,'bilinear');
 assert.deepEqual(a.specular.sourceTransform,transform);
 assert.equal(b.specular.sourceTransform,null);
 assert.equal(a.specular.pixels.data[0],103);
 assets['main.json']=archiveMember(main+' ');
 await assert.rejects(()=>bindPackagedEnvironmentAssets(project,core),/differs from its archive/);
});
