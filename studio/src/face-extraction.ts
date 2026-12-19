import * as THREE from 'three';
import type {PreviewMaterial,Project,TextureColorSelection} from './core';
import {sparkTextureColorGLSL} from './texture-color-shader';

/** Explicit native sampling state. The caller establishes upload orientation
 * and storage color space; neither can be inferred from a Three texture. */
export interface CameraTextureSampling {transform:readonly number[];color:TextureColorSelection}

/** Resolve both directions of the saved extraction binding. Never bind by name. */
export function extractionSource(project:Project,textureId:string):string {
  const compiled=project.preview.compiled_document;
  if(compiled){
    const graph=project.compiled_scenes?.[compiled];
    const textures=graph?.textures.filter(t=>t.identifier===textureId&&t.model==='souceImageRegionTexture');
    if(textures?.length!==1||!textures[0].source_identifier)throw new Error('Compiled face texture reference is unresolved.');
    const sources=graph!.objects.filter(n=>n.base.identifier===textures[0].source_identifier);
    const source=sources.length===1?project.preview.nodes.find(n=>n.id===compiled+'#'+sources[0].pointer):undefined;
    if(!source?.face?.extracted_texture_ids.includes(textureId)||source.face.resolution!=='high'||source.face.draw_halo||source.face.face_id!==0)
      throw new Error('Compiled face extraction requires an admitted high-resolution, halo-off source.');
    return source.id;
  }
  const textures=project.nodes.filter(n=>n.identifier===textureId);
  if(textures.length!==1||textures[0].model!=='image_sourced_texture_model')throw new Error('Face texture reference is unresolved.');
  const properties=JSON.parse(textures[0].properties_json);
  const sources=project.nodes.filter(n=>n.identifier===properties.sourceSceneObjectIdentifier);
  if(sources.length!==1)throw new Error('Face extraction source is unresolved.');
  const node=project.preview.nodes.find(n=>n.id===sources[0].id);
  if(!node?.face?.extracted_texture_ids.includes(textureId)||node.face.resolution!=='high'||node.face.draw_halo||node.face.face_id!==0)
    throw new Error('Face extraction requires the preserved high-resolution, halo-off source.');
  return node.id;
}

/** Spark TextureTransform stores per-slot tiling and an offset in UV units. */
export function faceSlotUv(record:Record<string,unknown>|undefined):THREE.Vector4|undefined {
  if(!record||Object.keys(record).some(key=>!['modelName','scaleU','scaleV','offsetU','offsetV','rotation'].includes(key))
    ||(record.rotation??0)!==0)return;
  const values=[record.scaleU??1,record.scaleV??1,record.offsetU??0,record.offsetV??0];
  if(!values.every((n):n is number=>typeof n==='number'&&Number.isFinite(Math.fround(n))))return;
  return new THREE.Vector4(...values);
}

/** Apply a per-material UV transform without changing the shared face render target. */
export function bindFaceSlotUv(material:THREE.Material,role:'diffuse'|'emissive',uv:THREE.Vector4){
  if(uv.x===1&&uv.y===1&&uv.z===0&&uv.w===0)return;
  const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
  const varying=role==='diffuse'?'vMapUv':'vEmissiveMapUv';
  const define=role==='diffuse'?'USE_MAP':'USE_EMISSIVEMAP';
  const uniform=role==='diffuse'?'sparkFaceDiffuseUv':'sparkFaceEmissiveUv';
  material.onBeforeCompile=(shader,renderer)=>{
    previous.call(material,shader,renderer);
    shader.uniforms[uniform]={value:uv};
    shader.vertexShader='uniform vec4 '+uniform+';\n'+shader.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\n#ifdef '+define+'\n'+varying+'='+varying+'*'+uniform+'.xy+'+uniform+'.zw;\n#endif');
  };
  material.customProgramCacheKey=()=>key+'|face-uv-'+role;
  material.needsUpdate=true;
}

export function bindRecoveredFaceSlotUvs(material:THREE.ShaderMaterial,props:Record<string,any>){
  for(const [slot,transform] of [['Diffuse',props.diffuseTextureTransform],['Emissive',props.emissiveTextureTransform]] as const){
    const uv=faceSlotUv(transform);
    if(!uv||uv.x===1&&uv.y===1&&uv.z===0&&uv.w===0)continue;
    const sampler='default'+slot+'Texture',uniform='default'+slot+'Uv';
    material.uniforms[uniform]={value:uv};
    material.fragmentShader='uniform vec4 '+uniform+';\n'+material.fragmentShader.replace(
      'texture2D('+sampler+',uv)','texture2D('+sampler+',uv*'+uniform+'.xy+'+uniform+'.zw)');
  }
}

export function identityDiffuseTransform(material:PreviewMaterial):boolean {
  const t=material.diffuse_texture_transform;
  if(t==null)return true;
  const expected:Record<string,number>={offsetU:0,offsetV:0,rotation:0,scaleU:1,scaleV:1};
  return Object.keys(t).every(k=>k in expected)&&Object.entries(expected).every(([k,v])=>t[k]===undefined||t[k]===v);
}

// Preserved SourceImageRegionTexture3d + texture2d sampleImpl. The latter
// marks transformed UV as fragment before sampling: divide precedes varying.
export const extractionVertexShader=`
uniform mat4 sourceMvp;
uniform vec2 videoScale;
uniform vec2 texCoordOffset;
uniform mat3 cameraTextureTransform;
varying vec2 sampleUv;
void main(){
  gl_Position=vec4(2.0*((uv+texCoordOffset)-0.5),0.0,1.0);
  vec4 projected=sourceMvp*vec4(position,1.0);
  vec2 cameraUv=(projected.xy/projected.w)*videoScale*0.5+0.5;
  sampleUv=(cameraTextureTransform*vec3(cameraUv,1.0)).xy;
}`;
export const extractionFragmentShader=`
uniform sampler2D cameraTexture;
uniform int cameraColorMode;
varying vec2 sampleUv;
${sparkTextureColorGLSL}
void main(){gl_FragColor=sparkTextureColor(texture2D(cameraTexture,sampleUv),cameraColorMode);}
`;

/** Recorded RGB adapter. Native YUV conversion and GPU pixel parity remain open. */
export class FaceExtraction {
  // v181 storage setup 141e78380 and native-sampler.json: linear min/mag,
  // no mipmaps, clamp S/T. Native camera-provider sampling is a separate path.
  readonly target=new THREE.WebGLRenderTarget(1024,1024,{depthBuffer:false,stencilBuffer:false,
    minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false,
    wrapS:THREE.ClampToEdgeWrapping,wrapT:THREE.ClampToEdgeWrapping});
  private material=new THREE.ShaderMaterial({vertexShader:extractionVertexShader,fragmentShader:extractionFragmentShader,
    uniforms:{sourceMvp:{value:new THREE.Matrix4()},videoScale:{value:new THREE.Vector2(1,1)},
      texCoordOffset:{value:new THREE.Vector2(0,-1/1024)},cameraTextureTransform:{value:new THREE.Matrix3()},cameraTexture:{value:null},cameraColorMode:{value:0}},
    // Extraction's fresh draw state replaces the material state at 141e21c10;
    // 141e23110 emits blendEnabled=0 (native-attachment-state.json).
    depthTest:false,depthWrite:false,side:THREE.DoubleSide,blending:THREE.NoBlending,toneMapped:false});
  private scene=new THREE.Scene();
  private camera=new THREE.Camera();
  private geometry:THREE.BufferGeometry;
  constructor(source:THREE.BufferGeometry){
    this.geometry=source.clone();this.target.texture.colorSpace=THREE.LinearSRGBColorSpace;
    const mesh=new THREE.Mesh(this.geometry,this.material);mesh.frustumCulled=false;this.scene.add(mesh);
  }
  render(renderer:THREE.WebGLRenderer,positions:number[],mvp:THREE.Matrix4,scale:number[],image:THREE.Texture,sampling?:CameraTextureSampling){
    if(sampling){
      if(sampling.transform.length!==9||!Array.from(sampling.transform).every(x=>Number.isFinite(x)&&Number.isFinite(Math.fround(x))))throw new Error('Camera texture transform must have nine finite float32 components.');
      if(!Number.isInteger(sampling.color.mode)||sampling.color.mode<0||sampling.color.mode>4)throw new Error('Unsupported camera color decoder.');
    }
    let attribute=this.geometry.getAttribute('position') as THREE.BufferAttribute;
    if(attribute.array.length!==positions.length){attribute=new THREE.Float32BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage);this.geometry.setAttribute('position',attribute);}
    else {attribute.array.set(positions);attribute.needsUpdate=true;}
    this.material.uniforms.sourceMvp.value.copy(mvp);
    this.material.uniforms.videoScale.value.set(scale[0],scale[1]);
    this.material.uniforms.cameraTexture.value=image;
    if(sampling)this.material.uniforms.cameraTextureTransform.value.fromArray(Array.from(sampling.transform,Math.fround));
    else this.material.uniforms.cameraTextureTransform.value.identity();
    this.material.uniforms.cameraColorMode.value=sampling?.color.mode??0;
    const previous=renderer.getRenderTarget(),color=renderer.getClearColor(new THREE.Color()),alpha=renderer.getClearAlpha();
    const {autoClear,autoClearColor,autoClearDepth,autoClearStencil}=renderer;
    try{
      renderer.setRenderTarget(this.target);renderer.setClearColor(0,0);
      // Original attachment action 2 clears RGBA to zero. Do not inherit a
      // disabled color clear from another pass; this target has no depth/stencil.
      renderer.autoClear=true;renderer.autoClearColor=true;renderer.autoClearDepth=false;renderer.autoClearStencil=false;
      renderer.render(this.scene,this.camera);
    }finally{
      renderer.setRenderTarget(previous);renderer.setClearColor(color,alpha);
      Object.assign(renderer,{autoClear,autoClearColor,autoClearDepth,autoClearStencil});
    }
  }
  dispose(){this.geometry.dispose();this.material.dispose();this.target.dispose();}
}
