// Compression affects delivery only; callers verify and decode original bytes.
export async function readAssetBytes(entry,baseUrl,expectedBytes,fetcher=fetch){
  if(!Number.isSafeInteger(expectedBytes)||expectedBytes<1||expectedBytes>256*1024*1024)throw new Error('Invalid asset length');
  let decoder;
  if(entry.gzip&&typeof DecompressionStream==='function'){
    if(entry.gzip.file!==entry.file+'.gz'||!Number.isSafeInteger(entry.gzip.bytes)||entry.gzip.bytes<1)throw new Error('Invalid compressed asset');
    try{decoder=new DecompressionStream('gzip');}catch{/* Older engines use the original file. */}
  }
  const controller=new AbortController();let timer;
  const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>controller.abort(),30000);};arm();
  try{
    const response=await fetcher(new URL(decoder?entry.gzip.file:entry.file,baseUrl),{signal:controller.signal});
    if(!response.ok)throw new Error('Asset download failed: '+response.status);
    if(!response.body)throw new Error('Asset response body is unavailable');
    const reader=(decoder?response.body.pipeThrough(decoder):response.body).getReader();
    const output=new Uint8Array(expectedBytes);let offset=0;
    try{while(true){const {done,value}=await reader.read();if(done)break;
      if(offset+value.length>expectedBytes){await reader.cancel();throw new Error('Asset exceeds its preservation record');}
      output.set(value,offset);offset+=value.length;arm();
    }}finally{reader.releaseLock();}
    if(offset!==expectedBytes)throw new Error('Asset byte count differs from preservation record');
    return output;
  }catch(error){if(controller.signal.aborted)throw new Error('Asset download stalled. Check your connection and retry.');throw error;}
  finally{clearTimeout(timer);}
}
