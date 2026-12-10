import {stringifyFloatInputs} from './float-json';
import type {ParticleDefinition,ParticleFrame,ParticleEditResult} from './particle-session';
import type {ParticleRandomState,ParticleEmitterState} from './particle-types';
interface Exports extends WebAssembly.Exports {memory:WebAssembly.Memory;compat_alloc:(n:number)=>number;compat_free:(p:number,n:number)=>void}
export interface PackedParticleFrame {id:string;worldSpace:boolean;records:Float32Array;identifiers:Uint32Array;births:number;removals:number}
export interface ParticleSessionSnapshot {clock:number;random:ParticleRandomState;emitters:{id:string;state:ParticleEmitterState}[]}
export interface NativeParticleSession {
 step(nowNs:number,matrices:ReadonlyMap<string,readonly number[]>):ParticleFrame[];
 draw(nowNs:number,matrices:ReadonlyMap<string,readonly number[]>):PackedParticleFrame[];
 edit(definitions:readonly ParticleDefinition[],emitDeaths:boolean):ParticleEditResult[];
 snapshot():ParticleSessionSnapshot;dispose():void;
}

/** Explicit owner of a per-core Rust session. Frame data never aliases WASM memory. */
export function createNativeParticleSession(wasm:Exports,definitions:ParticleDefinition[],seed:number,nowNs:number):NativeParticleSession|undefined {
 const command=wasm.compat_particle_session as ((p:number,n:number)=>bigint)|undefined;
 const draw=wasm.compat_particle_session_draw as ((p:number,n:number)=>bigint)|undefined;
 if(typeof command!=='function'&&typeof draw!=='function')return undefined;
 if(typeof command!=='function'||typeof draw!=='function')throw new Error('Core has an incomplete particle session API.');
 const ids=definitions.map(d=>d.id),encoder=new TextEncoder(),decoder=new TextDecoder();
 function invoke<T>(fn:(p:number,n:number)=>bigint,request:unknown,decode:(p:number,n:number)=>T,limit:number):T {
  const bytes=encoder.encode(stringifyFloatInputs(request));if(bytes.length>limit)throw new Error('Particle session request exceeds its byte limit.');
  let input=0,output=0,length=0;
  try{
   input=wasm.compat_alloc(bytes.length);if(!input)throw new Error('Cannot allocate particle session input.');
   new Uint8Array(wasm.memory.buffer,input,bytes.length).set(bytes);
   const result=fn(input,bytes.length);output=Number(result&0xffffffffn);length=Number(result>>32n);
   return decode(output,length);
  }finally{if(input)wasm.compat_free(input,bytes.length);if(output)wasm.compat_free(output,length);}
 }
 function json<T>(request:unknown):T{return invoke(command!,request,(p,n)=>{
  const reply=JSON.parse(decoder.decode(new Uint8Array(wasm.memory.buffer,p,n)));
  if(!reply.ok)throw new Error(reply.error??'Particle session command failed.');return reply.result as T;
 },2*1024*1024);}
 let handle=json<{handle:number}>({op:'create',definitions,seed,now_ns:nowNs}).handle;
 if(!Number.isInteger(handle)||handle<=0||handle>0xffffffff)throw new Error('Invalid particle session handle.');
 const alive=()=>{if(!handle)throw new Error('Particle session is disposed.');};
 const request=(now:number,matrices:ReadonlyMap<string,readonly number[]>)=>{
  alive();if(!Number.isSafeInteger(now))throw new Error('Particle clock must be an exact safe integer.');
  return {handle,now_ns:now,matrices:ids.map(id=>{
   const matrix=matrices.get(id);if(!matrix||matrix.length!==16||matrix.some(n=>!Number.isFinite(n)))throw new Error('Missing or invalid emitter world transform.');
   return {id,matrix:Array.from(matrix)};
  })};
 };
 return {
  step(now,matrices){const frames=json<ParticleFrame[]>({op:'step',...request(now,matrices)});for(const frame of frames)frame.records=frame.records.map(r=>r.map(Math.fround));return frames;},
  draw(now,matrices){return invoke(draw!,request(now,matrices),(p,n)=>{
   const bytes=new Uint8Array(wasm.memory.buffer,p,n);
   if(n<8||String.fromCharCode(...bytes.subarray(0,4))!=='PFR1'){
    const error=JSON.parse(decoder.decode(bytes));throw new Error(error.error??'Invalid particle draw response.');
   }
   const view=new DataView(wasm.memory.buffer,p,n),count=view.getUint32(4,true);let offset=8,total=0;
   if(count!==ids.length)throw new Error('Particle draw emitter count differs.');
   const frames:PackedParticleFrame[]=[];
   for(let emitter=0;emitter<count;emitter++){
    if(offset+20>n)throw new Error('Truncated particle draw header.');
    const index=view.getUint32(offset,true),world=view.getUint32(offset+4,true),particles=view.getUint32(offset+8,true);
    const births=view.getUint32(offset+12,true),removals=view.getUint32(offset+16,true);offset+=20;total+=particles;
    if(index!==emitter||world>1||total>65536||offset+particles*100>n)throw new Error('Invalid particle draw layout.');
    const records=new Float32Array(particles*24),identifiers=new Uint32Array(particles);
    for(let i=0;i<particles;i++){
     identifiers[i]=view.getUint32(offset,true);offset+=4;
     for(let j=0;j<24;j++){const value=view.getFloat32(offset,true);if(!Number.isFinite(value))throw new Error('Nonfinite particle draw value.');records[i*24+j]=value;offset+=4;}
    }
    frames.push({id:ids[index],worldSpace:world===1,records,identifiers,births,removals});
   }
   if(offset!==n)throw new Error('Unexpected particle draw trailer.');return frames;
  },128*1024);},
  edit(next,emitDeaths){alive();return json({op:'edit',handle,definitions:next,emit_deaths:emitDeaths});},
  snapshot(){alive();return json({op:'snapshot',handle});},
  dispose(){if(!handle)return;json({op:'dispose',handle});handle=0;},
 };
}
