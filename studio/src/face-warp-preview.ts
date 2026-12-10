import * as THREE from 'three';
import {sparkFaceWarpGLSL,sparkImageWarpGLSL} from './face-warp-shader';

/** One BlendShapeToWarpMap surface submission for a shared displacement map.
 * Native image-warp-render-list (0x1413aaab0) iterates every selected shape into
 * the same warp attachment; membership evidence admits all pass-2 facehighs.
 */
export interface FaceWarpProducerFrame {
  base:readonly number[];
  distorted:ArrayLike<number>;
  mvp:THREE.Matrix4;
  visible?:boolean;
}

/** Local research adapter: verified producer/consumer GLSL. Clears the warp map
 * once, then draws every supplied producer with depth test into that attachment
 * (native multi-shape composition). HalfFloat matches native warpMap preferred
 * TextureFormat 0x1d RGBA_F16 (evidence/tinsel-warp-attachment-format-2026-10-30);
 * clear (0.5,0.5,0,0) matches materials 0x1413ab1a0 when shapes are present.
 * Missing-skin restoration remains open. Not a camera-skin underlay; not published.
 */
export class FaceWarpPreview {
 readonly map=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,depthBuffer:true,stencilBuffer:false,
  minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false});
 readonly output=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false,stencilBuffer:false,
  minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false});
 readonly producerCount:number;
 private mapScene=new THREE.Scene();private imageScene=new THREE.Scene();private camera=new THREE.Camera();
 private geometries:THREE.BufferGeometry[]=[];
 private producers:THREE.ShaderMaterial[]=[];
 private triangle=new THREE.BufferGeometry();private disposed=false;
 private consumer=new THREE.ShaderMaterial({
  uniforms:{image:{value:null},displacementMap:{value:this.map.texture},imageTransform:{value:new THREE.Matrix3()}},
  vertexShader:'varying vec2 imageUV;void main(){imageUV=position.xy*.5+.5;gl_Position=vec4(position,1.);}',
  fragmentShader:`uniform sampler2D image,displacementMap;uniform mat3 imageTransform;varying vec2 imageUV;
   ${sparkImageWarpGLSL}
   void main(){vec4 packed=texture2D(displacementMap,imageUV);
    vec2 warped=sparkImageWarpUV(imageUV,packed,true);
    vec4 sampleColor=texture2D(image,(imageTransform*vec3(warped,1.)).xy);
    vec4 warpColor=sparkImageWarpColor(sampleColor,true,packed,true);
    vec4 original=texture2D(image,(imageTransform*vec3(imageUV,1.)).xy);
    gl_FragColor=vec4(mix(original.rgb,warpColor.rgb,warpColor.a),1.);}`,
  depthTest:false,depthWrite:false,blending:THREE.NoBlending,toneMapped:false});
 constructor(sources:readonly THREE.BufferGeometry[],mask:THREE.Texture){
  if(!sources.length)throw new Error('Face warp preview requires at least one producer geometry.');
  this.producerCount=sources.length;
  for(const source of sources){
   if(!source.getAttribute('uv'))throw new Error('Warp producer geometry lacks UVs for FaceWarpAlphaMap.');
   const geometry=source.clone();
   geometry.setAttribute('basePosition',new THREE.Float32BufferAttribute(source.getAttribute('position').array,3));
   const producer=new THREE.ShaderMaterial({
    uniforms:{mvp:{value:new THREE.Matrix4()},alphaMask:{value:mask}},
    vertexShader:`attribute vec3 basePosition;uniform mat4 mvp;varying vec3 displacement;varying vec2 maskUV;
     ${sparkFaceWarpGLSL}
     void main(){SparkFaceWarp result=sparkFaceWarp(mvp,vec4(basePosition,1.),vec4(position,1.),0.,false);
      gl_Position=result.position;displacement=result.color.rgb;maskUV=uv;}`,
    fragmentShader:`uniform sampler2D alphaMask;varying vec3 displacement;varying vec2 maskUV;
     void main(){gl_FragColor=vec4(displacement,texture2D(alphaMask,maskUV).r);}`,
    depthTest:true,depthWrite:true,side:THREE.DoubleSide,blending:THREE.NoBlending,toneMapped:false});
   const mesh=new THREE.Mesh(geometry,producer);mesh.frustumCulled=false;mesh.renderOrder=this.geometries.length;this.mapScene.add(mesh);
   this.geometries.push(geometry);this.producers.push(producer);
  }
  this.triangle.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const quad=new THREE.Mesh(this.triangle,this.consumer);quad.frustumCulled=false;this.imageScene.add(quad);
  this.map.texture.colorSpace=THREE.NoColorSpace;
  // The consumer copies camera texels with texture() and does not decode them.
  // Those values are sRGB. Labeling the target linear made the background pass encode them again.
  this.output.texture.colorSpace=THREE.SRGBColorSpace;
 }
 render(renderer:THREE.WebGLRenderer,frames:readonly FaceWarpProducerFrame[],image:THREE.Texture,
  width:number,height:number):THREE.Texture{
  if(this.disposed)throw Error('Face warp preview is disposed');
  if(frames.length!==this.producerCount)throw Error('Face warp producer frame count mismatch');
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>4096||height>4096)
   throw Error('Invalid face warp preview input');
  for(let i=0;i<frames.length;i++){
   const frame=frames[i],geometry=this.geometries[i],producer=this.producers[i];
   const mesh=this.mapScene.children[i];
   mesh.visible=frame.visible!==false;
   if(!mesh.visible)continue;
   const {base,distorted,mvp}=frame;
   if(base.length!==distorted.length||base.length%3||!base.every(Number.isFinite)||
     !Array.from(distorted).every(Number.isFinite)||!mvp.elements.every(Number.isFinite))
    throw Error('Invalid face warp preview input');
   for(const [name,values] of [['basePosition',base],['position',distorted]] as const){
    let attribute=geometry.getAttribute(name) as THREE.BufferAttribute;
    if(attribute.array.length!==values.length){
     attribute=new THREE.Float32BufferAttribute(Array.from(values),3).setUsage(THREE.DynamicDrawUsage);
     geometry.setAttribute(name,attribute);
    }else{attribute.array.set(values);attribute.needsUpdate=true;}
   }
   producer.uniforms.mvp.value.copy(mvp);
  }
  this.consumer.uniforms.image.value=image;
  this.consumer.uniforms.imageTransform.value.copy(image.matrix);
  this.map.setSize(width,height);this.output.setSize(width,height);
  const previous=renderer.getRenderTarget(),color=renderer.getClearColor(new THREE.Color()),alpha=renderer.getClearAlpha();
  const flags={autoClear:renderer.autoClear,autoClearColor:renderer.autoClearColor,autoClearDepth:renderer.autoClearDepth,autoClearStencil:renderer.autoClearStencil};
  const viewport=renderer.getViewport(new THREE.Vector4()),scissor=renderer.getScissor(new THREE.Vector4()),scissorTest=renderer.getScissorTest();
  try{
   renderer.autoClear=true;renderer.autoClearColor=true;renderer.autoClearDepth=true;renderer.autoClearStencil=false;renderer.setScissorTest(false);
   // One clear, then all pass-2 members into the shared map (native render-list loop).
   renderer.setRenderTarget(this.map);renderer.setClearColor(new THREE.Color(.5,.5,0),0);renderer.render(this.mapScene,this.camera);
   renderer.setRenderTarget(this.output);renderer.setClearColor(0,0);renderer.render(this.imageScene,this.camera);
  }finally{
   renderer.setRenderTarget(previous);renderer.setClearColor(color,alpha);Object.assign(renderer,flags);
   renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(scissorTest);
  }
  return this.output.texture;
 }
 dispose(){
  if(this.disposed)return;this.disposed=true;
  for(const geometry of this.geometries)geometry.dispose();
  for(const producer of this.producers)producer.dispose();
  this.triangle.dispose();this.consumer.dispose();this.map.dispose();this.output.dispose();
 }
}
