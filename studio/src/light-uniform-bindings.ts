import type {LightUniformState} from './core';

/** Decode the explicitly selected native storage without clearing inactive slots. */
export function decodeLightUniforms(state:LightUniformState,useUniformBlock:boolean){
 const raw=new DataView(Uint8Array.from(state.ubo).buffer);
 const floats=(offset:number,n:number)=>Array.from({length:n},(_,i)=>raw.getFloat32(offset+i*4,true));
 const fromBits=(bits:number[])=>{
  const b=new DataView(new ArrayBuffer(bits.length*4));bits.forEach((x,i)=>b.setUint32(i*4,x,true));
  return bits.map((_,i)=>b.getFloat32(i*4,true));
 };
 return useUniformBlock?{
  lights:Array.from({length:4},(_,i)=>floats(i*64,16)),shadowViews:Array.from({length:4},(_,i)=>floats(256+i*64,16)),
  count:raw.getInt32(512,true),ambient:floats(528,4),
 }:{lights:state.separate_lights.map(fromBits),shadowViews:state.separate_shadows.map(fromBits),
  count:state.separate_count,ambient:fromBits(state.separate_ambient)};
}
