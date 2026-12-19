import * as THREE from 'three';
import {applyImageSampler} from './file-texture-sampler';
import type {CompatibilityCore,PackageAsset,Project} from './core';
import {assetBytes} from './compiled-values';
import {premultiplyRgba8} from './compiled-image-textures';
import {publicAsset} from './public-asset';
import {patchMaskedBaseColors} from './patch-masked-base-color';

/** Read all enabled native material texture slots from the preserved source
 * record. This includes live camera, segmentation, sequence, and render-pass
 * resources that cannot be resolved as ordinary packaged image files. */
export function nativeMaterialTextureBindings(project:Project,sourceNodeId:string):Record<string,string>{
  const node=project.nodes.find(candidate=>candidate.id===sourceNodeId);
  if(!node)return {};
  let fields:Record<string,unknown>;
  try{fields=JSON.parse(node.properties_json) as Record<string,unknown>;}catch{return {};}
  const result:Record<string,string>={};
  for(const [key,value] of Object.entries(fields)){
    const prefix=key.endsWith('TextureName')?key.slice(0,-'TextureName'.length):'';
    const enabled=prefix?'is'+prefix[0].toUpperCase()+prefix.slice(1)+'TextureIdentifierEnabled':'';
    if(!prefix||fields[enabled]!==true||typeof value!=='string'||!value)continue;
    result[key]=value;
  }
  return result;
}

function packedArgb(value:unknown):number[]|undefined{
  const packed=typeof value==='number'?value:typeof value==='string'&&/^0x[0-9a-f]{8}$/i.test(value)?Number.parseInt(value.slice(2),16):NaN;
  if(!Number.isSafeInteger(packed)||packed<0||packed>0xffffffff)return undefined;
  return [((packed>>>16)&255)/255,((packed>>>8)&255)/255,(packed&255)/255,((packed>>>24)&255)/255];
}

/** Resolve v181's constant colorTexture specular input for ordinary source
 * materials. Source defaultMaterial omits specularFactor; its compiled v181
 * default is packed 0x00ffffff, so the constant sample is the tint. */
export function nativeSpecularColorTexture(project:Project,sourceNodeId:string):number[]|undefined{
  const material=project.nodes.find(candidate=>candidate.id===sourceNodeId);
  if(!material)return undefined;
  let fields:Record<string,unknown>;
  try{fields=JSON.parse(material.properties_json) as Record<string,unknown>;}catch{return undefined;}
  if(fields.isSpecularTextureIdentifierEnabled!==true||typeof fields.specularTextureName!=='string')return undefined;
  const texture=project.nodes.find(candidate=>candidate.identifier===fields.specularTextureName&&
    candidate.document===material.document&&candidate.model==='colorTexture');
  if(!texture)return undefined;
  if(fields.specularTextureTransform!==undefined){
    if(!fields.specularTextureTransform||typeof fields.specularTextureTransform!=='object'||Array.isArray(fields.specularTextureTransform))return undefined;
    const transform=fields.specularTextureTransform as Record<string,unknown>;
    if((transform.offsetU??0)!==0||(transform.offsetV??0)!==0||(transform.rotation??0)!==0||
      (transform.scaleU??1)!==1||(transform.scaleV??1)!==1)return undefined;
  }
  let textureFields:Record<string,unknown>;
  try{textureFields=JSON.parse(texture.properties_json) as Record<string,unknown>;}catch{return undefined;}
  const sample=packedArgb(textureFields.color);
  // The v181 compiled-material defaults record specifies 0x00ffffff when a
  // defaultMaterial has no authored specular factor.
  const factor=packedArgb(fields.specularFactor)??[1,1,1,0];
  if(!sample)return undefined;
  return factor.map((channel,index)=>channel*sample[index]);
}

/** Original drawings packed beside the project, checked before use. */
const shippedDrawings:Record<string,string>={
  'textures/sick.png':'5c6ea1d8e3dbbafb40e23755fe9a66958fa5eab17954c648ebf9ceebdbb1a45b',
  'textures/eyes.png':'9e5071f93b2efa5f6f21ecad9b996faa1d45147108974dbf460f6577d64af4de',
};

/** Separate sampled slots must not alias the material's diffuse binding. */
export const sourceEmissiveSlot=(materialId:string)=>'emissive:'+materialId;
export const sourceAlphaSlot=(textureId:string)=>'premultiplied-diffuse:'+textureId;
export const sourceMultiplyAlphaSlot=(materialId:string)=>'multiply-alpha:'+materialId;

/** Map a native alpha-only multiply sample into Three.js alphaMap's green
 * channel. The source alpha remains linear data; only the saved invert flag is
 * applied. This helper keeps the channel conversion testable on archive bytes.
 */
export function sourceMultiplyAlphaPixels(sourceRgba:Uint8Array,invert:boolean):Uint8Array{
  if(!sourceRgba.length||sourceRgba.length%4)throw new Error('Multiply texture pixels must be non-empty RGBA8 data');
  const result=new Uint8Array(sourceRgba.length);
  for(let pixel=0;pixel<sourceRgba.length/4;pixel++){
    const alpha=sourceRgba[pixel*4+3];
    result[pixel*4]=255;
    result[pixel*4+1]=invert?255-alpha:alpha;
    result[pixel*4+2]=255;
    result[pixel*4+3]=255;
  }
  return result;
}

// Spark writes numeric sampler enums in older projects and names in sidecars.
// Bilinear uses the base level. Older records can omit the offline mip flag.
function baseLevelBilinear(record:Record<string,unknown>){
  return (record.filter===1||record.filter==='bilinear')&&
    (record.hasOfflineMipmaps===undefined||record.hasOfflineMipmaps===false);
}
export function linearClampSampler(record:Record<string,unknown>){
  return baseLevelBilinear(record)&&(record.colorEncoding===0||record.colorEncoding==='linear')&&
    (record.uWrapMode===0||record.uWrapMode==='clamp')&&(record.vWrapMode===0||record.vWrapMode==='clamp')&&
    (record.coordMapping===0||record.coordMapping==='none');
}

/** File images named by source texture records. Camera and segmentation
 * textures stay on their own path. The PNG and JPEG bytes have to be members
 * of the same package. */
export async function loadSourceFileTextures(project:Project,core:CompatibilityCore,issues:string[]=[]):Promise<Map<string,THREE.Texture>>{
  const result=new Map<string,THREE.Texture>();
  if(!project.package||project.preview.compiled_document)return result;
  const records=sourceTextureRecords(project);
  const wanted=new Map<string,string>();
  for(const material of Object.values(project.preview.materials)){
    const id=material.diffuse_texture_id;
    const locator=id&&records.get(id);
    if(locator)wanted.set(id,locator);
  }
  // Saved source materials can refer to either project images or images owned
  // by an imported model. Bind the base map to the material node so that these
  // file images never enter the camera face-extraction path.
  const nodes=new Map(project.nodes.map(node=>[node.identifier,node]));
  const materialNodes=new Map(project.nodes.map(node=>[node.id,node]));
  const recovered=new Map<string,THREE.Texture>();
  for(const {material,color,mask} of patchMaskedBaseColors(project)){
    try{
      const c=JSON.parse(color.properties_json),m=JSON.parse(mask.properties_json);
      if(!linearClampSampler(c)||!linearClampSampler(m)||!(/\.png$/i).test(m.assetLocator))continue;
      const files=await packagedImages(core,project,[...new Set<string>([c.assetLocator,m.assetLocator])]);
      const art=files[c.assetLocator],cutout=files[m.assetLocator];
      if(!art||!cutout)throw Error('A connected project image is missing.');
      const decoded=core.png(assetBytes(cutout.data_hex));
      const texture=await textureFromAsset(color.identifier!,c.assetLocator,art);
      const alpha=new THREE.DataTexture(sourceMultiplyAlphaPixels(Uint8Array.from(decoded.rgba),false),decoded.width,decoded.height);
      alpha.flipY=false;alpha.minFilter=alpha.magFilter=THREE.LinearFilter;alpha.needsUpdate=true;
      texture.colorSpace=THREE.LinearSRGBColorSpace;texture.minFilter=THREE.LinearFilter;texture.generateMipmaps=false;
      result.set(material.id,texture);result.set(sourceMultiplyAlphaSlot(material.id),alpha);
    }catch(error){issues.push(material.name+': '+(error instanceof Error?error.message:String(error)));}
  }
  for(const material of Object.values(project.preview.materials)){
    if(result.has(material.source_node_id))continue;
    const materialNode=materialNodes.get(material.source_node_id);
    if(!materialNode)continue;
    const fields=JSON.parse(materialNode.properties_json);
    const baseColor=material.kind==='pbr'&&fields.isBaseColorTextureIdentifierEnabled;
    if(!baseColor&&!material.diffuse_texture_id?.startsWith('dependent_texture_model:'))continue;
    const id=baseColor?fields.baseColorTextureName:material.diffuse_texture_id;
    const transform=baseColor?fields.baseColorTextureTransform:fields.diffuseTextureTransform;
    if(transform&&((transform.scaleU??1)!==1||(transform.scaleV??1)!==1||transform.offsetU||transform.offsetV||transform.rotation))continue;
    if(!id)continue;
    const node=nodes.get(id);
    if(!node)continue;
    const record=JSON.parse(node.properties_json);
    const path=record.assetLocator;
    if(typeof path!=='string'||!/\.(png|jpe?g)$/i.test(path))continue;
    const locator=node.model==='dependent_texture_model'&&!path.includes('/')?'internal/'+path:path;
    let texture=recovered.get(id);
    if(!texture){
      const asset=(await packagedImages(core,project,[locator]))[locator];
      if(!asset)continue;
      texture=await textureFromAsset(id,locator,asset);
      if(record.colorEncoding===0||record.colorEncoding==='linear')texture.colorSpace=THREE.LinearSRGBColorSpace;
      applyImageSampler(texture,record.filter,record.uWrapMode,record.vWrapMode);
      recovered.set(id,texture);
    }
    result.set(material.source_node_id,texture);
  }
  // Source default/imported materials may use a different emission drawing.
  // This supplies the existing host shader with that saved image; native lit
  // material defaults and whole-renderer parity are separate open work.
  const seen=new Set<string>();
  for(const material of Object.values(project.preview.materials)){
    if(seen.has(material.source_node_id))continue;
    seen.add(material.source_node_id);
    const node=materialNodes.get(material.source_node_id);
    if(!node||!['defaultMaterial','dependent_material_model'].includes(node.model))continue;
    const fields=JSON.parse(node.properties_json);
    if(fields.lightingEnabled!==true||fields.emissiveEnabled!==true||fields.isEmissiveTextureIdentifierEnabled!==true)continue;
    try{
      const id=fields.emissiveTextureName,textureNode=nodes.get(id);
      // The face render target supplies both channels for this authored binding.
      if(textureNode?.model==='image_sourced_texture_model'&&id===material.diffuse_texture_id&&
         fields.isDiffuseTextureIdentifierEnabled===true&&fields.diffuseTextureName===id)continue;
      if(typeof id!=='string'||!textureNode||!['texture','dependent_texture_model'].includes(textureNode.model))
        throw new Error('Emissive input is not a packaged file texture');
      const transform=fields.emissiveTextureTransform;
      if(transform&&((transform.scaleU??1)!==1||(transform.scaleV??1)!==1||transform.offsetU||transform.offsetV||transform.rotation))
        throw new Error('Emissive UV transform is not implemented');
      const record=JSON.parse(textureNode.properties_json),path=record.assetLocator;
      if(typeof path!=='string'||!/\.(png|jpe?g)$/i.test(path))throw new Error('Emissive file locator is unsupported');
      if(!linearClampSampler(record))
        throw new Error('Emissive sampler configuration is not implemented');
      const locator=textureNode.model==='dependent_texture_model'&&!path.includes('/')?'internal/'+path:path;
      let texture=recovered.get(id);
      if(!texture){
        const asset=(await packagedImages(core,project,[locator]))[locator];
        if(!asset)throw new Error('Missing packaged emissive image: '+locator);
        texture=await textureFromAsset(id,locator,asset);
        texture.colorSpace=THREE.LinearSRGBColorSpace;texture.minFilter=THREE.LinearFilter;texture.generateMipmaps=false;
        recovered.set(id,texture);
      }
      result.set(sourceEmissiveSlot(material.source_node_id),texture);
    }catch(error){issues.push(material.name+': '+(error instanceof Error?error.message:String(error)));}
  }
  // defaultMaterial's alpha-only multiply slot reads the source image alpha
  // channel. Three.js alphaMap reads green, so store that channel in green
  // without color conversion or premultiplication. The source blend mode,
  // depth state, and alpha test remain owned by the saved material.
  const multiplySeen=new Set<string>();
  for(const material of Object.values(project.preview.materials)){
    if(multiplySeen.has(material.source_node_id))continue;
    multiplySeen.add(material.source_node_id);
    const owner=materialNodes.get(material.source_node_id);
    if(!owner||!['defaultMaterial','dependent_material_model'].includes(owner.model))continue;
    let fields:Record<string,unknown>;
    try{fields=JSON.parse(owner.properties_json) as Record<string,unknown>;}catch{continue;}
    if(fields.isMultiplyTextureIdentifierEnabled!==true)continue;
    const id=fields.multiplyTextureName;
    if(typeof id!=='string')continue;
    const textureNode=project.nodes.find(node=>node.identifier===id&&node.document===owner.document);
    if(!textureNode||!['texture','dependent_texture_model'].includes(textureNode.model))continue;
    try{
      if(material.kind==='pbr')throw new Error('Default-material alpha multiply is not valid for this PBR preview material');
      if(fields.multiplyMode!==2||typeof fields.invertMultiply!=='boolean')
        throw new Error('Only v181 alpha-only multiply mode is implemented for packaged source images');
      const transform=fields.multiplyTextureTransform;
      if(transform!==undefined){
        if(!transform||typeof transform!=='object'||Array.isArray(transform))throw new Error('Multiply texture transform has an unsupported shape');
        const uv=transform as Record<string,unknown>;
        if((uv.offsetU??0)!==0||(uv.offsetV??0)!==0||(uv.rotation??0)!==0||
          (uv.scaleU??1)!==1||(uv.scaleV??1)!==1)throw new Error('Non-identity multiply texture UV transform is not implemented');
      }
      const record=JSON.parse(textureNode.properties_json) as Record<string,unknown>;
      const path=record.assetLocator;
      if(typeof path!=='string'||! /\.(?:png|jpe?g)$/i.test(path))throw new Error('Multiply image has no supported packaged image locator');
      if((record.uWrapMode!==0&&record.uWrapMode!=='clamp')||(record.vWrapMode!==0&&record.vWrapMode!=='clamp'))
        throw new Error('Multiply image wrap mode is outside the verified clamp profile');
      if(record.coordMapping!==undefined&&record.coordMapping!==0&&record.coordMapping!=='none')
        throw new Error('Multiply image coordinate mapping is unsupported');
      if(record.hasOfflineMipmaps===true)throw new Error('Offline multiply-image mipmaps are not present in the source image asset');
      const filter=record.filter;
      if(filter!==1&&filter!=='bilinear'&&filter!==3&&filter!=='trilinear')
        throw new Error('Multiply image filter is outside the verified bilinear/trilinear profile');
      const locator=textureNode.model==='dependent_texture_model'&&!path.includes('/')?'internal/'+path:path;
      const asset=(await packagedImages(core,project,[locator]))[locator];
      if(!asset)throw new Error('Missing packaged multiply image: '+locator);
      let sourceTexture=recovered.get(id);
      if(!sourceTexture){
        sourceTexture=await textureFromAsset(id,locator,asset);
        if(record.colorEncoding===0||record.colorEncoding==='linear')sourceTexture.colorSpace=THREE.LinearSRGBColorSpace;
        if(filter===1||filter==='bilinear'){
          sourceTexture.minFilter=THREE.LinearFilter;sourceTexture.generateMipmaps=false;
        }
        recovered.set(id,sourceTexture);
      }
      result.set(id,sourceTexture);
      const decoded=path.toLowerCase().endsWith('.png')?core.png(assetBytes(asset.data_hex)):undefined;
      let width=1,height=1,sourceRgba:Uint8Array;
      if(decoded){
        if(decoded.source_sha256!==asset.sha256)throw new Error('PNG bytes differ from the saved multiply image asset');
        width=decoded.width;height=decoded.height;
        sourceRgba=Uint8Array.from(decoded.rgba);
      }else{
        // JPEG has no alpha channel. Its native multiply alpha is therefore
        // constant one, or constant zero when the saved invert flag is set.
        sourceRgba=new Uint8Array([255,255,255,255]);
      }
      const rgba=sourceMultiplyAlphaPixels(sourceRgba,fields.invertMultiply);
      const alpha=new THREE.DataTexture(rgba,width,height,THREE.RGBAFormat,THREE.UnsignedByteType);
      alpha.colorSpace=THREE.NoColorSpace;alpha.flipY=false;alpha.unpackAlignment=1;
      alpha.wrapS=alpha.wrapT=THREE.ClampToEdgeWrapping;
      alpha.magFilter=THREE.LinearFilter;
      alpha.minFilter=filter===3||filter==='trilinear'?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;
      alpha.generateMipmaps=filter===3||filter==='trilinear';alpha.needsUpdate=true;
      alpha.userData.sparkMultiplyAlpha={sourceTexture:id,locator,mode:fields.invertMultiply?3:2,sourceChannel:'alpha',sampleChannel:'green'};
      result.set(sourceMultiplyAlphaSlot(material.source_node_id),alpha);
    }catch(error){issues.push(material.name+': '+(error instanceof Error?error.message:String(error)));}
  }
  if(!wanted.size)return result;
  const unlit=new Set(Object.values(project.preview.materials).filter(m=>m.kind==='unlit').map(m=>m.diffuse_texture_id));
  const assets=await packagedImages(core,project,[...wanted.values()]);
  for(const [id,locator] of wanted){
    const asset=assets[locator]??await shippedDrawing(locator);
    if(!asset)throw new Error('Missing packaged image: '+locator);
    const texture=await textureFromAsset(id,locator,asset);
    const node=nodes.get(id);
    if(node){
      const sampler=JSON.parse(node.properties_json);
      if(sampler.colorEncoding===0||sampler.colorEncoding==='linear')texture.colorSpace=THREE.LinearSRGBColorSpace;
      const hasSampler=applyImageSampler(texture,sampler.filter,sampler.uWrapMode,sampler.vWrapMode);
      if(unlit.has(id)&&/\.png$/i.test(locator)&&hasSampler&&[0,'linear'].includes(sampler.colorEncoding)&&
          [0,'none'].includes(sampler.coordMapping)&&!sampler.hasOfflineMipmaps&&
          (sampler.alphaPremultiplicationMode===2||sampler.alphaPremultiplicationMode==='should_premultiply')){
        const decoded=core.png(assetBytes(asset.data_hex));
        if(decoded.source_sha256!==asset.sha256)throw Error('PNG bytes differ from the saved asset.');
        const rgba=Uint8Array.from(decoded.rgba);
        let translucent=false;
        for(let a=3;a<rgba.length&&!translucent;a+=4)translucent=rgba[a]!==255;
        if(translucent){
          premultiplyRgba8(rgba);
          const map=new THREE.DataTexture(rgba,decoded.width,decoded.height,THREE.RGBAFormat);
          applyImageSampler(map,sampler.filter,sampler.uWrapMode,sampler.vWrapMode);
          map.flipY=false;
          map.unpackAlignment=1;map.colorSpace=THREE.NoColorSpace;map.needsUpdate=true;
          map.userData.sparkDiffuseMode=core.textureColor({studio_version:181,encoding:0,premultiplied:1}).mode;
          result.set(sourceAlphaSlot(id),map);
        }
      }
    }
    result.set(id,texture);
  }
  return result;
}

export async function loadSourceFileNormalMaps(
  project:Project,
  core:CompatibilityCore,
  issues:string[]=[],
):Promise<Map<string,{texture:THREE.Texture;scale:number}>>{
  const result=new Map<string,{texture:THREE.Texture;scale:number}>();
  if(!project.package||project.preview.compiled_document)return result;
  const nodes=new Map(project.nodes.filter(node=>typeof node.identifier==='string').map(node=>[node.identifier!,node]));
  const materialNodes=new Map(project.nodes.map(node=>[node.id,node]));
  const recovered=new Map<string,THREE.Texture>();
  for(const material of Object.values(project.preview.materials)){
    if(material.kind!=='pbr')continue;
    const materialNode=materialNodes.get(material.source_node_id);
    if(!materialNode)continue;
    try{
      const fields=JSON.parse(materialNode.properties_json) as Record<string,unknown>;
      if(fields.isNormalTextureIdentifierEnabled!==true)continue;
      const id=fields.normalTextureName;
      if(typeof id!=='string')throw new Error('Enabled PBR normal input has no texture identifier');
      const textureNode=nodes.get(id);
      if(!textureNode||!['texture','dependent_texture_model'].includes(textureNode.model))
        throw new Error('PBR normal input does not resolve to a source file texture');
      const record=JSON.parse(textureNode.properties_json) as Record<string,unknown>;
      const path=record.assetLocator;
      if(typeof path!=='string'||!/\.(png|jpe?g)$/i.test(path))
        throw new Error('PBR normal texture has no supported packaged image locator');
      const rawScale=fields.normalTextureScale;
      if(typeof rawScale!=='number'||!Number.isFinite(rawScale)||!Number.isFinite(Math.fround(rawScale)))
        throw new Error('PBR normal texture scale is not a finite saved number');
      const transform=fields.normalTextureTransform;
      if(transform!==undefined){
        if(!transform||typeof transform!=='object'||Array.isArray(transform))
          throw new Error('PBR normal texture transform has an unsupported shape');
        const t=transform as Record<string,unknown>;
        if((t.scaleU??1)!==1||(t.scaleV??1)!==1||(t.offsetU??0)!==0||(t.offsetV??0)!==0||(t.rotation??0)!==0)
          throw new Error('Non-identity PBR normal texture transform is not implemented');
      }
      if(!linearClampSampler(record))
        throw new Error('PBR normal texture sampler is outside the recovered profile');
      const locator=textureNode.model==='dependent_texture_model'&&!path.includes('/')?'internal/'+path:path;
      let texture=recovered.get(id);
      if(!texture){
        const asset=(await packagedImages(core,project,[locator]))[locator];
        if(!asset)throw new Error('Missing packaged normal image: '+locator);
        texture=await textureFromAsset(id,locator,asset);
        texture.colorSpace=THREE.NoColorSpace;
        texture.minFilter=THREE.LinearFilter;
        texture.generateMipmaps=false;
        recovered.set(id,texture);
      }
      result.set(material.source_node_id,{texture,scale:rawScale});
    }catch(error){
      issues.push(material.name+': '+(error instanceof Error?error.message:String(error)));
    }
  }
  return result;
}

/** Compiled exports sometimes name a PNG that was not packed. The source
 * texture record still names the file that is in the package. Only those
 * missing compiled filenames are filled, and only from that same package. */
export async function loadMissingCompiledSourceTextures(project:Project,core:CompatibilityCore):Promise<Map<string,THREE.Texture>>{
  const result=new Map<string,THREE.Texture>();
  if(!project.package||!project.preview.compiled_document)return result;
  const records=sourceTextureRecords(project);
  const graph=project.compiled_scenes?.[project.preview.compiled_document];
  const wanted=new Map<string,string>();
  for(const material of Object.values(project.preview.materials)){
    const id=material.diffuse_texture_id;
    const locator=id&&records.get(id);
    if(!id||!locator||wanted.has(id))continue;
    const compiled=graph?.textures.find(texture=>texture.identifier===id&&texture.model==='texture');
    const fileName=compiled?.file_name;
    if(fileName&&await packagedImages(core,project,[fileName]).then(assets=>!!assets[fileName]).catch(()=>false))continue;
    wanted.set(id,locator);
  }
  if(!wanted.size)return result;
  const assets=await packagedImages(core,project,[...wanted.values()]);
  for(const [id,locator] of wanted){
    const asset=assets[locator]??await shippedDrawing(locator);
    if(!asset)continue;
    result.set(id,await textureFromAsset(id,locator,asset));
  }
  return result;
}

async function shippedDrawing(locator:string):Promise<PackageAsset|undefined>{
  const expected=shippedDrawings[locator];
  if(!expected)return undefined;
  const name=locator.slice(locator.lastIndexOf('/')+1);
  const response=await fetch(publicAsset('/assets/chromaviruz/'+name));
  if(!response.ok)return undefined;
  const bytes=new Uint8Array(await response.arrayBuffer());
  const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
  if(sha!==expected)return undefined;
  return {path:locator,sha256:sha,bytes:bytes.length,data_hex:[...bytes].map(n=>n.toString(16).padStart(2,'0')).join('')};
}

function sourceTextureRecords(project:Project):Map<string,string>{
  const records=new Map<string,string>();
  if(!project.preview.compiled_document){
    // Edits contain textures imported since the last save. original_json is
    // the untouched archive snapshot and cannot describe those additions.
    for(const node of project.nodes){
      if(node.model!=='texture'||!node.identifier)continue;
      const {assetLocator}=JSON.parse(node.properties_json);
      if(typeof assetLocator==='string'&&/\.(png|jpe?g)$/i.test(assetLocator))records.set(node.identifier,assetLocator);
    }
    return records;
  }
  const visit=(value:unknown)=>{
    if(!value||typeof value!=='object')return;
    if(Array.isArray(value)){for(const item of value)visit(item);return;}
    const record=value as Record<string,unknown>;
    if(record.modelName==='texture'&&typeof record.identifier==='string'&&typeof record.assetLocator==='string'&&/\.(png|jpe?g)$/i.test(record.assetLocator))
      records.set(record.identifier,record.assetLocator);
    for(const item of Object.values(record))visit(item);
  };
  for(const document of Object.values(project.source_documents)){
    try{visit(JSON.parse(document.original_json));}catch{/* A non-JSON member is not a texture record. */}
  }
  return records;
}

async function packagedImages(core:CompatibilityCore,project:Project,locators:string[]):Promise<Record<string,import('./core').PackageAsset>>{
  const unique=[...new Set(locators)];
  const found:Record<string,import('./core').PackageAsset>={};
  for(const locator of unique){
    try{
      const asset=core.packageAssets(project.package!,[locator])[locator];
      if(asset)found[locator]=asset;
    }catch{/* This locator is not a member. Another locator may still be. */}
  }
  return found;
}

async function textureFromAsset(id:string,locator:string,asset:import('./core').PackageAsset):Promise<THREE.Texture>{
  const bytes=assetBytes(asset.data_hex);
  const bitmap=await createImageBitmap(new Blob([new Uint8Array(bytes)]),{imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'});
  const texture=new THREE.Texture(bitmap);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.flipY=false;
  texture.wrapS=THREE.ClampToEdgeWrapping;
  texture.wrapT=THREE.ClampToEdgeWrapping;
  texture.needsUpdate=true;
  texture.userData.sparkSourceFile={id,locator,sha256:asset.sha256};
  return texture;
}

/** The source project stores a sequence separately from its texture group.
 * The group supplies ordered frame IDs, while the sequence owns the clock. */
export async function loadSourceTextureSequences(project:Project,core:CompatibilityCore,issues:string[]){
  const textures=new Map<string,THREE.Texture>();
  const runs:{images:ImageBitmap[];texture:THREE.Texture;fps:number;loop:boolean;start:number;index:number}[]=[];
  if(project.package&&!project.preview.compiled_document&&project.nodes.some(n=>n.model==='sequenceTexture')){
    const rows=new Map(project.nodes.map(n=>[n.identifier,n]));
    const owners=new Map(project.nodes.map(n=>[n.id,n]));
    for(const material of Object.values(project.preview.materials)){
      const owner=owners.get(material.source_node_id);
      if(!owner)continue;
      const input=JSON.parse(owner.properties_json);
      const id=material.diffuse_texture_id||(input.isDiffuseTextureIdentifierEnabled&&input.diffuseTextureName);
      const sequence=rows.get(id);
      if(sequence?.model!=='sequenceTexture')continue;
      if(textures.has(id)){textures.set(owner.id,textures.get(id)!);continue;}
      const props=JSON.parse(sequence.properties_json),group=rows.get(props.sourceTextureIdentifier);
      if(!group||group.model!=='textureGroup'||props.isSourceTextureIdentifierEnabled===false)continue;
      const list=JSON.parse(group.properties_json).sequenceFramesTextureIdentifiers;
      if(!Array.isArray(list)||!list.length)continue;
      const images:ImageBitmap[]=[];
      try{
        let sampler:Record<string,unknown>={};
        for(const frame of list){
          const n=rows.get(frame);if(!n||n.model!=='texture')throw Error('Missing source frame');
          const rec=JSON.parse(n.properties_json),loc=rec.assetLocator;
          if(typeof loc!=='string'||!/\.(?:png|jpe?g)$/i.test(loc))throw Error('Missing frame image');
          const asset=(await packagedImages(core,project,[loc]))[loc];
          if(!asset)throw Error('Missing '+loc);
          images.push(await createImageBitmap(new Blob([new Uint8Array(assetBytes(asset.data_hex))]),{imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'}));
          if(images.length===1)sampler=rec;
        }
        const texture=new THREE.Texture(images[0]);texture.flipY=false;
        texture.colorSpace=sampler.colorEncoding===0||sampler.colorEncoding==='linear'?THREE.LinearSRGBColorSpace:THREE.SRGBColorSpace;
        applyImageSampler(texture,sampler.filter,sampler.uWrapMode,sampler.vWrapMode);
        texture.needsUpdate=true;textures.set(id,texture);textures.set(owner.id,texture);
        runs.push({images,texture,fps:Number(props.frameRate)||25,loop:props.loop!==false,start:props.randomizeStartFrame?Math.floor(Math.random()*images.length):0,index:0});
      }catch(error){images.forEach(i=>i.close());issues.push(sequence.name+': '+(error instanceof Error?error.message:String(error)));}
    }
  }
  return {textures,step(ms:number){
    for(const run of runs){
      const count=run.images.length,progress=run.start+Math.floor(Math.max(0,ms)*run.fps/1000);
      const index=run.loop?progress%count:Math.min(count-1,progress);
      if(index===run.index)continue;
      run.index=index;run.texture.image=run.images[index];run.texture.needsUpdate=true;
    }
  },dispose(){for(const run of runs){run.texture.dispose();run.images.forEach(f=>f.close());}}};
}
