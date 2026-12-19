import * as THREE from 'three';
import {assetBytes} from './compiled-values';
import type {CompatibilityCore,Project} from './core';
import {isPatchSignal,PatchSignals} from './patch-signals';

export interface PatchTerm {op:string;width:number;args?:number[];values?:number[];key?:string;sampler?:[number,number,number]}
export interface PatchProgram {
  terms:PatchTerm[];output:number;
  /** Local sources resolved from the containing project. Never serialized. */
  blockInputs?:ReadonlyMap<string,(seconds:number)=>number>;
}
export interface PatchPlayback {
  materials:Record<string,PatchProgram>;tap_visibility:Record<string,[boolean,boolean]>;
  port_inputs:{document:string;graph:string;owner:string;port:string;texture:string;name:string}[];issues:string[];
}
const type=(width:number)=>width===1?'float':'vec'+width;
const literal=(v:number)=>Number.isInteger(v)&&Math.abs(v)<1e20?v.toFixed(1):String(v);
const binary:Record<string,string>={add:'+',sub:'-',mul:'*',div:'/'};
const shaderBlendModes=['blendNormal','blendAdd','blendSubtract','blendDifference','blendMultiply','blendScreen',
  'blendPlusDarker','blendDivide','blendDodge','blendBurn','blendMin','blendMax','blendOverlay'];
const colorConversions = `
vec3 rgbHueChroma(vec3 rgb) {
  float hi=max(rgb.r,max(rgb.g,rgb.b)),lo=min(rgb.r,min(rgb.g,rgb.b)),d=hi-lo;
  float h=0.0;
  if(d>0.0) {
    if(hi==rgb.r)h=(rgb.g-rgb.b)/d;
    else if(hi==rgb.g)h=(rgb.b-rgb.r)/d+2.0;
    else h=(rgb.r-rgb.g)/d+4.0;
  }
  return vec3(fract(h/6.0),d,hi);
}
vec3 rgbToHsl(vec3 rgb){
  vec3 hc=rgbHueChroma(rgb);float lo=min(rgb.r,min(rgb.g,rgb.b)),l=(hc.z+lo)*0.5;
  float span=l<=0.5?hc.z+lo:(1.0-hc.z)+(1.0-lo);
  return vec3(hc.x,span<=0.0?0.0:hc.y/span,l);
}
vec3 rgbToHsv(vec3 rgb){
  vec3 hc=rgbHueChroma(rgb);return vec3(hc.x,hc.z==0.0?0.0:hc.y/hc.z,hc.z);
}
vec3 hueRgb(float h){
  return clamp(abs(fract(h+vec3(0.0,2.0/3.0,1.0/3.0))*6.0-3.0)-1.0,0.0,1.0);
}
vec3 hslToRgb(vec3 hsl){
  return hsl.z+(1.0-abs(2.0*hsl.z-1.0))*hsl.y*(hueRgb(hsl.x)-0.5);
}
vec3 hsvToRgb(vec3 hsv){return hsv.z*mix(vec3(1.0),hueRgb(hsv.x),hsv.y);}
`;
// Studio's distance fields are evaluated at the sampling UV, including when an
// upstream shader is sampled more than once under different transforms.
const screenFunctions = `
float sdfRectangle(vec2 p, vec2 halfSize) {
  vec2 d=abs(p)-halfSize;
  return min(max(d.x,d.y),0.0)+length(max(d,0.0));
}
float sdfEllipse(vec2 p, vec2 radius) {
  vec2 q=p/radius;
  float f=length(q);
  return (f-1.0)*f/max(length(q/radius),0.001);
}
float sdfPolygon(vec2 p,float radius,float sides) {
  float phi=3.14159265358979/sides;
  float angle=abs(mod(atan(p.y,p.x),2.0*phi)-phi);
  vec2 d=vec2(cos(angle),sin(angle))*length(p)-vec2(cos(phi),sin(phi))*radius;
  return d.y>0.0 ? length(d) : d.x;
}
float sdfStar(vec2 p,float r,float outer,float count){
  if(count<=0.0)return length(p);
  float phi=3.14159265358979/count;
  float angle=abs(mod(atan(p.y,p.x),phi*2.0)-phi);
  vec2 vertex=vec2(cos(phi),sin(phi))*r;
  vec2 d=vec2(cos(angle),sin(angle))*length(p)-vertex;
  vec2 axis=vec2(vertex.y,outer-vertex.x);
  return dot(d,axis/max(length(axis),1e-20));
}
vec2 sdfSampleRotate(vec2 p,vec2 center,float angle){
  float a=-angle,c=cos(a),s=sin(a);
  return mat2(c,s,-s,c)*(p-center)+center;
}
vec3 patchBlendRgb(vec3 src,vec3 dst,int mode) {
  if(mode==1)return min(src+dst,vec3(1.0));
  if(mode==2)return max(dst-src,vec3(0.0));
  if(mode==3)return abs(src-dst);
  if(mode==4)return src*dst;
  if(mode==5)return 1.0-(1.0-src)*(1.0-dst);
  if(mode==6)return max(src+dst-1.0,vec3(0.0));
  if(mode==7)return min(dst/max(src,vec3(0.001)),vec3(1.0));
  if(mode==8)return min(dst/max(1.0-src,vec3(0.001)),vec3(1.0));
  if(mode==9)return 1.0-min((1.0-dst)/max(src,vec3(0.001)),vec3(1.0));
  if(mode==10)return min(src,dst);
  if(mode==11)return max(src,dst);
  if(mode==12)return mix(2.0*dst*src,1.0-2.0*(1.0-dst)*(1.0-src),step(vec3(0.5),dst));
  return src;
}
vec4 compositePatch(vec4 src,vec4 dst,int mode) {
  vec3 blend=patchBlendRgb(src.rgb,dst.rgb,mode);
  float alpha=mix(dst.a,1.0,src.a);
  vec3 premultiplied=mix(dst.rgb*dst.a,mix(src.rgb,blend,dst.a),src.a);
  return vec4(premultiplied/max(alpha,0.001),alpha);
}`;
const imageCache=new WeakMap<Project,Map<string,Blob>>();
function imageFor(core:CompatibilityCore,project:Project,locator:string){
  let cache=imageCache.get(project);
  if(!cache){cache=new Map();imageCache.set(project,cache);}
  const existing=cache.get(locator);if(existing)return existing;
  if(!project.package)throw Error('Open the project with its texture folder or use a packed project.');
  const asset=core.packageAssets(project.package,[locator])[locator];
  if(!asset)throw Error('Missing patch image '+locator);
  const blob=new Blob([new Uint8Array(assetBytes(asset.data_hex))]);cache.set(locator,blob);return blob;
}
// Share the archived bytes. Each GL context owns and releases its bitmap.
export class PatchMaterial {
  private images:THREE.Texture[]=[];
  readonly material:THREE.ShaderMaterial;
  readonly needsCamera:boolean;
  private readonly projected:boolean;
  readonly handlesTap:boolean;
  readonly handlesPinch:boolean;
  readonly usesBlink:boolean;
  readonly surfaceExpression?:string;
  private readonly surfaceCode:string;
  private readonly surfaceUniformNames:string[];
  readonly signals:PatchSignals;
  private counters:{uniform:THREE.IUniform<number>; period:number;enabled?:number}[]=[];
  private pinchUniforms:{uniform:THREE.IUniform<number>; resetOnTap:boolean}[]=[];
  readonly ready:Promise<void>;
  loaded=false;
  private disposed=false;
  constructor(core:CompatibilityCore,project:Project,program:PatchProgram,opacity:number){
    this.signals=new PatchSignals(program.terms,program.blockInputs);
    this.usesBlink=program.terms.some(t=>t.op==='blinkCount');
    const bindings:PatchTerm[]=[];
    const textureUnit=new Map<PatchTerm,number>();
    for(const term of program.terms.filter(t=>t.op==='image')){
      if(!term.sampler)throw Error('Missing patch image sampling settings.');
      let i=bindings.findIndex(b=>b.key===term.key&&b.sampler!.every((v,j)=>v===term.sampler![j]));
      if(i<0){i=bindings.length;bindings.push(term);}
      textureUnit.set(term,i);
    }
    if(bindings.length>7)throw Error('Too many image inputs for this patch material.');
    const uniforms:Record<string,THREE.IUniform>={cameraMap:{value:null},cameraCrop:{value:new THREE.Vector4(1,1,0,0)},cameraIsVideo:{value:false},opacity:{value:opacity},screenSize:{value:new THREE.Vector2(1,1)}};
    uniforms.personMask={value:null};uniforms.hasPersonMask={value:false};
    const declarations:string[]=[];
    uniforms.diffuseLight={value:new THREE.Vector3(1,1,1)};
    bindings.forEach((_p,i)=>uniforms['im'+i]={value:null});
    this.needsCamera=program.terms.some(t=>t.op==='camera');
    this.projected=program.terms.some(t=>t.op==='clipPosition');
    const lines=program.terms.map((term,i)=>{
      const a=term.args??[],v=(k:number)=>'n'+a[k],t=type(term.width);
      const cast=(k:number)=>program.terms[a[k]].width===term.width?v(k):t+'('+v(k)+')';
      let expr:string;
      if(isPatchSignal(term.op)){
        const name='signal'+i;uniforms[name]=this.signals.uniforms.get(i)!;
        declarations.push('uniform '+t+' '+name+';');expr=name;
      }else if(Object.hasOwn(binary,term.op))expr=cast(0)+binary[term.op]+cast(1);
      else switch(term.op){
        case 'recordedSignal':{
          const name='recorded'+i;
          uniforms[name]={value:term.width===1?0:Array(term.width).fill(0)};
          declarations.push('uniform '+t+' '+name+';');expr=name;break;
        }
        case 'planeMask':{
          // The two rows map a canvas UV to the render-pass plane's local
          // coordinates. Smooth the edge over a single screen fragment.
          const d='distance'+i;
          return 'vec2 '+d+'=abs(vec2(dot('+v(1)+',vec3('+v(0)+',1.0)),dot('+v(2)+',vec3('+v(0)+',1.0))))-0.5;'+
            'vec2 coverage'+i+'=clamp(0.5-'+d+'/max(fwidth('+d+'),vec2(0.00001)),0.0,1.0);'+
            'vec4 n'+i+'=vec4(vec3(coverage'+i+'.x*coverage'+i+'.y),1.0);';
        }
        case 'uv':expr='sourceUV';break;
        case 'clipPosition':expr='sparkClipPosition';break;
        case 'screenSize':expr='screenSize';break;
        case 'min':case 'max':expr=term.op+'('+cast(0)+','+cast(1)+')';break;
        case 'mod':expr='mod('+cast(0)+','+cast(1)+')';break;
        case 'pow':expr='pow('+cast(0)+','+cast(1)+')';break;
        case 'abs':case 'sign':case 'length':expr=term.op+'('+v(0)+')';break;
        case 'dFdx':case 'dFdy':case 'fwidth':expr=term.op+'('+v(0)+')';break;
        case 'equal':expr='float('+v(0)+'=='+v(1)+')';break;
        case 'fromRange':expr='('+cast(0)+'-'+cast(1)+')/('+cast(2)+'-'+cast(1)+')';break;
        case 'less':expr='float('+v(0)+'<'+v(1)+')';break;
        case 'ifElse':expr=v(0)+'!=0.0?'+v(1)+':'+v(2);break;
        case 'step':expr='step('+v(1)+','+v(0)+')';break;
        case 'smoothStep':expr='smoothstep('+v(1)+','+v(2)+','+v(0)+')';break;
        case 'mix':expr='mix('+v(0)+','+v(1)+','+v(2)+')';break;
        case 'gradientCircular':expr='2.0*length('+v(0)+'-vec2(0.5))';break;
        case 'sdfCircle':expr='length('+v(0)+'-'+v(1)+')-'+v(2);break;
        case 'sdfRectangleSharp':expr='max(abs('+v(0)+'.x-'+v(1)+'.x)-'+v(2)+'.x,abs('+v(0)+'.y-'+v(1)+'.y)-'+v(2)+'.y)';break;
        case 'sdfStar':expr='sdfStar('+v(0)+'-'+v(1)+','+v(2)+','+v(3)+','+v(4)+')';break;
        case 'sdfSampleRotate':expr='sdfSampleRotate('+v(0)+','+v(1)+','+v(2)+')';break;
        case 'sdfSampleScale':expr='('+v(0)+'-'+v(1)+')/max(abs('+v(2)+'),vec2(1e-12))*sign('+v(2)+')+'+v(1);break;
        case 'sdfScaleDistance':expr=v(0)+'*min(abs('+v(1)+'.x),abs('+v(1)+'.y))';break;
        case 'rgbToHsl':case 'hslToRgb':case 'rgbToHsv':case 'hsvToRgb':expr=term.op+'('+v(0)+')';break;
        case 'inverseScaleUV':expr='('+v(0)+'-'+v(3)+'-'+v(1)+')/'+v(2)+'+'+v(3);break;
        case 'sdfRectangle':case 'sdfEllipse':case 'sdfPolygon':
          expr=term.op+'('+v(0)+'-'+v(1)+','+a.slice(2).map(k=>'n'+k).join(',')+')';break;
        case 'option':
          expr=a.slice(1,-1).map((k,j)=>v(0)+'<'+literal(j+0.5)+'?n'+k+':').join('')+'n'+a[a.length-1];break;
        case 'tapCounter':case 'pinch':{
          const name='gesture'+i,uniform={value:term.op==='pinch'?1:0};
          uniforms[name]=uniform;declarations.push('uniform float '+name+';');
          if(term.op==='tapCounter')this.counters.push({uniform,period:term.values![0],enabled:term.args?.[0]});
          else this.pinchUniforms.push({uniform,resetOnTap:term.values![0]===1});
          expr=name;break;
        }
        case 'blendNormal':case 'blendAdd':case 'blendSubtract':case 'blendDifference':case 'blendMultiply':
        case 'blendScreen':case 'blendPlusDarker':case 'blendDivide':case 'blendDodge':case 'blendBurn':
        case 'blendMin':case 'blendMax':case 'blendOverlay':{
          const mode=shaderBlendModes.indexOf(term.op);
          if(term.width===3){expr='patchBlendRgb('+v(0)+','+v(1)+','+mode+')';break;}
          const rgba=(k:number)=>program.terms[a[k]].width===3?'vec4('+v(k)+',1.0)':v(k);
          expr='compositePatch('+rgba(0)+','+rgba(1)+','+mode+')';break;
        }
        case 'camera':{
          // Three uploads video frames to a linear-format texture, retaining the encoded bytes.
          // Its sRGB canvas textures decode in hardware. Both inputs feed the same Spark patch signal.
          expr=term.key==='topLeft'?'readCamera(vec2('+v(0)+'.x,1.0-'+v(0)+'.y))':'readCamera('+v(0)+')';break;
        }
        case 'image':expr='texture2D(im'+textureUnit.get(term)+','+v(0)+')';break;
        case 'constant':expr=t+'('+(term.values??[]).map(literal).join(',')+')';break;
        case 'pack':expr=t+'('+a.map(i=>'n'+i).join(',')+')';break;
        case 'floor':expr='floor('+v(0)+')';break;
        case 'round':expr='round('+v(0)+')';break;
        case 'clamp':expr='clamp('+cast(0)+','+cast(1)+','+cast(2)+')';break;
        case 'swizzle':{
          const mask=term.key??'';
          const width=program.terms[a[0]].width;
          if(mask.length!==term.width||!/^([xyzw01]{1,4}|[rgba01]{1,4})$/.test(mask)||
             [...mask].some(channel=>Math.max('xyzw'.indexOf(channel),'rgba'.indexOf(channel))>=width))
            throw Error('Invalid channel selector');
          if(width>1&&!/[01]/.test(mask))expr=v(0)+'.'+mask;
          else {
            const channels=[...mask].map(channel=>channel==='0'||channel==='1'?channel+'.0':width===1?v(0):v(0)+'.'+channel);
            expr=t+'('+channels.join(',')+')';
          }
          break;
        }
        default:throw Error('Unsupported patch expression');
      }
      return t+' n'+i+'='+expr+';';
    });
    this.handlesTap=this.signals.handlesTap||this.counters.length>0||this.pinchUniforms.some(input=>input.resetOnTap);
    this.handlesPinch=this.pinchUniforms.length>0;
    const helpers=[
      ...(program.terms.some(t=>t.op.startsWith('sdf')||t.op.startsWith('blend'))?[screenFunctions]:[]),
      ...(program.terms.some(t=>['rgbToHsl','hslToRgb','rgbToHsv','hsvToRgb'].includes(t.op))?[colorConversions]:[])
    ];
    const samplers=bindings.map((_p,i)=>'uniform sampler2D im'+i+';');
    const projected=this.projected?'varying vec4 sparkClipPosition;':'';
    const expression=[...helpers,'vec4 sparkPatchDiffuse(vec2 sourceUV){',...lines,'return n'+program.output+';}'].join('\n');
    // Host materials perform their own colorspace conversion on output.
    // Keep canvas samples linear and decode encoded video only once.
    const camera=this.needsCamera?[
      'uniform sampler2D cameraMap;uniform vec4 cameraCrop;uniform bool cameraIsVideo;',
      'vec4 readCamera(vec2 uv){vec4 pixel=texture2D(cameraMap,uv*cameraCrop.xy+cameraCrop.zw);return cameraIsVideo?sRGBTransferEOTF(pixel):pixel;}'
    ]:[];
    this.surfaceCode=[projected,...camera,...declarations,...samplers,expression].join('\n');
    this.surfaceUniformNames=[...program.terms.flatMap((term,i)=>isPatchSignal(term.op)?['signal'+i]:
      term.op==='tapCounter'?['gesture'+i]:[]),...bindings.map((_term,i)=>'im'+i),
      ...(this.needsCamera?['cameraMap','cameraCrop','cameraIsVideo']:[])];
    if(isStaticSurfaceProgram(program))this.surfaceExpression=expression;
    this.material=new THREE.ShaderMaterial({name:'Spark diffuse patch',uniforms,
      vertexShader:projected+'varying vec2 sourceUV;void main(){sourceUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);'+(projected?'sparkClipPosition=gl_Position;':'')+'}',
      fragmentShader:[projected,'varying vec2 sourceUV;uniform sampler2D cameraMap;uniform vec4 cameraCrop;uniform bool cameraIsVideo;uniform float opacity;',
        'vec4 readCamera(vec2 uv){vec4 pixel=texture2D(cameraMap,uv*cameraCrop.xy+cameraCrop.zw);return cameraIsVideo?pixel:sRGBTransferOETF(pixel);}',
        'uniform vec2 screenSize;uniform vec3 diffuseLight;uniform sampler2D personMask;uniform bool hasPersonMask;',...declarations,...helpers,
        ...samplers,'void main(){',...lines,
        'float maskAlpha=hasPersonMask?texture2D(personMask,sourceUV*cameraCrop.xy+cameraCrop.zw).a:1.0;',
        'gl_FragColor=vec4(n'+program.output+'.rgb*diffuseLight,n'+program.output+'.a*opacity*maskAlpha);','}'].join('\n'),
      depthTest:false,depthWrite:false,transparent:true,side:THREE.DoubleSide,toneMapped:false});
    this.ready=Promise.all(bindings.map(async(term,i)=>{
      const key=term.key!,blob=imageFor(core,project,key);
      let texture:THREE.Texture;
      if(/\.ktx$/i.test(key)){
        const bytes=new Uint8Array(await blob.arrayBuffer());
        if(this.disposed)return;
        const {rgba,width,height}=core.ktx(bytes);
        texture=new THREE.DataTexture(rgba,width,height,THREE.RGBAFormat);
      }else{
        const bitmap=await createImageBitmap(blob,{imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'});
        if(this.disposed){bitmap.close();return;}
        texture=new THREE.Texture(bitmap);
      }
      // Green increases down a lookup tile in these authored image coordinates.
      texture.flipY=false;texture.colorSpace=THREE.NoColorSpace;
      const [filter,u,v]=term.sampler!;
      const wraps=[THREE.ClampToEdgeWrapping,THREE.RepeatWrapping,THREE.MirroredRepeatWrapping] as const;
      texture.wrapS=wraps[u];texture.wrapT=wraps[v];
      texture.magFilter=filter===0?THREE.NearestFilter:THREE.LinearFilter;
      texture.minFilter=([THREE.NearestFilter,THREE.LinearFilter,THREE.LinearMipmapNearestFilter,THREE.LinearMipmapLinearFilter] as const)[filter];
      texture.generateMipmaps=filter>=2;texture.needsUpdate=true;
      this.images.push(texture);uniforms['im'+i].value=texture;
    })).then(()=>{this.loaded=!this.disposed;});
  }
  bindAnimatedDiffuse(material:THREE.Material){
    const previous=material.onBeforeCompile,previousKey=material.customProgramCacheKey();
    const code=this.surfaceCode,uniforms=this.material.uniforms,names=this.surfaceUniformNames;
    const projected=this.projected;
    material.onBeforeCompile=function(shader,renderer){
      previous.call(this,shader,renderer);
      const map=shader.fragmentShader.includes('#include <map_fragment>')?'#include <map_fragment>':
        'diffuseColor*=sparkTextureColor(texture2D(map,vMapUv),sparkImageDiffuseMode);';
      shader.vertexShader='varying vec2 sparkSurfaceUV;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nsparkSurfaceUV=uv;');
      if(projected)shader.vertexShader='varying vec4 sparkClipPosition;\n'+shader.vertexShader.replace(
        '#include <project_vertex>','#include <project_vertex>\nsparkClipPosition=gl_Position;');
      shader.fragmentShader='varying vec2 sparkSurfaceUV;\n'+code+'\n'+
        shader.fragmentShader.replace(map,'diffuseColor *= sparkPatchDiffuse(sparkSurfaceUV);');
      for(const name of names)shader.uniforms[name]=uniforms[name];
    };
    material.customProgramCacheKey=()=>previousKey+'|'+code;
    material.needsUpdate=true;
  }
  setCamera(texture:THREE.Texture|null){
    this.material.uniforms.cameraMap.value=texture;
    this.material.uniforms.cameraIsVideo.value=texture instanceof THREE.VideoTexture;
    if(texture)this.material.uniforms.cameraCrop.value.set(texture.repeat.x,texture.repeat.y,texture.offset.x,texture.offset.y);
  }
  setPersonMask(texture:THREE.Texture){
    this.material.uniforms.personMask.value=texture;
    this.material.uniforms.hasPersonMask.value=true;
  }
  setSize(width:number,height:number){this.material.uniforms.screenSize.value.set(width,height);}
  tap(){
    this.signals.tap();
    for(const {uniform,period,enabled} of this.counters){
      if(enabled===undefined||this.signals.scalar(enabled))uniform.value=(uniform.value+1)%period;
    }
    for(const {uniform,resetOnTap} of this.pinchUniforms)if(resetOnTap)uniform.value=1;
  }
  pinch(ratio:number){
    if(Number.isFinite(ratio)&&ratio>0)for(const {uniform} of this.pinchUniforms){
      const next=uniform.value*ratio;if(next>0&&Number.isFinite(Math.fround(next)))uniform.value=next;
    }
  }
  restart(){this.signals.restart();for(const {uniform} of this.counters)uniform.value=0;for(const {uniform} of this.pinchUniforms)uniform.value=1;}
  dispose(){this.disposed=true;this.loaded=false;for(const texture of this.images){texture.dispose();if(texture.image instanceof ImageBitmap)texture.image.close();}this.images=[];this.material.dispose();}
}

export function isStaticSurfaceProgram(program:PatchProgram){
  return !program.terms.some(t=>isPatchSignal(t.op)||['camera','clipPosition','image','screenSize','tapCounter','pinch'].includes(t.op));
}

/** Evaluate the UV expression at each surface fragment, preserving the saved
 * lighting model, specular highlights, alpha, depth test and culling. */
export function bindSurfaceDiffuse(material:THREE.Material,expression:string){
  const previous=material.onBeforeCompile,previousKey=material.customProgramCacheKey();
  material.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer);
    shader.vertexShader='varying vec2 sparkSurfaceUV;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nsparkSurfaceUV=uv;');
    shader.fragmentShader='varying vec2 sparkSurfaceUV;\n'+expression+'\n'+shader.fragmentShader.replace('#include <map_fragment>','diffuseColor *= sparkPatchDiffuse(sparkSurfaceUV);');
  };
  material.customProgramCacheKey=()=>previousKey+'|'+expression;
  material.needsUpdate=true;
}
