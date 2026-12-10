import * as THREE from 'three';
import type {CompatibilityCore,LightUniformState,PreviewMaterial,Project} from './core';
import {EnvironmentRuntime} from './environment-runtime';
import {sparkClassicSurfaceGLSL} from './classic-surface-shader.mjs';
import {sparkEnvironmentSamplingGLSL} from './environment-shader.mjs';
import {savedLightRecords,type LightNodeState} from './saved-light-models';
import {decodeLightUniforms} from './light-uniform-bindings';
import {sparkPbrVertexColorEnabled} from './material-vertex-color.mjs';
import {sourceBlendOptions} from './material-blend';
import {PreservedDefaultMaterials} from './default-gaze-materials';
import {SavedUnlitDefaultMaterials} from './saved-unlit-default-materials';
import {fragmentOutputSource,type RecoveredFragmentOutput,type FragmentOutputSource} from './recovered-fragment-output';

export const vertexShader=`
#include <common>
#include <color_pars_vertex>
varying vec4 classicWorld,classicCamera;
varying vec3 classicNormal;
varying vec2 classicUv;
void main(){
 #include <color_vertex>
 vec4 p=vec4(position,1.0);
 classicWorld=modelMatrix*p;classicCamera=modelViewMatrix*p;
 classicNormal=normalize(normalMatrix*normal);
 classicUv=uv;
 gl_Position=projectionMatrix*classicCamera;
}`;
export const fragmentShader=(output:FragmentOutputSource)=>`
#include <common>
#include <color_pars_fragment>
varying vec4 classicWorld,classicCamera;
varying vec3 classicNormal;
varying vec2 classicUv;
uniform mat4 classicLighting,classicLights[4];uniform vec3 classicAmbient;uniform int classicCount;
uniform bool classicDoubleSided;uniform float classicOpacity,classicAlphaTest;
uniform bool sparkEnvironmentEnabled;
uniform sampler2D sparkDiffuseEnvironment,sparkSpecularEnvironment;
uniform sampler2D sparkPbrColorTexture;uniform bool sparkPbrBaseColorPresent,sparkPbrEmissivePresent;
uniform bool sparkDiffuseRgbd,sparkSpecularRgbd;uniform float sparkSpecularMaxLod;uniform mat3 sparkEnvironmentRotation;
${sparkClassicSurfaceGLSL}
${sparkEnvironmentSamplingGLSL}
${output.declarations}
bool sparkClassicTexturePresent(int slot){
 return (slot==0&&sparkPbrBaseColorPresent)||(slot==4&&sparkPbrEmissivePresent);
}
SparkClassicSample sparkClassicSampleTexture(int slot,vec2 uv,bool explicitLodZero){
 if((slot==0&&sparkPbrBaseColorPresent)||(slot==4&&sparkPbrEmissivePresent))
  return SparkClassicSample(texture2D(sparkPbrColorTexture,uv),true);
 return SparkClassicSample(vec4(0.0),false);
}
SparkClassicSample sparkClassicSampleEnvironment(int slot,vec3 direction,float lod,int mode){
 if(!sparkEnvironmentEnabled)return SparkClassicSample(vec4(0.0),false);
 vec4 sampleValue=slot==0?sparkSampleEnvironmentLod(sparkDiffuseEnvironment,sparkEnvironmentRotation,direction,0.0,0.0,sparkDiffuseRgbd):
  sparkSampleEnvironmentLod(sparkSpecularEnvironment,sparkEnvironmentRotation,direction,lod,sparkSpecularMaxLod,sparkSpecularRgbd);
 return SparkClassicSample(sampleValue,true);
}
void main(){
 SparkClassicSample vertexSample=SparkClassicSample(vec4(1.0),false);
 #if defined(USE_COLOR_ALPHA)
 vertexSample=SparkClassicSample(vColor,true);
 #elif defined(USE_COLOR)
 vertexSample=SparkClassicSample(vec4(vColor,1.0),true);
 #endif
 // Gaze's enabled environment materials have no normal-map sampling. The
 // arbitrary tangent is unobserved by this admitted material subset.
 SparkClassicBasis basis=SparkClassicBasis(classicWorld,classicCamera,classicNormal,vec3(1,0,0));
 SparkClassicFlags flags=SparkClassicFlags(false,false,false,false,classicDoubleSided);
 float shadows[4]=float[4](1.0,1.0,1.0,1.0);
 SparkClassicSurfaceResult r=sparkClassicSceneSurface(basis,classicLighting,classicUv,vertexSample,1.0,1.0,
  gl_FrontFacing,flags,viewMatrix,classicAmbient,classicCount,classicLights,shadows);
 ${output.body}
}`;

/** Development integration of the recovered highest-quality classic path.
 * Caller explicitly chooses the renderer color context. It is not inferred
 * from saved colorEncoding. This owner does not select live Spark feature flags.
 * Source normals, Three hierarchy/view, output transfer, blending, environment
 * orientation/mips and original stage specialization still need native capture.
 * The viewport exposes this as an explicit recovered-lighting preview.
 */
export class ClassicGazeRuntime {
 private environments!:EnvironmentRuntime;
 private ownsEnvironments=false;
 private owned=new Set<THREE.ShaderMaterial>();
 private lighting={classicLights:{value:Array.from({length:4},()=>new THREE.Matrix4())},
  classicAmbient:{value:new THREE.Vector3()},classicCount:{value:0}};
 private state:LightUniformState={ubo:Array(544).fill(0),separate_lights:Array.from({length:4},()=>Array(16).fill(0)),
  separate_shadows:Array.from({length:4},()=>Array(16).fill(0)),separate_count:0,separate_ambient:[0,0,0,0]};
 private defaults?:PreservedDefaultMaterials;
 private unlitDefaults?:SavedUnlitDefaultMaterials;
 private constructor(private project:Project,private core:CompatibilityCore,readonly linearizeColors:boolean){}
 static async load(project:Project,core:CompatibilityCore,linearizeColors:boolean){
  const owner=new ClassicGazeRuntime(project,core,linearizeColors);
  owner.environments=await EnvironmentRuntime.load(project,core);
  owner.ownsEnvironments=true;
  if(owner.environments.issues.length){const issues=owner.environments.issues.join('; ');owner.dispose();throw new Error(issues);}
  return owner;
 }
 /** Borrow the viewport's textures; disposing this owner never disposes them. */
 static borrow(project:Project,core:CompatibilityCore,linearizeColors:boolean,environments:EnvironmentRuntime){
  const owner=new ClassicGazeRuntime(project,core,linearizeColors);owner.environments=environments;return owner;
 }
 /** Admitted reconstruction profile, not a claim about live native overrides. */
 static supports(project:Project):boolean {
  // Source document names vary by project (Gaze uses observer.arproj,
  // GEORDELLZEE uses ramelzee2.arproj). Admit only one unambiguous manifest,
  // then gate on the recovered SDK feature profile below.
  const manifests=project.nodes.filter(n=>n.model==='manifest');
  if(manifests.length!==1)return false;
  const manifest=manifests[0];
  const p=JSON.parse(manifest.properties_json) as Record<string,unknown>;
  const changes=p.additionalEnabledChanges;
  const noExtraChanges=changes===null||(Array.isArray(changes)&&changes.length===0);
  return p.engineSDKVersion==='178.0'&&p.effectUsesGltfPbrShader===false&&noExtraChanges&&
   ['effectPbrClearcoatMaterialExtension','effectPbrSheenMaterialExtension','effectPbrSpecularMaterialExtension'].every(k=>p[k]===false);
 }
 get size(){return this.owned.size;}
 get sourceCount(){return new Set([...this.owned].map(m=>m.userData.classicSourceId)).size;}
 create(value:PreviewMaterial,geometry:THREE.BufferGeometry,outputBinding?:RecoveredFragmentOutput,
  sourceFileTexture?:THREE.Texture,sourceEmissiveTexture?:THREE.Texture,sourceMultiplyTexture?:THREE.Texture):THREE.ShaderMaterial|null {
  if(value.kind!=='pbr'){
   this.unlitDefaults??=new SavedUnlitDefaultMaterials(this.project,this.core,this.linearizeColors,this.lighting);
   const unlit=this.unlitDefaults.create(value,geometry,outputBinding,sourceMultiplyTexture);
   if(unlit){this.owned.add(unlit);return unlit;}
   // Resolve omitted fields from matching original compiler output, without
   // imposing one artwork's defaults on a different project.
   this.defaults??=new PreservedDefaultMaterials(this.project,this.core,this.linearizeColors,this.lighting);
   const material=this.defaults.create(value,geometry,outputBinding,{diffuse:sourceFileTexture,emissive:sourceEmissiveTexture,multiply:sourceMultiplyTexture});if(material)this.owned.add(material);return material;
  }
  const environment=this.environments.uniformsFor(value.source_node_id);if(!environment||value.kind!=='pbr')return null;
  const source=this.project.nodes.find(n=>n.id===value.source_node_id);if(!source)throw new Error('Missing saved material');
  const p=JSON.parse(source.properties_json) as Record<string,unknown>;
  const textureEnabled=(name:string)=>{
   const prefix=name[0].toLowerCase()+name.slice(1);
   return p[`is${name}TextureIdentifierEnabled`]===true||p[`${prefix}TextureEnabled`]===true;
  };
  const baseColorPresent=textureEnabled('BaseColor');
  const emissivePresent=textureEnabled('Emissive');
  for(const [key,enabled] of Object.entries(p)){
   if(enabled!==true||!/texture.*enabled/i.test(key)||/environment/i.test(key))continue;
   if(/^(?:is)?baseColorTexture(?:Identifier)?Enabled$/i.test(key)||
    /^(?:is)?emissiveTexture(?:Identifier)?Enabled$/i.test(key))continue;
   throw new Error(`${source.name}: decoded material texture feature ${key} is not connected to this preview adapter.`);
  }
  let colorTexture:THREE.Texture|null=null;
  const verifyColorTexture=(name:'BaseColor'|'Emissive')=>{
   const prefix=name[0].toLowerCase()+name.slice(1),id=p[`${prefix}TextureName`];
   if(typeof id!=='string'||!id)throw new Error(`${source.name}: ${name} texture has no saved identifier.`);
   const fileBinding=sourceFileTexture?.userData?.sparkSourceFile as {id?:unknown}|undefined;
   if(!sourceFileTexture||fileBinding?.id!==id)
    throw new Error(`${source.name}: packaged ${name} image is unavailable.`);
   if(colorTexture&&colorTexture!==sourceFileTexture)
    throw new Error(`${source.name}: base-color and emissive textures must resolve to the same preserved image.`);
   const uv=geometry.getAttribute('uv'),position=geometry.getAttribute('position');
   if(!uv||uv.itemSize!==2||!position||uv.count!==position.count)
    throw new Error(`${source.name}: source-image sampling requires matching mesh UVs.`);
   const transform=p[`${prefix}TextureTransform`];
   if(transform!==undefined){
    if(!transform||typeof transform!=='object'||Array.isArray(transform))
     throw new Error(`${source.name}: invalid ${name} texture transform.`);
    const t=transform as Record<string,unknown>;
    if((t.offsetU??0)!==0||(t.offsetV??0)!==0||(t.rotation??0)!==0||
     (t.scaleU??1)!==1||(t.scaleV??1)!==1)
     throw new Error(`${source.name}: transformed ${name} texture coordinates are not rendered.`);
   }
   const textureNode=this.project.nodes.find(n=>n.identifier===id&&n.model==='texture');
   if(!textureNode)throw new Error(`${source.name}: missing preserved texture record ${id}.`);
   const textureRecord=JSON.parse(textureNode.properties_json) as Record<string,unknown>;
   if(textureRecord.colorEncoding!=='linear'||typeof textureRecord.assetLocator!=='string'||
    !/\.jpe?g$/i.test(textureRecord.assetLocator)||textureRecord.filter!=='bilinear'||
    textureRecord.hasOfflineMipmaps===true)
    throw new Error(`${source.name}: only the preserved linear bilinear JPEG material profile is admitted.`);
   if(sourceFileTexture.colorSpace!==THREE.LinearSRGBColorSpace)
    throw new Error(`${source.name}: source JPEG color space does not match the saved linear encoding.`);
   colorTexture=sourceFileTexture;
  };
  if(baseColorPresent)verifyColorTexture('BaseColor');
  if(emissivePresent)verifyColorTexture('Emissive');
  const number=(key:string)=>{const x=p[key];if(typeof x!=='number'||!Number.isFinite(x))throw new Error(`Invalid ${key}`);return x;};
  const color=(key:string)=>{const x=p[key];if(typeof x!=='string'||!/^0x[0-9a-f]{8}$/i.test(x))throw new Error(`Invalid ${key}`);return parseInt(x.slice(2),16);};
  const u=this.core.materialUniforms({linearize_colors:this.linearizeColors,base_color_argb:color('baseColorFactor'),
   emissive_argb:p.emissiveEnabled===true?color('emissiveFactor'):0xff000000,emissive_strength:number('emissiveStrength'),
   roughness:number('roughnessFactor'),metallic:number('metallicFactor'),occlusion_strength:number('occlusionStrength'),
   normal_scale:number('normalTextureScale'),specular_color_argb:0xffffffff,sheen_color_argb:0xff000000,
   specular_weight:1,sheen_roughness:0,clearcoat_strength:0,clearcoat_roughness:0,clearcoat_normal_scale:1});
  const output=fragmentOutputSource(this.core,outputBinding,'classicOpacity','classicAlphaTest',p.alphaTestEnabled===true);
  const material=new THREE.ShaderMaterial({name:value.name+' (recovered classic)',vertexShader,fragmentShader:fragmentShader(output),
   uniforms:{...environment,...this.lighting,classicLighting:{value:new THREE.Matrix4().fromArray(u.material_lighting)},
    sparkPbrColorTexture:{value:colorTexture},sparkPbrBaseColorPresent:{value:baseColorPresent},sparkPbrEmissivePresent:{value:emissivePresent},
    classicDoubleSided:{value:value.double_sided},classicOpacity:{value:value.opacity},classicAlphaTest:{value:value.alpha_test}},
   vertexColors:sparkPbrVertexColorEnabled(value.vertex_color_enabled,geometry.hasAttribute('color')),
   // Explicit reconstruction context, consistent with the v170+ capability
   // row for Gaze's saved v178 profile. Live external overrides are unverified.
   ...sourceBlendOptions(value.blend_mode,true),
   side:value.double_sided||value.cull_mode==='none'?THREE.DoubleSide:value.cull_mode==='front'?THREE.BackSide:THREE.FrontSide,
   depthTest:value.depth_test,depthWrite:value.depth_write});
  if(outputBinding)material.userData.sparkOutputContract={...structuredClone(outputBinding),options:output.options};
  material.userData.classicSourceId=value.source_node_id;material.userData.sparkMaterialFamily='classicPbr';
  if(colorTexture)material.userData.sparkNativeTextureSlots={baseColor:baseColorPresent,emissive:emissivePresent,
   id:(sourceFileTexture!.userData.sparkSourceFile as {id:string}).id};
  this.owned.add(material);return material;
 }
 update(camera:THREE.Camera,nodeState:(id:string)=>LightNodeState|undefined){
  camera.updateMatrixWorld(true);
  // On failure clear outputs immediately; stale source lights must not persist.
  this.lighting.classicCount.value=0;this.lighting.classicAmbient.value.set(0,0,0);
  const result=savedLightRecords(this.core,this.project,{linearizeColors:this.linearizeColors,
   cameraView:camera.matrixWorldInverse.elements,camera:'front',output:'preview',nodeState});
  if(result.issues.length)throw new Error(result.issues.map(i=>i.message).join('; '));
  const packed=this.core.lightUniforms({use_uniform_block:false,block_available:true,draw_name:'',records:result.records,previous:this.state});
  this.state=packed.state;const decoded=decodeLightUniforms(this.state,false);
  decoded.lights.forEach((x,i)=>this.lighting.classicLights.value[i].fromArray(x));
  this.lighting.classicCount.value=decoded.count;this.lighting.classicAmbient.value.fromArray(decoded.ambient);
  return {records:result.records.length,qualifying:decoded.count,ambient:decoded.ambient};
 }
 dispose(){for(const material of this.owned)material.dispose();this.owned.clear();if(this.ownsEnvironments)this.environments?.dispose();}
}
