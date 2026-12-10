import type {FaceBlendRequest} from './core';

export interface PreparedFaceBlend {apply(initial:number[]):number[];dispose():void;readonly native:boolean}
interface Exports extends WebAssembly.Exports {memory:WebAssembly.Memory;compat_alloc:(n:number)=>number;compat_free:(p:number,n:number)=>void}

/** Owned immutable preparation, reusable frame buffer, and explicit disposal.
 * Existing cores keep the previous arithmetic through a snapshot fallback. */
export function prepareFaceBlend(wasm:Exports,request:Omit<FaceBlendRequest,'initial'>,
 fallback:(request:FaceBlendRequest)=>number[]):PreparedFaceBlend {
 const snapshot=structuredClone(request),count=snapshot.base.length;
 const number=(value:number)=>{if(typeof value!=='number'||!Number.isFinite(value))throw new Error('Face blend inputs must be finite numbers.');return Object.is(value,-0)?'-0.0':String(value);};
 const vector=(values:number[])=>{if(!Array.isArray(values))throw new Error('Face blend requires numeric arrays.');return '['+values.map(number).join(',')+']';};
 if(!Array.isArray(snapshot.targets))throw new Error('Face blend requires a target array.');
 const prepare=wasm.compat_face_blend_prepare as ((p:number,n:number)=>bigint)|undefined;
 const apply=wasm.compat_face_blend_apply as ((p:number,n:number,q:number,m:number)=>bigint)|undefined;
 let disposed=false;
 const validate=(initial:number[])=>{
  if(disposed)throw new Error('Prepared face blend is disposed.');
  if(!Array.isArray(initial)||initial.length!==count||initial.some(v=>typeof v!=='number'||!Number.isFinite(Math.fround(v))))throw new Error('Face blend requires matching finite initial positions.');
 };
 if(typeof prepare!=='function'||typeof apply!=='function'){
  fallback({...snapshot,initial:snapshot.base});
  return {native:false,apply(initial){validate(initial);return fallback({...snapshot,initial});},dispose(){disposed=true;}};
 }
 const targets=snapshot.targets.map(t=>`{"positions":${vector(t.positions)},"uvs":${vector(t.uvs)},"weight":${number(t.weight)},"scale":${number(t.scale)}}`);
 const bytes=new TextEncoder().encode(`{"base":${vector(snapshot.base)},"uvs":${vector(snapshot.uvs)},"initial":${vector(snapshot.base)},"targets":[${targets.join(',')}]}`);
 if(bytes.length>32*1024*1024)throw new Error('Face blend input exceeds 32 MiB.');
 let input=0,prepared=0,preparedLength=0,frame=0;
 const check=(pointer:number,length:number,magic:string)=>{
  const result=new Uint8Array(wasm.memory.buffer,pointer,length);
  if(length<4||String.fromCharCode(...result.subarray(0,4))!==magic){
   const error=JSON.parse(new TextDecoder().decode(result));throw new Error(error.error??'Invalid prepared face blend response.');
  }
 };
 try{
  input=wasm.compat_alloc(bytes.length);if(!input)throw new Error('Cannot allocate face blend preparation.');
  new Uint8Array(wasm.memory.buffer,input,bytes.length).set(bytes);
  const packed=prepare(input,bytes.length);prepared=Number(packed&0xffffffffn);preparedLength=Number(packed>>32n);
  check(prepared,preparedLength,'FBP1');
  if(preparedLength<12||new DataView(wasm.memory.buffer,prepared,preparedLength).getUint32(4,true)!==count)throw new Error('Invalid prepared face blend count.');
  frame=wasm.compat_alloc(count*4);if(!frame)throw new Error('Cannot allocate face blend frame.');
 }catch(error){if(prepared)wasm.compat_free(prepared,preparedLength);if(frame)wasm.compat_free(frame,count*4);throw error;}
 finally{if(input)wasm.compat_free(input,bytes.length);}
 return {native:true,apply(initial){
  validate(initial);const view=new DataView(wasm.memory.buffer,frame,count*4);initial.forEach((v,i)=>view.setFloat32(i*4,v,true));
  let output=0,length=0;
  try{
   const packed=apply(prepared,preparedLength,frame,count*4);output=Number(packed&0xffffffffn);length=Number(packed>>32n);
   check(output,length,'FBO1');if(length!==4+count*4)throw new Error('Invalid prepared face blend output count.');
   const values=new DataView(wasm.memory.buffer,output+4,count*4);return Array.from({length:count},(_,i)=>values.getFloat32(i*4,true));
  }finally{if(output)wasm.compat_free(output,length);}
 },dispose(){if(disposed)return;disposed=true;wasm.compat_free(prepared,preparedLength);wasm.compat_free(frame,count*4);prepared=frame=0;}};
}
