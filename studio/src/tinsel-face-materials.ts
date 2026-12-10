import {publicAsset} from './public-asset';
import * as THREE from 'three';
import type {Project,PreviewMaterial} from './core';
import {supportsAuthoredTinsel} from './authored-face';
import {sparkDefaultMultiplyGLSL} from './default-multiply-shader';

const catalogHash='28e9fab31cdc6466312ee42012a0de2527760e8fdcf0a79cf93f73c33d7c0b5b';
const hash=async(bytes:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
interface Entry{file:string;sha256:string;bytes:number;width:number;height:number;source_asset_locator:string;layout:string}
interface Catalog{schema:string;source_document_hashes:Record<string,string>;textures:Record<string,Entry>}
type Properties=Record<string,unknown>;
export interface FaceTextureBinding{role:'MultiplyTexture'|'BaseColorTexture';texture:THREE.DataTexture;mode:number}
function properties(project:Project,id:string){
 const nodes=project.nodes.filter(n=>n.id===id||n.identifier===id);
 if(nodes.length!==1)throw new Error('Face texture or material identifier is missing or ambiguous.');
 return JSON.parse(nodes[0].properties_json) as Properties;
}
function identity(value:unknown){
 const p=value as Properties|undefined;
 return p&&p.offsetU===0&&p.offsetV===0&&p.rotation===0&&p.scaleU===1&&p.scaleV===1;
}

/** Owned original compiled texture pixels. Lighting and native upload orientation
 * remain provisional; multiply math and screen factors have independent evidence.
 */
export class TinselFaceMaterials{
 private entries=new Map<string,{entry:Entry;texture:THREE.DataTexture}>();
 private disposed=false;
 static async load(project:Project):Promise<TinselFaceMaterials>{
  if(!supportsAuthoredTinsel(project))throw new Error('Unsupported face material source generation.');
  const owner=new TinselFaceMaterials();
  try{
   const response=await fetch(publicAsset('/assets/tinsel-textures/catalog.json'));
   if(!response.ok)throw new Error('Preserved Tinsel texture catalog is unavailable.');
   const bytes=await response.arrayBuffer();if(await hash(bytes)!==catalogHash)throw new Error('Tinsel texture catalog fingerprint mismatch.');
   const catalog=JSON.parse(new TextDecoder().decode(bytes)) as Catalog;
   if(catalog.schema!=='spark-revival.tinsel-textures.v1'||!Object.entries(catalog.source_document_hashes).every(([name,digest])=>project.source_documents[name]?.original_sha256===digest))throw new Error('Tinsel texture source identity mismatch.');
   for(const [id,entry] of Object.entries(catalog.textures)){
    if(entry.file!==entry.sha256+'.rgba8'||!/^[a-f0-9]{64}\.rgba8$/.test(entry.file)||entry.layout!=='rgba8-top-down-straight-encoded'||entry.width<1||entry.height<1||entry.width>4096||entry.height>4096||entry.bytes!==entry.width*entry.height*4)throw new Error('Invalid Tinsel texture entry.');
    const response=await fetch(publicAsset('/assets/tinsel-textures/'+entry.file));if(!response.ok)throw new Error('Preserved Tinsel texture pixels are unavailable.');
    const pixels=await response.arrayBuffer();if(pixels.byteLength!==entry.bytes||await hash(pixels)!==entry.sha256)throw new Error('Tinsel texture pixel fingerprint mismatch.');
    const texture=new THREE.DataTexture(new Uint8Array(pixels),entry.width,entry.height,THREE.RGBAFormat,THREE.UnsignedByteType);
    texture.colorSpace=THREE.NoColorSpace;texture.premultiplyAlpha=false;texture.flipY=false;
    texture.unpackAlignment=1;texture.wrapS=texture.wrapT=THREE.ClampToEdgeWrapping;
    texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;texture.needsUpdate=true;
    owner.entries.set(id,{entry,texture});
   }
   return owner;
  }catch(error){owner.dispose();throw error;}
 }
 prepare(project:Project,source:PreviewMaterial):FaceTextureBinding|null{
  if(this.disposed)throw new Error('Tinsel textures are disposed.');
  const p=properties(project,source.source_node_id);
  const roles=Object.keys(p).filter(k=>/^is.+TextureIdentifierEnabled$/.test(k)&&p[k]===true)
   .map(k=>k.slice(2,-'IdentifierEnabled'.length)).filter(k=>p[k[0].toLowerCase()+k.slice(1)+'Name']);
  if(!roles.length)return null;
  if(roles.length!==1||!['MultiplyTexture','BaseColorTexture'].includes(roles[0]))throw new Error('Unsupported Tinsel face texture combination.');
  const role=roles[0] as FaceTextureBinding['role'],key=role[0].toLowerCase()+role.slice(1),id=p[key+'Name'];
  if(typeof id!=='string'||!identity(p[key+'Transform']))throw new Error('This face texture transform is not yet supported.');
  const stored=this.entries.get(id),texture=properties(project,id);
  if(!stored||texture.assetLocator!==stored.entry.source_asset_locator)throw new Error('No preserved pixels match this face texture.');
  if(texture.colorEncoding!==0||texture.alphaPremultiplicationMode!==2||texture.coordMapping!==0||texture.filter!==1||texture.uWrapMode!==0||texture.vWrapMode!==0)throw new Error('This face texture sampling configuration is not yet supported.');
  let mode=0;
  if(role==='MultiplyTexture'){
   if(p.modelName!=='defaultMaterial'||p.multiplyMode!==2||typeof p.invertMultiply!=='boolean')throw new Error('Only the preserved alpha-only source multiply mode is verified.');
   mode=p.multiplyMode as number;if(p.invertMultiply)mode=3;
  }else if(p.modelName!=='metallicRoughnessPbrMaterial')throw new Error('Unsupported base-color texture material.');
  return {role,texture:stored.texture,mode};
 }
 apply(project:Project,source:PreviewMaterial,material:THREE.Material,binding:FaceTextureBinding|null){
  const p=properties(project,source.source_node_id);
  if(material instanceof THREE.MeshPhongMaterial){
   // Original compiled Tinsel shadingParams confirm these saved enable flags.
   material.specular.setHex(p.isSpecularTextureIdentifierEnabled===true?0xffffff:0x000000,THREE.LinearSRGBColorSpace);
  }
  if(!binding)return;
  if(binding.role==='BaseColorTexture'){
   if(!(material instanceof THREE.MeshStandardMaterial))throw new Error('Base-color texture requires a PBR material.');
   material.map=binding.texture;
  }else{
   if(!(material instanceof THREE.MeshPhongMaterial||material instanceof THREE.MeshBasicMaterial))throw new Error('Multiply texture requires a default material.');
   material.map=binding.texture;
   material.onBeforeCompile=shader=>{
    if(!shader.fragmentShader.includes('#include <map_fragment>'))throw new Error('Unsupported host multiply shader.');
    shader.uniforms.sparkMultiplyMode={value:binding.mode};
    shader.fragmentShader='uniform int sparkMultiplyMode;\n'+sparkDefaultMultiplyGLSL+'\n'+shader.fragmentShader.replace('#include <map_fragment>',
     'diffuseColor=sparkDefaultMultiply(diffuseColor,texture2D(map,vMapUv),sparkMultiplyMode);');
   };
   material.customProgramCacheKey=()=> 'spark-default-multiply-v1';
  }
  material.userData.sparkFaceTexture={role:binding.role,mode:binding.mode,orientation:'top-down rows at v=0; native upload not verified'};
  material.needsUpdate=true;
 }
 dispose(){if(this.disposed)return;for(const {texture} of this.entries.values())texture.dispose();this.entries.clear();this.disposed=true;}
}
