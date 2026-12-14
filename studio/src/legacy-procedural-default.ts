import * as THREE from 'three';
import type {CompatibilityCore,LightModel,LightUniformState,PreviewMaterial,Project} from './core';
import type {LightNodeState} from './saved-light-models';
import {packDefaultMaterialLighting} from './default-material-uniforms';
import {sparkDefaultSurfaceGLSL} from './default-surface-shader';
import {sparkLightInputsGLSL} from './light-inputs-shader.mjs';
import {decodeLightUniforms} from './light-uniform-bindings';
import {sourceBlendOptions} from './material-blend';
import {authoredPointRange} from './point-light-range';

/** Research adapter for an authored procedural diffuseTextureSlot on a legacy
 * defaultMaterial. The caller supplies explicit shader/color context and current
 * scene transforms. It is not automatically admitted by the public viewport.
 * Native live specializations, shadowing and final transfer remain unverified.
 */
export interface LegacyProceduralDiffuse {
 // Vertex shader must populate legacyWorld/legacyCamera (vec4), legacyNormal
 // (vec3) and legacyUv (vec2), plus any varyings used by the diffuse graph.
 vertexShader:string;
 declarations:string;
 // Must define vec4 sparkProceduralDiffuse(vec2 uv).
 diffuseFunction:string;
 uniforms:Record<string,THREE.IUniform>;
}

export function legacyProceduralDefault(project:Project,source:PreviewMaterial,core:CompatibilityCore,
 graph:LegacyProceduralDiffuse,linearizeColors:boolean,nodeState:(id:string)=>LightNodeState|undefined){
 const node=project.nodes.find(n=>n.id===source.source_node_id);
 if(!node||node.model!=='defaultMaterial')throw Error('Expected preserved legacy defaultMaterial');
 const p=JSON.parse(node.properties_json) as Record<string,unknown>;
 const defaults=core.compiledMaterialDefaults('defaultMaterial').fields;
 const number=(value:unknown,key:string)=>{
  if(typeof value!=='number'||!Number.isFinite(value))throw Error('Invalid legacy material/light '+key);
  return value;
 };
 const color=(value:unknown,key:string)=>{
  const n=number(value,key);if(!Number.isSafeInteger(n)||n<0||n>0xffffffff)throw Error('Invalid ARGB '+key);return n;
 };
 if(typeof p.lightingEnabled!=='boolean'||typeof p.emissiveEnabled!=='boolean')throw Error('Explicit legacy lighting flags required');
 if(Object.keys(p).some(k=>/^is.+TextureIdentifierEnabled$/.test(k)&&p[k]===true))
  throw Error('Additional legacy texture inputs are not admitted by this adapter');
 const specular=color(p.specularFactor??defaults['base.shadingParams.specularFactor'].value,'specularFactor');
 const ambient=color(p.ambientFactor??defaults['base.shadingParams.ambientFactor'].value,'ambientFactor');
 const u=core.materialUniforms({linearize_colors:linearizeColors,
  base_color_argb:color(p.diffuseFactor,'diffuseFactor'),emissive_argb:p.emissiveEnabled?color(p.emissiveFactor,'emissiveFactor'):0xff000000,
  specular_color_argb:specular,sheen_color_argb:ambient,emissive_strength:1,roughness:1,metallic:0,occlusion_strength:1,
  normal_scale:1,specular_weight:1,sheen_roughness:0,clearcoat_strength:0,clearcoat_roughness:0,clearcoat_normal_scale:1});
 const packed=packDefaultMaterialLighting([
  new Float32Array(u.material_lighting.slice(0,3)),new Float32Array(u.extended_material_lighting.slice(4,7)),
  new Float32Array(u.material_lighting.slice(8,11)),new Float32Array(u.extended_material_lighting.slice(0,3)),
 ],new Float32Array([number(p.shininessFactor,'shininessFactor')/100]));
 const lightNodes=project.preview.nodes.filter(n=>['ambient_light_source_model','directional_light_source_model','point_light_source_model','spot_light_source_model'].includes(n.model)).map(n=>{
  const original=project.nodes.find(x=>x.id===n.id);if(!original)throw Error('Missing legacy light source');
  const fields=JSON.parse(original.properties_json);
  if(n.model==='spot_light_source_model')throw Error('Legacy spotlight angle conversion is not admitted');
  if(fields.castShadow===true||(fields.tags?.length??0)>0)throw Error('Legacy shadow/tagged lighting is not admitted');
  const common={color_argb:color(fields.color,'light color'),intensity:number(fields.intensity,'light intensity')};
  const attenuation=n.model==='point_light_source_model'?
   [number(fields.attenuationConstant,'constant'),number(fields.attenuationLinear,'linear'),authoredPointRange(project,fields)??number(fields.attenuationQuadratic,'quadratic')]:undefined;
  return {id:n.id,model:n.model,common,attenuation};
 });
 const lights={classicLights:{value:Array.from({length:4},()=>new THREE.Matrix4())},
  classicAmbient:{value:new THREE.Vector3()},classicCount:{value:0}};
 let state:LightUniformState={ubo:Array(544).fill(0),separate_lights:Array.from({length:4},()=>Array(16).fill(0)),
  separate_shadows:Array.from({length:4},()=>Array(16).fill(0)),separate_count:0,separate_ambient:[0,0,0,0]};
 const fragmentShader=`
${graph.declarations}
varying vec4 legacyWorld,legacyCamera;
varying vec3 legacyNormal;
varying vec2 legacyUv;
uniform mat4 defaultLighting,classicLights[4];
uniform vec3 classicAmbient;
uniform int classicCount;
uniform bool defaultLightingEnabled,defaultDoubleSided;
uniform float defaultOpacity,defaultAlphaTest;
${sparkDefaultSurfaceGLSL}
${sparkLightInputsGLSL}
${graph.diffuseFunction}
SparkDefaultSample sparkDefaultSampleTexture(int slot,vec2 uv){
 if(slot==0)return SparkDefaultSample(sparkProceduralDiffuse(uv),true);
 return SparkDefaultSample(vec4(0.0),false);
}
void main(){
 SparkDefaultLight lights[4];float shadows[4];
 for(int i=0;i<4;i++){
  lights[i]=SparkDefaultLight(vec3(0.0),vec3(0.0));shadows[i]=1.0;
  if(classicCount>i){SparkLightData d=sparkLightData(sparkUnpackLight(classicLights[i]),legacyCamera.xyz);lights[i]=SparkDefaultLight(d.direction,d.color);}
 }
 SparkDefaultBasis basis=SparkDefaultBasis(legacyWorld,legacyCamera,legacyNormal,vec3(1,0,0));
 SparkDefaultResult r=sparkDefaultSurface(basis,defaultLighting,legacyUv,1.0,vec3(1.0),2,
  defaultLightingEnabled,defaultDoubleSided,gl_FrontFacing,classicAmbient,classicCount,lights,shadows);
 gl_FragColor=vec4(r.color.rgb,r.color.a*defaultOpacity);
 if(gl_FragColor.a<defaultAlphaTest)discard;
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <premultiplied_alpha_fragment>
}`;
 const material=new THREE.ShaderMaterial({name:source.name+' (legacy procedural default research)',
  vertexShader:graph.vertexShader,fragmentShader,uniforms:{...graph.uniforms,...lights,
   defaultLighting:{value:new THREE.Matrix4().fromArray(packed)},defaultLightingEnabled:{value:p.lightingEnabled},
   defaultDoubleSided:{value:source.double_sided},defaultOpacity:{value:source.opacity},defaultAlphaTest:{value:source.alpha_test}},
  ...sourceBlendOptions(source.blend_mode,true),depthTest:source.depth_test,depthWrite:source.depth_write,
  side:source.double_sided||source.cull_mode==='none'?THREE.DoubleSide:source.cull_mode==='front'?THREE.BackSide:THREE.FrontSide,toneMapped:false});
 material.onBeforeRender=(_renderer,_scene,camera)=>{
  const models:LightModel[]=[];
  for(const n of lightNodes){
   const transform=nodeState(n.id);if(!transform)throw Error('Missing live legacy light transform');
   if(!transform.visible)continue;
   if(n.model==='ambient_light_source_model')models.push({kind:'ambient',...n.common});
   else if(n.model==='directional_light_source_model')models.push({kind:'directional',...n.common,global_matrix:transform.globalMatrix});
   else models.push({kind:'point',...n.common,global_matrix:transform.globalMatrix,attenuation:n.attenuation!});
  }
  const records=core.lightModels({linearize_colors:linearizeColors,camera_view:camera.matrixWorldInverse.elements,models});
  const result=core.lightUniforms({use_uniform_block:false,block_available:true,draw_name:'',records,previous:state});state=result.state;
  const decoded=decodeLightUniforms(state,false);
  decoded.lights.forEach((m,i)=>lights.classicLights.value[i].fromArray(m));
  lights.classicAmbient.value.fromArray(decoded.ambient);lights.classicCount.value=decoded.count;
  material.uniformsNeedUpdate=true;
  material.userData.legacyLightState={sourceModels:models.length,selected:result.selected_source_indices,count:decoded.count,ambient:decoded.ambient};
 };
 material.userData.sparkMaterialFamily='legacyProceduralDefaultResearch';
 material.userData.sourceMaterial=node.identifier;
 material.userData.linearizeColors=linearizeColors;
 material.userData.defaultSpecular={argb:specular,source:p.specularFactor===undefined?'captured-v181-constructor':'explicit-source'};
 return material;
}
