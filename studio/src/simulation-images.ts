import type {MirrorFrame} from './mirror-tracker';
import {recordingTrackers} from './simulation-tracker';
import type {VideoPreview,VideoPreviewFrame} from './studio-video-preview';
import {createLiveBody} from './live-body';
import type {CameraSide} from './source-camera-visibility';

const photos=import.meta.glob<string>('./artwork/simulation/pc-*.webp',{eager:true,query:'?url',import:'default'});
const descriptors=[
  ['karen-busy','Karen · Brick wall','front'],['karen-flat','Karen · Plain wall','front'],
  ['karen-sitting','Karen · Sitting','front'],['petra','Petra · Outdoors','front'],
  ['world-indoors','Indoors · Table','back'],['world-park1','Park · Field','back'],['world-park2','Park · Tree','back']
] as const;
export const simulationImages=new Map<string,{label:string;side:CameraSide}>();
for(const [key,label,side] of descriptors){
  const url=photos['./artwork/simulation/pc-'+key+'.webp'];
  if(url)simulationImages.set(url,{label,side});
}
export const firstWorldImage=Array.from(simulationImages).find(([,p])=>p.side==='back')?.[0];
export const isPhoto=(file?:File)=>!!file&&(/^image\/(jpeg|png|webp|avif)$/i.test(file.type)||/\.(png|jpe?g|webp|avif)$/i.test(file.name));

// A still has no decoder clock. Give its scene, patches and particles a
// repeatable timeline. Sample the face once and reuse the same input pixels.
const fps=30,seconds=15;
export const imageTimeline=Array.from({length:seconds*fps},(_,n)=>Math.round(n*1000/fps));
type Args=ConstructorParameters<typeof VideoPreview>;
export class ImagePreview {
  private canvas=document.createElement('canvas');
  private image=new Image();
  private loading:Promise<void>;
  private tracker?:ReturnType<typeof recordingTrackers.acquire>;
  private fit?:Promise<MirrorFrame['mesh']>;
  private mesh:MirrorFrame['mesh']=null;
  private pose?:ReturnType<typeof createLiveBody>;
  private poseFit?:Promise<number[]>;
  private points?:number[];
  private handDetector?:ReturnType<typeof createLiveBody>;
  private handFit?:Promise<number[]>;
  private centers?:number[];
  private discontinuity=true;
  private disposed=false;
  private generation=0;
  private playing=true;
  private attached=false;
  private frame=0;
  private request=0;
  private origin=0;
  private url?:string;

  constructor(file:Args[0],private needs:Args[1],private present:Args[2],private changed:Args[3],
    private progress:Args[4],private failed:Args[5]){
    if(typeof file==='string')this.image.src=file;
    else if(file instanceof File)this.image.src=this.url=URL.createObjectURL(file);
    else throw Error('Choose a simulation image.');
    this.loading=this.image.decode().then(()=>{
      if(this.disposed)return;
      const w=this.image.naturalWidth,h=this.image.naturalHeight;
      if(!w||!h||w*h>64*1024*1024)throw Error('This image is too large to preview.');
      // The native browser fitter admits at most 640 px on either axis.
      // Keep camera calibration and rendered pixels on exactly that grid.
      const scale=Math.min(1,640/Math.max(w,h));
      this.canvas.width=Math.max(1,Math.round(w*scale));this.canvas.height=Math.max(1,Math.round(h*scale));
      this.canvas.getContext('2d',{alpha:false})!.drawImage(this.image,0,0,this.canvas.width,this.canvas.height);
    });
  }
  private async track(){
    const {width,height}=this.canvas;
    const tracker=this.tracker=recordingTrackers.acquire(this.progress);
    try{
      await tracker.start();
      if(this.disposed)return null;
      const pixels=this.canvas.getContext('2d')!.getImageData(0,0,width,height).data;
      return (await tracker.frame(width,height,new Uint8Array(pixels.buffer),0,true,true)).mesh;
    }finally{tracker.close();}
  }
  private draw(){
    const frame:VideoPreviewFrame={image:this.canvas,mesh:this.mesh,body:this.points,hands:this.centers,discontinuity:this.discontinuity,seconds:this.frame/fps,clock:'position'};
    this.discontinuity=false;
    this.present(frame);this.changed(true,this.playing,frame.seconds,seconds);
  }
  private tick=(time:number)=>{
    if(!this.attached||!this.playing)return;
    const index=Math.floor(Math.max(0,time-this.origin)*fps/1000)%imageTimeline.length;
    if(index!==this.frame){
      this.frame=index;
      try{this.draw();}catch(error){this.suspend();this.failed(error);return;}
    }
    this.request=requestAnimationFrame(this.tick);
  };
  private resume(){
    cancelAnimationFrame(this.request);
    this.draw();
    if(this.playing){
      this.origin=performance.now()-this.frame*1000/fps;
      this.request=requestAnimationFrame(this.tick);
    }
  }
  async attach(){
    this.suspend();
    const revision=this.generation;
    try{
      await this.loading;
      if(this.disposed||revision!==this.generation)return;
      this.mesh=this.needs().face?await (this.fit??=this.track()):null;
      if(this.disposed||revision!==this.generation)return;
      if(this.needs().body){
        if(!this.poseFit){
          const detector=this.pose=createLiveBody();
          this.poseFit=detector.detect(this.canvas,0,true).finally(()=>detector.close());
        }
        this.points=await this.poseFit;
      }else this.points=undefined;
      if(this.disposed||revision!==this.generation)return;
      if(this.needs().hands){
        if(!this.handFit){
          const detector=this.handDetector=createLiveBody('hands');
          this.handFit=detector.detect(this.canvas,0,true).finally(()=>detector.close());
        }
        this.centers=await this.handFit;
      }else this.centers=undefined;
      if(this.disposed||revision!==this.generation)return;
      this.attached=true;this.resume();
    }catch(error){if(!this.disposed&&revision===this.generation)throw error;}
  }
  suspend(){this.attached=false;this.generation++;cancelAnimationFrame(this.request);}
  async toggle(){
    if(!this.attached)return;
    this.playing=!this.playing;this.resume();
  }
  seek(time:number){
    if(!this.attached||!Number.isFinite(time))return;
    this.playing=false;
    this.discontinuity=true;
    this.frame=Math.max(0,Math.min(imageTimeline.length-1,Math.floor(time*fps)));
    this.resume();
  }
  dispose(){
    this.disposed=true;this.suspend();this.tracker?.close();this.pose?.close();this.handDetector?.close();
    if(this.url)URL.revokeObjectURL(this.url);
    this.image.removeAttribute('src');
  }
}
