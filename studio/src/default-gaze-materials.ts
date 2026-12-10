import * as THREE from 'three';
import type {CompatibilityCore,PreviewMaterial,Project} from './core';
import gazeCatalog from './gaze-default-material-catalog.json';
import geordellzeeCatalog from './geordellzee-default-material-catalog.json';
import {packDefaultMaterialLighting} from './default-material-uniforms';
import {sparkDefaultSurfaceGLSL} from './default-surface-shader';
import {sparkLightInputsGLSL} from './light-inputs-shader.mjs';
import {sourceBlendOptions} from './material-blend';
import {fragmentOutputSource,type RecoveredFragmentOutput,type FragmentOutputSource} from './recovered-fragment-output';
import {extractionSource,identityDiffuseTransform} from './face-extraction';

export const vertexShader=`
varying vec4 defaultWorld,defaultCamera;
varying vec3 defaultNormal;
varying vec2 defaultUv;
void main(){
 vec4 p=vec4(position,1.0);
 defaultWorld=modelMatrix*p;defaultCamera=modelViewMatrix*p;
 defaultNormal=normalize(normalMatrix*normal);
 defaultUv=uv;
 gl_Position=projectionMatrix*defaultCamera;
}`;
export const fragmentShader=(output:FragmentOutputSource)=>`
#include <common>
varying vec4 defaultWorld,defaultCamera;
varying vec3 defaultNormal;
varying vec2 defaultUv;
uniform mat4 defaultLighting,classicLights[4];uniform vec3 defaultNormalScale,classicAmbient;
uniform int classicCount;uniform bool defaultLightingEnabled,defaultDoubleSided;
uniform float defaultOpacity,defaultAlphaTest;
uniform vec4 defaultSolidSpecular;uniform bool defaultSolidSpecularPresent;
uniform sampler2D defaultDiffuseTexture;uniform bool defaultDiffusePresent;
uniform sampler2D defaultMultiplyTexture;uniform bool defaultMultiplyPresent;uniform int defaultMultiplyMode;
uniform sampler2D defaultEmissiveTexture;uniform bool defaultEmissivePresent;
${sparkDefaultSurfaceGLSL}
${sparkLightInputsGLSL}
${output.declarations}
SparkDefaultSample sparkDefaultSampleTexture(int slot,vec2 uv){
 if(slot==4&&defaultSolidSpecularPresent)return SparkDefaultSample(defaultSolidSpecular,true);
 if(slot==1&&defaultMultiplyPresent)return SparkDefaultSample(texture2D(defaultMultiplyTexture,uv),true);
 if(slot==0&&defaultDiffusePresent)return SparkDefaultSample(texture2D(defaultDiffuseTexture,uv),true);
 if(slot==5&&defaultEmissivePresent)return SparkDefaultSample(texture2D(defaultEmissiveTexture,uv),true);
 return SparkDefaultSample(vec4(0.0),false);
}
void main(){
 SparkDefaultLight lights[4];float shadows[4];
 for(int i=0;i<4;i++){
  lights[i]=SparkDefaultLight(vec3(0.0),vec3(0.0));shadows[i]=1.0;
  if(classicCount>i){
   SparkLightData data=sparkLightData(sparkUnpackLight(classicLights[i]),defaultCamera.xyz);
   lights[i]=SparkDefaultLight(data.direction,data.color);
  }
 }
 // The admitted source profiles do not use normal or reflection maps here.
 SparkDefaultBasis basis=SparkDefaultBasis(defaultWorld,defaultCamera,defaultNormal,vec3(1,0,0));
 SparkDefaultResult r=sparkDefaultSurface(basis,defaultLighting,defaultUv,1.0,defaultNormalScale,defaultMultiplyMode,
  defaultLightingEnabled,defaultDoubleSided,gl_FrontFacing,classicAmbient,classicCount,lights,shadows);
 ${output.body}
}`;

interface Entry {
 document:string;identifier:string;model:string;name:string;
 shading_params:{ambientFactor:number;diffuseFactor:number;emissiveFactor:number;specularFactor:number};
 compiled_diffuse_texture?:string;compiled_emissive_texture?:string;
 compiled_diffuse_file_sha256?:string;compiled_emissive_file_sha256?:string;
}
interface Catalog {schema:string;compiled_sha256:string;source_document_hashes:Record<string,string>;materials:Entry[]}
export interface DefaultFileImages {diffuse?:THREE.Texture;emissive?:THREE.Texture;multiply?:THREE.Texture}

/** Borrow the existing linear RGB extraction target; no second transfer is applied.
 * A missing frame restores the texture-absent material branch. Texture ownership
 * remains with FaceExtraction, including across recorded/live frame changes.
 */
export function setDefaultDiffuseTexture(material:THREE.ShaderMaterial,texture:THREE.Texture|null){
 if(material.userData.sparkMaterialFamily!=='default'||!material.userData.sparkDiffuseTextureId)
  throw new Error('The recovered material has no admitted face-image binding.');
 if(texture&&texture.colorSpace!==THREE.LinearSRGBColorSpace)
  throw new Error('Face-image extraction must supply the existing linear RGB target.');
 material.uniforms.defaultDiffuseTexture.value=texture;
 material.uniforms.defaultDiffusePresent.value=texture!==null;
}

/** Original compiled defaults, restricted to their preserved authoring identity.
 * The owner supplies current core-derived light records and owns returned GPU
 * materials. No textures are acquired here. Live native feature overrides and
 * final framebuffer transfer remain explicit reconstruction choices.
 */
export class PreservedDefaultMaterials {
 private entries=new Map<string,Entry>();
 private catalog:Catalog;
 constructor(private project:Project,private core:CompatibilityCore,private linearizeColors:boolean,
  private lights:Record<string,THREE.IUniform>){
  const catalog=([gazeCatalog,geordellzeeCatalog] as Catalog[]).find(c=>
   Object.entries(c.source_document_hashes).every(([p,h])=>project.source_documents[p]?.original_sha256===h));
  if(!catalog)throw new Error('No matching preserved default-material compiler reference (Gaze requires observer.arproj).');
  this.catalog=catalog;
  for(const [document,digest] of Object.entries(catalog.source_document_hashes))
   if(project.source_documents[document]?.original_sha256!==digest)throw new Error('Gaze default-material preservation identity mismatch: '+document);
  for(const entry of catalog.materials){
   const nodes=project.nodes.filter(n=>n.document===entry.document&&n.pointer===''&&n.identifier===entry.identifier&&n.model===entry.model);
   if(nodes.length!==1)throw new Error('Missing preserved default material: '+entry.name);
   this.entries.set(nodes[0].id,entry);
  }
 }
 create(value:PreviewMaterial,geometry:THREE.BufferGeometry,outputBinding?:RecoveredFragmentOutput,files:DefaultFileImages={}):THREE.ShaderMaterial|null {
  if(value.kind==='pbr')return null;
  const entry=this.entries.get(value.source_node_id);if(!entry)return null;
  const node=this.project.nodes.find(n=>n.id===value.source_node_id)!;
  const p=JSON.parse(node.properties_json) as Record<string,unknown>;
  const catalog=this.catalog;
  const textures=Object.keys(p).filter(k=>/^is.+TextureIdentifierEnabled$/.test(k)&&p[k]===true);
  let faceDiffuse=false,requiresUv=false,multiplyMode=2;
  let solidSpecular:THREE.Vector4|undefined;
  if(textures.length){
   for(const key of textures){
    if(key==='isSpecularTextureIdentifierEnabled'){
     const id=p.specularTextureName,transform=p.specularTextureTransform;
     if(typeof id!=='string'||!id)throw new Error(`${value.name}: specular colorTexture has no saved identifier.`);
     if(transform!==undefined&&(!transform||typeof transform!=='object'||Array.isArray(transform)||
      !identityDiffuseTransform({...value,diffuse_texture_transform:transform as Record<string,unknown>})))
      throw new Error(`${value.name}: transformed solid specular color is not supported.`);
     const sample=this.project.nodes.find(candidate=>candidate.identifier===id&&candidate.document===node.document&&candidate.model==='colorTexture');
     if(!sample)throw new Error(`${value.name}: preserved specular input is not a same-document colorTexture.`);
     const sampleColor=(JSON.parse(sample.properties_json) as Record<string,unknown>).color;
     const packed=typeof sampleColor==='number'?sampleColor:typeof sampleColor==='string'&&/^0x[0-9a-f]{8}$/i.test(sampleColor)?parseInt(sampleColor.slice(2),16):NaN;
     if(!Number.isSafeInteger(packed)||packed<0||packed>0xffffffff)throw new Error(`${value.name}: invalid solid specular color.`);
     solidSpecular=new THREE.Vector4((packed>>>16&255)/255,(packed>>>8&255)/255,(packed&255)/255,(packed>>>24&255)/255);
     continue;
    }
    if(key==='isMultiplyTextureIdentifierEnabled'){
     const id=p.multiplyTextureName,transform=p.multiplyTextureTransform;
     if(typeof id!=='string'||!id||p.multiplyMode!==2||typeof p.invertMultiply!=='boolean')
      throw new Error(`${value.name}: recovered source multiply profile requires an alpha-only texture slot.`);
     if(transform!==undefined&&(!transform||typeof transform!=='object'||Array.isArray(transform)||
       !identityDiffuseTransform({...value,diffuse_texture_transform:transform as Record<string,unknown>})))
      throw new Error(`${value.name}: transformed multiply image is not supported.`);
     const textureNode=this.project.nodes.find(candidate=>candidate.identifier===id&&candidate.document===node.document&&
      ['texture','dependent_texture_model'].includes(candidate.model));
     if(!textureNode)throw new Error(`${value.name}: multiply input is not a same-document image texture.`);
     const record=JSON.parse(textureNode.properties_json) as Record<string,unknown>,path=record.assetLocator;
     const locator=textureNode.model==='dependent_texture_model'&&typeof path==='string'&&!path.includes('/')?'internal/'+path:path;
     const image=files.multiply,binding=image?.userData.sparkSourceFile;
     if(typeof path!=='string'||!image||binding?.id!==id||binding.locator!==locator)
      throw new Error(`${value.name}: source multiply image is unavailable or has changed.`);
     multiplyMode=p.invertMultiply?3:2;requiresUv=true;
     continue;
    }
    if(!['isDiffuseTextureIdentifierEnabled','isEmissiveTextureIdentifierEnabled'].includes(key))
     throw new Error(`${value.name}: this recovered default-material texture binding is not supported.`);
    requiresUv=true;
    const slot=key==='isDiffuseTextureIdentifierEnabled'?'diffuse':'emissive';
    const id=p[slot+'TextureName'],expected=entry['compiled_'+slot+'_texture' as keyof Entry];
    if(typeof id!=='string'||id!==expected)throw new Error(`${value.name}: preserved ${slot} image identity mismatch.`);
    const transform=p[slot+'TextureTransform'];
    if(transform!==undefined&&(!transform||typeof transform!=='object'||Array.isArray(transform)||
      !identityDiffuseTransform({...value,diffuse_texture_transform:transform as Record<string,unknown>})))
     throw new Error(`${value.name}: transformed ${slot} image is not supported.`);
    if(slot==='diffuse'&&id.startsWith('image_sourced_texture_model:')){
     if(value.diffuse_texture_id!==id||!identityDiffuseTransform(value))throw new Error('Saved face-image binding mismatch');
     extractionSource(this.project,id);faceDiffuse=true;
    }else{
     const image=files[slot],binding=image?.userData.sparkSourceFile;
     const expectedHash=entry['compiled_'+slot+'_file_sha256' as keyof Entry];
     if(!image||binding?.id!==id||!expectedHash||binding.sha256!==expectedHash||image.colorSpace!==THREE.LinearSRGBColorSpace)
      throw new Error(`${value.name}: preserved ${slot} file image is unavailable or has changed.`);
    }
   }
   if(requiresUv){
    const uv=geometry.getAttribute('uv');
    if(!uv||uv.itemSize!==2||uv.count!==geometry.getAttribute('position')?.count)
     throw new Error(`${value.name}: face-image sampling requires the preserved mesh UVs.`);
   }
  }
  if(typeof p.lightingEnabled!=='boolean'||typeof p.doubleSided!=='boolean')throw new Error('Invalid saved default-material flags.');
  const color=(key:string,fallback:number)=>{
   const x=p[key];if(x===undefined)return fallback;
   if(typeof x!=='string'||!/^0x[0-9a-f]{8}$/i.test(x))throw new Error('Invalid default-material '+key);
   return parseInt(x.slice(2),16);
  };
  const number=(key:string)=>{
   const x=p[key];if(typeof x!=='number'||!Number.isFinite(x)||!Number.isFinite(Math.fround(x)))throw new Error('Invalid default-material '+key);
   return x;
  };
  const params=entry.shading_params;
  // Reuse the core's independently captured ARGB conversion. Its specular and
  // sheen RGB slots supply our specular/ambient values without PBR shading.
  const converted=this.core.materialUniforms({linearize_colors:this.linearizeColors,
   base_color_argb:color('diffuseFactor',params.diffuseFactor),
   emissive_argb:p.emissiveEnabled===true?color('emissiveFactor',params.emissiveFactor):0xff000000,
   specular_color_argb:color('specularFactor',params.specularFactor),sheen_color_argb:color('ambientFactor',params.ambientFactor),
   emissive_strength:1,roughness:1,metallic:0,occlusion_strength:1,normal_scale:1,
   specular_weight:1,sheen_roughness:0,clearcoat_strength:0,clearcoat_roughness:0,clearcoat_normal_scale:1});
  const lighting=packDefaultMaterialLighting([
   new Float32Array(converted.material_lighting.slice(0,3)),new Float32Array(converted.extended_material_lighting.slice(4,7)),
   new Float32Array(converted.material_lighting.slice(8,11)),new Float32Array(converted.extended_material_lighting.slice(0,3)),
  ],new Float32Array([number('shininessFactor')/100]));
  const scale=Math.fround(number('normalTextureScale'));
  const output=fragmentOutputSource(this.core,outputBinding,'defaultOpacity','defaultAlphaTest',p.alphaTestEnabled===true);
  const blend=sourceBlendOptions(value.blend_mode,true);
  // Face-extract alpha materials cover the mesh with camera alpha 0/1. Three.js
  // transparent sorting would draw them after later opaque sibling face meshes
  // (Gaze Cartoon7D9CFE / Standard0A00FF), inverting authored child order under
  // faceTracker0. Keep blending; stay on the opaque list so sibling order wins.
  if(faceDiffuse&&value.blend_mode==='alpha')Object.assign(blend,{transparent:false});
  const material=new THREE.ShaderMaterial({name:value.name+' (recovered default)',vertexShader,fragmentShader:fragmentShader(output),
   uniforms:{...this.lights,defaultLighting:{value:new THREE.Matrix4().fromArray(lighting)},
    defaultNormalScale:{value:new THREE.Vector3(scale,scale,1)},defaultLightingEnabled:{value:p.lightingEnabled},
    defaultSolidSpecular:{value:solidSpecular??new THREE.Vector4(1,1,1,1)},defaultSolidSpecularPresent:{value:!!solidSpecular},
    defaultDiffuseTexture:{value:p.isDiffuseTextureIdentifierEnabled===true&&!faceDiffuse?files.diffuse??null:null},
    defaultDiffusePresent:{value:p.isDiffuseTextureIdentifierEnabled===true&&!faceDiffuse&&!!files.diffuse},
    defaultMultiplyTexture:{value:p.isMultiplyTextureIdentifierEnabled===true?files.multiply??null:null},
    defaultMultiplyPresent:{value:p.isMultiplyTextureIdentifierEnabled===true&&!!files.multiply},defaultMultiplyMode:{value:multiplyMode},
    defaultEmissiveTexture:{value:p.isEmissiveTextureIdentifierEnabled===true?files.emissive??null:null},
    defaultEmissivePresent:{value:p.isEmissiveTextureIdentifierEnabled===true&&!!files.emissive},
    defaultDoubleSided:{value:p.doubleSided},defaultOpacity:{value:value.opacity},defaultAlphaTest:{value:value.alpha_test}},
   // Admitted v178 reconstruction profile; live external overrides are open.
   ...blend,
   side:value.double_sided||value.cull_mode==='none'?THREE.DoubleSide:value.cull_mode==='front'?THREE.BackSide:THREE.FrontSide,
   depthTest:value.depth_test,depthWrite:value.depth_write});
  material.userData.classicSourceId=value.source_node_id;material.userData.sparkMaterialFamily='default';
  if(faceDiffuse)material.userData.sparkDiffuseTextureId=value.diffuse_texture_id;
  if(outputBinding)material.userData.sparkOutputContract={...structuredClone(outputBinding),options:output.options};
  material.userData.sparkDefaultEvidence={compiled_sha256:catalog.compiled_sha256,document:entry.document,
   source_sha256:catalog.source_document_hashes[entry.document],linearizeColors:this.linearizeColors};
  return material;
 }
}

// Preserve the existing research/test import while the runtime uses the shared name.
export {PreservedDefaultMaterials as DefaultGazeMaterials};
