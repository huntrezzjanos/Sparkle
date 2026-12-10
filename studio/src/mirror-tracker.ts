import {publicAsset} from './public-asset';
import type {TrackedFaceGeometry} from './tracked-face-surface';
export interface MirrorFrame {index:number;width:number;height:number;rgba:Uint8Array;mesh:(TrackedFaceGeometry&{camera:{fx:number;fy:number;cx:number;cy:number}})|null;reason:string;milliseconds:number;timings:{landmarks:number;mesh:number}}
export interface TrackingProgress {stage:'catalog'|'download'|'detector'|'landmarks'|'mesh'|'iris'|'ready';loaded?:number;total?:number}
/** One outstanding frame; no camera images are stored or sent over the network. */
export function createMirrorTracker(onProgress?:(progress:TrackingProgress)=>void){
  const worker=new Worker(new URL('./mirror-tracker.worker.mjs',import.meta.url),{type:'module'});
  let id=0,closed=false;
  const pending=new Map<number,{op:string;resolve:(value:any)=>void;reject:(error:Error)=>void;timer:ReturnType<typeof setTimeout>;arm:()=>void}>();
  function close(){if(closed)return;closed=true;worker.terminate();for(const p of pending.values()){clearTimeout(p.timer);p.reject(new Error('Tracker stopped'));}pending.clear();}
  worker.onerror=event=>{for(const p of pending.values())p.reject(new Error(event.message||'Browser tracking failed'));close();};
  worker.onmessage=({data})=>{
    const p=pending.get(data.id);if(!p)return;
    if(data.progress&&(p.op==='init'||p.op==='frame')){
      const progress=data.progress;
      const stages=p.op==='init'?['catalog','download','detector','landmarks','mesh','ready']:['iris','ready'];
      if(!stages.includes(progress.stage))return;
      if((progress.stage==='download'||progress.stage==='iris')&&(!Number.isSafeInteger(progress.loaded)||!Number.isSafeInteger(progress.total)||progress.total<=0||progress.loaded<0||progress.loaded>progress.total))return;
      p.arm();onProgress?.(progress);return;
    }
    pending.delete(data.id);clearTimeout(p.timer);if(data.ok)p.resolve(data.result);else p.reject(new Error(data.error));
  };
  function request(op:string,data:Record<string,unknown>={},transfer:Transferable[]=[]):Promise<any>{
    if(closed)return Promise.reject(new Error('Tracker stopped'));
    if(pending.size)return Promise.reject(new Error('Tracker is busy'));
    const current=++id;
    return new Promise((resolve,reject)=>{
      const entry={op,resolve,reject,timer:undefined as unknown as ReturnType<typeof setTimeout>,arm:()=>{clearTimeout(entry.timer);entry.timer=setTimeout(()=>{reject(new Error('Face tracking stopped loading. Check your connection, then tap Start camera.'));close();},60_000);}};
      pending.set(current,entry);entry.arm();worker.postMessage({id:current,op,...data},transfer);
    });
  }
  return {start:()=>request('init',{base:new URL(publicAsset('/'),location.href).href}),
    frame:(width:number,height:number,rgba:Uint8Array,index:number,trackIris=true,resetHistory=false):Promise<MirrorFrame>=>request('frame',{width,height,rgba,index,trackIris,resetHistory},[rgba.buffer as ArrayBuffer]),close};
}
