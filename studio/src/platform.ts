import type {TrackedFaceGeometry} from './tracked-face-surface';
export interface TrackingFrame {frame:number;frameNumber:number;requestedDetection:boolean;detectorBusy:boolean;targets:{id:number;mesh:({accepted:true;camera:{fx:number;fy:number;cx:number;cy:number};historyCarried:boolean;fallback:boolean}&TrackedFaceGeometry)|{accepted:false;reason:string;error?:string}}[];lost:{id:number;reason:string;error?:string}[]}
export interface DesktopBridge {
  startTracking():Promise<{ready:true;wasm_sha256:string;scope:string}>;
  trackFrame(entry:{index:number;width:number;height:number;stride:number},gray:Uint8Array,color:Uint8Array):Promise<TrackingFrame>;
  stopTracking():Promise<boolean>;
  openProject():Promise<{name:string;bytes:Uint8Array}|null>;
  saveCopy(name:string,text:string):Promise<{name:string}|null>;
  exportNative(name:string,extension:string,bytes:Uint8Array,sha256:string):Promise<{name:string}|null>;
  openPlayer(text:string):Promise<boolean>;
  initialProject():Promise<string|null>;
  setDirty(dirty:boolean):Promise<void>;
  setEditHistory?(undo:boolean,redo:boolean):Promise<void>;
  onMenu(callback:(action:string)=>void):()=>void;
}
declare global { interface Window {revivalDesktop?:DesktopBridge} }
export const desktop = window.revivalDesktop;

/** Same-origin tab handoff without putting source data into URLs or browser storage. */
export function openBrowserPlayer(text:string):void {
  const token=crypto.randomUUID();
  const channel=new BroadcastChannel('revival-preview-'+token);
  const timer=setTimeout(()=>channel.close(),60_000);
  channel.onmessage=event=>{
    if(event.data==='ready')channel.postMessage({type:'project',text});
    if(event.data==='received'){clearTimeout(timer);channel.close();}
  };
  const url=new URL(location.href);url.search='';url.searchParams.set('mode','player');url.searchParams.set('transfer',token);
  const tab=window.open(url,'_blank');
  if(!tab){clearTimeout(timer);channel.close();throw new Error('Allow a new tab to open the player.');}
  tab.opener=null;
}

export function receiveBrowserProject(token:string):Promise<string>{
  if(!/^[a-f0-9-]{36}$/.test(token))return Promise.reject(new Error('Invalid preview transfer.'));
  return new Promise((resolve,reject)=>{
    const channel=new BroadcastChannel('revival-preview-'+token);
    const timer=setTimeout(()=>{channel.close();reject(new Error('Preview transfer expired. Open the player again from the editor.'));},15_000);
    channel.onmessage=event=>{
      if(event.data?.type==='project'&&typeof event.data.text==='string'){
        clearTimeout(timer);channel.postMessage('received');channel.close();resolve(event.data.text);
      }
    };
    channel.postMessage('ready');
  });
}

export const browserProjectLimit=64*1024*1024;
export function isLargeBrowserExport(file:File){
  return file.size>browserProjectLimit&&/\.arexport$/i.test(file.name);
}
export async function readBrowserFile(file:File):Promise<Uint8Array>{
  if(file.size>browserProjectLimit)throw new Error('Choose a project under 64 MiB, or generate an inspection manifest.');
  return new Uint8Array(await file.arrayBuffer());
}
