import type {DesktopBridge} from './platform';
import {createTrackingFeed,type SubmittedTrackingFrame} from './tracking-feed';
/** User-triggered camera controller. A fresh controller is required after stop. */
export function createCameraTracking(bridge:DesktopBridge,present:(frame:SubmittedTrackingFrame)=>void,onError:(error:unknown)=>void){
 const feed=createTrackingFeed(bridge,present),video=document.createElement('video'),canvas=document.createElement('canvas');
 video.muted=true;video.playsInline=true;
 const context=canvas.getContext('2d',{willReadFrequently:true});if(!context)throw new Error('Camera frame capture unavailable');
 let stream:MediaStream|undefined,closed=false,started=false,callback=0,stopping:Promise<void>|undefined;
 function releaseCamera(){if(callback){video.cancelVideoFrameCallback(callback);callback=0;}video.pause();for(const track of stream?.getTracks()??[])track.stop();stream=undefined;video.srcObject=null;}
 function schedule(){if(!closed)callback=video.requestVideoFrameCallback(()=>{callback=0;void tick();});}
 async function tick(){
  if(closed)return;
  try{
   const width=video.videoWidth,height=video.videoHeight;
   if(width<1||height<1||width>1920||height>1080)throw new Error('Unsupported camera frame size');
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
   context!.drawImage(video,0,0,width,height);
   await feed.submit(width,height,context!.getImageData(0,0,width,height).data);
   schedule();
  }catch(error){try{await stop();}catch{}onError(error);}
 }
 function stop(){if(stopping)return stopping;closed=true;releaseCamera();stopping=feed.stop();return stopping;}
 return {
  async start(){
   if(started||closed)throw new Error('Camera tracking already started or closed');started=true;
   try{
    await feed.start();if(closed)return;
    const acquired=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640,max:1920},height:{ideal:480,max:1080},facingMode:'user'},audio:false});
    if(closed){for(const track of acquired.getTracks())track.stop();return;}
    stream=acquired;video.srcObject=stream;
    for(const track of stream.getVideoTracks())track.addEventListener('ended',()=>{if(!closed)void stop().then(()=>onError(new Error('Camera disconnected')),onError);},{once:true});
    await video.play();if(!closed)schedule();
   }catch(error){try{await stop();}catch{}throw error;}
  },
  stop
 };
}
