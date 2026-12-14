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

async function encodeBatch(images:MobileImage[]){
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

type Pair={etc:Uint8Array;pvr:Uint8Array};
const copy=(pair:Pair)=>({etc:pair.etc.slice(),pvr:pair.pvr.slice()});
const size=(pair:Pair)=>pair.etc.byteLength+pair.pvr.byteLength;

/** Only cache finished KTX data in this tab. A save or scene edit must not
 * recompress a texture, and reusing an asset name must never reuse its pixels. */
export function makeMobileEncoder(encode:(batch:MobileImage[])=>Promise<Pair[]>,budget=24*1024*1024){
  const cache=new Map<string,Pair>();
  let used=0;
  return async(images:MobileImage[])=>{
    if(!images.length)return [];
    const keys=await Promise.all(images.map(async image=>{
      const {bytes,mime,width,height,alpha,etcSize,pvrSize,mipmaps,etcPunchThrough}=image;
      const hash=await crypto.subtle.digest('SHA-256',bytes.slice());
      return JSON.stringify([Array.from(new Uint8Array(hash)),mime,width,height,!!alpha,etcSize,pvrSize,!!mipmaps,!!etcPunchThrough]);
    }));
    const missing=new Map<string,MobileImage>(),resolved=new Map<string,Pair>();
    for(const [i,key] of keys.entries()){
      const hit=cache.get(key);
      if(hit){
        cache.delete(key);cache.set(key,hit);
        resolved.set(key,hit);
      }else missing.set(key,images[i]);
    }
    if(missing.size){
      const results=await encode([...missing.values()]);
      if(results.length!==missing.size)throw Error('Incomplete mobile texture batch.');
      let i=0;
      for(const key of missing.keys()){
        const next=results[i++];
        resolved.set(key,next);
        if(size(next)>budget||cache.has(key))continue;
        while(used+size(next)>budget){
          const first=cache.keys().next().value!;
          used-=size(cache.get(first)!);cache.delete(first);
        }
        cache.set(key,next);used+=size(next);
      }
    }
    return keys.map(key=>copy(resolved.get(key)!));
  };
}

export const encodeLegacyMobileImages=makeMobileEncoder(encodeBatch);

export function mobileNormals(images:NormalImage[]){
  return encodeLegacyMobileImages(images.map(({jpeg,width,height})=>({bytes:jpeg,mime:'image/jpeg',width,height})));
}
