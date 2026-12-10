import {publicAsset} from './public-asset';
import * as THREE from 'three';
import type {Project} from './core';
import {supportsAuthoredTinsel} from './authored-face';
import {FaceWarpPreview,type FaceWarpProducerFrame} from './face-warp-preview';

const catalogHash='be48594e991fa1dd9a22c29025133f2790b94b8ed93d3a5ccc1235d44167feb2';
const maskHash='df8596243e8d1b8af6bbc36bf56ba4f32b4a551bfd989493972ef66a9881a40c';
const faceWarpMaterialId='blend_shape_to_warp_map_material_model: 156-b3ca4145-df28-4511-9077-31419e3fde63';
const faceWarpTextureId='texture: 157-b3ca4145-df28-4511-9077-31419e3fde63';
const hash=async(bytes:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');

interface Catalog{
 schema:string;
 source_document_hashes:Record<string,string>;
 mask:{file:string;sha256:string;width:number;height:number;bytes:number;layout:string;authored_texture_name:string};
 face_warp_material:{name:string;model:string;identifier:string;diffuse_texture_identifier:string};
}

export interface TinselWarpProducerGeometry{
 name:string;
 geometry:THREE.BufferGeometry;
}

function manifestFlags(project:Project){
 const docs=Object.values(project.source_documents);
 if(docs.length!==1)throw new Error('Expected one Tinsel source document for warp flags.');
 const root=JSON.parse(docs[0].original_json) as {children?:unknown[]};
 const children=Array.isArray(root.children)?root.children:[];
 const manifests=children.filter((n):n is Record<string,unknown>=>!!n&&typeof n==='object'&&(n as {modelName?:string}).modelName==='manifest');
 if(manifests.length!==1)throw new Error('Expected one authored Tinsel manifest.');
 return manifests[0];
}

function requireFaceWarpMaterial(project:Project){
 const materials=project.nodes.filter(n=>n.identifier===faceWarpMaterialId||n.name==='faceWarpMaterial0');
 if(materials.length!==1)throw new Error('Authored faceWarpMaterial0 is missing or ambiguous.');
 const p=JSON.parse(materials[0].properties_json) as Record<string,unknown>;
 if(p.modelName!=='blend_shape_to_warp_map_material_model')throw new Error('Unexpected face warp material model.');
 if(p.isDiffuseTextureIdentifierEnabled!==true||p.diffuseTextureName!==faceWarpTextureId)
  throw new Error('faceWarpMaterial0 is not bound to the preserved FaceWarpAlphaMap.');
 const textures=project.nodes.filter(n=>n.identifier===faceWarpTextureId||n.name==='FaceWarpAlphaMap');
 if(textures.length!==1)throw new Error('Authored FaceWarpAlphaMap texture node is missing or ambiguous.');
}

/** Authored/native warp-collection pass: preprocessor +0x394 selector 2
 * (preProcessorWarpBackfill). Model renderPass@0xe0 syncs to render-component+8
 * (0x14134f130); filter 0x142630cb0 admits matching surfaces. Evidence:
 * tinsel-warp-pass-membership-2026-10-30. Not a skin underlay.
 */
export const TINSEL_WARP_COLLECTION_PASS=2;
export const TINSEL_WARP_COLLECTION_PASS_NAME='preProcessorWarpBackfill';

export function tinselWarpPassOrdinal(properties:Record<string,unknown>):number|null{
  const value=properties.renderPass;
  if(typeof value==='number'&&Number.isInteger(value))return value;
  if(value===TINSEL_WARP_COLLECTION_PASS_NAME)return TINSEL_WARP_COLLECTION_PASS;
  return null;
}

export function isTinselWarpCollectionMember(properties:Record<string,unknown>):boolean{
  return tinselWarpPassOrdinal(properties)===TINSEL_WARP_COLLECTION_PASS;
}

/** Local evidenced WarpPreProcessor adapter: verified BlendShapeToWarpMap + ImageWarp
 * GLSL and the pinned compiled FaceWarpAlphaMap. Composes every pass-2
 * (preProcessorWarpBackfill) member into one displacement map (native render-list
 * multi-shape submit). Attachment format and skin restoration remain open.
 * This is not a camera-skin underlay and must not be relabeled as original routing.
 */
export class TinselFaceWarp{
 readonly memberNames:readonly string[];
 readonly producerCount:number;
 /** @deprecated Prefer memberNames; retained for older fidelity probes. */
 readonly producerName:string;
 private preview:FaceWarpPreview;
 private mask:THREE.DataTexture;
 private disposed=false;
 private constructor(preview:FaceWarpPreview,mask:THREE.DataTexture,memberNames:readonly string[]){
  this.preview=preview;this.mask=mask;this.memberNames=memberNames;
  this.producerCount=memberNames.length;
  this.producerName=memberNames.includes('faceMesh0')?'faceMesh0':memberNames[0];
 }
 static async load(project:Project,producers:readonly TinselWarpProducerGeometry[]):Promise<TinselFaceWarp>{
  if(!supportsAuthoredTinsel(project))throw new Error('Tinsel face warp requires the verified authored Tinsel project.');
  if(!producers.length)throw new Error('Tinsel face warp requires at least one pass-2 producer.');
  const names=producers.map(p=>p.name);
  if(new Set(names).size!==names.length)throw new Error('Duplicate warp producer names.');
  requireFaceWarpMaterial(project);
  const flags=manifestFlags(project);
  if(flags.effectUsesWarpPreProcessor!==true)throw new Error('Tinsel manifest does not enable WarpPreProcessor.');
  if(flags.effectUsesWarpPostProcessor!==false)throw new Error('Unexpected WarpPostProcessor enablement.');
  const response=await fetch(publicAsset('/assets/tinsel-warp-mask/catalog.json'));
  if(!response.ok)throw new Error('Preserved Tinsel warp-mask catalog is unavailable.');
  const catalogBytes=await response.arrayBuffer();
  if(await hash(catalogBytes)!==catalogHash)throw new Error('Tinsel warp-mask catalog fingerprint mismatch.');
  const catalog=JSON.parse(new TextDecoder().decode(catalogBytes)) as Catalog;
  if(catalog.schema!=='spark-revival.tinsel-warp-mask.v1')throw new Error('Unexpected Tinsel warp-mask catalog schema.');
  if(!Object.entries(catalog.source_document_hashes).every(([name,digest])=>project.source_documents[name]?.original_sha256===digest))
   throw new Error('Tinsel warp-mask source identity mismatch.');
  const maskMeta=catalog.mask;
  if(maskMeta.file!=='mask.rgba8'||maskMeta.sha256!==maskHash||maskMeta.width!==64||maskMeta.height!==64||
    maskMeta.bytes!==64*64*4||maskMeta.layout!=='rgba8-top-down-straight-decoded-etc1'||
    maskMeta.authored_texture_name!=='FaceWarpAlphaMap'||
    catalog.face_warp_material.identifier!==faceWarpMaterialId||
    catalog.face_warp_material.diffuse_texture_identifier!==faceWarpTextureId)
   throw new Error('Invalid Tinsel warp-mask catalog entry.');
  const maskResponse=await fetch(publicAsset('/assets/tinsel-warp-mask/'+maskMeta.file));
  if(!maskResponse.ok)throw new Error('Preserved Tinsel FaceWarpAlphaMap pixels are unavailable.');
  const pixels=await maskResponse.arrayBuffer();
  if(pixels.byteLength!==maskMeta.bytes||await hash(pixels)!==maskHash)throw new Error('Tinsel FaceWarpAlphaMap pixel fingerprint mismatch.');
  for(const producer of producers){
   if(!producer.geometry.getAttribute('uv'))throw new Error('Warp producer '+producer.name+' lacks UVs for FaceWarpAlphaMap.');
  }
  const mask=new THREE.DataTexture(new Uint8Array(pixels),maskMeta.width,maskMeta.height,THREE.RGBAFormat,THREE.UnsignedByteType);
  mask.colorSpace=THREE.NoColorSpace;mask.premultiplyAlpha=false;mask.flipY=false;mask.unpackAlignment=1;
  mask.wrapS=mask.wrapT=THREE.ClampToEdgeWrapping;mask.minFilter=mask.magFilter=THREE.LinearFilter;
  mask.generateMipmaps=false;mask.needsUpdate=true;
  try{
   const preview=new FaceWarpPreview(producers.map(p=>p.geometry),mask);
   return new TinselFaceWarp(preview,mask,Object.freeze([...names]));
  }catch(error){mask.dispose();throw error;}
 }
 render(renderer:THREE.WebGLRenderer,frames:readonly FaceWarpProducerFrame[],image:THREE.Texture,
  width:number,height:number):THREE.Texture{
  if(this.disposed)throw new Error('Tinsel face warp is disposed');
  if(frames.length!==this.producerCount)throw new Error('Tinsel face warp frame count mismatch.');
  return this.preview.render(renderer,frames,image,width,height);
 }
 dispose(){
  if(this.disposed)return;this.disposed=true;this.preview.dispose();this.mask.dispose();
 }
}
