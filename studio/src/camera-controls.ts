import {desktop} from './platform';
import {createCameraTracking} from './camera-tracking';
import type {Viewport} from './viewport';
export function installCameraControls(viewport:Viewport,options?:{scene?:Viewport;sourceChanged:(active:boolean)=>void}){
 const container=document.querySelector('.motion-controls');if(!container||!desktop)return;
 const button=document.createElement('button'),status=document.createElement('span');button.id='live-camera';button.textContent='Start camera';status.id='live-camera-status';container.append(button,status);
 let calibration:{width:number;height:number;camera:{fx:number;fy:number;cx:number;cy:number}}|undefined;
 let camera:ReturnType<typeof createCameraTracking>|undefined,generation=0,epoch=0;
 async function stop(){const current=camera;camera=undefined;calibration=undefined;epoch++;button.textContent='Start camera';button.disabled=true;try{await current?.stop();}finally{viewport.resetMotion();button.disabled=false;status.textContent='Camera stopped';if(current)options?.sourceChanged(false);}}
 button.onclick=async()=>{
  if(camera){try{await stop();}catch(error){status.textContent=String(error);}return;}
  if(!viewport.trackingAvailable){status.textContent='Load a supported face project first';return;}
  generation=viewport.sceneGeneration;const token=++epoch;
  camera=createCameraTracking(desktop!,frame=>{
   if(token!==epoch)return;
   if(viewport.sceneGeneration!==generation){void stop().catch(error=>{status.textContent=String(error);});return;}
   const label=(id:string,text:string)=>{const element=document.getElementById(id);if(element)element.textContent=text;};
   const liveLabels=()=>{
    label('preview-mode','CAMERA FACE TRACKING');label('viewport-badge','CAMERA TRACKING · MATERIALS APPROXIMATE');
    label('face-motion-status','Recorded sample paused during camera capture');
    label('playback-kind','CAMERA FACE TRACKING');
    label('limitations','Local face detection, deformation, head pose and camera image extraction are running. Original camera calibration, full effect behavior and final appearance remain under reconstruction.');
    const note=document.querySelector('.preview-note');if(note)note.textContent='Local camera tracking is active: face deformation, head pose and image extraction. Complete Spark behavior and original appearance remain under reconstruction.';
    const render=document.getElementById('render-status');if(render){render.dataset.motion='camera';render.textContent=render.textContent?.replace(/neutral faces/g,'camera-tracked faces')??'';}
   };
   const mesh=frame.result.targets.find(t=>t.mesh.accepted)?.mesh;
   if(options?.scene?.trackingAvailable)options.scene.applyTrackedFace(mesh?.accepted?mesh:null);
   // Recovered camera is derived by the fitting core; no guessed calibration.
   if(mesh?.accepted){calibration={width:frame.width,height:frame.height,camera:{...mesh.camera}};viewport.applyTrackedImage(mesh,{width:frame.width,height:frame.height,rgba:frame.rgba,camera:mesh.camera});status.textContent=`Camera tracking · frame ${frame.index} · materials approximate`;}
   else{if(calibration&&calibration.width===frame.width&&calibration.height===frame.height)viewport.applyTrackedImage(null,{width:frame.width,height:frame.height,rgba:frame.rgba,camera:calibration.camera});else{calibration=undefined;viewport.applyTrackedFace(null);}status.textContent='Camera active · finding face';}
   liveLabels();
  },error=>{if(token!==epoch)return;void stop().finally(()=>{status.textContent=String(error);}).catch(()=>{});});
  options?.sourceChanged(true);viewport.resetMotion();
  button.textContent='Stop camera';status.textContent='Starting camera…';
  try{await camera.start();}catch(error){if(token===epoch){await stop().catch(()=>{});status.textContent=String(error);}}
 };
 window.addEventListener('pagehide',()=>{void stop().catch(()=>{});},{once:true});
}
