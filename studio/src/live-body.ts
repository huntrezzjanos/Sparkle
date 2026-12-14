// Camera pixels are sent only to a dedicated local worker. VideoPreview
// serializes frames and discards answers from older seeks or input sources.
type Detection={resolve:(v:number[])=>void;reject:(e:Error)=>void;timer:number};
export function createLiveBody(kind:'body'|'hands'='body'){
  const base=new URL('/sparkle/pose/',location.origin);
  const worker=new Worker(new URL('pose-worker.js',base),{type:'module',name:'Sparkle '+kind+' tracking'});
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})!;
  let pending:Detection|undefined,closed=false,ticket=0,ready=false;
  function shutdown(error:Error){
    if(closed)return;
    closed=true;worker.terminate();
    if(pending){clearTimeout(pending.timer);pending.reject(error);pending=undefined;}
    canvas.width=1;canvas.height=1;
  }
  worker.onerror=e=>{e.preventDefault();shutdown(new Error(e.message||'Body tracking resources are unavailable.'));};
  worker.onmessageerror=()=>shutdown(new Error('Unable to read the body tracking result.'));
  worker.onmessage=({data})=>{
    if(!pending||data?.id!==ticket)return;
    if(data.error){shutdown(new Error(data.error));return;}
    if(!Array.isArray(data.points)||(kind==='hands'?data.points.length!==4:data.points.length%24!==0)){shutdown(new Error('Invalid tracking result.'));return;}
    const result=pending;pending=undefined;ready=true;
    clearTimeout(result.timer);
    result.resolve(data.points);
  };
  return {
    async detect(image:HTMLCanvasElement,seconds:number,reset=false):Promise<number[]>{
      if(closed)throw Error('Body tracking has stopped.');
      if(pending)throw Error('A body frame is already in progress.');
      if(!image.width||!image.height||!Number.isFinite(seconds))return [];
      const scale=(kind==='hands'?448:352)/Math.max(image.width,image.height);
      const dim=(n:number)=>kind==='hands'?Math.max(1,Math.round(n*Math.min(scale,1))):Math.max(16,Math.round(n*scale/16)*16);
      const width=dim(image.width),height=dim(image.height);
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;reset=true;}
      ctx.drawImage(image,0,0,width,height);
      const rgba=ctx.getImageData(0,0,width,height).data;
      return new Promise<number[]>((resolve,reject)=>{
        pending={resolve,reject,timer:window.setTimeout(()=>shutdown(Error('Body tracking timed out. Please reopen the video.')),ready?8000:45000)};
        try{worker.postMessage({id:++ticket,kind,width,height,rgba,seconds,reset},[rgba.buffer]);}
        catch(error){shutdown(error instanceof Error?error:Error(String(error)));}
      });
    },
    close(){shutdown(new Error('Body input closed.'));}
  };
}
