import * as THREE from 'three';
import type {CompatibilityCore,PreviewMaterial,Project} from './core';
import {assetBytes} from './compiled-values';
import {vertexShader,fragmentShader} from './default-gaze-materials';
import {packDefaultMaterialLighting} from './default-material-uniforms';
import {sourceBlendOptions} from './material-blend';
import {extractionSource,identityDiffuseTransform} from './face-extraction';
import {fragmentOutputSource,type RecoveredFragmentOutput} from './recovered-fragment-output';

/** Saved unlit default-material branch, independent of any artwork catalog.
 * The original DefaultMaterial128 unlit branch returns diffuse, bypassing
 * emission, ambient, specular and shininess. Do not infer their missing defaults
 * from this branch or admit lit materials without their own source evidence.
 */
export class SavedUnlitDefaultMaterials {
 private verified=new Set<string>();
 constructor(private project:Project,private core:CompatibilityCore,private linearizeColors:boolean,
  private lights:Record<string,THREE.IUniform>){}
 create(value:PreviewMaterial,geometry:THREE.BufferGeometry,binding?:RecoveredFragmentOutput,multiplyTexture?:THREE.Texture):THREE.ShaderMaterial|null {
  const node=this.project.nodes.find(n=>n.id===value.source_node_id);
  if(!this.project.package||this.project.versions.length!==1||this.project.versions[0]!==178||
     node?.model!=='defaultMaterial'||node.pointer!==''||!node.document.endsWith('.material'))return null;
  const p=JSON.parse(node.properties_json) as Record<string,unknown>;
  if(p.lightingEnabled!==false)return null;
  if(p.colorEncoding!=='linear'||p.vertexColorEnabled===true)throw new Error('Unsupported saved unlit color context');
  if(!this.verified.has(node.document)){
   const doc=this.project.source_documents[node.document];
   const asset=this.core.packageAssets(this.project.package,[node.document])[node.document];
   if(!doc||asset.sha256!==doc.original_sha256||new TextDecoder('utf-8',{fatal:true}).decode(assetBytes(asset.data_hex))!==doc.original_json)
    throw new Error('Saved unlit material differs from its preserved archive: '+node.document);
   const original=JSON.parse(doc.original_json);
   if(original.identifier!==node.identifier||original.modelName!=='defaultMaterial')throw new Error('Saved unlit material identity mismatch');
   this.verified.add(node.document);
  }
  const boolean=(key:string)=>{const v=p[key];if(typeof v!=='boolean')throw new Error('Explicit saved unlit flag required: '+key);return v;};
  const number=(key:string)=>{const v=p[key];if(typeof v!=='number'||!Number.isFinite(v)||!Number.isFinite(Math.fround(v)))throw new Error('Invalid saved unlit number: '+key);return v;};
  for(const slot of ['Emissive','Normal','Reflective','Specular'])
   if(boolean('is'+slot+'TextureIdentifierEnabled'))throw new Error('Saved unlit texture slot is not connected: '+slot);
  const multiply=boolean('isMultiplyTextureIdentifierEnabled');
  let multiplyMode=2;
  if(multiply){
   const id=p.multiplyTextureName,transform=p.multiplyTextureTransform;
   if(typeof id!=='string'||p.multiplyMode!==2||typeof p.invertMultiply!=='boolean')
    throw new Error('Saved unlit multiply slot is outside the recovered alpha-only profile');
   if(transform!==undefined&&(!transform||typeof transform!=='object'||Array.isArray(transform)||
      !identityDiffuseTransform({...value,diffuse_texture_transform:transform as Record<string,unknown>})))
    throw new Error('Saved unlit multiply transform is unsupported');
   const textureNode=this.project.nodes.find(candidate=>candidate.identifier===id&&candidate.document===node.document&&
    ['texture','dependent_texture_model'].includes(candidate.model));
   if(!textureNode)throw new Error('Saved unlit multiply input is not a same-document image texture');
   const path=(JSON.parse(textureNode.properties_json) as Record<string,unknown>).assetLocator;
   const locator=textureNode.model==='dependent_texture_model'&&typeof path==='string'&&!path.includes('/')?'internal/'+path:path;
   const file=multiplyTexture?.userData.sparkSourceFile;
   if(typeof path!=='string'||!multiplyTexture||file?.id!==id||file.locator!==locator)
    throw new Error('Saved unlit multiply image is unavailable or has changed');
   multiplyMode=p.invertMultiply?3:2;
  }
  for(const channel of ['Alpha','Blue','Green','Red'])
   if(!boolean('writesToColorBuffer'+channel))throw new Error('Partial saved color masks are not implemented');
  const diffuse=boolean('isDiffuseTextureIdentifierEnabled');
  if(diffuse||multiply){
   const uv=geometry.getAttribute('uv');
   if(!uv||uv.itemSize!==2||uv.count!==geometry.getAttribute('position')?.count)throw new Error('Saved unlit texture input needs source UVs');
  }
  if(diffuse){
   if(typeof p.diffuseTextureName!=='string'||p.diffuseTextureName!==value.diffuse_texture_id||!identityDiffuseTransform(value))
    throw new Error('Saved unlit diffuse binding or transform mismatch');
   if(p.diffuseTextureTransform!==undefined&&(!p.diffuseTextureTransform||typeof p.diffuseTextureTransform!=='object'||Array.isArray(p.diffuseTextureTransform)||
      !identityDiffuseTransform({...value,diffuse_texture_transform:p.diffuseTextureTransform as Record<string,unknown>})))
    throw new Error('Saved unlit diffuse source transform is unsupported');
   extractionSource(this.project,p.diffuseTextureName);
  }
  if(typeof p.diffuseFactor!=='string'||!/^0x[0-9a-f]{8}$/i.test(p.diffuseFactor))throw new Error('Explicit saved diffuse ARGB required');
  const converted=this.core.materialUniforms({linearize_colors:this.linearizeColors,base_color_argb:parseInt(p.diffuseFactor.slice(2),16),
   emissive_argb:0xff000000,specular_color_argb:0xff000000,sheen_color_argb:0xff000000,
   emissive_strength:1,roughness:1,metallic:0,occlusion_strength:1,normal_scale:1,
   specular_weight:1,sheen_roughness:0,clearcoat_strength:0,clearcoat_roughness:0,clearcoat_normal_scale:1});
  const zero=new Float32Array(3),lighting=packDefaultMaterialLighting([zero,zero,new Float32Array(converted.material_lighting.slice(8,11)),zero],new Float32Array([0]));
  const enabled=boolean('alphaTestEnabled'),threshold=number('alphaTestThreshold');
  const output=fragmentOutputSource(this.core,binding,'defaultOpacity','defaultAlphaTest',enabled);
  const blend=sourceBlendOptions(value.blend_mode,true);
  if(diffuse&&value.blend_mode==='alpha')Object.assign(blend,{transparent:false});
  const material=new THREE.ShaderMaterial({name:value.name+' (recovered unlit default)',vertexShader,fragmentShader:fragmentShader(output),
   uniforms:{...this.lights,defaultLighting:{value:new THREE.Matrix4().fromArray(lighting)},
    defaultNormalScale:{value:new THREE.Vector3(1,1,1)},defaultLightingEnabled:{value:false},
    defaultSolidSpecular:{value:new THREE.Vector4(1,1,1,1)},defaultSolidSpecularPresent:{value:false},
    defaultDiffuseTexture:{value:null},defaultDiffusePresent:{value:false},
    defaultMultiplyTexture:{value:multiply?multiplyTexture??null:null},defaultMultiplyPresent:{value:multiply&&!!multiplyTexture},defaultMultiplyMode:{value:multiplyMode},
    defaultEmissiveTexture:{value:null},defaultEmissivePresent:{value:false},
    defaultDoubleSided:{value:boolean('doubleSided')},defaultOpacity:{value:number('transparency')},defaultAlphaTest:{value:threshold}},
   ...blend,side:value.double_sided||value.cull_mode==='none'?THREE.DoubleSide:value.cull_mode==='front'?THREE.BackSide:THREE.FrontSide,
   depthTest:boolean('readDepth'),depthWrite:boolean('writeDepth')});
  material.userData.classicSourceId=node.id;material.userData.sparkMaterialFamily='default';
  if(diffuse)material.userData.sparkDiffuseTextureId=value.diffuse_texture_id;
  if(binding)material.userData.sparkOutputContract={...structuredClone(binding),options:output.options};
  material.userData.sparkDefaultEvidence={profile:'saved-sdk178-unlit-default',document:node.document,
   source_sha256:this.project.source_documents[node.document].original_sha256,linearizeColors:this.linearizeColors,
   unusedLightingFields:'Emission, ambient, specular and shininess are bypassed by the original unlit branch.'};
  return material;
 }
}
