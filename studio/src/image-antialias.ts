import * as THREE from 'three';

// The native shader samples the completed scene texture. Use the displayed
// framebuffer so video, transparent geometry and the 2D canvas are composited
// before filtering. The copy and output stay in the same RGB space.
const fragmentShader=`
uniform sampler2D screenImage;
uniform vec2 texel;
uniform float sharpness;
uniform float threshold;
float luma(vec4 pixel){return dot(pixel.rgb,vec3(.2989,.587,.114));}
vec4 samplePair(vec2 uv,vec2 delta){
  return .5*(texture2D(screenImage,uv-delta)+texture2D(screenImage,uv+delta));
}
void main(){
  vec2 uv=gl_FragCoord.xy*texel;
  vec4 center=texture2D(screenImage,uv);
  vec2 crossStep=vec2(texel.x,-texel.y);
  vec4 corners=vec4(luma(texture2D(screenImage,uv-texel)),luma(texture2D(screenImage,uv+crossStep)),
                    luma(texture2D(screenImage,uv-crossStep)),luma(texture2D(screenImage,uv+texel)));
  vec2 low=min(corners.xy,corners.zw), high=max(corners.xy,corners.zw);
  float lo=min(low.x,low.y),hi=max(high.x,high.y),mid=luma(center);
  if(max(hi,mid)-min(lo,mid)<max(.04,hi*threshold)){gl_FragColor=center;return;}
  vec2 diff=corners.zw-corners.yx;
  vec2 tangent=vec2(diff.x+diff.y,diff.x-diff.y);
  tangent/=max(length(tangent),1.e-10);
  float span=max(.00001,min(abs(tangent.x),abs(tangent.y))*sharpness);
  vec4 inner=samplePair(uv,tangent*texel);
  vec4 outer=samplePair(uv,2.*texel*clamp(tangent/span,-2.,2.));
  vec4 result=.5*(inner+outer);
  float candidate=luma(result);
  gl_FragColor=(candidate<lo||candidate>hi)?inner:result;
}`;

export class ImageAntialias {
  private readonly scene=new THREE.Scene();
  private readonly camera=new THREE.Camera();
  private readonly dimensions=new THREE.Vector2();
  private readonly geometry=new THREE.BufferGeometry();
  private readonly material:THREE.ShaderMaterial;
  private copy?:THREE.FramebufferTexture;
  constructor(settings:{sharpness:number;threshold:number}){
    this.geometry.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
    this.material=new THREE.ShaderMaterial({
      vertexShader:'void main(){gl_Position=vec4(position,1.);}',fragmentShader,
      uniforms:{screenImage:{value:null},texel:{value:new THREE.Vector2()},
        sharpness:{value:1+7*settings.sharpness},threshold:{value:.075+.325*settings.threshold}},
      depthWrite:false,depthTest:false,blending:THREE.NoBlending,toneMapped:false
    });
    const triangle=new THREE.Mesh(this.geometry,this.material);triangle.frustumCulled=false;
    this.scene.add(triangle);
  }
  draw(renderer:THREE.WebGLRenderer){
    if(renderer.getRenderTarget()!==null)return;
    const {x:width,y:height}=renderer.getDrawingBufferSize(this.dimensions);
    if(width<1||height<1)return;
    if(!this.copy||this.copy.image.width!==width||this.copy.image.height!==height){
      this.copy?.dispose();
      this.copy=new THREE.FramebufferTexture(width,height);
      // Studio and Viewer request an opaque framebuffer. WebGL rejects a
      // copy into an RGBA texture if the read buffer does not have alpha.
      if(renderer.getContext().getContextAttributes()?.alpha===false){
        this.copy.format=THREE.RGBFormat;
        this.copy.internalFormat='RGB8';
      }
      this.copy.magFilter=this.copy.minFilter=THREE.LinearFilter;
      this.material.uniforms.screenImage.value=this.copy;
      this.material.uniforms.texel.value.set(1/width,1/height);
    }
    renderer.copyFramebufferToTexture(this.copy);
    const clear=renderer.autoClear;
    try{renderer.autoClear=false;renderer.render(this.scene,this.camera);}
    finally{renderer.autoClear=clear;}
  }
  dispose(){
    this.copy?.dispose();this.copy=undefined;this.material.uniforms.screenImage.value=null;
    this.material.dispose();this.geometry.dispose();
  }
}
