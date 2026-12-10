/* RGB8A1 differential blocks use selector 2 for a transparent texel. */
function encodePunchThrough(rgba,width,height){
  const blocks=new Uint8Array(Math.ceil(width/4)*Math.ceil(height/4)*8);
  const view=new DataView(blocks.buffer),modifiers=[8,17,29,42,60,80,106,183];
  let offset=0;
  const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
  for(let by=0;by<height;by+=4)for(let bx=0;bx<width;bx+=4){
    const subblocks=[[],[]];
    let mask=0;
    for(let x=0;x<4;x++)for(let y=0;y<4;y++){
      const texel=((Math.min(height-1,by+y)*width)+Math.min(width-1,bx+x))*4;
      const bit=x*4+y;
      if(rgba[texel+3]<128)mask|=1<<(bit+16);
      else subblocks[x>>1].push({bit,texel});
    }
    const average=items=>[0,1,2].map(channel=>items.length?
      Math.round(items.reduce((sum,{texel})=>sum+rgba[texel+channel],0)*31/(255*items.length)):0);
    const left=average(subblocks[subblocks[0].length?0:1]);
    const target=average(subblocks[subblocks[1].length?1:0]);
    const delta=target.map((value,channel)=>clamp(value-left[channel],-4,3));
    const right=left.map((value,channel)=>value+delta[channel]);
    const tables=[];
    for(const [i,base5] of [left,right].entries()){
      const base=base5.map(value=>(value<<3)|(value>>2));
      let best={score:Infinity,table:0,indices:0};
      for(const [table,m] of modifiers.entries()){
        const palette=[0,m,-m].map(amount=>base.map(channel=>clamp(channel+amount,0,255)));
        let score=0,indices=0;
        for(const {bit,texel} of subblocks[i]){
          const scores=palette.map(rgb=>rgb.reduce((error,value,channel)=>error+(value-rgba[texel+channel])**2,0));
          const selector=scores.indexOf(Math.min(...scores));
          score+=scores[selector];
          if(selector)indices|=1<<bit;
          if(selector===2)indices|=1<<(bit+16);
        }
        if(score<best.score)best={score,table,indices};
      }
      mask|=best.indices;
      tables.push(best.table);
    }
    for(let channel=0;channel<3;channel++)blocks[offset+channel]=(left[channel]<<3)|(delta[channel]&7);
    blocks[offset+3]=(tables[0]<<5)|(tables[1]<<2);
    view.setUint32(offset+4,mask,false);
    offset+=8;
  }
  return blocks;
}

/* Classic worker. Basis Universal's pinned browser build exposes BASIS here. */
self.onmessage=async({data})=>{
  try{
    importScripts(data.library);
    const response=await fetch(data.wasm);
    if(!response.ok)throw Error('Could not load the mobile texture encoder.');
    const module=await BASIS({wasmBinary:await response.arrayBuffer()});
    module.initializeBasis();
    const profiles=[];
    for(const {bytes,mime,width,height,alpha=false,etcSize,pvrSize,mipmaps=false,etcPunchThrough=false} of data.images){
      const bitmap=await createImageBitmap(new Blob([bytes],{type:mime}),{
        colorSpaceConversion:'none',imageOrientation:'none',premultiplyAlpha:'none'
      });
      function pixels(w,h){
        const canvas=new OffscreenCanvas(w,h);
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        ctx.drawImage(bitmap,0,0,w,h);
        return ctx.getImageData(0,0,w,h).data;
      }
      function encode(w,h,formats){
        const rgba=pixels(w,h);
        const encoder=new module.BasisEncoder();
        const storage=new Uint8Array(w*h*4+65536);
        let length;
        try{
          encoder.setUASTC(true);encoder.setPerceptual(false);encoder.setMipGen(mipmaps);
          if(mipmaps)encoder.setMipSmallestDimension(1);
          encoder.setCheckForAlpha(alpha);encoder.setYFlip(false);encoder.setPackUASTCFlags(3);
          encoder.setSliceSourceImage(0,new Uint8Array(rgba.buffer),w,h,false);
          length=encoder.encode(storage);
          if(!length)throw Error('Image compression failed.');
        }finally{encoder.delete();}
        const file=new module.BasisFile(storage.subarray(0,length));
        try{
          if(!file.startTranscoding())throw Error('Could not transcode the image.');
          const count=mipmaps?1+Math.floor(Math.log2(Math.max(w,h))):1;
          if(file.getNumLevels(0)!==count)throw Error('Unexpected mobile texture mip count.');
          return formats.map(({format,size})=>Array.from({length:count},(_,level)=>{
            const bytes=new Uint8Array(file.getImageTranscodedSizeInBytes(0,level,format));
            const width=Math.max(1,w>>level),height=Math.max(1,h>>level);
            if(bytes.length!==size(width,height)||!file.transcodeImage(bytes,0,level,format,0,0))
              throw Error('Unexpected mobile texture block format.');
            return bytes;
          }));
        }finally{file.close();file.delete();}
      }
      try{
        if(bitmap.width!==width||bitmap.height!==height)throw Error('Image dimensions differ from the project.');
        const etcWidth=etcSize??width,etcHeight=etcSize??height;
        const pvrWidth=pvrSize??width,pvrHeight=pvrSize??height;
        // Basis texture format ordinals. Opaque ETC1 blocks also decode as ETC2 RGB8.
        const etc={format:alpha?1:0,size:(w,h)=>Math.ceil(w/4)*Math.ceil(h/4)*(alpha?16:8)};
        const pvr={format:alpha?9:8,size:(w,h)=>Math.max(8,w)*Math.max(8,h)/2};
        if(etcPunchThrough){
          const count=mipmaps?1+Math.floor(Math.log2(Math.max(etcWidth,etcHeight))):1;
          const cutouts=Array.from({length:count},(_,level)=>{
            const w=Math.max(1,etcWidth>>level),h=Math.max(1,etcHeight>>level);
            return encodePunchThrough(pixels(w,h),w,h);
          });
          profiles.push([cutouts,encode(pvrWidth,pvrHeight,[pvr])[0]]);
        }else profiles.push(etcWidth===pvrWidth&&etcHeight===pvrHeight
          ?encode(etcWidth,etcHeight,[etc,pvr])
          :[...encode(etcWidth,etcHeight,[etc]),...encode(pvrWidth,pvrHeight,[pvr])]);
      }finally{bitmap.close();}
    }
    self.postMessage({profiles},profiles.flat(2).map(b=>b.buffer));
  }catch(error){self.postMessage({error:error instanceof Error?error.message:String(error)});}
};
