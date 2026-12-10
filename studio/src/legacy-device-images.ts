import workerUrl from './legacy-texture-worker.js?url';
import libraryUrl from './vendor/basis/basis_encoder.js?url';
import wasmUrl from './vendor/basis/basis_encoder.wasm?url';

export interface NormalImage{jpeg:Uint8Array;width:number;height:number}
export interface MobileImage{bytes:Uint8Array;mime:'image/png'|'image/jpeg';width:number;height:number;alpha?:boolean;etcSize?:number;pvrSize?:number;mipmaps?:boolean;etcPunchThrough?:boolean}

function ktx(levels:Uint8Array[],width:number,height:number,pvr:boolean,alpha=false,punchThrough=false){
  const metadata=pvr?32:0, offset=64+metadata;
  const bytes=new Uint8Array(offset+levels.reduce((size,level)=>size+4+Math.ceil(level.length/4)*4,0)),view=new DataView(bytes.buffer);
  bytes.set([171,75,84,88,32,49,49,187,13,10,26,10]);
  const format=pvr?(alpha?0x8c02:0x8c00):(punchThrough?0x9276:alpha?0x9278:0x9274);
  const fields=[0x04030201,0,1,0,format,alpha?0x1908:0x1907,width,height,0,0,1,levels.length,metadata];
  fields.forEach((value,i)=>view.setUint32(12+4*i,value,true));
  if(pvr){
    view.setUint32(64,27,true);
    bytes.set(new TextEncoder().encode('KTXOrientation\0S=r,T=d,R=i\0'),68);
  }
  let cursor=offset;
  for(const level of levels){
    view.setUint32(cursor,level.length,true);bytes.set(level,cursor+4);
    cursor+=4+Math.ceil(level.length/4)*4;
  }
  return bytes;
}

export async function encodeLegacyMobileImages(images:MobileImage[]){
  if(!images.length)return [];
  const worker=new Worker(workerUrl);
  try{
    const pairs=await new Promise<[Uint8Array[],Uint8Array[]][]>((resolve,reject)=>{
      worker.onerror=event=>reject(Error(event.message||'Mobile texture worker failed.'));
      worker.onmessage=({data})=>data.error?reject(Error(data.error)):resolve(data.profiles);
      worker.postMessage({images,library:new URL(libraryUrl,location.href).href,wasm:new URL(wasmUrl,location.href).href});
    });
    return pairs.map(([etc,pvr],i)=>{
      const {width,height,etcSize,pvrSize,alpha,etcPunchThrough}=images[i];
      return {etc:ktx(etc,etcSize??width,etcSize??height,false,alpha,etcPunchThrough),pvr:ktx(pvr,pvrSize??width,pvrSize??height,true,alpha)};
    });
  }finally{worker.terminate();}
}

export function mobileNormals(images:NormalImage[]){
  return encodeLegacyMobileImages(images.map(({jpeg,width,height})=>({bytes:jpeg,mime:'image/jpeg',width,height})));
}
