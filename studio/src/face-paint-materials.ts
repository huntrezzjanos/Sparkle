import * as THREE from 'three';
import type {CompatibilityCore,PreviewMaterial,Project} from './core';
import {extractionSource,identityDiffuseTransform} from './face-extraction';
import {sparkFacePaintGLSL} from './face-paint-shader';
import {nativeBlendOptions} from './material-blend';
import {linearClampSampler} from './source-file-textures';

/** Original FacePaintMaterial shader and scalar mapping. Camera storage uses
 * the existing RGB adapter, not a claim of native camera/GPU output parity.
 * Source Chandelirium has no additional vertex-shader deformation on these
 * surfaces, so the tracked position is also the vertex base position.
 */
export const facePaintVertexShader=`
uniform mat4 paintVideoProjection;
uniform vec2 paintVideoScale;
varying vec2 paintCameraUv,paintDiffuseUv;
${sparkFacePaintGLSL}
void main(){
 vec4 base=vec4(position,1.0);
 paintCameraUv=sparkFacePaintCameraUv(paintVideoProjection*modelMatrix,base,paintVideoScale);
 paintDiffuseUv=uv;
 gl_Position=projectionMatrix*modelViewMatrix*base;
}`;
export const facePaintFragmentShader=`
uniform sampler2D paintCameraTexture,paintDiffuseTexture;
uniform vec3 paintControls;
uniform float paintOpacity,paintAlphaTest;
uniform bool paintActive;
varying vec2 paintCameraUv,paintDiffuseUv;
${sparkFacePaintGLSL}
void main(){
 vec4 color=paintActive?sparkFacePaintColor(texture2D(paintCameraTexture,paintCameraUv),texture2D(paintDiffuseTexture,paintDiffuseUv),paintControls):vec4(1.0);
 gl_FragColor=vec4(color.rgb,color.a*paintOpacity);
 if(gl_FragColor.a<paintAlphaTest)discard;
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

/** Borrows camera and extraction textures. Viewport owns/disposes each created
 * material; this owner only maintains frame bindings, never copies pixels.
 */
export class FacePaintMaterials {
 private materials=new Set<THREE.ShaderMaterial>();
 private projection={value:new THREE.Matrix4()};
 private scale={value:new THREE.Vector2(1,1)};
 private camera={value:null as THREE.Texture|null};
 private sourceIds=new Set<string>();
 private bindings=new Map<string,{texture:string;controls:number[]}>();
 readonly textureIds=new Set<string>();
 constructor(private project:Project,private core:CompatibilityCore){
  for(const source of Object.values(project.preview.materials).filter(m=>m.kind==='color_paint')){
   const binding=this.validate(source);
   if(binding){this.bindings.set(source.source_node_id,binding);this.textureIds.add(binding.texture);}
  }
 }
 get sourceCount(){return this.sourceIds.size;}
 private validate(source:PreviewMaterial):{texture:string;controls:number[]}|undefined{
  const node=this.project.nodes.find(n=>n.id===source.source_node_id);
  if(!node||node.model!=='colorPaintMaterial')return;
  const p=JSON.parse(node.properties_json);
  if(this.project.preview.compiled_document&&source.omitted_features.includes('compiledColorPaintExtraction')){
   if(!source.diffuse_texture_id)return;
   const controls=this.core.facePaintUniforms({paint_brightness:source.emissive[0],background_influence:source.emissive[1]}).controls;
   return {texture:source.diffuse_texture_id,controls};
  }
  if(source.kind!=='color_paint'||source.blend_mode!=='alpha'||p.blendMode!==undefined||
     p.isDiffuseTextureIdentifierEnabled!==true||!source.diffuse_texture_id||p.diffuseTextureName!==source.diffuse_texture_id||
     !identityDiffuseTransform(source))return;
  for(const key of ['writesToColorBufferAlpha','writesToColorBufferBlue','writesToColorBufferGreen','writesToColorBufferRed'])
   if(p[key]!==true)return;
  for(const key of Object.keys(p))if(/^is.+TextureIdentifierEnabled$/.test(key)&&p[key]===true&&key!=='isDiffuseTextureIdentifierEnabled')
   return;
  // Cross-document image resources are valid in Spark materials (for example
  // Chandelirium's separate Metal_Chrom_Satin material document).
  const texture=this.project.nodes.find(n=>n.identifier===source.diffuse_texture_id);
  if(!texture)return;
  if(texture.model==='image_sourced_texture_model'){
   try{extractionSource(this.project,source.diffuse_texture_id);}catch{return;}
  }else if(texture.model==='texture'){
   const t=JSON.parse(texture.properties_json) as Record<string,unknown>;
   if(typeof t.assetLocator!=='string'||!t.assetLocator.toLowerCase().endsWith('.png')||
      t.excludeFromPackage===true||t.excludeDuringExport===true||t.alphaPremultiplicationMode!==2||!linearClampSampler(t))return;
  }else return;
  if(typeof p.paintBrightness!=='number'||!Number.isFinite(p.paintBrightness)||
     typeof p.backgroundInfluence!=='number'||!Number.isFinite(p.backgroundInfluence))return;
  const controls=this.core.facePaintUniforms({paint_brightness:p.paintBrightness,background_influence:p.backgroundInfluence}).controls;
  if(!Array.isArray(controls)||controls.length!==3||!controls.every(Number.isFinite))return;
  return {texture:source.diffuse_texture_id,controls};
 }
 create(source:PreviewMaterial,geometry:THREE.BufferGeometry):THREE.ShaderMaterial|null {
  const binding=this.bindings.get(source.source_node_id);if(!binding)return null;
  const {controls}=binding,uv=geometry.getAttribute('uv'),position=geometry.getAttribute('position');
  if(!uv||uv.itemSize!==2||!position||uv.count!==position.count)throw new Error('Color paint requires preserved mesh UVs.');
  const material=new THREE.ShaderMaterial({name:source.name+' (recovered face paint)',vertexShader:facePaintVertexShader,fragmentShader:facePaintFragmentShader,
   uniforms:{paintVideoProjection:this.projection,paintVideoScale:this.scale,paintCameraTexture:this.camera,
    paintDiffuseTexture:{value:null},paintActive:{value:false},paintControls:{value:new THREE.Vector3().fromArray(controls)},
    paintOpacity:{value:source.opacity},paintAlphaTest:{value:source.alpha_test}},
   ...nativeBlendOptions(5,true),side:source.double_sided||source.cull_mode==='none'?THREE.DoubleSide:source.cull_mode==='front'?THREE.BackSide:THREE.FrontSide,
   depthTest:source.depth_test,depthWrite:source.depth_write});
  material.userData.sparkMaterialFamily='colorPaint';material.userData.sparkSourceId=source.source_node_id;
  material.userData.sparkDiffuseTextureId=source.diffuse_texture_id;
  this.materials.add(material);this.sourceIds.add(source.source_node_id);return material;
 }
 updateFrame(projection:THREE.Matrix4,scale:readonly number[],camera:THREE.Texture,texture:(id:string)=>THREE.Texture|undefined){
  if(!projection.elements.every(Number.isFinite)||scale.length!==2||!scale.every(Number.isFinite))throw new Error('Invalid color-paint camera projection.');
  // Validate first so a missing source cannot leave a partially updated frame.
  // Reuse the borrowed targets without allocating a bindings array each frame.
  for(const material of this.materials){
   const diffuse=texture(material.userData.sparkDiffuseTextureId);
   if(!diffuse||diffuse.colorSpace!==THREE.LinearSRGBColorSpace)throw new Error('Color paint requires a linear face extraction or packaged diffuse texture.');
  }
  this.projection.value.copy(projection);this.scale.value.fromArray(scale);this.camera.value=camera;
  for(const material of this.materials){material.uniforms.paintDiffuseTexture.value=texture(material.userData.sparkDiffuseTextureId)!;material.uniforms.paintActive.value=true;}
 }
 reset(){
  this.camera.value=null;
  for(const material of this.materials){material.uniforms.paintDiffuseTexture.value=null;material.uniforms.paintActive.value=false;}
 }
 clear(){this.reset();this.materials.clear();this.sourceIds.clear();this.textureIds.clear();}
}
