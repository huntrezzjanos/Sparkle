import {publicAsset} from './public-asset';
import type {TrackedEyeCenters, TrackedFaceGeometry} from './tracked-face-surface';

const base='/assets/studio/dolapo/';
const positionCount=1293*3, poseFloats=16+positionCount+6+8;
export interface Calibration {fx:number;fy:number;cx:number;cy:number}
interface RecordingInfo {
  version:number;width:number;height:number;camera:Calibration;video:string;videoSha256:string;
  tracking:string;trackingSha256:string;poseFloats:number;ptsUs:number[];missingFrames:number[];
}
interface RecordingState {ready:boolean;playing:boolean;frame:number;requestedFrame?:number;count:number}
type Present=(pose:TrackedFaceGeometry|null,image:HTMLCanvasElement,camera:Calibration,index:number,mediaTimeSeconds:number)=>void;

async function asset(name:string){
  const response=await fetch(publicAsset((base+name).toLowerCase()));
  if(!response.ok)throw new Error('Could not open simulator asset '+name);
  return response;
}
async function verifiedBytes(name:string,expected:string){
  const bytes=await (await asset(name)).arrayBuffer();
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  if(Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('')!==expected)throw new Error('Simulator asset changed: '+name);
  return bytes;
}

async function readRecordingData(){
  const info:RecordingInfo=await (await asset('recording.json')).json();
  if(info.version!==1||info.poseFloats!==poseFloats||info.video!=='dolapo-640.webm'||info.tracking!=='tracking.f32.gz'||
    !Array.isArray(info.ptsUs)||info.ptsUs.length<2||info.ptsUs[0]!==0||!info.ptsUs.every((v,i)=>Number.isSafeInteger(v)&&(!i||v>info.ptsUs[i-1])))throw new Error('Invalid simulator timeline');
  const [movie,packet]=await Promise.all([verifiedBytes(info.video,info.videoSha256),(await asset(info.tracking)).arrayBuffer()]);
  // A static host can remove gzip as an HTTP content encoding. Check the same
  // uncompressed pose bytes on both HTTP and the desktop resource protocol.
  const magic=new Uint8Array(packet,0,Math.min(2,packet.byteLength));
  const unpacked=magic[0]===31&&magic[1]===139?await new Response(new Blob([packet]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():packet;
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',unpacked));
  if(Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')!==info.trackingSha256)throw new Error('Simulator tracking fingerprint differs');
  if(unpacked.byteLength!==info.ptsUs.length*poseFloats*4)throw new Error('Simulator pose count differs from its video timeline');
  return {info,movie:new Blob([movie],{type:'video/webm'}),poses:new Float32Array(unpacked)};
}

// Consecutive effects share one verified read and decompression of Dolapo.
// Each player still owns its decoder, blob URL, seek position and playback clock.
let cachedRecording:ReturnType<typeof readRecordingData>|undefined;
let cacheExpiry:number|undefined;
async function sharedRecordingData(){
  window.clearTimeout(cacheExpiry);
  const pending=cachedRecording??=readRecordingData();
  try{return await pending;}
  catch(error){
    if(cachedRecording===pending)cachedRecording=undefined;
    throw error;
  }finally{
    if(cachedRecording===pending){
      window.clearTimeout(cacheExpiry);
      cacheExpiry=window.setTimeout(()=>{cachedRecording=undefined;},60_000);
    }
  }
}

/** The decoder supplies the clock. Pick the pose fitted to the frame it actually presented. */
function frameAt(pts:number[],seconds:number){
  const time=Math.round(seconds*1e6);let lo=0,hi=pts.length;
  while(lo<hi){const mid=(lo+hi)>>>1;if(pts[mid]<=time)lo=mid+1;else hi=mid;}
  return Math.max(0,lo-1);
}

export class StudioRecording {
  private video=document.createElement('video');
  private image=document.createElement('canvas');
  private pixels=this.image.getContext('2d',{alpha:false})!;
  private info?:RecordingInfo;
  private poses?:Float32Array;
  private url?:string;
  private loading?:Promise<void>;
  private cancelDecoderLoad?:()=>void;
  private attached=false;
  private disposed=false;
  private wantsPlay=true;
  private callback?:number;
  private last=-1;
  private seekTarget?:number;
  private decodingFrame?:number;
  constructor(private present:Present,private changed:(state:RecordingState)=>void,private failed:(error:unknown)=>void){
    this.video.loop=true;this.video.muted=true;this.video.playsInline=true;this.video.preload='auto';
    this.video.addEventListener('seeked',()=>{
      if(this.video.seeking)return;
      const completed=this.decodingFrame;
      this.decodingFrame=undefined;
      if(!this.attached)return;
      if(this.seekTarget!==undefined && this.seekTarget!==completed)this.decodeRequestedFrame();
      else if(this.video.paused)this.draw(this.video.currentTime);
    });
  }
  private report(){
    this.changed({
      ready:!!this.info&&this.attached,playing:this.attached&&!this.video.paused,
      frame:Math.max(0,this.last),requestedFrame:this.seekTarget,count:this.info?.ptsUs.length??0
    });
  }
  private async load(){
    const {info,movie,poses}=await sharedRecordingData();
    if(this.disposed)return;
    const url=URL.createObjectURL(movie);this.url=url;
    await new Promise<void>((resolve,reject)=>{
      const clean=()=>{
        this.video.removeEventListener('loadeddata',ready);this.video.removeEventListener('error',error);
        this.cancelDecoderLoad=undefined;
      };
      const ready=()=>{clean();resolve();};
      const error=()=>{clean();reject(new Error('Could not decode the Studio simulator video'));};
      this.cancelDecoderLoad=ready;
      this.video.addEventListener('loadeddata',ready);this.video.addEventListener('error',error);this.video.src=url;
    });
    if(this.disposed)return;
    const end=info.ptsUs.at(-1)!/1e6;
    if(this.video.videoWidth!==info.width||this.video.videoHeight!==info.height||!Number.isFinite(this.video.duration)||this.video.duration<end||this.video.duration-end>0.1)throw new Error('Simulator recording and tracking durations differ');
    this.image.width=info.width;this.image.height=info.height;
    this.poses=poses;this.info=info;
  }
  private draw(seconds:number){
    if(!this.attached||!this.info||!this.poses||this.video.seeking||this.video.readyState<2)return;
    const index=frameAt(this.info.ptsUs,seconds);
    // Multiple step/scrub events can arrive before the decoder's seeked event.
    if(this.seekTarget!==undefined&&this.video.paused&&index!==this.seekTarget)return;
    this.seekTarget=undefined;

    const data=this.poses.subarray(index*poseFloats,(index+1)*poseFloats);
    let pose:TrackedFaceGeometry|null=null;
    if(data[15]===1){
      const eyeOffset=16+positionCount;
      const triple=(i:number):[number,number,number]=>[data[i],data[i+1],data[i+2]];
      const quat=(i:number):[number,number,number,number]=>[data[i],data[i+1],data[i+2],data[i+3]];
      const eyes:TrackedEyeCenters={schema:'spark-revival.tracked-eyes.v1',left:triple(eyeOffset),right:triple(eyeOffset+3)};
      const left=quat(eyeOffset+6),right=quat(eyeOffset+10);
      if(Math.hypot(...left)>0&&Math.hypot(...right)>0)eyes.rotation={left,right};
      pose={matrix:Array.from(data.subarray(0,16)),positions:Array.from(data.subarray(16,eyeOffset)),eyes};
    }
    this.pixels.drawImage(this.video,0,0);
    // The decoder seeks inside the frame. Effects evaluate at its saved presentation timestamp.
    this.present(pose,this.image,this.info.camera,index,this.info.ptsUs[index]/1e6);this.last=index;this.report();
  }
  private schedule(){
    if(!this.attached||this.callback!==undefined||this.video.paused)return;
    this.callback=this.video.requestVideoFrameCallback((_now,frame)=>{
      this.callback=undefined;
      try{this.draw(frame.mediaTime);this.schedule();}
      catch(error){this.suspend();this.failed(error);}
    });
  }
  private stopClock(){
    this.video.pause();
    if(this.callback!==undefined){this.video.cancelVideoFrameCallback(this.callback);this.callback=undefined;}
  }
  suspend(){this.attached=false;this.seekTarget=undefined;this.decodingFrame=undefined;this.stopClock();this.report();}
  async attach(){
    if(this.disposed)return;
    this.attached=true;
    this.loading??=this.load().catch(error=>{this.loading=undefined;if(this.url)URL.revokeObjectURL(this.url);this.url=undefined;throw error;});
    await this.loading;
    if(!this.attached||this.disposed)return;
    this.draw(this.video.currentTime);
    if(this.wantsPlay)await this.play();else this.report();
  }
  private async play(){
    try{await this.video.play();}catch(error){if(!this.attached||!this.wantsPlay)return;this.report();throw error;}
    if(this.attached&&this.wantsPlay){this.schedule();this.report();}
  }
  step(){
    if(this.info)this.seek(((this.seekTarget??this.last)+1)%this.info.ptsUs.length);
  }
  async restart(){
    if(!this.attached||!this.info)return;
    this.seekTarget=undefined;this.decodingFrame=undefined;this.video.currentTime=0;this.last=-1;this.wantsPlay=true;await this.play();
  }
  async toggle(){
    if(!this.attached||!this.info)return;
    this.wantsPlay=this.video.paused;
    if(this.wantsPlay)await this.play();else{this.stopClock();this.report();}
  }
  seek(index:number){
    if(!this.attached||!this.info||!Number.isInteger(index)||index<0||index>=this.info.ptsUs.length)return;
    this.wantsPlay=false;this.stopClock();this.seekTarget=index;
    this.decodeRequestedFrame();
    this.report();
  }
  private decodeRequestedFrame(){
    const index=this.seekTarget;
    if(index===undefined||!this.info||this.video.seeking)return;
    // Changing currentTime during a WebM seek can leave the decoder stuck seeking.
    // Let the current seek finish, then dispatch only the most recent request.
    this.decodingFrame=index;
    // Seek inside the display interval. WebM timestamps are rounded to milliseconds.
    const pts=this.info.ptsUs,next=pts[index+1]??this.video.duration*1e6;
    this.video.currentTime=(pts[index]+next)/2e6;
    if(!this.video.seeking){this.decodingFrame=undefined;this.draw(this.video.currentTime);}
  }
  dispose(){
    if(this.disposed)return;
    this.disposed=true;this.suspend();
    // Detaching a not-yet-ready video need not emit loadeddata or error.
    this.cancelDecoderLoad?.();this.video.removeAttribute('src');this.video.load();
    if(this.url)URL.revokeObjectURL(this.url);
  }
}
