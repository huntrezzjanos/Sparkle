import {FaceDetector,FilesetResolver} from '@mediapipe/tasks-vision';
import {createLandmarkSession} from './landmark-session.mjs';
import {createFaceMeshSession} from './face-mesh-session.mjs';
import {installLocalWorkerFetch} from './local-worker-fetch.mjs';

installLocalWorkerFetch(self);

// Mobile acquisition uses BlazeFace. The preserved Spark models and recovered
// landmark/3D kernels remain responsible for fitting and deformation. This is
// an experimental hybrid, not a claim of original detector equivalence.
let detector,landmarks,mesh,closed=false,dimensions='',lastSearch=-Infinity,catalog,readAsset,irisPromise;
function createResourceReader(catalog,base){
  return async function read(key,onProgress=()=>{}){
    const asset=catalog.assets[key];
    if(!asset||!/^[a-zA-Z0-9_.-]+$/.test(asset.file))throw new Error('Invalid tracking resource');
    const response=await fetch(new URL(asset.file,base));if(!response.ok)throw new Error('Tracking resource unavailable: '+key);
    const bytes=new Uint8Array(asset.bytes);let offset=0;
    if(response.body){
      const reader=response.body.getReader();
      try{while(true){const {done,value}=await reader.read();if(done)break;if(offset+value.length>bytes.length)throw new Error('Tracking resource size mismatch: '+key);bytes.set(value,offset);offset+=value.length;onProgress(offset,bytes.length);}}
      finally{reader.releaseLock();}
    }else{
      const data=new Uint8Array(await response.arrayBuffer());if(data.length!==bytes.length)throw new Error('Tracking resource size mismatch: '+key);bytes.set(data);offset=data.length;onProgress(offset,bytes.length);
    }
    if(offset!==bytes.length)throw new Error('Tracking resource size mismatch: '+key);
    const sha=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
    if(bytes.length!==asset.bytes||sha!==asset.sha256)throw new Error('Tracking resource fingerprint mismatch: '+key);
    return bytes;
  };
}
async function ensureIris(id){
  if(!catalog?.assets?.iris||irisPromise)return irisPromise;
  irisPromise=(async()=>{
    const total=catalog.assets.iris.bytes;
    self.postMessage({id,progress:{stage:'iris',loaded:0,total}});
    const model=await readAsset('iris',(loaded,total)=>self.postMessage({id,progress:{stage:'iris',loaded,total}}));
    await mesh.enableIrisModel(model);
    self.postMessage({id,progress:{stage:'ready'}});
  })();
  try{return await irisPromise;}catch(error){irisPromise=undefined;throw error;}
}
async function initialize(base,progress){
  progress({stage:'catalog'});
  const response=await fetch(new URL('tracking/catalog.json',base));
  if(!response.ok)throw new Error('Tracking catalog unavailable');
  catalog=await response.json();
  if(catalog.schema!=='spark-revival.mobile-tracking.v1')throw new Error('Unknown tracking catalog');
  const keys=['core','landmarks','pdm','template','parameters','detector'];
  const total=keys.reduce((n,key)=>{
    const size=catalog.assets[key]?.bytes;
    if(!Number.isSafeInteger(size)||size<=0||size>32*1024*1024)throw new Error('Invalid tracking resource size');
    return n+size;
  },0);
  if(total>64*1024*1024)throw new Error('Tracking resources exceed download budget');
  readAsset=createResourceReader(catalog,base);
  let lastProgress=-Infinity;const loadedByKey=new Map();
  const downloaded=force=>{const now=performance.now();if(force||now-lastProgress>=100){lastProgress=now;progress({stage:'download',loaded:[...loadedByKey.values()].reduce((a,b)=>a+b,0),total});}};
  downloaded(true);
  const assets=await Promise.all(keys.map(key=>readAsset(key,loaded=>{loadedByKey.set(key,loaded);downloaded(false);} )));
  const [wasm,model,pdm,template,parameters,detectorModel]=assets;
  downloaded(true);progress({stage:'detector'});
  const {means,references}=JSON.parse(new TextDecoder().decode(parameters));
  // Load the module ourselves: Tasks Vision 1.2.0 otherwise assumes that a
  // worker without importScripts has a document (Safari module workers don't).
  // An explicit canvas also bypasses its Safari/CriOS user-agent DOM fallback.
  if(typeof OffscreenCanvas!=='function')throw new Error('Face tracking needs a newer browser. Please update your browser and try again.');
  const files=await FilesetResolver.forVisionTasks(new URL('vision',base).href,true);
  const {default:factory}=await import(/* @vite-ignore */ files.wasmLoaderPath);
  if(typeof factory!=='function')throw new Error('Face tracking could not load. Reload the page and try again.');
  self.ModuleFactory=factory;
  detector=await FaceDetector.createFromOptions({...files,wasmLoaderPath:''},{canvas:new OffscreenCanvas(1,1),baseOptions:{modelAssetBuffer:detectorModel,delegate:'CPU'},runningMode:'IMAGE',minDetectionConfidence:.6});
  progress({stage:'landmarks'});
  landmarks=await createLandmarkSession({wasm,model,means,references,mode:2,maxOutsideFraction:Math.fround(.46)});
  progress({stage:'mesh'});
  mesh=await createFaceMeshSession({wasm,pdm,template});
  progress({stage:'ready'});
}
function processFrame({width,height,rgba,index,trackIris=true,resetHistory=false}){
  if(closed||!mesh||!landmarks)throw new Error('Tracker is not ready');
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>640||height>640||!(rgba instanceof Uint8Array)||rgba.length!==width*height*4)throw new Error('Invalid mirror frame');
  const start=performance.now(),key=width+'x'+height;
  if(dimensions!==key||resetHistory){landmarks.clear();mesh.clear();dimensions=key;lastSearch=-Infinity;}
  const gray=new Uint8Array(width*height);
  for(let i=0;i<gray.length;i++){const p=i*4;gray[i]=(rgba[p]*9798+rgba[p+1]*19235+rgba[p+2]*3735+16384)>>15;}
  const entry={index,width,height,stride:width};let points,reason='finding-face';const beforeLandmarks=performance.now();
  if(landmarks.active){
    const fit=landmarks.track(entry,gray);
    if(fit.accepted)points=fit.landmarks;else{mesh.clear();reason=fit.reason;}
  }
  if(!landmarks.active&&start-lastSearch>=250){
    lastSearch=start;
    const image=new ImageData(new Uint8ClampedArray(rgba.buffer,rgba.byteOffset,rgba.byteLength),width,height);
    const detections=detector.detect(image).detections.sort((a,b)=>(b.categories[0]?.score??0)-(a.categories[0]?.score??0));
    for(const detection of detections.slice(0,1)){
      const b=detection.boundingBox;if(!b)continue;
      const box=[Math.max(0,b.originX),Math.max(0,b.originY),Math.min(width-1,b.originX+b.width),Math.min(height-1,b.originY+b.height)];
      try{const fit=landmarks.acquireDetection(entry,gray,{box,inverseScale:1});if(fit.accepted)points=fit.augmented.landmarks;else reason=fit.reason;}
      catch{landmarks.clear();reason='acquisition-rejected';}
    }
  }
  const beforeMesh=performance.now();let result=null;
  if(points){
    const fit=mesh.update({landmarks:points,width,height,gray:trackIris?gray:undefined});
    if(fit.accepted)result={positions:fit.positions,matrix:fit.matrix,camera:fit.camera,eyes:fit.eyes};
    else{reason='shape-fit-rejected';landmarks.clear();mesh.clear();}
  }
  return {index,width,height,rgba,mesh:result,reason,milliseconds:performance.now()-start,timings:{landmarks:beforeMesh-beforeLandmarks,mesh:performance.now()-beforeMesh}};
}
self.onmessage=async({data})=>{
  try{
    if(data.op==='init'){await initialize(data.base,progress=>self.postMessage({id:data.id,progress}));self.postMessage({id:data.id,ok:true,result:{ready:true}});}
    else if(data.op==='frame'){if(data.trackIris)await ensureIris(data.id);const result=processFrame(data);self.postMessage({id:data.id,ok:true,result},[result.rgba.buffer]);}
    else if(data.op==='close'){closed=true;landmarks?.dispose();mesh?.dispose();detector?.close();self.close();}
    else throw new Error('Unknown mirror operation');
  }catch(error){self.postMessage({id:data.id,ok:false,error:String(error)});}
};
