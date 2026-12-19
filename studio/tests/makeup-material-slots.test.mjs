import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {prepareMakeupSlots}=await server.ssrLoadModule('/src/makeup-material-slots.ts');

const transform=(scaleU=1,scaleV=1)=>({scaleU,scaleV,offsetU:0,offsetV:0,rotation:0});
const sections=(materials,textures=[])=>({children:[
 {modelName:'materials',children:materials},{modelName:'textures',children:textures}
]});
const uv=()=>({modelName:'textureTransform'});

test('source UV scales survive the material shell independently on all six slots in every profile',()=>{
 const slots=['diffuse','emissive','multiply','normal','reflective','specular'];
 const source={modelName:'dependent_material_model',identifier:'surface'};
 for(const [i,slot]of slots.entries())source[slot+'TextureTransform']=transform(1+i,10-i);
 const restore=prepareMakeupSlots(sections([source]));
 for(const slot of slots)assert.deepEqual(source[slot+'TextureTransform'],transform());
 for(let i=0;i<3;i++){
  const output={modelName:'defaultMaterial',identifier:'surface',diffuseTextureTransform:uv(),
   emissiveTextureTransform:uv(),multiplyTextureTransform:uv(),normalTextureTransform:uv(),
   environmentTextureTransform:uv(),specularTextureTransform:uv()};
  restore(sections([output]));
  for(const [j,slot]of slots.entries()){
   const key=(slot==='reflective'?'environment':slot)+'TextureTransform';
   assert.deepEqual(output[key],{...uv(),...(j?{scaleU:j+1}:{}),scaleV:10-j});
  }
  assert.equal(output.reflectiveTextureTransform,undefined);
 }
});

test('offsets and tiling remain independent across diffuse and emissive slots',()=>{
 const source={modelName:'defaultMaterial',identifier:'live',diffuseTextureTransform:{...transform(10,10),offsetU:.125},
   emissiveTextureTransform:{...transform(),offsetV:-.25}};
 const restore=prepareMakeupSlots(sections([source]));
 assert.deepEqual(source.diffuseTextureTransform,transform());
 assert.deepEqual(source.emissiveTextureTransform,transform());
 const out={modelName:'defaultMaterial',identifier:'live',diffuseTextureTransform:uv(),emissiveTextureTransform:uv()};
 restore(sections([out]));
 assert.deepEqual(out.diffuseTextureTransform,{...uv(),scaleU:10,scaleV:10,offsetU:.125});
 assert.deepEqual(out.emissiveTextureTransform,{...uv(),offsetV:-.25});
});

function makeBinding(){
 const mat={modelName:'defaultMaterial',identifier:'live',emissiveEnabled:true,isEmissiveTextureIdentifierEnabled:true,
   emissiveTextureName:'feed',diffuseTextureName:'feed',isDiffuseTextureIdentifierEnabled:true,emissiveFactor:0xff44aa22};
 const image={identifier:'feed',modelName:'image_sourced_texture_model'};
 const compiled={modelName:'defaultMaterial',identifier:'live',diffuseTextureIdentifier:'feed',
   shadingParams:{emissiveFactor:mat.emissiveFactor}};
 const texture={identifier:'feed',modelName:'souceImageRegionTexture'};
 return {mat,image,compiled,texture};
}

test('one live face feed can drive both diffuse and emissive, preserving the material color',()=>{
 const {mat,image,compiled,texture}=makeBinding();
 const restore=prepareMakeupSlots(sections([mat],[image]));
 assert.equal(mat.emissiveTextureName,undefined);
 assert.equal(mat.isEmissiveTextureIdentifierEnabled,false);
 assert.equal(mat.emissiveEnabled,true);
 assert.equal(mat.diffuseTextureName,'feed');
 restore(sections([compiled],[texture]));
 assert.equal(compiled.emissiveTextureIdentifier,'feed');
 assert.equal(compiled.diffuseTextureIdentifier,'feed');
 assert.equal(compiled.shadingParams.emissiveFactor,0xff44aa22);
});

test('missing bindings, ambiguous materials and incompatible projected transforms fail visibly',()=>{
 const {mat,image,compiled,texture}=makeBinding();
 assert.throws(()=>prepareMakeupSlots(sections([mat])),/missing block emissive/);
 assert.throws(()=>prepareMakeupSlots(sections([mat,mat],[image])),/ambiguous/);
 const restore=prepareMakeupSlots(sections([mat],[image]));
 assert.throws(()=>restore(sections([compiled])),/emissive binding/);
 assert.throws(()=>restore(sections([{...compiled,emissiveTextureIdentifier:'other'}],[texture])),/emissive binding/);
 const scaled={modelName:'defaultMaterial',identifier:'tiling',normalTextureTransform:transform(2,3)};
 const apply=prepareMakeupSlots(sections([scaled]));
 assert.throws(()=>apply(sections([{...scaled,normalTextureTransform:{...uv(),scaleV:8}}])),/Unexpected compiled/);
});
