import * as THREE from 'three';
import type {CompatibilityCore,LightModel,LightUniformState,PreviewMaterial,Project} from './core';
import type {LightNodeState} from './saved-light-models';
import {CompiledFields,compiledNode,compiledProfile,type CompiledRuntimeProfile} from './compiled-values';
import {EnvironmentRuntime} from './environment-runtime';
import {vertexShader as classicVertex,fragmentShader as classicFragment} from './classic-gaze-runtime';
import {vertexShader as defaultVertex,fragmentShader as defaultFragment} from './default-gaze-materials';
import {packDefaultMaterialLighting} from './default-material-uniforms';
import {fragmentOutputSource,type RecoveredFragmentOutput} from './recovered-fragment-output';
import {decodeLightUniforms} from './light-uniform-bindings';
import {nativeBlendOptions} from './material-blend';
import {sparkPbrVertexColorEnabled} from './material-vertex-color.mjs';
import {extractionSource,identityDiffuseTransform,faceSlotUv,bindRecoveredFaceSlotUvs} from './face-extraction';
import {authoredPointAttenuation,CAPTURED_POINT_LIGHT_INTENSITY_DEFAULT} from './point-light-runtime';

/** Recovered classic/default shader integration for compiled snapshots.
 * This explicit SDK178 reconstruction uses the same color context as the
 * admitted authored Gaze path. Live flags, final output transfer, native
 * environment orientation/mips and layer ordering remain unverified. */
export class CompiledSceneRuntime {
 readonly profile:CompiledRuntimeProfile;
 readonly environments:EnvironmentRuntime;
 private readonly sourceMaterials=new Map<string,PreviewMaterial>();
 private readonly sourceLights=new Map<string,string>();
 private owned=new Set<THREE.ShaderMaterial>();
 private lighting={classicLights:{value:Array.from({length:4},()=>new THREE.Matrix4())},
  classicAmbient:{value:new THREE.Vector3()},classicCount:{value:0}};
 private state:LightUniformState={ubo:Array(544).fill(0),separate_lights:Array.from({length:4},()=>Array(16).fill(0)),
  separate_shadows:Array.from({length:4},()=>Array(16).fill(0)),separate_count:0,separate_ambient:[0,0,0,0]};
 constructor(private project:Project,private core:CompatibilityCore,readonly linearizeColors:boolean,private editable?:Project){
  this.profile=compiledProfile(project,core,{allowPbrOnly:true});
  this.environments=EnvironmentRuntime.loadCompiled(project,core);
  if(editable){
   const ids=new Map<string,string|null>();
   for(const node of editable.nodes)if(node.identifier)ids.set(node.identifier,ids.has(node.identifier)?null:node.id);
   const byPath=new Map(project.nodes.filter(n=>n.document===project.preview.compiled_document).map(n=>[n.id,n.identifier]));
   for(const [path,identifier] of byPath){
    const source=identifier?ids.get(identifier):undefined;
    if(source)this.sourceLights.set(path,source);
   }
   for(const material of Object.values(project.preview.materials)){
    const source=this.sourceLights.get(material.source_node_id);
    if(source)this.sourceMaterials.set(source,material);
   }
  }
 }
 get sourceCount(){return new Set([...this.owned].map(m=>m.userData.classicSourceId)).size;}
 get size(){return this.owned.size;}
 create(value:PreviewMaterial,geometry:THREE.BufferGeometry,outputBinding?:RecoveredFragmentOutput,sourceTexture?:THREE.Texture):THREE.ShaderMaterial|null {
  if(this.editable){
   const projected=this.sourceMaterials.get(value.source_node_id);
   if(!projected||projected.kind!==value.kind)return null;
   value=projected;
  }
  const sdk171=this.profile.requiredSdkVersion==='171.0';
  // Validate the serialized texture slots before admitting a material.
  const node=this.project.nodes.find(n=>n.id===value.source_node_id);
  if(!node||!['defaultMaterial','metallicRoughnessPbrMaterial'].includes(node.model))throw new Error('Missing compiled material');
  const pbr=node.model==='metallicRoughnessPbrMaterial';
  const props=JSON.parse(node.properties_json);
  const extracted148=this.profile.name==='sdk148-extracted-face-specular';
  if(extracted148&&!validExtractedFace(value,props,pbr))return null;
  const sharedFace=sdk171&&!pbr&&sharedFaceSlots(value,props);
  const specular148=this.profile.pbrOnly&&this.profile.requiredSdkVersion==='148.0'&&!pbr&&
    props.lightingEnabled===true&&props.specularTextureIdentifier?.startsWith('colorTexture:')&&
    Object.entries(props).every(([k,v])=>!k.endsWith('TextureIdentifier')||!v||k==='specularTextureIdentifier')&&
    ['ambientFactor','diffuseFactor','emissiveFactor','specularFactor'].every(k=>Number.isSafeInteger(props.shadingParams?.[k]))&&
    (props.shadingParams.shininessFactor===undefined||Number.isFinite(props.shadingParams.shininessFactor)&&
      props.shadingParams.shininessFactor>=0&&props.shadingParams.shininessFactor<=100);
  // Broader manifests may carry unrelated trackers, patches or scripts.
  // Only these exact default-material bindings also survive the PBR fallback.
  if(this.profile.pbrOnly&&!pbr&&!sharedFace&&!specular148)return null;
  let packaged:THREE.Texture|undefined;
  if(this.profile.name==='sdk133-standard-directional'||this.profile.name==='sdk170-textured-standard'){
   if(pbr||!validStandard(value,props,this.profile.requiredSdkVersion,!!sourceTexture))return null;
   if(props.diffuseTextureIdentifier)packaged=sourceTexture;
  }
  const r=new CompiledFields(props,this.core.compiledMaterialDefaults(pbr?'metallicRoughnessPbrMaterial':'defaultMaterial').fields);
  let solidSpecular:THREE.Vector4|undefined;
  for(const key of Object.keys(r.fields).filter(k=>k.endsWith('TextureIdentifier'))){
   if(!r.text(key))continue;
   if((sdk171||extracted148||specular148)&&!pbr&&key==='specularTextureIdentifier'){
    const records=this.project.nodes.filter(n=>n.document===node.document&&n.model==='colorTexture'&&n.identifier===r.text(key));
    const record=records.length===1?records[0]:undefined;
    const color=record&&JSON.parse(record.properties_json).color;
    if(!Number.isSafeInteger(color)||color<0||color>0xffffffff)throw new Error('Missing compiled specular color');
    solidSpecular=new THREE.Vector4((color>>>16)&255,(color>>>8)&255,color&255,color>>>24).multiplyScalar(1/255);
    continue;
   }
   if(key==='base.diffuseTextureIdentifier'&&!pbr)continue;
   if(sharedFace&&key.split('.').pop()==='emissiveTextureIdentifier')continue;
   if(pbr&&['diffuseEnvironmentTextureIdentifier','specularEnvironmentTextureIdentifier'].includes(key))continue;
   throw new Error('Unsupported compiled texture slot: '+key);
  }
  if(pbr)for(const key of ['specularEnabled','sheenEnabled','clearcoatEnabled','transmissionEnabled','iorEnabled'])
   if(r.boolean(key))throw new Error('Unsupported compiled material extension: '+key);
  if(r.integer('base.colorMask')!==15||r.boolean('base.composableParams'))throw new Error('Unsupported compiled output mask/composition');
  const u=this.core.materialUniforms({linearize_colors:this.linearizeColors,
   base_color_argb:r.color(pbr?'baseColorFactor':'base.shadingParams.diffuseFactor'),
   emissive_argb:r.color(pbr?'emissiveFactor':'base.shadingParams.emissiveFactor'),
   specular_color_argb:pbr?0xffffffff:r.color('base.shadingParams.specularFactor'),
   sheen_color_argb:pbr?0xff000000:r.color('base.shadingParams.ambientFactor'),
   emissive_strength:pbr?r.number('emissiveStrength'):1,roughness:pbr?r.number('roughnessFactor'):1,
   metallic:pbr?r.number('metallicFactor'):0,occlusion_strength:pbr?r.number('occlusionStrength'):1,normal_scale:r.number('normalTextureScale'),
   specular_weight:1,sheen_roughness:0,clearcoat_strength:0,clearcoat_roughness:0,clearcoat_normal_scale:1});
  const prefix=pbr?'classic':'default',output=fragmentOutputSource(this.core,outputBinding,pbr?'classicOpacity':'defaultOpacity',pbr?'classicAlphaTest':'defaultAlphaTest',r.boolean('base.alphaTestEnabled'));
  let uniforms:Record<string,THREE.IUniform>={...this.lighting,
   [prefix+'DoubleSided']:{value:r.boolean('base.doubleSided')},[prefix+'Opacity']:{value:r.number('base.opacity')},
   [prefix+'AlphaTest']:{value:r.boolean('base.alphaTestEnabled')?r.number('base.alphaTestThreshold'):0}};
  let diffuse='';
  if(pbr){
   const environment=this.environments.uniformsFor(node.id);
   if(!environment&&r.boolean('isEnvironmentEnabled'))throw new Error('Compiled static environment is not bound');
   uniforms={...uniforms,...(environment??{}),sparkEnvironmentEnabled:environment?.sparkEnvironmentEnabled??{value:false},
    classicLighting:{value:new THREE.Matrix4().fromArray(u.material_lighting)}};
  }else{
   diffuse=r.text('base.diffuseTextureIdentifier');
   if(diffuse){
    if((packaged?value.image_textures?.diffuse?.texture_id:value.diffuse_texture_id)!==diffuse||!sharedFace&&!identityDiffuseTransform(value))throw new Error('Unsupported compiled diffuse transform');
    if(!packaged)extractionSource(this.project,diffuse);
    const uv=geometry.getAttribute('uv');
    if(!uv||uv.itemSize!==2||uv.count!==geometry.getAttribute('position')?.count)throw new Error('Compiled extraction requires mesh UVs');
   }
   // SDK 148 and 171 store a percentage. Newer classic shaders use a ratio.
   const packed=packDefaultMaterialLighting([
    new Float32Array(u.material_lighting.slice(0,3)),new Float32Array(u.extended_material_lighting.slice(4,7)),
    new Float32Array(u.material_lighting.slice(8,11)),new Float32Array(u.extended_material_lighting.slice(0,3)),
   ],new Float32Array([r.number('base.shadingParams.shininessFactor')/(sdk171||extracted148||specular148?100:1)]));
   const scale=Math.fround(r.number('normalTextureScale'));
   uniforms={...uniforms,defaultLighting:{value:new THREE.Matrix4().fromArray(packed)},
    defaultNormalScale:{value:new THREE.Vector3(scale,scale,1)},defaultLightingEnabled:{value:r.boolean('lightingEnabled')},
    defaultSolidSpecular:{value:solidSpecular??new THREE.Vector4(1,1,1,1)},defaultSolidSpecularPresent:{value:!!solidSpecular},
    defaultDiffuseTexture:{value:packaged??null},defaultDiffusePresent:{value:!!packaged},
    defaultMultiplyTexture:{value:null},defaultMultiplyPresent:{value:false},defaultMultiplyMode:{value:2},
    defaultEmissiveTexture:{value:null},defaultEmissivePresent:{value:false}};
  }
  const cull=r.enumeration('base.cullMode').name;
  const blend=nativeBlendOptions(r.enumeration('blendMode').value,true);
  // Same opaque-list exception as authored DefaultGazeMaterials: alpha face-extract
  // meshes must not sort after later opaque sibling face overlays.
  if(!pbr&&diffuse&&!packaged&&r.enumeration('blendMode').name==='alpha')Object.assign(blend,{transparent:false});
  const material=new THREE.ShaderMaterial({name:value.name+' (recovered compiled)',
   vertexShader:pbr?classicVertex:defaultVertex,fragmentShader:pbr?classicFragment(output):defaultFragment(output),uniforms,
   vertexColors:pbr&&sparkPbrVertexColorEnabled(r.boolean('vertexColorEnabled'),geometry.hasAttribute('color')),
   ...blend,
   side:r.boolean('base.doubleSided')||cull==='none'?THREE.DoubleSide:cull==='front'?THREE.BackSide:THREE.FrontSide,
   depthTest:r.boolean('base.depthTestEnabled'),depthWrite:r.boolean('base.depthWriteEnabled')});
  material.userData.classicSourceId=node.id;material.userData.sparkMaterialFamily=pbr?'classicPbr':'default';
  material.userData.sparkCompiledProfile=this.profile;
  if(diffuse)material.userData.sparkDiffuseTextureId=diffuse;
  if(sharedFace){
    material.userData.sparkEmissiveTextureId=diffuse;
    bindRecoveredFaceSlotUvs(material,props);
  }
  if(outputBinding)material.userData.sparkOutputContract={...structuredClone(outputBinding),options:output.options};
  this.owned.add(material);return material;
 }
 update(camera:THREE.Camera,nodeState:(id:string)=>LightNodeState|undefined){
  camera.updateMatrixWorld(true);this.lighting.classicCount.value=0;this.lighting.classicAmbient.value.set(0,0,0);
  const graph=this.project.compiled_scenes![this.project.preview.compiled_document!],models:LightModel[]=[];
  for(const object of graph.objects){
   if(!['ambientLightSource','directionalLightSource','pointLightSource','spotLightSource'].includes(object.model))continue;
   const node=compiledNode(this.project,object.pointer),p=JSON.parse(node.properties_json);
   const path=this.editable?this.sourceLights.get(node.id):node.id;
   const state=path?nodeState(path):undefined;
   if(!state)throw new Error(node.name+': missing compiled light transform');
   if(!state.visible||object.base.hidden||!object.base.camera_visibility.frontCamera||!object.base.output_visibility.preview)continue;
   if(object.model==='spotLightSource')throw new Error('Compiled spot lights are not admitted');
   if(!Array.isArray(p.tags)||p.tags.length||!Array.isArray(p.layers)||p.layers.length||
      !Array.isArray(p.renderPassIdentifiers)||p.renderPassIdentifiers.length||
      (p.castShadow!==undefined&&p.castShadow!==false))throw new Error('Compiled tagged/layered/shadow light is not admitted');
   if(p.intensity===undefined||p.intensity===null){
    if(object.model==='ambientLightSource'||object.model==='directionalLightSource')p.intensity=1;
    if(object.model==='pointLightSource')p.intensity=CAPTURED_POINT_LIGHT_INTENSITY_DEFAULT;
   }
   if(!Number.isInteger(p.color)||p.color<0||p.color>0xffffffff||typeof p.intensity!=='number'||!Number.isFinite(p.intensity)||!Number.isFinite(Math.fround(p.intensity)))
    throw new Error('Explicit compiled light ARGB/intensity required');
   const common={color_argb:p.color,intensity:p.intensity};
   if(object.model==='ambientLightSource')models.push({kind:'ambient',...common});
   else if(object.model==='directionalLightSource')models.push({kind:'directional',...common,global_matrix:state.globalMatrix});
   else {
    // The recovered LightInputs record and `sparkLightData` shader implement
    // Spark point falloff. Keep captured omitted constant/linear defaults (1,0)
    // and require z because its quadratic coefficient has no proven whole-
    // vector default.
    const attenuation=authoredPointAttenuation(p.attenuation);
    models.push({kind:'point',...common,global_matrix:state.globalMatrix,
     attenuation:[attenuation.constant,attenuation.linear,attenuation.quadratic]});
   }
  }
  const records=this.core.lightModels({linearize_colors:this.linearizeColors,camera_view:camera.matrixWorldInverse.elements,models});
  this.state=this.core.lightUniforms({use_uniform_block:false,block_available:true,draw_name:'',records,previous:this.state}).state;
  const decoded=decodeLightUniforms(this.state,false);decoded.lights.forEach((x,i)=>this.lighting.classicLights.value[i].fromArray(x));
  this.lighting.classicCount.value=decoded.count;this.lighting.classicAmbient.value.fromArray(decoded.ambient);
  return {records:records.length,qualifying:decoded.count,ambient:decoded.ambient};
 }
 dispose(){for(const m of this.owned)m.dispose();this.owned.clear();this.environments.dispose();}
}

// The camera image stays in the live extraction target. Replacing a missing
// diffuse binding with a tint would cover the underlying face.
export function validExtractedFace(value:PreviewMaterial,props:Record<string,any>,pbr:boolean){
 const shading=props.shadingParams,id=value.diffuse_texture_id;
 return !pbr&&props.lightingEnabled===true&&!!id?.startsWith('image_sourced_texture_model:')&&
   props.diffuseTextureIdentifier===id&&identityDiffuseTransform(value)&&!!shading&&
   ['ambientFactor','diffuseFactor','emissiveFactor','specularFactor'].every(k=>Number.isSafeInteger(shading[k]))&&
   Number.isFinite(shading.shininessFactor)&&shading.shininessFactor>=0&&shading.shininessFactor<=100;
}

/** A single live face extraction may feed both channels. Never assume
 * the same pixels for two different texture IDs or independently mapped UVs. */
export function sharedFaceSlots(value:PreviewMaterial,props:Record<string,any>){
 const id=value.diffuse_texture_id;
 return !!id?.startsWith('image_sourced_texture_model:')&&id===value.emissive_face_texture_id&&
   props.diffuseTextureIdentifier===id&&props.emissiveTextureIdentifier===id&&
   [props.diffuseTextureTransform,props.emissiveTextureTransform].every(t=>
     t?.modelName==='textureTransform'&&!!faceSlotUv(t));
}

export function validStandard(value:PreviewMaterial,props:Record<string,any>,sdk:string,hasImage:boolean){
 const id=props.diffuseTextureIdentifier;
 const direct=!!id&&hasImage&&Object.keys(value.image_textures??{}).length===1&&
   value.image_textures?.diffuse?.texture_id===id&&identityDiffuseTransform(value);
 if(sdk==='170.0'&&(!direct||props.blendMode!=='replace'))return false;
 const shading=props.shadingParams;
 return (sdk==='133.0'||sdk==='170.0')&&props.lightingEnabled===true&&shading?.specularFactor===0xff000000&&
   ['ambientFactor','diffuseFactor','emissiveFactor'].every(k=>Number.isSafeInteger(shading[k]))&&
   Object.entries(props).every(([k,v])=>!k.endsWith('TextureIdentifier')||!v||k==='diffuseTextureIdentifier'&&direct);
}
