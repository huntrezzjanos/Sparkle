import * as THREE from 'three';
import type {CompatibilityCore, Project} from './core';
import {assetBytes} from './compiled-values';
import {publicAsset} from './public-asset';

// Match the renderer by its compiled graph, allowing only the specific object
// fields evaluated below to vary. The separate block digest still has to match.
const graphHash='eb26d9d1b501dead92b1f06e78a4878c41aa7410c3b565133d18add58f19a33e';
type Transform={modelName:string;scaleX?:number;scaleY?:number;scaleZ?:number;rotationZ?:number};
type Layer={modelName:string;hidden?:boolean;transform:Transform;children?:Layer[]};
export async function feedbackPlacement(json:string){
 if(!json.includes('builtin.blockInputOutside')||!json.includes('handtracker'))return;
 const root=JSON.parse(json);
 const scene=root.children?.find((n:Layer)=>n.modelName==='scene');
 const layers:Layer[]=[];
 function visit(node:Layer,depth=0){
  if(depth>32||!Array.isArray(node.children))return;
  for(const child of node.children){
   if(child.modelName==='handtracker'||child.modelName==='plane')layers.push(child);
   visit(child,depth+1);
  }
 }
 if(!scene)return;
 visit(scene);
 if(layers.length!==2||layers[0].modelName!=='handtracker'||!layers[0].children?.includes(layers[1])||layers[1].modelName!=='plane')return;
 const [tracker,plane]=layers;
 for(const n of layers){
  const t=n.transform;
  if(t?.modelName!=='transform'||Object.keys(t).some(k=>!['modelName','scaleX','scaleY','scaleZ','rotationZ'].includes(k))||
     [t.scaleX,t.scaleY,t.scaleZ,t.rotationZ].some(v=>v!==undefined&&!Number.isFinite(v))||
     (n.hidden!==undefined&&typeof n.hidden!=='boolean'))return;
 }
 const stable=JSON.stringify(root,function(key,value){
  if((this===tracker||this===plane)&&(key==='hidden'||key==='transform'))return;
  return value;
 });
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(stable));
 if(Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')!==graphHash)return;
 // Inverse of the nested 2D transforms. The sampled image's y axis points down.
 // Z scale has no effect on a flat plane. Signed scales mirror the lettering.
 const inv=(t:Transform)=>{
  const c=Math.cos(t.rotationZ??0),s=Math.sin(t.rotationZ??0),x=t.scaleX??1,y=t.scaleY??1;
  return x&&y?new THREE.Matrix3().set(c/x,-s/x,0,s/y,c/y,0,0,0,1):undefined;
 };
 const outer=inv(tracker.transform),inner=inv(plane.transform);
 const matrix=outer&&inner&&!tracker.hidden&&!plane.hidden?inner.multiply(outer):undefined;
 return {root,matrix};
}
const blockHash='5c287640768285d4f3daa42f20af9327e2812c35b4fe8dd6458980ef2a4d6a58';
const vertexShader=`varying vec2 p; void main(){p=vec2(uv.x,1.0-uv.y);gl_Position=vec4(position.xy,0.0,1.0);}`;
const common=`varying vec2 p; uniform sampler2D plate,noiseTex,lettering,history,amounts,base;
uniform mat3 cameraUV,letteringUV; uniform vec2 size; uniform vec4 hand; uniform float clock,seed,ready,mode;
uniform vec3 scale,gravity,cooling,shimmer,alpha,paletteA[3],paletteB[3],paletteC[3];
vec2 fb(vec2 q){return vec2(q.x,1.-q.y);}
vec3 cameraPixel(vec2 q){
 vec3 c=texture2D(plate,(cameraUV*vec3(fb(q),1.)).xy).rgb;
 if(hand.z>0.){
  vec2 v=(q-hand.xy)*size/hand.z;
  float cs=cos(hand.w),sn=sin(hand.w);
  vec2 t=(letteringUV*vec3(cs*v.x+sn*v.y,-sn*v.x+cs*v.y,1.)).xy+.5;
  if(all(greaterThanEqual(t,vec2(0.)))&&all(lessThanEqual(t,vec2(1.)))) c=min(vec3(1.),c+texture2D(lettering,t).rgb);
 }return c;
}
`;
const motion=`void main(){
 vec4 prev=texture2D(history,fb(p));
 float r=cameraPixel(p).r;
 gl_FragColor=vec4(r,clamp(.9*(prev.g+prev.r-r),0.,1.)*ready,0.,1.);
}`;
const propagate=`void main(){
 float source=smoothstep(.1,.2,texture2D(history,fb(p)).g);
 float n=texture2D(noiseTex,p+vec2(0.,-.2*clock)).r;
 vec3 heat=vec3(0.);
 for(int i=0;i<3;i++){
  vec2 n1=texture2D(noiseTex,-scale[i]*p+vec2(0.,-.2*clock)).rb;
  vec2 n2=texture2D(noiseTex,-4.*scale[i]*p+vec2(0.,-.1*clock)).rb;
  vec2 flow=.01*(mix(n1,n2,.5)-.5-vec2(0.,gravity[i]));
  heat[i]=(texture2D(amounts,fb(p+flow))[i]+source*smoothstep(.6,1.,n))*(1.-n*cooling[i]);
 }gl_FragColor=vec4(heat*ready,1.);
}`;
const layer=`uniform int element;
void main(){
 int i=element;
 float heat=texture2D(amounts,fb(p))[i], pos=3.*heat;
 vec3 glow=mix(vec3(0.),paletteA[i],clamp(pos/.333,0.,1.));
 glow=mix(glow,paletteB[i],clamp((pos-.333)/.333,0.,1.));
 glow=mix(glow,paletteC[i],clamp((pos-.666)/.334,0.,1.));
 vec2 displaced=p+heat*shimmer[i];
 vec3 orig=i==0?cameraPixel(p):texture2D(base,fb(p)).rgb;
 vec3 sampleColor=i==0?cameraPixel(displaced):texture2D(base,fb(displaced)).rgb;
 gl_FragColor=vec4(mix(orig,sampleColor+glow,alpha[i]*(i==0?1.-mode:1.)),1.);
}`;
// The authored anti-aliasing pass takes corner luma before adjusting hue and saturation.
const final=`vec3 readColor(vec2 q){return texture2D(base,fb(q)).rgb;}
float luma(vec3 c){return dot(c,vec3(.2989,.587,.114));}
vec3 smoothColor(vec2 q){
 vec2 px=1./size;
 float a=luma(readColor(q-px)), b=luma(readColor(q+vec2(px.x,-px.y)));
 float c=luma(readColor(q+vec2(-px.x,px.y))),d=luma(readColor(q+px));
 vec3 center=readColor(q);float hi=max(max(a,b),max(c,d)),lo=min(min(a,b),min(c,d)),m=luma(center);
 if(max(hi,m)-min(lo,m)<max(.04,hi*.4))return center;
 vec2 v=vec2(c-b+d-a,c-b-d+a);v/=max(length(v),.00001);
 vec2 w=2.*clamp(v/max(.00001,min(abs(v.x),abs(v.y))),-2.,2.);
 vec3 nearPair=(readColor(q-v*px)+readColor(q+v*px))*.5;
 vec3 avg=.5*nearPair+.25*(readColor(q-w*px)+readColor(q+w*px));
 return luma(avg)<lo||luma(avg)>hi?nearPair:avg;
}
void main(){
 vec3 c=smoothColor(p);float hi=max(c.r,max(c.g,c.b)),delta=hi-min(c.r,min(c.g,c.b));
 float divisor=max(.001,delta);
 float h=(hi==c.r?(c.g-c.b)/divisor:hi==c.g?2.+(c.b-c.r)/divisor:4.+(c.r-c.g)/divisor)/6.;
 vec3 hue=clamp(abs(fract(h-.03+vec3(0.,2./3.,1./3.))*6.-3.)-1.,0.,1.);
 // v181 rgbToHsl/hslToRgb preserve HDR lightness through both operations.
 float light=hi-.5*delta, range=1.-abs(2.*light-1.);
 vec3 rgb=light+(hue-.5)*range*(.5*delta/max(range,.001));
 gl_FragColor=vec4((rgb-.2)*1.19,1.);
}`;

type Point={x:number;y:number};
type HandDetector={detect(source:HTMLVideoElement|HTMLCanvasElement):{landmarks:Point[][]};close():void};
type Signals=Record<string,number|number[]>;
const target=(type:THREE.TextureDataType=THREE.UnsignedByteType)=>new THREE.WebGLRenderTarget(1,1,{type,depthBuffer:false,stencilBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
function makeImage(bytes:Uint8Array){
 return createImageBitmap(new Blob([new Uint8Array(bytes)],{type:'image/png'}),{colorSpaceConversion:'none'}).then(bitmap=>{
  const tex=new THREE.Texture(bitmap);tex.flipY=false;tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false;tex.needsUpdate=true;return tex;
 });
}

export class ElementFeedback {
 private readonly scene=new THREE.Scene();
 private readonly camera=new THREE.Camera();
 private readonly geometry=new THREE.PlaneGeometry(2,2);
 private readonly motion=[target(),target()];
 private readonly fields=[target(),target()];
 private readonly composites=[target(THREE.HalfFloatType),target(THREE.HalfFloatType)];
 private readonly uniform:Record<string,{value:any}>;
 private readonly passes:THREE.ShaderMaterial[];
 private readonly quad:THREE.Mesh;
 private readonly size=new THREE.Vector2();
 private frame=0;private last=-1;private began=0;private index=0;private choice=0;
 private detector?:HandDetector;private disposed=false;private observed=-Infinity;
 static async load(project:Project,core:CompatibilityCore){
  const doc=project.source_documents['main.json'];
  if(!doc||!project.package)return;
  const placement=await feedbackPlacement(doc.original_json);
  if(!placement)return;
  const {root,matrix}=placement,section=(m:string)=>root.children.find((g:any)=>g.modelName===m).children;
  const blockFile=section('blockPrototypes')[0].fileName;
  const file=core.packageAssets(project.package,[blockFile])[blockFile];
  if(file.sha256!==blockHash)throw Error('Element feedback block has changed.');
  const block=JSON.parse(new TextDecoder().decode(assetBytes(file.data_hex)));
  const noise=block.children.find((g:any)=>g.modelName==='textures').children[0].fileName;
  const image=section('textures').find((r:any)=>r.identifier===section('materials')[0].diffuseTextureIdentifier).fileName;
  const assets=core.packageAssets(project.package,[noise,image]);
  const sceneNodes=section('scene'),components=section('components');
  const values=['fire','water','air'].map(name=>{
   const id=sceneNodes.find((n:any)=>n.name===name).identifier, values:Signals={Opacity:1};
   for(const node of components.filter((n:any)=>n.type==='builtin.blockInputOutside')){
    const param=JSON.parse(node.parameters);if(param.targetBlockInstanceIdentifier!==id)continue;
    const src=components.find((n:any)=>n.identifier===node.inputs[0].connection.componentIdentifier);
    if(src.type.startsWith('builtin.constant'))values[param.name]=JSON.parse(src.parameters).value;
   }return values;
  });
  const [noiseTex,letters]=await Promise.all([makeImage(assetBytes(assets[noise].data_hex)),makeImage(assetBytes(assets[image].data_hex))]);
  noiseTex.wrapS=noiseTex.wrapT=THREE.RepeatWrapping;
  const result=new ElementFeedback(values,noiseTex,letters);
  if(matrix){
   result.uniform.letteringUV.value.copy(matrix);
   await result.prepareHand();
  }
  return result;
 }
 private constructor(values:Signals[],private noise:THREE.Texture,private letters:THREE.Texture){
  this.uniform={};const add=(key:string,value:any)=>this.uniform[key]={value};
  for(const key of ['plate','history','amounts','base'])add(key,null);
  add('letteringUV',new THREE.Matrix3());add('noiseTex',noise);add('lettering',letters);add('cameraUV',new THREE.Matrix3());add('size',new THREE.Vector2());add('hand',new THREE.Vector4());
  for(const key of ['clock','ready','element','mode'])add(key,0);
  for(const [key,name] of Object.entries({scale:'Noise Scale',gravity:'Gravity',cooling:'Cooling',shimmer:'Heat Shimmer',alpha:'Opacity'}))add(key,new THREE.Vector3(...values.map(v=>Number(v[name]))));
  for(const letter of ['A','B','C'])add('palette'+letter,values.map(v=>new THREE.Vector3().fromArray(v['Color '+letter] as number[])));
  this.passes=[motion,propagate,layer,final].map(fragment=>new THREE.ShaderMaterial({uniforms:this.uniform,vertexShader,fragmentShader:common+fragment,depthTest:false,depthWrite:false,toneMapped:false}));
  this.quad=new THREE.Mesh(this.geometry,this.passes[0]);this.quad.frustumCulled=false;this.scene.add(this.quad);
 }
 reset(){this.frame=0;this.last=-1;this.observed=-Infinity;this.uniform.hand.value.set(0,0,0,0);}
 private async prepareHand(){
  try{
   const {FilesetResolver,HandLandmarker}=await import('@mediapipe/tasks-vision');
   const wasm=await FilesetResolver.forVisionTasks(publicAsset('/vision'));
   const model=await HandLandmarker.createFromOptions(wasm,{baseOptions:{modelAssetPath:publicAsset('/vision/hand_landmarker.task')},runningMode:'IMAGE',numHands:1});
   if(this.disposed)model.close();else this.detector=model;
  }catch(e){console.warn('Hand lettering unavailable',e);}
 }
 private followHand(image:HTMLVideoElement|HTMLCanvasElement,texture:THREE.Texture,w:number,h:number,time:number){
  // Decouple seeks and paused recordings from wall-clock detector history.
  if(!this.detector||time>=this.observed&&time-this.observed<.08)return;
  this.observed=time;
  const hand=this.uniform.hand.value as THREE.Vector4;
  let pts:Point[]|undefined;
  try{pts=this.detector.detect(image).landmarks[0];}catch(e){this.detector.close();this.detector=undefined;hand.z=0;console.warn('Hand lettering unavailable',e);return;}
  if(!pts){hand.z=0;return;}
  const at=(n:number)=>new THREE.Vector2((pts![n].x-texture.offset.x)/texture.repeat.x*w,(pts![n].y-texture.offset.y)/texture.repeat.y*h);
  const wrist=at(0),knuckle=at(9),center=wrist.clone().lerp(knuckle,.6);
  hand.set(center.x/w,center.y/h,at(5).distanceTo(at(17)),Math.atan2(knuckle.x-wrist.x,wrist.y-knuckle.y));
 }
 draw(r:THREE.WebGLRenderer,texture:THREE.Texture,time:number,track=true){
  r.getDrawingBufferSize(this.size);const limit=Math.min(1,720/Math.max(this.size.x,this.size.y));
  const w=Math.max(1,Math.round(this.size.x*limit)),h=Math.max(1,Math.round(this.size.y*limit));
  const targets=[...this.motion,...this.fields,...this.composites];
  if(targets[0].width!==w||targets[0].height!==h){
   for(const t of targets){if(!r.extensions.has('EXT_color_buffer_float'))t.texture.type=THREE.UnsignedByteType;t.setSize(w,h);}this.reset();
  }
  const u=this.uniform;u.size.value.set(w,h);u.plate.value=texture;u.cameraUV.value.copy(texture.matrix);
  const render=(pass:number,dst:THREE.WebGLRenderTarget|null)=>{this.quad.material=this.passes[pass];r.setRenderTarget(dst);r.render(this.scene,this.camera);};
  const previous=r.getRenderTarget();if(time<this.last||time-this.last>.35)this.reset();
  try{
   if(!this.frame||time!==this.last){
    if(track&&(texture.image instanceof HTMLCanvasElement||texture.image instanceof HTMLVideoElement))
     this.followHand(texture.image,texture,w,h,time);
    if(!this.frame){this.began=time;for(const t of targets){r.setRenderTarget(t);r.clearColor();}}
    u.clock.value=time-this.began;u.ready.value=this.frame?1:0;u.mode.value=this.choice;
    const next=1-this.index;u.history.value=this.motion[this.index].texture;u.amounts.value=this.fields[this.index].texture;
    render(0,this.motion[next]);render(1,this.fields[next]);
    u.amounts.value=this.fields[next].texture;u.base.value=null;
    for(let i=0;i<3;i++){u.element.value=i;const dst=this.composites[i%2];render(2,dst);u.base.value=dst.texture;}
    this.index=next;this.last=time;this.frame++;
   }
   u.base.value=this.composites[0].texture;render(3,previous);
  }finally{r.setRenderTarget(previous);}
 }
 dispose(){this.disposed=true;this.detector?.close();this.geometry.dispose();for(const p of this.passes)p.dispose();
  for(const t of [...this.motion,...this.fields,...this.composites])t.dispose();
  for(const t of [this.noise,this.letters]){if(t.image instanceof ImageBitmap)t.image.close();t.dispose();}
 }
}
