import * as THREE from 'three';
import {decodeImageMipmaps} from './ktx-image-mipmaps';
import {applyImageSampler} from './file-texture-sampler';
import type {CompatibilityCore,PreviewMaterial,Project} from './core';
import {CompiledFields,compiledNode,assetBytes} from './compiled-values';
import {sparkTextureColorGLSL} from './texture-color-shader';
import {sparkDefaultMultiplyGLSL} from './default-multiply-shader';

type HostMaterial=THREE.MeshBasicMaterial|THREE.MeshPhongMaterial|THREE.MeshStandardMaterial;
interface ImageResource {texture:THREE.DataTexture;decodeMode:number;sourceId:string;sha256:string;rgbaSha256:string}
type SurfaceShader=Parameters<THREE.Material['onBeforeCompile']>[0];
export function injectCompiledMultiplyShader(shader:SurfaceShader,hasDiffuseImage:boolean){
 const uvMarker='#include <uv_vertex>';
 if(!shader.vertexShader.includes(uvMarker))throw new Error('Multiply texture UV stage is unavailable');
 shader.vertexShader='varying vec2 sparkMultiplyUv;\n'+shader.vertexShader.replace(uvMarker,uvMarker+'\nsparkMultiplyUv=uv;');
 const mapSample=hasDiffuseImage
  ?'diffuseColor*=sparkTextureColor(texture2D(map,vMapUv),sparkImageDiffuseMode);'
  :'#include <map_fragment>';
 if(!shader.fragmentShader.includes(mapSample))throw new Error('Multiply texture fragment stage is unavailable');
 shader.fragmentShader='varying vec2 sparkMultiplyUv;\nuniform sampler2D sparkMultiplyMap;uniform int sparkMultiplyMode,sparkMultiplyDecodeMode;\n'+
  sparkDefaultMultiplyGLSL+'\n'+shader.fragmentShader.replace(mapSample,
   mapSample+'\nvec4 sparkMultiplySample=sparkTextureColor(texture2D(sparkMultiplyMap,sparkMultiplyUv),sparkMultiplyDecodeMode);diffuseColor=sparkDefaultMultiply(diffuseColor,sparkMultiplySample,sparkMultiplyMode);');
}
let uvIdentityTexture:THREE.DataTexture|undefined;
function multiplyUvIdentityTexture(){
 if(uvIdentityTexture)return uvIdentityTexture;
 const texture=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1,THREE.RGBAFormat,THREE.UnsignedByteType);
 texture.colorSpace=THREE.NoColorSpace;texture.flipY=false;texture.unpackAlignment=1;
 texture.minFilter=texture.magFilter=THREE.NearestFilter;texture.generateMipmaps=false;texture.needsUpdate=true;
 texture.userData.sparkCompiledUvIdentity=true;uvIdentityTexture=texture;return texture;
}
function decodeDiffuseSample(shader:SurfaceShader,mode:number){
 shader.uniforms.sparkImageDiffuseMode={value:mode};
 shader.fragmentShader='uniform int sparkImageDiffuseMode;\n'+shader.fragmentShader.replace('#include <map_fragment>',
  'diffuseColor*=sparkTextureColor(texture2D(map,vMapUv),sparkImageDiffuseMode);');
}
export function applyAuthoredDiffuse(material:THREE.MeshBasicMaterial,texture:THREE.Texture,decodeMode:number=texture.userData.sparkDiffuseMode){
 const before=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.map=texture;
 material.onBeforeCompile=(shader,renderer)=>{
  before.call(material,shader,renderer);
  shader.fragmentShader=sparkTextureColorGLSL+'\n'+shader.fragmentShader;
  decodeDiffuseSample(shader,decodeMode);
 };
 material.customProgramCacheKey=()=>key+'|spark-authored-image:'+decodeMode;
 material.needsUpdate=true;
}
export function premultiplyRgba8(rgba:Uint8Array):void {
 for(let i=0;i<rgba.length;i+=4){
  const alpha=rgba[i+3];
  for(let c=0;c<3;c++)rgba[i+c]=Math.floor((rgba[i+c]*alpha+127)/255);
 }
}
const sha=async(bytes:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(bytes))),n=>n.toString(16).padStart(2,'0')).join('');

/** Check encoded dimensions before asking a browser decoder to allocate pixels. */
export function encodedImageSize(bytes:Uint8Array):{width:number;height:number;kind:'png'|'jpeg'|'ktx'} {
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.length>=68&&v.getUint32(0)===0xab4b5458&&v.getUint32(4)===0x203131bb&&v.getUint32(8)===0x0d0a1a0a){
  const order=v.getUint32(12);
  if(order!==0x01020304&&order!==0x04030201)throw Error('Invalid KTX byte order');
  return {width:v.getUint32(36,order===0x01020304),height:v.getUint32(40,order===0x01020304),kind:'ktx'};
 }
 if(bytes.length>=33&&v.getUint32(0)===0x89504e47&&v.getUint32(4)===0x0d0a1a0a&&v.getUint32(12)===0x49484452)
  return {width:v.getUint32(16),height:v.getUint32(20),kind:'png'};
 if(bytes.length<4||v.getUint16(0)!==0xffd8)throw new Error('Unsupported packaged image format');
 let i=2;
 while(i+4<=bytes.length){
  if(bytes[i++]!==255)throw new Error('Invalid JPEG marker');
  while(bytes[i]===255)i++;
  const marker=bytes[i++];if(marker===0xd9||marker===0xda)break;
  const length=v.getUint16(i);if(length<2||i+length>bytes.length)throw new Error('Invalid JPEG segment');
  if([0xc0,0xc1,0xc2].includes(marker)){
   if(length<8||bytes[i+2]!==8)throw new Error('Unsupported JPEG sample depth');
   return {height:v.getUint16(i+3),width:v.getUint16(i+5),kind:'jpeg'};
  }
  i+=length;
 }
 throw new Error('JPEG dimensions are unavailable');
}

/** Original packaged image pixels and captured sampler defaults. Host lighting,
 * JPEG decoder rounding, native upload orientation/mips and premultiply rounding
 * remain explicitly unverified. The normal basis and post-sampling color math
 * follow the recovered v181 shaders; no replacement textures are synthesized. */
export class CompiledImageTextures {
 private resources=new Map<string,ImageResource>();
 private failures=new Map<string,string>();
 private disposed=false;
 readonly issues:string[]=[];
 private constructor(private project:Project,private core:CompatibilityCore){}
 get size(){return this.resources.size;}
 static screenTextureIds(project:Project):string[]{
  const document=project.preview.compiled_document;
  if(!document)return [];
  const materials=new Set<string>(),files=new Set<string>();
  const records=project.nodes.filter(node=>node.document===document);
  for(const node of records){
   if(node.model==='image')materials.add(JSON.parse(node.properties_json).materialIdentifier);
   if(node.model==='texture'&&node.identifier)files.add(node.identifier);
  }
  const used=new Set<string>();
  for(const node of records){
   if(node.model!=='defaultMaterial'||!node.identifier||!materials.has(node.identifier))continue;
   const fields=JSON.parse(node.properties_json);
   const id=fields.diffuseTextureIdentifier??fields.diffuseTextureName;
   if(files.has(id))used.add(id);
  }
  return [...used];
 }
 static async load(project:Project,core:CompatibilityCore,additionalIds:readonly string[]=[]):Promise<CompiledImageTextures> {
  const owner=new CompiledImageTextures(project,core),doc=project.preview.compiled_document,graph=doc&&project.compiled_scenes?.[doc];
  if(!graph||!project.package)throw new Error('Compiled image textures require their preserved package');
  const meshTextures=Object.values(project.preview.materials).flatMap(m=>Object.values(m.image_textures??{}).map(t=>t.texture_id));
  const ids=[...new Set([...meshTextures,...CompiledImageTextures.screenTextureIds(project),...additionalIds])];
  const defaults=core.compiledTextureDefaults(),readers=new Map<string,CompiledFields>();
  let total=0;
  for(const id of ids){
   try{
    const matches=graph.textures.filter(t=>t.identifier===id&&t.model==='texture');
    if(matches.length!==1)throw new Error('Missing or ambiguous file texture');
    const r=new CompiledFields(JSON.parse(compiledNode(project,matches[0].pointer).properties_json),defaults.fields);
    const w=r.integer('originalWidth'),h=r.integer('originalHeight');
    if(w<1||h<1||!r.text('fileName'))throw new Error('Unsupported image dimensions or filename');
    if(r.enumeration('coordMapping').name!=='none')throw new Error('Unsupported image coordinate mapping');
    if(!['linear','sRGB'].includes(r.enumeration('colorEncoding').name))throw new Error('Surface image encoding is not supported');
    readers.set(id,r);
   }catch(error){owner.failures.set(id,String(error));owner.issues.push(id+': '+String(error));}
  }
  try{
   const names=[...new Set([...readers.values()].map(r=>r.text('fileName')))];
   const assets=names.length?core.packageAssets(project.package,names):{};
   for(const [id,r]of readers){
    try{
     const file=r.text('fileName'),asset=assets[file],bytes=assetBytes(asset.data_hex);
     if(bytes.length!==asset.bytes||await sha(bytes)!==asset.sha256)throw new Error('Packaged image identity mismatch');
     const size=encodedImageSize(bytes),{width,height}=size;
     if(width<1||height<1||width>4096||height>4096||width*height>4194304)throw Error('Unsupported encoded texture dimensions');
     // Spark can resize a texture at export. The encoded dimensions describe its GPU storage.
     if(total+width*height*4>48*1024*1024)throw Error('Compiled image memory limit exceeded');
     let rgba:Uint8Array;
     let mipmaps:ReturnType<typeof decodeImageMipmaps>|undefined;
     if(size.kind==='ktx'){
      mipmaps=decodeImageMipmaps(core,bytes,width,height,48*1024*1024-total);
      rgba=mipmaps[0].data;
     }else if(size.kind==='png'){
      const decoded=core.png(bytes);if(decoded.source_sha256!==asset.sha256||decoded.width!==width||decoded.height!==height)throw new Error('Decoded PNG identity mismatch');
      rgba=Uint8Array.from(decoded.rgba);
     }else{
      const bitmap=await createImageBitmap(new Blob([new Uint8Array(bytes)],{type:'image/jpeg'}),{imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'});
      try{
       if(bitmap.width!==width||bitmap.height!==height)throw new Error('Decoded JPEG dimensions differ');
       const canvas=new OffscreenCanvas(width,height),ctx=canvas.getContext('2d',{willReadFrequently:true});
       if(!ctx)throw new Error('JPEG pixel decoder unavailable');
       ctx.drawImage(bitmap,0,0);rgba=new Uint8Array(ctx.getImageData(0,0,width,height).data);canvas.width=canvas.height=1;
      }finally{bitmap.close();}
     }
     if(r.boolean('hasOfflineMipmaps')&&(!mipmaps||(mipmaps.length===1&&(width>1||height>1))))
       throw Error('Missing stored texture mip levels');
     total+=mipmaps?mipmaps.reduce((sum,level)=>sum+level.data.length,0):rgba.length;
     const rgbaSha256=await sha(rgba),alpha=r.enumeration('alphaPremultiplicationMode').name;
     if(alpha==='shouldPremultiply'){
       if(mipmaps)for(const level of mipmaps)premultiplyRgba8(level.data);
       else premultiplyRgba8(rgba);
     }
     const mode=core.textureColor({studio_version:181,encoding:r.enumeration('colorEncoding').value,premultiplied:alpha==='none'?0:1}).mode;
     const texture=new THREE.DataTexture(rgba,width,height,THREE.RGBAFormat,THREE.UnsignedByteType);
     texture.flipY=false;texture.premultiplyAlpha=false;texture.colorSpace=THREE.NoColorSpace;texture.unpackAlignment=1;
     if(!applyImageSampler(texture,r.enumeration('filter').name,r.enumeration('sWrapMode').name,r.enumeration('tWrapMode').name)){
       texture.dispose();throw Error('Unsupported compiled image sampler');
     }
     if(mipmaps&&mipmaps.length>1){
       texture.mipmaps=mipmaps;
       texture.generateMipmaps=false;
     }
     texture.needsUpdate=true;
     texture.userData.sparkCompiledImage={id,file,sourceSha256:asset.sha256,rgbaSha256,encoding:r.enumeration('colorEncoding').name,alphaPremultiplicationMode:alpha,
      originalWidth:r.integer('originalWidth'),originalHeight:r.integer('originalHeight'),width,height,
      orientation:'Top-down rows at v=0; native upload unverified',decoder:size.kind==='ktx'?'KTX 1 block decoder':size.kind==='png'?'preserved Rust PNG':'browser JPEG; native rounding unverified'};
     owner.resources.set(id,{texture,decodeMode:mode,sourceId:id,sha256:asset.sha256,rgbaSha256});
    }catch(error){owner.failures.set(id,String(error));owner.issues.push(id+': '+String(error));}
   }
   return owner;
  }catch(error){owner.dispose();throw error;}
 }
 paintSampler(id:string){
  const resource=this.resources.get(id);
  if(this.disposed||!resource)throw new Error(this.failures.get(id)??'Missing packaged paint image');
  return resource;
 }
 apply(source:PreviewMaterial,geometry:THREE.BufferGeometry,material:HostMaterial){
  const bindings=source.image_textures??{};if(!Object.keys(bindings).length)return;
  material.name=source.name;
  if(this.disposed)throw new Error('Compiled images are disposed');
  if(Object.keys(bindings).some(k=>!['diffuse','normal','emissive','multiply'].includes(k)))throw new Error('Unsupported surface image role');
  const count=geometry.getAttribute('position')?.count,uv=geometry.getAttribute('uv');
  if(!count||uv?.itemSize!==2||uv.count!==count)throw new Error('Packaged material images require preserved UVs');
  const get=(role:string)=>{
   const b=bindings[role];if(!b)return undefined;
   if(!Number.isFinite(b.scale)||!Number.isFinite(Math.fround(b.scale)))throw new Error('Invalid image normal scale');
   const resource=this.resources.get(b.texture_id);if(!resource)throw new Error(this.failures.get(b.texture_id)??'Missing packaged image');return resource;
  };
  const diffuse=get('diffuse'),normal=get('normal'),emissive=get('emissive'),multiply=get('multiply');
  let multiplyMode=2;
  if(multiply){
   const owner=this.project.nodes.find(node=>node.id===source.source_node_id);
   if(owner?.model!=='defaultMaterial')throw new Error('Compiled multiply texture is not attached to DefaultMaterial');
   const fields=new CompiledFields(JSON.parse(owner.properties_json),this.core.compiledMaterialDefaults('defaultMaterial').fields);
   multiplyMode=fields.enumeration('multiplyMode').value;
   if(![0,1,2,3].includes(multiplyMode))throw new Error('Unsupported compiled multiply mode');
   if(!material.map)material.map=multiplyUvIdentityTexture();
  }
  if(normal){
   if(material instanceof THREE.MeshBasicMaterial)throw new Error('Unlit normal map is unsupported');
   const tangent=geometry.getAttribute('tangent'),n=geometry.getAttribute('normal');
   if(tangent?.itemSize!==4||tangent.count!==count||n?.itemSize!==3||n.count!==count)throw new Error('Normal maps require preserved normals and tangents');
   if(normal.texture.userData.sparkCompiledImage.encoding!=='linear')throw new Error('Nonlinear normal maps are unsupported');
   material.normalMap=normal.texture;material.normalScale.setScalar(Math.fround(bindings.normal.scale));
  }
  if(diffuse)material.map=diffuse.texture;
  if(emissive){
   if(!(material instanceof THREE.MeshStandardMaterial||material instanceof THREE.MeshPhongMaterial))throw new Error('Emissive maps require a lit material');
   material.emissiveMap=emissive.texture;
  }
  const previous=material.onBeforeCompile,previousKey=material.customProgramCacheKey();
  const previousImages=material.userData.sparkCompiledImages;
  material.onBeforeCompile=(shader,renderer)=>{
   previous.call(material,shader,renderer);
   if(!previousImages)shader.fragmentShader=sparkTextureColorGLSL+'\n'+shader.fragmentShader;
   if(diffuse)decodeDiffuseSample(shader,diffuse.decodeMode);
   if(multiply){
    shader.uniforms.sparkMultiplyMap={value:multiply.texture};
    shader.uniforms.sparkMultiplyMode={value:multiplyMode};
    shader.uniforms.sparkMultiplyDecodeMode={value:multiply.decodeMode};
    injectCompiledMultiplyShader(shader,!!diffuse||!!previousImages?.diffuse);
   }
   if(emissive){
    const include='#include <emissivemap_fragment>';
    if(!shader.fragmentShader.includes(include))throw new Error('Emissive map shader stage is unavailable');
    shader.uniforms.sparkImageEmissiveMode={value:emissive.decodeMode};
    shader.fragmentShader='uniform int sparkImageEmissiveMode;\n'+shader.fragmentShader.replace(include,
     '#ifdef USE_EMISSIVEMAP\n totalEmissiveRadiance *= sparkTextureColor(texture2D(emissiveMap,vEmissiveMapUv),sparkImageEmissiveMode).rgb;\n#endif');
   }
   if(normal){
    const varyings='varying vec3 sparkImageNormal,sparkImageTangent;varying float sparkImageHandedness;\n';
    shader.vertexShader=varyings+shader.vertexShader.replace('#include <defaultnormal_vertex>',
     '#include <defaultnormal_vertex>\nsparkImageNormal=normalize(normalMatrix*objectNormal);sparkImageTangent=normalize(mat3(modelViewMatrix)*tangent.xyz);sparkImageHandedness=tangent.w;');
    shader.fragmentShader=varyings+'uniform int sparkImageNormalMode;\n'+shader.fragmentShader;
    shader.uniforms.sparkImageNormalMode={value:normal.decodeMode};
    // PbrEnvironment126 and DefaultMaterial128: normalize the interpolated
    // basis; apply saved handedness/XY strength; flip only after the normal map.
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
     vec3 sparkN=normalize(sparkImageNormal),sparkT=normalize(sparkImageTangent);
     mat3 sparkTbn=mat3(sparkT,cross(sparkN,sparkT)*sparkImageHandedness,sparkN);
     vec3 sparkSample=(sparkTextureColor(texture2D(normalMap,vNormalMapUv),sparkImageNormalMode).rgb*2.0-1.0)*vec3(normalScale,1.0);
     normal=normalize(sparkTbn*sparkSample);
     #ifdef DOUBLE_SIDED
      normal*=gl_FrontFacing?1.0:-1.0;
     #endif
    `);
   }
  };
  material.customProgramCacheKey=()=>previousKey+':spark-compiled-images-v2:'+JSON.stringify([!!diffuse,!!normal,!!emissive,!!multiply,multiplyMode]);
  material.userData.sparkCompiledImages={...previousImages,...Object.fromEntries(Object.entries(bindings).map(([role,b])=>[role,{...b,...this.resources.get(b.texture_id)!.texture.userData.sparkCompiledImage}]))};
  material.needsUpdate=true;
 }
 dispose(){if(this.disposed)return;this.disposed=true;for(const r of this.resources.values())r.texture.dispose();this.resources.clear();this.failures.clear();}
}
