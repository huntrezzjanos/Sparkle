import * as THREE from 'three';
import type {Project} from './core';
import {authoredRetouchSurfaces,type AuthoredRetouchMask} from './authored-retouch';
import type {authoredFaceProcessors} from './authored-face-passes';

export interface RetouchSurface {node:string;texture:string;intensity:number;fullFrame:boolean;authored?:AuthoredRetouchMask}

/** The retouchingProcessor face writes a mask. It never draws opaque skin into the main scene. */
export function retouchSurfaces(project:Project,authoredPasses?:ReturnType<typeof authoredFaceProcessors>):RetouchSurface[]{
  const doc=project.preview.compiled_document,graph=doc&&project.compiled_scenes?.[doc];
  if(!doc)return authoredRetouchSurfaces(project,authoredPasses);
  if(!graph)return [];
  const materials=new Map(graph.materials.filter(m=>m.model==='retouchingMaterial').map(m=>[m.identifier,m]));
  const props=new Map(project.nodes.filter(n=>n.document===doc).map(n=>[n.pointer,n]));
  const result:RetouchSurface[]=[];
  for(const object of graph.objects){
    const m=materials.get(object.base.material_identifier);
    if(!m||object.base.render_pass!=='retouchingProcessor'||object.base.hidden||object.face?.face_id_decimal!=='0')continue;
    const source=props.get(m.pointer);if(!source)continue;
    const p=JSON.parse(source.properties_json),texture=p.diffuseTextureIdentifier??p.diffuseTextureName;
    if(typeof texture!=='string'||typeof p.skinSmoothingFactor!=='number'||p.skinSmoothingFactor<=0||p.skinSmoothingFactor>1||
      (p.fullScreen!==undefined&&typeof p.fullScreen!=='boolean'))continue;
    result.push({node:doc+'#'+object.pointer,texture,intensity:p.skinSmoothingFactor,fullFrame:p.fullScreen===true});
  }
  return result;
}

const vertex='varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}';
const uniforms=(map:Record<string,unknown>)=>Object.fromEntries(Object.entries(map).map(([k,v])=>[k,{value:v}]));
function shader(body:string,values:Record<string,unknown>){
  return new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:body,uniforms:uniforms(values),
    depthWrite:false,depthTest:false,blending:THREE.NoBlending,toneMapped:false});
}
function target(){
  return new THREE.WebGLRenderTarget(1,1,{depthBuffer:false,stencilBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
}
const preamble='varying vec2 at;uniform sampler2D pixels;uniform vec2 stepUV;';
const four='vec4 box4(sampler2D tex,vec2 st,vec2 d){return .25*(texture2D(tex,st-d)+texture2D(tex,st+d)+texture2D(tex,st+vec2(d.x,-d.y))+texture2D(tex,st+vec2(-d.x,d.y)));}';

/** Six v181 retouching templates, with the face mask projected by the same
 * camera as the main geometry. Intermediate textures are shared across frames. */
export class FaceRetouch {
  private readonly scene=new THREE.Scene();
  private readonly maskScene=new THREE.Scene();
  private readonly camera=new THREE.Camera();
  private readonly quad:THREE.Mesh<THREE.PlaneGeometry,THREE.ShaderMaterial>=
    new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial());
  private readonly maskGeometry:THREE.BufferGeometry;
  private readonly maskMesh:THREE.Mesh;
  private readonly maskShader:THREE.ShaderMaterial;
  private readonly targets=Array.from({length:6},target);
  private readonly mean2=shader(preamble+'uniform mat3 crop;void main(){vec3 p=sRGBTransferOETF(texture2D(pixels,(crop*vec3(at,1.)).xy)).rgb;gl_FragColor=vec4(p,dot(p,vec3(.2989,.587,.114)));}',{pixels:null,crop:new THREE.Matrix3()});
  private readonly mean8=shader(preamble+four+'void main(){gl_FragColor=box4(pixels,at,stepUV);}',{pixels:null,stepUV:new THREE.Vector2()});
  private readonly coefficients=shader(preamble+`uniform float intensity;
    void main(){vec4 mean=vec4(0.),corr=vec4(0.);
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec4 s=texture2D(pixels,at+vec2(float(x),float(y))*stepUV);mean+=s;corr+=s.a*s;}
      mean/=9.;float variance=corr.a/9.-mean.a*mean.a;float e=.015+.02*intensity;
      float a=max(0.,variance/(variance+e*e));gl_FragColor=vec4(mean.rgb*(1.-a),a);}`,{pixels:null,stepUV:new THREE.Vector2(),intensity:0});
  private readonly average=shader(preamble+`void main(){vec4 sum=vec4(0.);
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)sum+=texture2D(pixels,at+vec2(float(x),float(y))*stepUV);gl_FragColor=sum/9.;}`,{pixels:null,stepUV:new THREE.Vector2()});
  private readonly composite=shader(preamble+four+`uniform mat3 crop;uniform sampler2D coefficients,halfMean,faceMask;uniform float floorMask;
    void main(){vec3 src=sRGBTransferOETF(texture2D(pixels,(crop*vec3(at,1.)).xy)).rgb;
      vec4 ba=texture2D(coefficients,at);float mask=max(floorMask,texture2D(faceMask,at).r);
      vec3 smoothed=mix(src,ba.rgb+ba.a*src,mask);
      vec3 color=smoothed+mask*.56*(src-box4(halfMean,at,stepUV).rgb);
      gl_FragColor=sRGBTransferEOTF(vec4(clamp(color,0.,1.),1.));}`,{pixels:null,crop:new THREE.Matrix3(),coefficients:null,halfMean:null,faceMask:null,floorMask:0,stepUV:new THREE.Vector2()});
  private readonly mvp=new THREE.Matrix4();
  private positions:readonly number[]|undefined;

  constructor(private readonly config:RetouchSurface,geometry:THREE.BufferGeometry,private readonly mask:THREE.Texture,private readonly source:THREE.Object3D){
    this.maskGeometry=geometry.clone();
    const attr=this.maskGeometry.getAttribute('position') as THREE.BufferAttribute;
    attr.setUsage(THREE.DynamicDrawUsage);
    this.maskShader=new THREE.ShaderMaterial({uniforms:uniforms({faceMvp:this.mvp,mask}),
      vertexShader:'uniform mat4 faceMvp;varying vec2 at;void main(){at=uv;gl_Position=faceMvp*vec4(position,1.);}',
      fragmentShader:'uniform sampler2D mask;varying vec2 at;void main(){gl_FragColor=vec4(texture2D(mask,at).rrr,1.);}',
      blending:THREE.NoBlending,depthTest:false,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
    this.maskMesh=new THREE.Mesh(this.maskGeometry,this.maskShader);this.maskMesh.frustumCulled=false;
    this.maskScene.add(this.maskMesh);this.quad.frustumCulled=false;this.quad.material.dispose();this.scene.add(this.quad);
    // The final render target stores linear light in an sRGB attachment. The
    // background then follows the same display transfer as the original camera.
    this.targets[5].texture.colorSpace=THREE.SRGBColorSpace;
  }
  track(positions:readonly number[]|undefined){this.positions=positions;}
  render(renderer:THREE.WebGLRenderer,camera:THREE.Camera,image:THREE.Texture,view:readonly number[]){
    if(!this.positions||!this.source.visible)return image;
    for(let p=this.source.parent;p;p=p.parent)if(!p.visible)return image;
    const [mask,half,eighth,ba,mean,output]=this.targets;
    const w=Math.max(1,Math.round(view[0])),h=Math.max(1,Math.round(view[1]));
    const imageHeight=Math.max(h,w<=h?1024:576),imageWidth=Math.round(w/h*imageHeight);
    const halfW=Math.max(1,Math.round(imageWidth/2)),halfH=Math.max(1,Math.round(imageHeight/2));
    const smallW=Math.max(1,Math.round(imageWidth/8)),smallH=Math.max(1,Math.round(imageHeight/8));
    mask.setSize(w,h);output.setSize(w,h);half.setSize(halfW,halfH);
    for(const t of [eighth,ba,mean])t.setSize(smallW,smallH);
    const position=this.maskGeometry.getAttribute('position') as THREE.BufferAttribute;
    position.array.set(this.positions);position.needsUpdate=true;
    this.source.updateWorldMatrix(true,false);
    this.mvp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.source.matrixWorld);
    if(image.matrixAutoUpdate)image.updateMatrix();
    this.mean2.uniforms.pixels.value=image;this.mean2.uniforms.crop.value.copy(image.matrix);
    this.mean8.uniforms.pixels.value=half.texture;this.mean8.uniforms.stepUV.value.set(1/halfW,1/halfH);
    this.coefficients.uniforms.pixels.value=eighth.texture;this.coefficients.uniforms.stepUV.value.set(1/smallW,1/smallH);
    this.coefficients.uniforms.intensity.value=this.config.intensity;
    this.average.uniforms.pixels.value=ba.texture;this.average.uniforms.stepUV.value.set(1/smallW,1/smallH);
    const u=this.composite.uniforms;u.pixels.value=image;u.crop.value.copy(image.matrix);u.coefficients.value=mean.texture;u.halfMean.value=half.texture;
    u.faceMask.value=mask.texture;u.floorMask.value=this.config.fullFrame?.65:0;u.stepUV.value.set(1/halfW,1/halfH);
    const previous=renderer.getRenderTarget(),color=renderer.getClearColor(new THREE.Color()),alpha=renderer.getClearAlpha();
    const viewport=renderer.getViewport(new THREE.Vector4()),scissor=renderer.getScissor(new THREE.Vector4()),test=renderer.getScissorTest();
    const auto=renderer.autoClear;
    const draw=(pass:THREE.ShaderMaterial,to:THREE.WebGLRenderTarget)=>{this.quad.material=pass;renderer.setRenderTarget(to);renderer.render(this.scene,this.camera);};
    try{
      renderer.autoClear=false;renderer.setScissorTest(false);renderer.setRenderTarget(mask);renderer.setClearColor(0,0);
      renderer.clear(true,false,false);renderer.render(this.maskScene,this.camera);
      draw(this.mean2,half);draw(this.mean8,eighth);draw(this.coefficients,ba);draw(this.average,mean);draw(this.composite,output);
    }finally{
      renderer.setRenderTarget(previous);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(test);renderer.autoClear=auto;renderer.setClearColor(color,alpha);
    }
    return output.texture;
  }
  dispose(){
    if(this.config.authored)this.mask.dispose();
    this.maskGeometry.dispose();this.maskShader.dispose();this.quad.geometry.dispose();
    for(const m of [this.mean2,this.mean8,this.coefficients,this.average,this.composite])m.dispose();
    for(const t of this.targets)t.dispose();
  }
}
