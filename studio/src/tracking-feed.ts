import type {DesktopBridge,TrackingFrame} from './platform';
import {prepareTrackingPixels} from './tracking-pixels';
export interface SubmittedTrackingFrame {index:number;width:number;height:number;rgba:Uint8Array;result:TrackingFrame}
/** Serial submission preserves image/mesh pairing. Stop invalidates late results. */
export function createTrackingFeed(bridge:DesktopBridge,present:(frame:SubmittedTrackingFrame)=>void){
 let starting:Promise<unknown>|undefined,stopping:Promise<void>|undefined,closed=false,busy=false,index=0;
 return {
  start(){if(closed)return Promise.reject(new Error('Tracking feed closed'));return starting??=(bridge.startTracking());},
  async submit(width:number,height:number,pixels:Uint8Array|Uint8ClampedArray){
   if(closed)throw new Error('Tracking feed closed');if(!starting)throw new Error('Start tracking feed first');if(busy)return false;
   busy=true;
   try{
    const rgba=new Uint8Array(pixels),{gray,bgr}=prepareTrackingPixels(width,height,rgba),frameIndex=index++;
    await starting;if(closed)return false;
    const result=await bridge.trackFrame({index:frameIndex,width,height,stride:width},gray,bgr);
    if(closed)return false;
    if(result.frame!==frameIndex)throw new Error('Tracking frame mismatch');
    present({index:frameIndex,width,height,rgba,result});return true;
   }finally{busy=false;}
  },
  stop(){if(stopping)return stopping;closed=true;stopping=(async()=>{try{await starting;}finally{await bridge.stopTracking();}})();return stopping;}
 };
}
