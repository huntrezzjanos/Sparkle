import {publicAsset} from './public-asset';
import * as THREE from 'three';
import type {FaceMotion} from './face-motion';

interface ImageFrame {index:number;file:string;sha256:string;bytes:number;rgb_sha256:string}
export interface ImageryCatalog {schema:string;source_video_sha256:string;motion_sha256:string;width:number;height:number;fps:number;orientation:number;frame_index_origin:string;frames:ImageFrame[]}
const fingerprint=/^[a-f0-9]{64}$/;
export function validateImageryCatalog(c:ImageryCatalog,clip:FaceMotion):void{
  if(c.schema!=='spark-revival.recorded-imagery.v1'||c.source_video_sha256!==clip.source_video_sha256||c.motion_sha256!==clip.verified_sha256||
    !fingerprint.test(c.motion_sha256)||c.width!==clip.capture.width||c.height!==clip.capture.height||c.orientation!==0||c.fps!==clip.fps||
    c.frame_index_origin!=='zero-based'||!Array.isArray(c.frames)||c.frames.length!==clip.frames.length)throw new Error('Recorded imagery does not match the recovered motion.');
  for(const [i,frame] of c.frames.entries())if(frame.index!==clip.frames[i].index||!fingerprint.test(frame.sha256)||!fingerprint.test(frame.rgb_sha256)||
    frame.file!==frame.sha256+'.png'||!Number.isInteger(frame.bytes)||frame.bytes<1||frame.bytes>2*1024*1024)throw new Error('Invalid recorded image frame.');
}
export function cameraImageCrop(width:number,height:number,viewportWidth:number,viewportHeight:number):{repeat:[number,number];offset:[number,number]}{
  if([width,height,viewportWidth,viewportHeight].some(v=>!Number.isFinite(v)||v<=0))throw new Error('Invalid image dimensions.');
  const scale=Math.max(viewportWidth/width,viewportHeight/height),x=viewportWidth/(width*scale),y=viewportHeight/(height*scale);
  return {repeat:[x,y],offset:[(1-x)/2,(1-y)/2]};
}
async function read(clip:FaceMotion):Promise<ImageBitmap[]>{
  const response=await fetch(publicAsset('/assets/face/imagery/'+(clip.variant==='temporal'?'temporal.json':'catalog.json')));if(!response.ok)throw new Error('Recorded camera images are missing. Rebuild the editor.');
  const text=await response.text();if(text.length>64*1024)throw new Error('Oversized imagery catalog.');
  const catalog=JSON.parse(text) as ImageryCatalog;validateImageryCatalog(catalog,clip);
  const images:ImageBitmap[]=[];let next=0,failed:unknown;
  const worker=async()=>{while(next<catalog.frames.length&&!failed){const i=next++,frame=catalog.frames[i];try{
    const r=await fetch(publicAsset('/assets/face/imagery/'+frame.file));if(!r.ok)throw new Error('Recorded camera image could not be loaded.');
    const bytes=await r.arrayBuffer();if(bytes.byteLength!==frame.bytes)throw new Error('Recorded camera image size changed.');
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
    if(digest!==frame.sha256)throw new Error('Recorded camera image fingerprint changed.');
    const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'});
    images[i]=image;if(image.width!==catalog.width||image.height!==catalog.height)throw new Error('Recorded camera image dimensions changed.');
  }catch(error){failed=error;}}};
  await Promise.all(Array.from({length:4},worker));if(failed){for(const image of images)image?.close();throw failed;}
  return images;
}
let pending:Promise<ImageBitmap[]>|undefined,loadedHash='';
export class RecordedImagery {
  readonly source=new THREE.Texture();
  readonly background=new THREE.Texture();
  private constructor(private images:ImageBitmap[],private clip:FaceMotion){
    for(const texture of [this.source,this.background]){texture.colorSpace=THREE.SRGBColorSpace;texture.flipY=false;texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;}
    this.setFrame(0);
  }
  static async load(clip:FaceMotion):Promise<RecordedImagery>{
    if(loadedHash!==clip.verified_sha256){loadedHash=clip.verified_sha256!;pending=undefined;}
    if(!pending)pending=read(clip).catch(error=>{pending=undefined;throw error;});
    return new RecordedImagery(await pending,clip);
  }
  setFrame(index:number){
    if(!Number.isInteger(index)||!this.images[index])throw new Error('Recorded image frame is unavailable.');
    for(const texture of [this.source,this.background]){texture.image=this.images[index];texture.needsUpdate=true;}
  }
  resize(width:number,height:number){const crop=cameraImageCrop(this.clip.capture.width,this.clip.capture.height,width,height);this.background.repeat.set(...crop.repeat);this.background.offset.set(...crop.offset);this.background.updateMatrix();}
  dispose(){this.source.dispose();this.background.dispose();}
}
