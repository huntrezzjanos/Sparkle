import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {zipSync,unzipSync,strToU8,strFromU8} from 'fflate';
import {createHash} from 'node:crypto';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {prepareJpegSource,bindJpegProfile}=await server.ssrLoadModule('/src/jpeg-export.ts');
const {verifyEmbeddedRgb}=await server.ssrLoadModule('/src/dependent-texture-source.ts');
const png=Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAQAAAACCAIAAADwyuo0AAAAFElEQVR4nGPkSrnEAANMcBYDAwMAHYYBRE6iVKoAAAAASUVORK5CYII=','base64'));
const hash=bytes=>createHash('md5').update(bytes).digest('hex');
const id=hash(png),original=strToU8('Original source asset'),file='objects/sample/embedded.texture';
const data=obj=>strToU8(JSON.stringify(obj)),doc=b=>JSON.parse(strFromU8(b));
function fixture(mutate=()=>{}){
 const collection={modelName:'asset_collection_model',identifier:'obj',textures:[file,'other.texture'],
  children:[{modelName:'file_reference_model',identifier:'file',sourceIdentifier:'obj',assetDataHash:hash(original),assetLocator:'objects/sample/original.jpg'}]};
 const t={modelName:'dependent_texture_model',identifier:'embedded',name:'embeddedImage',assetLocator:id+'.png',sourceIdentifier:'obj',
  originalFileReference:'file',originalFileHash:hash(original),width:4,height:2,isExternalAsset:false,filter:'bilinear',uWrapMode:'clamp',
  vWrapMode:'clamp',colorEncoding:'linear',coordMapping:'none',targetSize:'largest',alphaPremultiplicationMode:'should_premultiply',
  children:[{modelName:'data_texture_metadata_model',pixelsWide:4,pixelsHigh:2,detectedAlphaChannel:'no_alpha',detectedOriginalFormat:'png',assetDataHash:id}]};
 const mat={modelName:'dependent_material_model',identifier:'mat',diffuseTextureName:'embedded',isDiffuseTextureIdentifierEnabled:true};
 const pbr={modelName:'metallicRoughnessPbrMaterial',identifier:'pbr',sheenEnabled:false,sheenColorFactor:'0xff000000',emissiveEnabled:false,emissiveFactor:'0xff3e3e3e'};
 mutate(t,collection);
 const root={version:{prod:178},children:[{modelName:'exportConfig'},
  {modelName:'textures',children:[{sectionFileLocation:file}]},{modelName:'materials',children:[mat,pbr]},
  {modelName:'asset_collections_model',children:[collection]}]};
 return {extension:'arprojpkg',bytes:zipSync({'model.arproj':data(root),[file]:data(t),['internal/'+id+'.png']:png,'objects/sample/original.jpg':original})};
}
test('embedded RGB export keeps provenance separate from GPU pixels and restores the imported diffuse slot',()=>{
 const source=fixture(),before=source.bytes.slice(),plan=prepareJpegSource(source),files=unzipSync(plan.input);
 assert.deepEqual(source.bytes,before);
 const root=doc(files['model.arproj']);
 assert.deepEqual(root.children[3].children[0].textures,['other.texture']);
 assert.deepEqual(files['objects/sample/original.jpg'],original);
 assert.equal(files['internal/'+id+'.png'],undefined);
 assert.equal(files[file],undefined);
 assert.deepEqual(plan.textures.get('embedded').bytes,png);
 assert.equal(plan.textures.get('embedded').row.assetDataHash,id);
 assert.deepEqual(root.children[1].children,[]);
 assert.equal(root.children[2].children[0].isDiffuseTextureIdentifierEnabled,false);
 root.children[2].children=[{modelName:'defaultMaterial',identifier:'mat'},{modelName:'metallicRoughnessPbrMaterial',identifier:'pbr',emissiveFactor:0xff3e3e3e}];
 const target={'main.json':data(root)};
 bindJpegProfile(target,plan,new Map([[id,{basic:{data:png,extension:'png'}}]]),'basic');
 const [,textures,materials]=doc(target['main.json']).children;
 assert.equal(textures.children[0].identifier,'embedded');
 assert.equal(textures.children[0].modelName,'texture');
 assert.equal(materials.children[0].diffuseTextureIdentifier,'embedded');
 assert.equal(materials.children[1].emissiveFactor,0xff000000);
 assert.equal(materials.children[1].sheenColorFactor,0xff000000);
});
test('invalid owner, mismatched original, alpha, and dimensions cannot fall through to an opaque export',()=>{
 for(const change of [t=>t.sourceIdentifier='other',t=>t.originalFileHash=id,t=>t.children[0].detectedAlphaChannel='with_alpha',
 t=>t.children[0].assetDataHash='wrong',(t,c)=>c.textures=[],(t,c)=>c.textures.push(file),t=>t.originalFileReference='other',
 t=>t.width=t.children[0].pixelsWide=8])assert.throws(()=>prepareJpegSource(fixture(change)));
 const rgba=png.slice();rgba[25]=6;
 assert.throws(()=>verifyEmbeddedRgb(rgba,4,2));
});
