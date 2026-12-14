import type {CompatibilityCore} from './core';

type Level={data:Uint8Array;width:number;height:number};

/** The Rust decoder already verifies the 2D compressed format, every level's
 * storage extent and the KTX orientation. Present a single-level view to the
 * same decoder for each lower level, preserving its byte order and metadata. */
export function decodeImageMipmaps(core:Pick<CompatibilityCore,'ktx'>,bytes:Uint8Array,width:number,height:number,budget:number){
  const header=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const little=header.getUint32(12,true)===0x04030201;
  const levels=Math.max(1,header.getUint32(56,little));
  if(levels>Math.floor(Math.log2(Math.max(width,height)))+1)throw Error('Invalid KTX mip count');
  let storage=0;
  for(let i=0;i<levels;i++)storage+=Math.max(1,width>>i)*Math.max(1,height>>i)*4;
  if(storage>budget)throw Error('Compiled image memory limit exceeded');
  const base=core.ktx(bytes);
  if(base.width!==width||base.height!==height)throw Error('Decoded KTX dimensions differ');
  const images:Level[]=[{data:base.rgba,width,height}];
  if(levels===1)return images;
  const prefix=64+header.getUint32(60,little);
  let entry=prefix;
  for(let i=0;i<levels;i++){
    const end=entry+4+header.getUint32(entry,little);
    if(i>0){
      const w=Math.max(1,width>>i),h=Math.max(1,height>>i);
      const encoded=new Uint8Array(prefix+end-entry);
      encoded.set(bytes.subarray(0,prefix));
      encoded.set(bytes.subarray(entry,end),prefix);
      const view=new DataView(encoded.buffer);
      view.setUint32(36,w,little);view.setUint32(40,h,little);view.setUint32(56,1,little);
      const image=core.ktx(encoded);
      if(image.width!==w||image.height!==h||image.format!==base.format)throw Error('Decoded KTX mip does not match the base format');
      images.push({width:w,height:h,data:image.rgba});
    }
    entry=end;
  }
  return images;
}
