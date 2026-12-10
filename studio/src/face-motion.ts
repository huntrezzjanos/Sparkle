import {publicAsset} from './public-asset';
export interface FaceMotionFrame {index:number;positions:number[];matrix:number[];camera:{fx:number;fy:number;cx:number;cy:number}}
export interface FaceMotion {schema:string;name:string;fps:number;vertex_count:number;template_sha256:string;source_video_sha256:string;verified_sha256?:string;variant?:"legacy"|"temporal";frames:FaceMotionFrame[];capture:{width:number;height:number;orientation:number;calibration:string}}
const template='f14fa13a969c4e1c6cb342b83a1f8a52f9a3f3436d178c88cef91d555c242e7f';
const pending=new Map<string,Promise<FaceMotion>>();
export function loadFaceMotion(variant:'legacy'|'temporal'='legacy'):Promise<FaceMotion>{
  let result=pending.get(variant);if(!result){result=read(variant).catch(error=>{pending.delete(variant);throw error;});pending.set(variant,result);}return result;
}
async function read(variant:'legacy'|'temporal'):Promise<FaceMotion>{
  const catalogResponse=await fetch(publicAsset('/assets/face/motion/'+(variant==='temporal'?'temporal.json':'catalog.json')));
  if(!catalogResponse.ok)throw new Error('Recorded face motion is missing. Rebuild the editor.');
  const catalog=await catalogResponse.json() as {file:string;sha256:string;bytes:number};
  if(!/^[a-f0-9]{64}\.json$/.test(catalog.file)||catalog.file!==catalog.sha256+'.json'||!Number.isInteger(catalog.bytes)||catalog.bytes<1||catalog.bytes>16*1024*1024)throw new Error('Invalid recorded-motion catalog.');
  const response=await fetch(publicAsset('/assets/face/motion/'+catalog.file));if(!response.ok)throw new Error('Recorded face motion could not be loaded.');
  const bytes=await response.arrayBuffer();if(bytes.byteLength!==catalog.bytes)throw new Error('Recorded motion byte count differs from its preservation record.');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
  if(hash!==catalog.sha256)throw new Error('Recorded motion fingerprint differs from its preservation record.');
  const clip=JSON.parse(new TextDecoder().decode(bytes)) as FaceMotion;
  if(clip.schema!=='spark-revival.face-motion.v1'||clip.template_sha256!==template||clip.vertex_count!==1293||!Number.isFinite(clip.fps)||clip.fps<=0||clip.fps>120||!Array.isArray(clip.frames)||clip.frames.length!==60)throw new Error('Unsupported recorded face motion.');
  if(clip.capture?.width!==640||clip.capture.height!==480||clip.capture.orientation!==0||clip.capture.calibration!=='recovered-fallback')throw new Error('Unsupported recorded camera calibration.');
  for(const [index,frame] of clip.frames.entries()){
    if(frame.index!==index+1||!Array.isArray(frame.positions)||frame.positions.length!==3879||!Array.isArray(frame.matrix)||frame.matrix.length!==16||[...frame.positions,...frame.matrix].some(v=>!Number.isFinite(v)||Math.abs(v)>1000))throw new Error('Invalid recorded face frame.');
    if(!frame.camera||frame.camera.fx!==560||frame.camera.fy!==560||frame.camera.cx!==320||frame.camera.cy!==240)throw new Error('Recorded camera differs from the fitted sequence.');
  }
  clip.verified_sha256=hash;clip.variant=variant;
  return clip;
}
