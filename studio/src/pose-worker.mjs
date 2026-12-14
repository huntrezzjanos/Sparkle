import {createBody} from './infer.mjs';
import {bodySequence} from './body-association.mjs';
import {hashes} from './hashes.mjs';
const runtime=new URL('/infilteriterations-mirror/person-matte/runtime/',self.location.origin);
async function asset(file){
  const expected=hashes[file];
  if(!expected)throw Error('Unknown body model file.');
  const response=await fetch(new URL(file,import.meta.url));
  if(!response.ok)throw Error('Body tracking data is missing.');
  const data=new Uint8Array(await response.arrayBuffer());
  const digest=await crypto.subtle.digest('SHA-256',data);
  if(Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')!==expected)
    throw Error('The body tracking data does not match this build.');
  return data;
}
async function create(kind){
  const ort=await import(new URL('ort.wasm.min.mjs',runtime).href);
  ort.env.wasm.numThreads=1;
  ort.env.wasm.wasmPaths=runtime.href;
  if(kind==='hands'){
    const {createHand,createHandSlots}=await import('./hand/infer.mjs');
    const session=await createHand(ort,file=>asset('hand/'+file));
    return {...session,slots:createHandSlots()};
  }
  return createBody(ort,asset);
}
let engine;
const sequence=bodySequence();
self.onmessage=async({data})=>{
  const {width,height,id,rgba,seconds,reset,kind}=data;
  try{
    if(![width,height].every(v=>Number.isInteger(v)&&v>0&&v<=640&&(kind==='hands'||v%16===0))||!(rgba instanceof Uint8ClampedArray)||
      rgba.length!==width*height*4||!Number.isFinite(seconds))throw Error('Invalid body frame.');
    const {infer,slots}=await(engine??=create(kind));
    const detections=await infer(rgba,width,height,.8);
    if(reset)slots?.reset();
    self.postMessage({id,points:slots?slots.update(detections,width,height):sequence(detections,width,height,seconds,reset)});
  }catch(e){self.postMessage({id,error:(kind==='hands'?'Hand':'Body')+' tracking failed. '+(e?.message??String(e))});}
};
