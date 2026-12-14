import * as THREE from 'three';
import type {CompatibilityCore,Project} from './core';
import {assetBytes} from './compiled-values';
import {hologramVersion} from './authored-face';

export type CompiledWarpVersion=68|73|74|133|135|171;

export function compiledWarpVersion(project:Project,core:CompatibilityCore):CompiledWarpVersion|undefined{
 const archived=hologramVersion(project);
 if(archived)return archived;
 const doc=project.preview.compiled_document,graph=doc&&project.compiled_scenes?.[doc];
 if(!doc||!graph||graph.format_version!==30||!project.package||project.package.root_document!==doc)return;
 const scene=project.source_documents[doc];
 if(!scene||JSON.parse(scene.original_json).useWarpPreProcessor!==true)return;
 const manifest=core.packageAssets(project.package,['manifest.json'])['manifest.json'];
 if(!manifest)return;
 const fields=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(assetBytes(manifest.data_hex)));
 const usesFaceWarp=Array.isArray(fields.capabilities)&&fields.capabilities.some(
   (c:{name?:string,config?:{usesFaceWarp?:boolean}}|null)=>c?.name==='faceWarp'&&c.config?.usesFaceWarp===true);
 if(!usesFaceWarp)return;
 if(fields.requiredSdkVersion==='68.0')return 68;
 if(fields.requiredSdkVersion==='74.0')return 74;
 if(fields.requiredSdkVersion==='133.0')return 133;
 if(fields.requiredSdkVersion==='135.0')return 135;
 if(fields.requiredSdkVersion==='171.0')return 171;
 if(fields.requiredSdkVersion==='73.0'&&manifest.sha256==='fc719f699927be88c5fe2b7d4649d9fa671b57e8bf2d71cfcb4360b68f7a7214')return 73;
}

/** Each pass reads its own archived texture identifier and validates the original mask and transform. */
export async function loadCompiledFaceWarpMask(project:Project,core:CompatibilityCore,materialPointer:string,version:CompiledWarpVersion):Promise<THREE.DataTexture>{
 const document=project.preview.compiled_document;
 if(!document||!project.package)throw Error('Compiled face warp package unavailable');
 const node=project.nodes.find(n=>n.id===document+'#'+materialPointer);
 if(!node)throw Error('Compiled face warp material missing');
 const fields=JSON.parse(node.properties_json);
 if(fields.modelName!=='blendShapeToWarpMapMaterial')throw Error('Unsupported face warp material model');
 const id=version===171||version===133?fields.diffuseTextureIdentifier:fields.diffuseTextureName;
 if(typeof id!=='string'||!id)throw Error('Missing face warp mask binding');
 const transform=fields.diffuseTextureTransform;
 if(transform&&Object.entries(transform).some(([key,value])=>key!=='modelName'&&value!==({scaleU:1,scaleV:1,offsetU:0,offsetV:0,rotation:0} as Record<string,unknown>)[key]))
  throw Error('Unsupported face warp mask transform');
 const matches=project.compiled_scenes![document].textures.filter(t=>t.identifier===id&&t.model==='texture');
 const file=matches.length===1?matches[0].file_name:undefined;
 if(!file)throw Error('Compiled face warp mask file missing');
 const asset=core.packageAssets(project.package,[file])[file];
 const expected=version===73?'1c398626246c614219fb51113e5e006312671de0c89eb3baed6f1ad3a7523bb9':'6253db4227f1f324c2520cd930d10c2c9479879d565eccf3cf04f9b2566be06d';
 const legacy=[68,74,133,135].includes(version);
 if(!asset||(!legacy&&asset.sha256!==expected))throw Error('Compiled face warp mask identity mismatch');
 let pixels:Uint8Array,width:number,height:number;
 if(legacy){
  const record=project.nodes.find(n=>n.id===document+'#'+matches[0].pointer);
  const sampler=record&&JSON.parse(record.properties_json);
  // v133 omits default sampler fields in both the ETC1 and mobile records.
  const setting=(value:unknown,expected:string)=>value===expected||version===133&&value===undefined;
  if(!sampler||!setting(sampler.colorEncoding,'linear')||!setting(sampler.filter,'bilinear')||
    !setting(sampler.sWrapMode,'clamp')||!setting(sampler.tWrapMode,'clamp')||sampler.coordMapping&&sampler.coordMapping!=='none'||
    sampler.hasOfflineMipmaps||sampler.originalWidth!==128||sampler.originalHeight!==128)
   throw Error('Unsupported SDK '+version+' face warp mask sampler');
  const bytes=assetBytes(asset.data_hex);
  if(/\.png$/i.test(file)){
   const decoded=core.png(bytes);
   if(decoded.source_sha256!==asset.sha256)throw Error('Compiled face warp mask identity mismatch');
   pixels=Uint8Array.from(decoded.rgba);width=decoded.width;height=decoded.height;
  }else if(/\.ktx$/i.test(file)){
   const decoded=core.ktx(bytes);
   pixels=decoded.rgba;width=decoded.width;height=decoded.height;
  }else throw Error('Unsupported SDK '+version+' face warp mask format');
  if(width<1||height<1||width>128||height>128)throw Error('Unexpected SDK '+version+' face warp mask dimensions');
 }else if(version===73){
  const decoded=core.ktx(assetBytes(asset.data_hex));
  pixels=decoded.rgba;width=decoded.width;height=decoded.height;
  if(width!==64||height!==64)throw Error('Unexpected face warp mask dimensions');
 }else{
  const bitmap=await createImageBitmap(new Blob([new Uint8Array(assetBytes(asset.data_hex))],{type:'image/jpeg'}),
   {imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'});
  try{
   width=bitmap.width;height=bitmap.height;
   // originalWidth/Height are 128, but the compiled JPEG is 32 x 32.
   if(width!==32||height!==32)throw Error('Unexpected current face warp mask dimensions');
   const canvas=new OffscreenCanvas(width,height),context=canvas.getContext('2d');
   if(!context)throw Error('Face warp mask decoder unavailable');
   context.drawImage(bitmap,0,0);
   pixels=new Uint8Array(context.getImageData(0,0,width,height).data);
  }finally{bitmap.close();}
 }
 const mask=new THREE.DataTexture(pixels,width,height);
 mask.minFilter=mask.magFilter=THREE.LinearFilter;mask.generateMipmaps=false;mask.flipY=false;
 mask.colorSpace=THREE.NoColorSpace;mask.needsUpdate=true;
 mask.userData.sparkCompiledWarpMask={version,id,file,sha256:asset.sha256,width,height};
 return mask;
}
