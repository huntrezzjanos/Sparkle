import * as THREE from 'three';
import {mattePassIndices,MATTE_RENDER_SIZE} from './person-matte-passes';

const MODEL_SIZE=96;

const fragment=`
uniform sampler2D inputMask;
uniform vec2 thresholds;
uniform float dilationWidth;
uniform vec2 renderSize;
uniform int passIndex;
uniform bool invertAlpha;
varying vec2 maskUv;
void main() {
  float coverage=0.0;
  if(passIndex==0){
    float alpha=texture2D(inputMask,maskUv).a;
    coverage=thresholds.x==thresholds.y?step(thresholds.x,alpha):smoothstep(thresholds.x,thresholds.y,alpha);
  }else if(passIndex==3){
    coverage=texture2D(inputMask,maskUv).a;
  }else{
    bool dilating=passIndex==2;
    coverage=dilating?0.0:1.0;
    vec2 stride=(dilating?dilationWidth:1.74)/(renderSize*0.5);
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
      float sampleValue=texture2D(inputMask,maskUv+stride*vec2(float(x),float(y))).r;
      coverage=dilating?max(coverage,sampleValue):min(coverage,sampleValue);
    }
  }
  gl_FragColor=vec4(invertAlpha?1.0-coverage:coverage);
}
`;

function renderTarget(){
  return new THREE.WebGLRenderTarget(MATTE_RENDER_SIZE,MATTE_RENDER_SIZE,{
    depthBuffer:false,stencilBuffer:false,generateMipmaps:false,
    minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,
    format:THREE.RGBAFormat,type:THREE.UnsignedByteType,
  });
}

/** Matches the pass indices and size of the recovered v181 mask smoother.
 * Browser framebuffer storage is RGBA8 with bilinear clamp sampling. */
export class PersonMatteRenderer {
  readonly input=new THREE.DataTexture(new Uint8Array(MODEL_SIZE*MODEL_SIZE*4),MODEL_SIZE,MODEL_SIZE);
  private targets=[renderTarget(),renderTarget()];
  private uniforms={
    inputMask:{value:this.input as THREE.Texture},
    thresholds:{value:new THREE.Vector2()},
    dilationWidth:{value:0},
    renderSize:{value:new THREE.Vector2(MATTE_RENDER_SIZE,MATTE_RENDER_SIZE)},
    passIndex:{value:0},
    invertAlpha:{value:false},
  };
  private material=new THREE.ShaderMaterial({
    uniforms:this.uniforms,fragmentShader:fragment,
    vertexShader:'varying vec2 maskUv; void main() { maskUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
    depthTest:false,depthWrite:false,blending:THREE.NoBlending,toneMapped:false,
  });
  private geometry=new THREE.PlaneGeometry(2,2);
  private scene=new THREE.Scene();
  private camera=new THREE.Camera();
  constructor(private renderer:THREE.WebGLRenderer){
    this.input.minFilter=this.input.magFilter=THREE.LinearFilter;
    this.input.generateMipmaps=false;
    const quad=new THREE.Mesh(this.geometry,this.material);
    quad.frustumCulled=false;
    this.scene.add(quad);
  }

  render(mask:Float32Array,edgeSoftness:number,dilationWidth:number,invert=false):THREE.Texture{
    const pixels=this.input.image.data as Uint8Array;
    if(mask.length!==MODEL_SIZE*MODEL_SIZE)throw Error('Unexpected person matte resolution.');
    for(let y=0;y<MODEL_SIZE;y++)for(let x=0;x<MODEL_SIZE;x++){
      const pixel=Math.round(Math.min(1,Math.max(0,mask[y*MODEL_SIZE+x]))*255);
      const start=((MODEL_SIZE-1-y)*MODEL_SIZE+x)*4;
      pixels.fill(pixel,start,start+4);
    }
    this.input.needsUpdate=true;
    const stages=mattePassIndices(edgeSoftness,dilationWidth);
    const previous=this.renderer.getRenderTarget();
    let source:THREE.Texture=this.input;
    try{
      this.uniforms.thresholds.value.set(0.5-edgeSoftness*0.5,0.5+edgeSoftness*0.5);
      this.uniforms.dilationWidth.value=dilationWidth;
      for(const [index,pass] of stages.entries()){
        const target=this.targets[index%2];
        this.uniforms.passIndex.value=pass;
        this.uniforms.inputMask.value=source;
        this.uniforms.invertAlpha.value=invert&&index===stages.length-1;
        this.renderer.setRenderTarget(target);
        this.renderer.render(this.scene,this.camera);
        source=target.texture;
      }
      return source;
    }finally{this.renderer.setRenderTarget(previous);}
  }

  dispose(){
    this.input.dispose();
    this.material.dispose();
    this.geometry.dispose();
    for(const target of this.targets)target.dispose();
  }
}

