import clipTimes from './artwork/simulation/frame-times.json';
import {productName} from '../package.json';
import {publicAsset} from './public-asset';
import {installStudioMenus} from './studio-menus';
import {StudioPersonMatte} from './studio-person-matte';
import {renderBlockInputs} from './block-input-inspector';
import {disconnectLegacyWire} from './legacy-patch-wire';
import {renderLegacyPatchControls} from './legacy-patch-controls';
import {renderSequenceInspector} from './sequence-inspector';
import {placeStudioAsset} from './quick-animation';
import {blockLocation,placeBlock,packBlock} from './block-authoring';
import {installToolbarDisplay} from './toolbar-display';
import {stickerPicker} from './script-bridge-picker';
import {compiledNativeUiPreview,initialNativeUiState,mountNativeUi,nativeUiPreview} from './native-ui-preview';
import {installScenePicker} from './studio-object-picker';
import type {SceneInsertion} from './spark-authoring';
import {setStockTextFont} from './spark-authoring';
import {stockFontBytes} from './stock-fonts';
import {installProjectProperties} from './project-properties';
import {installLibraryControls} from './studio-library';
import {openCurrentEffect} from './viewer-transfer';
import {ExportSimulator} from './export-simulator';
import {mirrorLighting} from './mirror-lighting';
import {VideoPreview} from './studio-video-preview';
import {recordingTrackers} from './simulation-tracker';
import {ImagePreview,imageTimeline,firstWorldImage,isPhoto,simulationImages} from './simulation-images';
import {installVideoCredits,motionMovie,motionVideos,preferredMotion,type MotionKind} from './simulation-motion';
import {StudioRecording} from './studio-recording';
import {assetGroups} from './studio-assets';
import {StudioManipulator,type LocalEdit} from './studio-manipulator';
import {installViewportControls} from './studio-viewport-controls';
import {installSimulatorFrame} from './studio-simulator';
import './style.css';
import './studio-viewport.css';
import './project-settings.css';
import {CompatibilityCore,type Project,type SceneNode} from './core';
import {Viewport,type RenderStatus} from './viewport';
import {particleNumberControls,particleControlValue} from './particle-authoring';
import {supportsAuthoredTinsel} from './authored-face';
import {materialColorHex} from './editor-values';
import {TransformInspector,inspectorTransform,gizmoTransformPatch} from './transform-inspector';
import {editLocalTransform,editTransformPort,openTransformPatch,transformOptions} from './transform-patches';
import {materialSlots,renderMaterialSlots,renderMaterialSettings} from './material-inspector';
import {importMaterialImage} from './material-image-source';
import './material-inspector.css';
import {SceneTree} from './scene-tree';
import {initialRecordedSide,recordedPlane,sourceCameraRestrictions,type CameraSide} from './source-camera-visibility';
import {renderSceneLight} from './light-inspector';
import {renderSceneLayer,createAndAssignSceneLayer,editLayerProperties,layerNodes} from './scene-layer';
import {isVariadicMathTemplate,modernPatchPorts,modernPatchValues,renderPatchGraph,setPatchScalarPreview} from './patch-graph-view';
import {addVariadicMathInput,connectVariadicMathInput,setVariadicMathValue,insertPatch,createProducerPatch,disconnectDynamicWire,setPatchGroupValue} from './variadic-patch-authoring';
import {faceGraphs,faceReadouts} from './face-ports';
import {currentPatchProgram} from './current-patch-program';
import {includeLayoutNodes} from './native-layout-tree';
import {bodyReadouts,cropBodyPoints,bodyFocalLength} from './body-ports';
import {installPatchBrowser} from './patch-browser';
import {installCapturedMenuActions} from './captured-menu-actions';
import {installStudioPreferences,renderDeviceInspector,deviceSelector} from './studio-preferences';
import {editorPreferences,currentDevice} from './editor-preferences';
import {installGuideFilter} from './captured-guides';
import {installCapturedViewOptions} from './captured-view-options';
import {focusStudioPatchTab,installStudioConsole,studioConsoleDiagnostics,studioConsoleMessage,toggleStudioPatchTab} from './studio-console';
import {installCapturedAssetMenu} from './captured-asset-menu';
import {templateGuide} from './template-guide';
import {templateIdForFile} from './studio-templates';
import {installTextureReplacement} from './replace-texture';
import {installModelPicker} from './captured-model-picker';
import {createCapturedAsset} from './captured-asset-authoring';
import {importCapturedFile,importColorLut,importAssetReference,importTextureFrames} from './captured-file-imports';
import {openTextureAnimation} from './captured-animation-import';
import {editNativeText} from './native-dynamic-text';
import {connectScriptVariablePort} from './script-patch-authoring';
import {saveScriptSource} from './script-source-authoring';
import {renderScriptSourceEditor,type ScriptSourceDraft} from './script-source-editor';
import {editSceneTags} from './native-scene-tags';
import {addLayer,canAddLayer,canCreateMaterial,createMaterial,canInsertSceneObject,isSceneInsertion,createSurfaceMaterial,createSegmentationPipeline,extractCameraTexture,insertSceneObject,newSparkDocument,renderFaceProperties,renderSparkInspector,setTrackedFace,wirePatches,type AuthoredChange} from './spark-authoring';
import {changeTrackerTexture} from './tracker-extractions';

import {studioLayout,transformToolbar} from './studio-layout';
import {canEditSceneObject,canReparentSceneObject,canMoveSceneLayer,editSceneObject,reparentSceneObject,moveSceneLayer} from './scene-edit';
import {mainSourceScene} from './source-scene';
import {installSceneContextMenu} from './scene-context-menu';
import {desktop,isLargeBrowserExport,openBrowserPlayer,readBrowserFile} from './platform';
import {recoverProject} from './project-recovery';
import {RecoveredEffects} from './recovered-effect';
import {exportProblem} from './export-options';
import {projectRoots,chooseProjectRoot,buildProjectFolder,attachProjectFiles} from './project-folder';
import {rememberProject} from './welcome-recent';
import {chooseSaveName,downloadCopy,filenameStem,sparkExportFile,suggestedStem,workspaceExtension} from './studio-save';

document.querySelector<HTMLDivElement>('#app')!.innerHTML=studioLayout;
installStudioMenus(document.querySelector<HTMLElement>('.spark-menu')!);
installToolbarDisplay(document.querySelector<HTMLElement>('.tool-rail')!);
document.querySelector('.scene-stage')!.insertAdjacentHTML('afterbegin',transformToolbar);
const element=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const exportOptions=document.createElement('div');
exportOptions.id='export-options';
element('status').after(exportOptions);
const notify=(text:string,error=false)=>{
  exportOptions.replaceChildren();
  element('status').removeAttribute('title');
  studioConsoleMessage(error?'error':'info',text);
  element('status').textContent=text;element('status').classList.toggle('error',error);
  element('studio-status').dataset.idle=String(text==='Ready');
};
element('dismiss-studio-status').onclick=()=>{exportOptions.replaceChildren();element('studio-status').dataset.idle='true';};
const experienceTip=document.createElement('div');experienceTip.className='experience-notice';experienceTip.id='experience-notice';
experienceTip.hidden=true;
const experienceAction=document.createElement('button');experienceAction.type='button';
experienceAction.textContent='Add an experience type for the project. Click the settings icon and Change Project Properties.';
experienceAction.onclick=()=>element('project-settings').click();
const hideTip=document.createElement('button');hideTip.type='button';hideTip.setAttribute('aria-label','Dismiss experience tip');hideTip.textContent='×';
hideTip.onclick=()=>{experienceTip.hidden=true;};experienceTip.append(experienceAction,hideTip);element('viewport').append(experienceTip);
let core:CompatibilityCore;let project:Project;let selected='';let filter='all';let query='';let sceneQuery='';let dirty=false;let cleanProject:Project|undefined;
const scriptSourceDrafts=new Map<string,ScriptSourceDraft>();
let blankSource = '';
const history:Project[]=[];const future:Project[]=[];
let documentNumber=0;
const recoveredEffects=new RecoveredEffects();
let workingStem='';
let attachmentOrigin:Project|undefined;
let saving=false;
const macShortcuts=/Mac|iPhone|iPad/.test(navigator.platform);
for(const key of document.querySelectorAll<HTMLElement>('[data-shortcut]')){
  const shortcut=key.dataset.shortcut;
  key.textContent=shortcut==='redo'?(macShortcuts?'⌘⇧Z':'Ctrl+Y'):(macShortcuts?'⌘':'Ctrl+')+shortcut;
  key.setAttribute('aria-hidden','true');
}
let viewport:Viewport|undefined;
let recordedMotion=false;let lastPreviewStatus:RenderStatus|undefined;
try{viewport=new Viewport(element('viewport'),{clearColor:'#525252'});}catch(error){notify('3D preview is unavailable on this device. Importing and editing remain available.',true);}
const exportSimulator=new ExportSimulator();
let device:Viewport|undefined;
let deviceStatus:RenderStatus|undefined;
const playback=element<HTMLButtonElement>('device-play');
try {
  device=new Viewport(element('device-view'),{pixelRatioCap:1,maxRenderFps:20});
  device.setPresentation(true);
  device.simulateTouch=false;
  device.onStatus=status=>{deviceStatus=status;studioConsoleDiagnostics('Simulator',status.errors,project?.preview.compiled_document?'warning':'error',status.consoleLevels);};
  device.onScreenTap=()=>{viewport?.toggleCanvasTap();};
  device.onSurfaceGesture=(name,on)=>viewport?.surfaceGesture(name,on);
  device.onScenePan=(x,y)=>viewport?.panScene(x,y);
  device.onScreenPinch=(ratio,angle)=>viewport?.pinchCanvas(ratio,angle);
  device.onScreenPan=(x,y)=>viewport?.panCanvas(x,y);
} catch {playback.textContent='Device preview unavailable';}
let previewRevision=0;
let studioSource:'recording'|'neutral'|'camera'|'clip'='recording';
let previewInput:VideoPreview|ImagePreview|undefined;
const selectedMedia:Record<CameraSide,string>={front:'recording',back:firstWorldImage??'recording'};
const selectedMotion:Record<CameraSide,Partial<Record<MotionKind,string>>>={front:{},back:{}};
let motionKind:MotionKind|undefined;
function selectedSource(){
  if(motionKind)return selectedMotion[simulatedSide][motionKind]??motionMovie(motionKind)??'recording';
  return selectedMedia[simulatedSide];
}
function rememberSource(value:string){
  if(motionKind)selectedMotion[simulatedSide][motionKind]=value;
  else selectedMedia[simulatedSide]=value;
}
let pendingMedia=false;
let inputRevision=0;
let frameTimes:readonly number[]=[];
let presentedFrame=0;
let pendingFrame:number|undefined;
let recordedBodyPoints:readonly number[]|undefined;
let currentFacePoints:ArrayLike<number>|null|undefined;
let clipDuration=0;
function frameAtTime(milliseconds:number){
  let lo=0,hi=frameTimes.length;
  while(lo<hi){
    const mid=Math.floor((lo+hi)/2);
    if(frameTimes[mid]<=milliseconds)lo=mid+1;else hi=mid;
  }
  return Math.max(0,lo-1);
}
function seekClipFrame(index:number){
  if(!previewInput||!Number.isInteger(index)||index<0||index>=frameTimes.length)return;
  pendingFrame=index;timeline.value=String(index);
  const next=frameTimes[index+1]??clipDuration*1000;
  previewInput.seek((frameTimes[index]+next)/2000);
}
const clips=import.meta.glob<string>('./artwork/simulation/*-640.webm',{eager:true,query:'?url',import:'default'});
const sourcePicker=element('simulation-source');
const portraits=import.meta.glob<string>('./artwork/simulation/*.jpg',{eager:true,query:'?url',import:'default'});
const sourceChoices=new Map<string,HTMLInputElement>();
const clipEntries=Object.entries(clips).map(([path,url])=>[path.split('/').pop()!.replace('-640.webm',''),url]);
const customClips=new Map<string,File>();
let customSerial=0;
const cameraPrefix='camera-device:';
function isCamera(value:string){return value==='camera'||value.startsWith(cameraPrefix);}
function addSourceChoice(name:string,value:string){
  const label=document.createElement('label'),radio=document.createElement('input');
  radio.type='radio';radio.name='simulation-source';radio.value=value;radio.checked=value==='recording';
  label.append(radio);
  const motion=motionVideos.get(value);
  const portrait=motion?.cover??portraits['./artwork/simulation/'+name+'.jpg'];
  if(motion)label.dataset.motion=motion.kind;
  const photo=simulationImages.get(value);
  if(portrait){
    const img=new Image(40,40);img.src=portrait;img.alt='';label.append(img);
  }else if(photo){
    const img=new Image(40,40);img.dataset.src=value;img.alt='';label.append(img);
    label.dataset.side=photo.side;label.dataset.photo='true';
  }else label.className=isCamera(value)?'live-source':'custom-source';
  const caption=document.createElement('span');caption.textContent=name;label.append(caption);
  label.title=name;
  element(isCamera(value)?'simulation-cameras':'simulation-grid').append(label);sourceChoices.set(value,radio);
}
addSourceChoice('Live camera','camera');
function mediaHeading(name:string){
  const heading=document.createElement('span');
  heading.className='media-heading';heading.textContent=name;element('simulation-grid').append(heading);
}
mediaHeading('Faces');
for(const [name,value] of [...clipEntries,['Dolapo','recording']].sort(([a],[b])=>a.localeCompare(b)))addSourceChoice(name,value);
for(const kind of ['body','hand'] as const){
  mediaHeading(kind==='body'?'Dance & body':'Hands');
  for(const [value,item] of motionVideos)if(item.kind===kind)addSourceChoice(item.label,value);
}
installVideoCredits(element('simulation-videos'));
for(const side of ['back','front'] as const){
  mediaHeading(side==='back'?'World images':'Portrait images');
  for(const [value,item] of simulationImages)if(item.side===side)addSourceChoice(item.label,value);
}
let cameraListRevision=0;
async function refreshCameras(){
  const revision=++cameraListRevision;
  let devices:MediaDeviceInfo[];
  try{devices=await navigator.mediaDevices.enumerateDevices();}catch{return;}
  if(cameraListRevision!==revision)return;
  // Some browsers conceal names and identifiers until a camera is opened.
  const named=new Map(devices.filter(d=>d.kind==='videoinput'&&d.label&&d.deviceId)
    .map(d=>[cameraPrefix+d.deviceId,d.label]));
  for(const [value,radio] of sourceChoices){
    if(!value.startsWith(cameraPrefix)||named.has(value))continue;
    const active=radio.checked;
    radio.parentElement!.remove();sourceChoices.delete(value);
    if(active)useMediaForSide();
  }
  for(const [value,name] of named){
    const radio=sourceChoices.get(value);
    if(!radio)addSourceChoice(name,value);
    else{
      const label=radio.parentElement!;
      label.title=name;label.querySelector('span')!.textContent=name;
    }
  }
}
navigator.mediaDevices?.addEventListener('devicechange',refreshCameras);
const customInput=element<HTMLInputElement>('simulation-import');
element('simulation-add').onclick=()=>customInput.click();
customInput.onchange=()=>{
  const file=customInput.files?.[0];customInput.value='';if(!file)return;
  const value='custom-'+(++customSerial);
  customClips.set(value,file);addSourceChoice(file.name,value);
  rememberSource(value);
  const radio=sourceChoices.get(value)!;radio.checked=true;
  const remove=document.createElement('button');
  remove.type='button';remove.textContent='×';remove.className='remove-source';
  remove.setAttribute('aria-label','Remove '+file.name+' from simulation sources');
  const entry=document.createElement('div');entry.className='custom-entry';
  const label=radio.parentElement!;label.replaceWith(entry);entry.append(label,remove);
  remove.onclick=()=>{
    const active=radio.checked;
    entry.remove();sourceChoices.delete(value);customClips.delete(value);
    if(selectedMedia.front===value)selectedMedia.front='recording';
    if(selectedMedia.back===value)selectedMedia.back=firstWorldImage??'recording';
    for(const choices of Object.values(selectedMotion)){
      for(const kind of ['body','hand'] as const)if(choices[kind]===value)delete choices[kind];
    }
    if(active)useMediaForSide();
  };
  entry.scrollIntoView({block:'nearest'});
  void selectSimulation();
};

let readyRevision=0;
let lightingProject='',lightingChoice:string|undefined;
const timeline=element<HTMLInputElement>('face-motion-frame');
const cameraMenu=document.querySelector<HTMLDetailsElement>('.view-settings')!;
const railPlay=element<HTMLButtonElement>('rail-play');
const simulatorFrame=installSimulatorFrame(element('device-simulator'));
let personMatte:StudioPersonMatte|undefined;
function updatePersonMatte(image:HTMLCanvasElement,time:number){
  if(!device?.needsPersonMatte&&!viewport?.needsPersonMatte)return;
  personMatte??=new StudioPersonMatte((mask,at,revision)=>{
    if(revision!==previewRevision)return;
    viewport?.setPersonMatte(mask);device?.setPersonMatte(mask);
    element('device-view').dataset.personMatteTime=String(at);
  },error=>notify('Person segmentation: '+String(error),true));
  personMatte.frame(image,time,previewRevision);
}
const recording=new StudioRecording((pose,image,camera,_index,mediaTimeSeconds)=>{
  currentFacePoints=pose?.positions??null;
  viewport?.applySimulatorFrame(pose,image,camera,false,mediaTimeSeconds);
  device?.applySimulatorFrame(pose,image,camera,true,mediaTimeSeconds);
  if(planePending)applyRecordedPlane();
  updatePersonMatte(image,mediaTimeSeconds);
  reportFrameTracking(!!pose);
},state=>{
  if(studioSource==='clip'||studioSource==='camera')return;
  playback.disabled=!state.ready;railPlay.disabled=!state.ready;
  playback.textContent=state.ready?(state.playing?'Pause':'Play'):(studioSource==='neutral'?'Neutral pose':'Loading recording…');
  const playbackAction=state.playing?'Pause':'Play';
  simulatorFrame.setPlayback(state.playing,playback.textContent);
  railPlay.dataset.playback=state.playing?'pause':'play';
  railPlay.title=playbackAction;railPlay.setAttribute('aria-label',playbackAction);
  element<HTMLButtonElement>('rail-step').disabled=!state.ready;element<HTMLButtonElement>('rail-stop').disabled=!state.ready;element<HTMLButtonElement>('rail-restart').disabled=!state.ready;
  timeline.disabled=!state.ready;timeline.max=String(Math.max(0,state.count-1));
  // The decoder can lag behind a held arrow key. Keep the thumb at the requested frame.
  timeline.value=String(state.requestedFrame??state.frame);
  if(state.ready)element('face-motion-status').textContent='Dolapo · '+(state.frame+1)+' / '+state.count;
},error=>notify(String(error),true));
export function startRecording(){
  // Welcome initializes a blank scene before a selected template is available.
  // Do not fetch its movie or start tracking while the editor is hidden.
  const app=element('app');
  if(app.hidden||app.inert)return;
  if(pendingMedia&&readyRevision===previewRevision&&readyRevision){useMediaForSide();return;}
  if((studioSource==='clip'||studioSource==='camera')&&readyRevision===previewRevision&&readyRevision){
    void previewInput?.attach().catch(error=>notify(String(error),true));return;
  }
  if(studioSource==='recording'&&readyRevision===previewRevision&&readyRevision)void recording.attach().catch(error=>{notify(String(error),true);playback.textContent='Recording unavailable';});
}
function releaseInput(){
  currentFacePoints=undefined;
  recordedBodyPoints=undefined;
  personMatte?.reset();delete element('device-view').dataset.personMatteTime;
  ++inputRevision;previewInput?.dispose();previewInput=undefined;pendingFrame=undefined;
  presentedFrame=0;frameTimes=[];clipDuration=0;
}
let simulatedSide:CameraSide='front';
let physicalSide:CameraSide='front';
const sideButton=element<HTMLButtonElement>('device-side');
const targetButton=element<HTMLButtonElement>('device-target');
let simulateTarget=true;
let plane:ReturnType<typeof recordedPlane>,planePending=false;
let planeTap:{id:string;x:number;y:number}|undefined;
let planeFit:{id:string;depth:number}|undefined;
function applyRecordedPlane(){
  // Automatic drop starts halfway into the lower half of the simulator.
  // A tap can set the exact position instead. Both views share one pose.
  const tap=plane&&planeTap?.id===plane.id?planeTap:undefined;
  if(plane&&readyRevision===previewRevision&&planeFit?.id!==plane.id){
    const depth=device?.recordedDepth(plane.id,plane.depth);
    if(depth)planeFit={id:plane.id,depth};
  }
  const point=plane&&planeFit?.id===plane.id&&(tap||plane.automatic)?
    device?.recordedPoint(tap?.x??0,tap?.y??-.5,planeFit.depth):undefined;
  planePending=!!plane&&!!(tap||plane.automatic)&&!point;
  viewport?.placeRecordedPlane(plane?.id,point);
  device?.placeRecordedPlane(plane?.id,point);
  element('plane-hint').hidden=!plane||!!point||planePending;
}
if(device)device.onPlaneTap=(x,y)=>{
  if(!plane||(element('plane-hint').hidden&&!device?.simulateTouch))return false;
  if(!device?.recordedPoint(x,y,plane.depth))return false;
  planeTap={id:plane.id,x,y};
  applyRecordedPlane();
  return true;
};
function setSimulationCamera(side:CameraSide){
  viewport?.setCameraSide(side);device?.setCameraSide(side);
  sideButton.setAttribute('aria-pressed',String(side==='back'));
  sideButton.hidden=studioSource==='camera'||!project;
  plane=project&&side==='back'&&(studioSource==='recording'||studioSource==='clip')?recordedPlane(project):undefined;
  const trackers=project&&side==='back'&&(studioSource==='recording'||studioSource==='clip')?
    project.nodes.filter(n=>n.model==='moving_target_tracker_model'&&sourceCameraRestrictions(project!).get(n.id)?.visibleInPreview&&
      JSON.parse(n.properties_json).isStaticTarget===true):[];
  targetButton.hidden=trackers.length!==1;
  targetButton.setAttribute('aria-pressed',String(simulateTarget&&!targetButton.hidden));
  const target=simulateTarget&&!targetButton.hidden?trackers[0].id:undefined;
  device?.setSimulatedTarget(target);viewport?.setSimulatedTarget(target);
  applyRecordedPlane();
}
targetButton.onclick=()=>{simulateTarget=!simulateTarget;setSimulationCamera(simulatedSide);};
function useMediaForSide(){
  const choice=sourceChoices.get(selectedSource())??sourceChoices.get('recording')!;
  choice.checked=true;
  choice.parentElement?.scrollIntoView({block:'nearest'});
  void selectSimulation();
}
sideButton.onclick=()=>{
  if(studioSource==='camera')return;
  simulatedSide=simulatedSide==='front'?'back':'front';
  if(studioSource==='neutral')setSimulationCamera(simulatedSide);
  else useMediaForSide();
};
async function selectSimulation(){
  pendingMedia=false;
  releaseInput();
  const revision=inputRevision,value=sourcePicker.querySelector<HTMLInputElement>('input:checked')!.value;
  planeFit=undefined;
  recording.suspend();viewport?.resetMotion();device?.resetMotion();
  if(value==='recording'){studioSource='recording';setSimulationCamera(simulatedSide);startRecording();return;}
  const live=isCamera(value),label=sourceChoices.get(value)!.parentElement!.textContent!;
  studioSource=live?'camera':'clip';
  const custom=customClips.get(value);
  const photo=simulationImages.has(value)||isPhoto(custom);
  const freeTime=!!custom&&!photo;
  frameTimes=photo?imageTimeline:live||custom?[]:motionVideos.get(value)?.frames??clipTimes[label as keyof typeof clipTimes]??[];
  function report(ready:boolean,playing:boolean,seconds:number,duration:number){
    if(inputRevision!==revision)return;
    clipDuration=duration;
    presentedFrame=frameAtTime(Math.round(seconds*1000));
    if(playing||presentedFrame===pendingFrame)pendingFrame=undefined;
    playback.disabled=railPlay.disabled=!ready||live;
    playback.textContent=live?'Live camera':playing?'Pause':'Play';
    simulatorFrame.setPlayback(playing,playback.textContent);
    railPlay.dataset.playback=playing?'pause':'play';railPlay.setAttribute('aria-label',playback.textContent);railPlay.title=playback.textContent;
    for(const id of ['rail-step','rail-stop','rail-restart'])element<HTMLButtonElement>(id).disabled=!ready||live;
    timeline.disabled=!ready||live;timeline.max=String(freeTime?Math.round(duration*1000):Math.max(0,frameTimes.length-1));timeline.value=String(freeTime?Math.round(seconds*1000):pendingFrame??presentedFrame);
    if(freeTime)element<HTMLButtonElement>('rail-step').disabled=true;
    timeline.dataset.seconds=String(seconds);
    element('face-motion-status').textContent=ready?(live||freeTime?label:label+' · '+(presentedFrame+1)+' / '+frameTimes.length):('Opening '+label+'…');
  }
  function failed(error:unknown){
    if(inputRevision!==revision)return;
    notify(String(error),true);
    if(selectedSource()===value)rememberSource('recording');
    useMediaForSide();
  }
  report(false,false,0,0);
  try{
    const motion=motionVideos.get(value);
    // Reusing this clip for a new project must also reuse its pose data.
    const bodies=await motion?.bodies?.().catch(error=>{if(inputRevision===revision)notify(String(error),true);return undefined;});
    if(inputRevision!==revision)return;
    const source=live?await navigator.mediaDevices.getUserMedia({video:value==='camera'?{facingMode:'user'}:{deviceId:{exact:value.slice(cameraPrefix.length)}},audio:false}):custom??value;
    if(inputRevision!==revision){if(source instanceof MediaStream)source.getTracks().forEach(track=>track.stop());return;}
    // A recording can test either camera mask without opening a real camera.
    // Live video continues to follow the selected device's actual facing.
    const facing=source instanceof MediaStream?source.getVideoTracks()[0]?.getSettings().facingMode:undefined;
    physicalSide=facing==='environment'?'back':'front';
    setSimulationCamera(live?physicalSide:simulatedSide);
    if(live)void refreshCameras();
    const Preview=photo?ImagePreview:VideoPreview;
    previewInput=new Preview(source,()=>({
      face:!!(viewport?.trackingAvailable||device?.trackingAvailable||project&&faceGraphs(project).size),eyes:true,
      body:motionKind==='body'&&!bodies,
      hands:!motion&&(motionKind==='hand'||!!device?.usesHandTracking),
      mirror:live&&physicalSide==='front'&&!!motionKind
    }),({mesh,image,seconds,body,hands,discontinuity})=>{
      if(inputRevision!==revision)return;
      currentFacePoints=mesh?.positions??null;
      const profile=currentDevice(),landscape=simulator.classList.contains('landscape');
      const w=landscape?profile.height:profile.width,h=landscape?profile.width:profile.height;
      const focal=body?bodyFocalLength(image.width,image.height,w,h):(image.width+image.height)/2;
      const camera=mesh?.camera??{fx:focal,fy:focal,cx:image.width/2,cy:image.height/2};
      viewport?.applySimulatorFrame(mesh,image,camera,false,seconds);
      device?.applySimulatorFrame(mesh,image,camera,true,seconds);
      if(hands){
        viewport?.placeRecordedHands(hands,0,image,camera);
        device?.placeRecordedHands(hands,0,image,camera);
      }
      if(body){
        const points=cropBodyPoints(body,image.width,image.height,w,h);
        recordedBodyPoints=points;
        viewport?.placeDetectedBody(points,seconds,!!discontinuity,w,h);
        device?.placeDetectedBody(points,seconds,!!discontinuity,w,h);
      }
      if(motion){
        const frame=frameAtTime(Math.round(seconds*1000)),offset=frame*4;
        if(bodies){
          recordedBodyPoints=bodies.frames[frame];
          viewport?.placeRecordedBody(bodies,frame,w,h);
          device?.placeRecordedBody(bodies,frame,w,h);
        }
        viewport?.placeRecordedHands(motion.centers,offset,image,camera);
        device?.placeRecordedHands(motion.centers,offset,image,camera);
      }
      if(planePending)applyRecordedPlane();
      updatePersonMatte(image,photo?0:seconds);
      reportFrameTracking(!!mesh);
    },report,status=>{if(inputRevision===revision)element('face-motion-status').textContent=label+' · '+status.stage;},failed);
    await previewInput.attach();
  }catch(error){failed(error);}
}
sourcePicker.onchange=event=>{
  if(event.target instanceof HTMLInputElement&&event.target.type==='radio'){
    const value=event.target.value;
    if(!isCamera(value)){
      simulatedSide=simulationImages.get(value)?.side??(motionVideos.has(value)||customClips.has(value)?simulatedSide:'front');
      rememberSource(value);
    }
    void selectSimulation();
  }
};
let pickerDocument=-1,pickerDefault=-1,pickerIndex=0;
let pickerUrls:string[]=[];
let nativeUiState:{document:number;signature:string;state:ReturnType<typeof initialNativeUiState>}|undefined;
let disposeNativeUi:(()=>void)|undefined;
function renderNativeUi(current:Project,host:HTMLElement){
  // A playback-only archive carries compiled scalar names but no editable
  // patch ports. Use the same validated controls as the standalone Viewer.
  const source=nativeUiPreview(current,core);
  const config=source??compiledNativeUiPreview(current,core);
  if(!config){nativeUiState=undefined;return;}
  const signature=JSON.stringify([config.selected,config.slider,config.names,config.icons.map(icon=>icon.name)]);
  if(nativeUiState?.document!==documentNumber||nativeUiState.signature!==signature)
    nativeUiState={document:documentNumber,signature,state:initialNativeUiState(config)};
  disposeNativeUi=mountNativeUi(host,config,nativeUiState.state,values=>{
    if(source){
      const ports=new Map([...source.ports].map(([id,name])=>[id,values.get(name)??0]));
      setPatchScalarPreview(document.querySelector<SVGSVGElement>('#patch-canvas')!,ports);
    }
    viewport?.setScriptScalars(values);device?.setScriptScalars(values);
  });
  // Viewport status can arrive before controls are mounted. Re-evaluate the
  // empty-state overlay only once the simulator has a working control rail.
  if(lastPreviewStatus)showPreviewAvailability(lastPreviewStatus);
}
function reportFrameTracking(hasPose:boolean){
  const sceneTracks=hasPose&&!!viewport?.trackingAvailable;
  element('device-view').dataset.trackedFace=String(hasPose&&!!device?.trackingAvailable);
  if(recordedMotion!==sceneTracks){recordedMotion=sceneTracks;if(lastPreviewStatus)previewStatus(lastPreviewStatus);}
}
async function updateViews(current:Project){
  const revision=++previewRevision;
  setSimulationCamera(studioSource==='camera'?physicalSide:simulatedSide);
  previewInput?.suspend();
  recording.suspend();
  const deviceView=element('device-view');
  const picker=element('device-picker');
  disposeNativeUi?.();disposeNativeUi=undefined;
  picker.hidden=true;picker.replaceChildren();picker.classList.remove('native-ui-preview');
  picker.setAttribute('aria-label','Sticker choices');
  setPatchScalarPreview(document.querySelector<SVGSVGElement>('#patch-canvas')!,new Map());
  for(const url of pickerUrls)URL.revokeObjectURL(url);
  pickerUrls=[];
  deviceView.dataset.loading='true';
  element('device-source').textContent='Loading preview…';
  const renderDevice=async()=>{
    if(!device)return false;
    const scene=await exportSimulator.scene(core,current,recoveredEffects);
    if(revision!==previewRevision)return false;
    device.setExternalMeshes(scene.project,scene.externalMeshes);
    await device.update(scene.project,'');
    if(revision!==previewRevision)return false;
    const status=deviceStatus;
    const lighting=scene.source==='compiled'
      ?mirrorLighting(status?.recoveredMaterials??0,status?.environmentMaterials??0,true,status?.sourceLights??0)
      :status?.recoveredMaterials?'recovered':current.preview.nodes.length?'source':'studio';
    device.setLighting(lighting);
    Object.assign(deviceView.dataset,{loading:'false',playbackSource:scene.source,playbackMember:scene.member??'',
      playbackSha256:scene.source==='compiled'?(scene.project.playback_sha256??scene.project.source_sha256):'',
      lighting,recoveredMaterials:String(status?.recoveredMaterials??0),meshes:String(status?.meshes??0),
      neutralFaces:String(status?.neutralFaces??0),screenLayers:String(device.screenLayerCount)});
    element('device-source').textContent=scene.detail;
    deviceView.title=scene.detail;
    return !!scene.project.preview.nodes.length||!!scene.project.preview.compiled_document;
  };
  try {
    // Native source bytes can change on every edit. Only opening a document
    // should reframe the editor; preserve the artist's working angle on edits.
    const [hasDeviceScene]=await Promise.all([renderDevice(),viewport?.update(current,selected,'studio:'+documentNumber)]);
    if(revision!==previewRevision)return;
    readyRevision=revision;
    if(plane)applyRecordedPlane();
    const choices=stickerPicker(current,core);
    if(choices){
      if(pickerDocument!==documentNumber||pickerDefault!==choices.selectedIndex||pickerIndex>=choices.icons.length){
        pickerDocument=documentNumber;pickerDefault=choices.selectedIndex;pickerIndex=choices.selectedIndex;
      }
      const selectSticker=(index:number)=>{
        pickerIndex=index;
        viewport?.setPickerSelection(choices.targets,index);
        device?.setPickerSelection(choices.targets,index);
        for(const [i,button] of Array.from(picker.children).entries())button.setAttribute('aria-pressed',String(i===index));
      };
      for(const [i,icon] of choices.icons.entries()){
        const url=URL.createObjectURL(new Blob([Uint8Array.from(icon)],{type:'image/png'}));
        pickerUrls.push(url);
        const image=new Image();image.src=url;image.alt='';
        const button=document.createElement('button');button.type='button';
        button.setAttribute('aria-label','Sticker '+(i+1));button.append(image);
        button.onclick=()=>selectSticker(i);picker.append(button);
      }
      selectSticker(pickerIndex);picker.hidden=false;
    }else try{renderNativeUi(current,picker);}catch{/* Keep the project preview if the script pattern cannot be resolved. */}
    if(current.source_sha256!==lightingProject){lightingProject=current.source_sha256;lightingChoice=undefined;}
    const lighting=element<HTMLSelectElement>('lighting');
    const available=!!lastPreviewStatus?.recoveredMaterials;
    const mode=lightingChoice==='recovered'&&!available?'source':lightingChoice??(available?'recovered':current.preview.nodes.length?'source':'studio');
    lighting.value=mode;viewport?.setLighting(mode);
    if(hasDeviceScene||current.preview.nodes.length||current.preview.compiled_document||disposeNativeUi)startRecording();
    else playback.textContent='Scene preview';
  } catch(error){
    if(revision===previewRevision){deviceView.dataset.loading='false';element('device-source').textContent='Preview unavailable';notify(String(error),true);}
  }
}
window.addEventListener('pagehide',()=>{releaseInput();recordingTrackers.dispose();disposeNativeUi?.();recording.dispose();},{once:true});
const togglePlayback=()=>void (previewInput?previewInput.toggle():recording.toggle()).catch(error=>notify(String(error),true));
playback.onclick=togglePlayback;railPlay.onclick=togglePlayback;
element('rail-step').onclick=()=>{if(!previewInput)return recording.step();if(frameTimes.length)seekClipFrame(((pendingFrame??presentedFrame)+1)%frameTimes.length);};
element('rail-stop').onclick=()=>{
  if(!previewInput)recording.seek(0);
  else if(frameTimes.length)seekClipFrame(0);
  else previewInput.seek(0);
};
element('rail-restart').onclick=()=>{
  document.dispatchEvent(new Event('sparkle-source-restarted'));
  viewport?.restartPatches();device?.restartPatches();
  if(previewInput){previewInput.seek(0);togglePlayback();}else void recording.restart().catch(error=>notify(String(error),true));
};
cameraMenu.addEventListener('toggle',()=>{
  if(!cameraMenu.open)return;
  void refreshCameras();
  for(const image of sourcePicker.querySelectorAll<HTMLImageElement>('img[data-src]')){
    image.src=image.dataset.src!;delete image.dataset.src;
  }
  sourcePicker.querySelector<HTMLInputElement>(':checked')?.parentElement?.scrollIntoView({block:'nearest'});
});
element('rail-video').onclick=()=>{cameraMenu.open=!cameraMenu.open;};
let layersQuery='';
const libraryControls=installLibraryControls(document.querySelector<HTMLElement>('.library')!,()=>{if(project)renderTree();});
element('rail-search').onclick=()=>{setPanel('scene-panel',true);showLayers(false);libraryControls.focusSceneSearch();};
const simulator=element('device-simulator'),resizeHandle=element('device-resize');
element('device-expand').onclick=()=>{
  simulator.style.removeProperty('--simulator-width');
  simulator.classList.toggle('expanded');
};
function resizeSimulator(width:number){
  const available=simulator.parentElement!.clientWidth-16;
  const bounded=Math.round(Math.max(92,Math.min(width,available)));
  simulator.classList.remove('expanded');simulator.style.setProperty('--simulator-width',bounded+'px');
  resizeHandle.setAttribute('aria-valuenow',String(Math.round(simulator.getBoundingClientRect().width)));
}
let dragWidth:{id:number;start:number;width:number}|undefined;
resizeHandle.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  e.preventDefault();resizeHandle.setPointerCapture(e.pointerId);
  dragWidth={id:e.pointerId,start:e.clientX,width:simulator.getBoundingClientRect().width};
};
resizeHandle.onpointermove=e=>{if(dragWidth?.id===e.pointerId)resizeSimulator(dragWidth.width+dragWidth.start-e.clientX);};
resizeHandle.onlostpointercapture=()=>{dragWidth=undefined;};
resizeHandle.onkeydown=e=>{
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
  e.preventDefault();resizeSimulator(simulator.getBoundingClientRect().width+(e.key==='ArrowLeft'?1:-1)*(e.shiftKey?32:8));
};
element('device-touch').onclick=()=>{
  if(!device)return;
  device.simulateTouch=!device.simulateTouch;
  element('device-touch').setAttribute('aria-pressed',String(device.simulateTouch));
  element<HTMLDetailsElement>('device-options').open=false;
};
function showLayers(layers:boolean){
  element('tree').hidden=layers;element('layer-list').hidden=!layers;
  element('scene-panel').classList.toggle('show-layers',layers);
  libraryControls.setLayers(layers);
  element('layers-tab').setAttribute('aria-pressed',String(layers));
  element('scene-tab').setAttribute('aria-pressed',String(!layers));
}
element('scene-tab').onclick=()=>showLayers(false);
element('layers-tab').onclick=()=>showLayers(true);
const selectedNode=()=>project?.nodes.find(n=>n.id===selected);
const transformInspector=new TransformInspector(element('scene-axis-fields'),(id,fields)=>{
  if(id===selected)attempt(()=>commit(editLocalTransform(core,project,id,fields)));
});
function applyManipulation(id:string,edit:LocalEdit){
  const node=project.nodes.find(n=>n.id===id);if(!node||selected!==id)return;
  const binding=inspectorTransform(project,node);
  const patch=binding&&gizmoTransformPatch(binding,edit);
  if(patch)attempt(()=>commit(editLocalTransform(core,project,id,patch)));
}
const gizmo=viewport?.installAuthoring((scene,camera,canvas,orbit)=>new StudioManipulator(scene,camera,canvas,orbit,applyManipulation,
  id=>!!project&&(project.nodes.some(n=>n.id===id&&n.model==='revival.cube')||project.preview.nodes.some(n=>n.id===id&&!['scene','camera','device','focalDistance','facetracker'].includes(n.model)))));
installViewportControls(document.querySelector<HTMLElement>('.transform-tools')!,gizmo);
let fontSelectionRequest=0;
function selectNode(id:string){selected=id;renderTree();renderInspector();viewport?.select(id);guide.select(id);}
const sceneTree=new SceneTree(element('tree'),element<HTMLButtonElement>('scene-more'),element('scene-results'),selectNode,{
  allows:(child,parent)=>canReparentSceneObject(project,project.nodes.find(n=>n.id===child),project.nodes.find(n=>n.id===parent)),
  move:(child,parent)=>attempt(()=>acceptAuthoring(reparentSceneObject(core,project,project.nodes.find(n=>n.id===child)!,project.nodes.find(n=>n.id===parent)!)))
});
installSceneContextMenu(element('tree'),selectNode);
installTextureReplacement(element('asset-tree'),()=>project,()=>core,selectNode,acceptAuthoring,notify);
element('scene-expand').onclick=()=>{element<HTMLDetailsElement>('scene-filters').open=false;sceneTree.expandAll();};
element('scene-collapse').onclick=()=>{element<HTMLDetailsElement>('scene-filters').open=false;sceneTree.collapseAll();};
element('add-layer').onclick=()=>attempt(()=>acceptAuthoring(addLayer(core,project)));
function previewStatus(status:RenderStatus){
  lastPreviewStatus=status;
  studioConsoleDiagnostics('Viewport',status.errors,project?.preview.compiled_document?'warning':'error',status.consoleLevels);
  const text=element('render-status');text.dataset.loading=String(status.loading);text.dataset.meshes=String(status.meshes);text.dataset.triangles=String(status.triangles);text.dataset.errors=String(status.errors.length);text.dataset.neutralFaces=String(status.neutralFaces);text.dataset.extractionFaces=String(status.extractionFaces);
  text.dataset.motion=recordedMotion?(studioSource==='camera'?'camera':'recorded'):'neutral';text.dataset.environmentMaterials=String(status.environmentMaterials);
  text.dataset.recoveredMaterials=String(status.recoveredMaterials);
  const recovered=element<HTMLSelectElement>('lighting').querySelector<HTMLOptionElement>('option[value="recovered"]')!;
  recovered.disabled=status.loading||status.recoveredMaterials===0;
  if(!status.loading&&recovered.disabled&&element<HTMLSelectElement>('lighting').value==='recovered'){
    element<HTMLSelectElement>('lighting').value='source';viewport?.setLighting('source');
  }
  text.dataset.particleEmitters=String(status.particleEmitters);
  text.textContent=`${status.loading?'Loading · ':''}${status.meshes.toLocaleString()} meshes · ${status.triangles.toLocaleString()} triangles${status.particleEmitters?` · ${status.particleEmitters} particle emitters`:''}${status.neutralFaces?` · ${status.neutralFaces} ${recordedMotion?'tracked':'neutral'} faces`:''}${status.errors.length?` · ${status.errors.length} ${project.preview.compiled_document?'limitations':'asset errors'}`:''}`;
  text.title=[...(status.recoveredMaterials?[`Recovered lighting is available for ${status.recoveredMaterials} ${status.recoveredMaterials===1?'material':'materials'} in this scene.`]:status.environmentMaterials?[`${status.environmentMaterials} materials have preserved environment textures; choose Saved lighting to use them.`]:[]),...status.errors].join('\n');text.classList.toggle('error',status.errors.length>0);
  showPreviewAvailability(status);
}
const nonDrawableModels=new Set(['scene','sceneObject','device','camera','focalDistance','microphone_model',
  'ambient_light_source_model','directional_light_source_model','ambientLightSource','directionalLightSource']);
function showPreviewAvailability(status:RenderStatus){
  const text=element('render-status');
  const empty=element('preview-message'),missing=missingReferences(project)>0;
  element('attach-project-zip').hidden=!missing||!attachmentOrigin;
  element('attach-project-folder').hidden=!missing||!('webkitdirectory' in element<HTMLInputElement>('project-folder'));
  const pristineBlank = project.source_sha256 === blankSource && !project.edits.length && !missing && !status.errors.length;
  text.hidden = pristineBlank;
  // A camera, tracker or empty hierarchy can already be simulated. The
  // empty-state scrim must not tint the recording while an artist builds it.
  const cameraOnly=!status.requested&&!missing&&!status.errors.length&&!project.preview.compiled_document&&
    !project.diagnostics.some(d=>d.code==='scene_translation_error')&&!!mainSourceScene(project)&&
    project.preview.nodes.some(n=>n.model==='camera');
  const controlsOnly=!!disposeNativeUi&&nativeUiState?.document===documentNumber&&!status.requested&&
    !missing&&!project.diagnostics.some(d=>d.code==='scene_translation_error')&&
    project.preview.nodes.every(n=>nonDrawableModels.has(n.model));
  empty.hidden=pristineBlank||status.loading||status.meshes>0||status.particleEmitters>0||cameraOnly||controlsOnly;
  if(controlsOnly){
    const slider=!!element('device-picker').querySelector('input[type="range"]');
    element('viewport-badge').textContent='INTERACTIVE CONTROLS';
    element('preview-mode').textContent=slider?'PICKER AND SLIDER':'PICKER';
    const note=document.querySelector('.preview-note');
    if(note)note.textContent=slider?'Select an item in the Simulator and adjust its slider.':'Select an item in the Simulator.';
    return;
  }
  if(!empty.hidden){
    const firstError=project.diagnostics.find(d=>d.code==='scene_translation_error')?.message;
    empty.querySelector('p')!.textContent=missing?'Choose the project folder to load its scene and assets.':firstError??
      (project.preview.nodes.length?'This scene has no drawable surfaces in the current preview.':'This project has no drawable scene in the current preview.');
    element('preview-folder').hidden=!missing||!('webkitdirectory' in element<HTMLInputElement>('project-folder'));
  }
  element('viewport-badge').textContent=recordedMotion?'RECORDED MOTION · APPEARANCE UNDER REVIEW':project.preview.compiled_document?'COMPILED EFFECT · APPEARANCE UNDER REVIEW':project.preview.nodes.length?(status.neutralFaces?'NEUTRAL FACE PREVIEW':'PARTIAL SCENE PREVIEW'):project.rendering_supported?'PRIMITIVE PREVIEW':'SPARK PLAYBACK PENDING';
  element('preview-mode').textContent=recordedMotion?(studioSource==='camera'?'LIVE CAMERA TRACKING':'RECORDED FACE MOTION'):project.preview.compiled_document?'COMPILED GEOMETRY PREVIEW':status.particleEmitters?'PARTICLE SCENE PREVIEW':project.preview.nodes.length?'STATIC SCENE PREVIEW':project.rendering_supported?'NATIVE SCENE PREVIEW':'IMPORTED SCENE DATA';
  const note=document.querySelector('.preview-note');if(note)note.textContent=`${status.meshes} rendered meshes · ${project.preview.dynamic_face_meshes} preserved face objects · ${recordedMotion?'recorded face deformation and head pose':viewport?.trackingAvailable?'neutral pose; recorded and local live tracking available':'saved transforms; unsupported behavior listed below'} · appearance under reconstruction`;
}
if(viewport){viewport.onStatus=previewStatus;viewport.onSelect=selectNode;viewport.onMotion=s=>{
  element('face-camera').setAttribute('aria-pressed',String(s.cameraView));element('face-camera').textContent=s.cameraView?'Orbit view':'Camera view';
};}
element('face-neutral').onclick=()=>{
  pendingMedia=false;
  releaseInput();for(const input of sourceChoices.values())input.checked=false;
  studioSource='neutral';setSimulationCamera(simulatedSide);
  recording.suspend();recordedMotion=false;if(lastPreviewStatus)previewStatus(lastPreviewStatus);
  viewport?.resetMotion();device?.resetMotion();viewport?.frameFaces();device?.frameFaces();
  element('face-motion-status').textContent='Neutral pose';
};
element('face-camera').onclick=()=>viewport?.toggleCameraView();
timeline.oninput=()=>{
  viewport?.seekParticlesOnNextFrame();device?.seekParticlesOnNextFrame();
  if(!previewInput)recording.seek(timeline.valueAsNumber);
  else if(frameTimes.length)seekClipFrame(timeline.valueAsNumber);
  else previewInput.seek(timeline.valueAsNumber/1000);
};
element('frame-all').onclick=()=>viewport?.frame();element('frame-selected').onclick=()=>viewport?.frame(true);
element('frame-faces').onclick=()=>viewport?.frameFaces();
const gizmoFilters=document.querySelectorAll<HTMLButtonElement>('[data-gizmo-filter]');
const projections=document.querySelectorAll<HTMLButtonElement>('[data-projection]');
for(const item of document.querySelectorAll<HTMLButtonElement>('[data-viewport-direction],[data-gizmo-filter],[data-projection]')){
  item.onclick=()=>{
    if(item.dataset.viewportDirection)viewport?.setViewDirection(item.dataset.viewportDirection);
    else if(item.dataset.projection){
      viewport?.setOrthographic(item.dataset.projection==='orthographic');
      for(const option of projections)option.setAttribute('aria-pressed',String(option===item));
    }else{
      viewport?.setEditorGizmos(item.dataset.gizmoFilter==='Default');
      for(const option of gizmoFilters)option.setAttribute('aria-pressed',String(option===item));
    }
    const menu=item.closest('details')!;
    menu.open=false;
    menu.querySelector('summary')?.focus();
  };
}
element<HTMLSelectElement>('lighting').onchange=e=>{lightingChoice=(e.target as HTMLSelectElement).value;viewport?.setLighting(lightingChoice);};
let revealAsset='';
const guide=templateGuide(node=>{
  revealAsset=node.id;
  try{renderTree();sceneTree.reveal(node.id);}finally{revealAsset='';}
});
function openMaterial(id:string){
  filter='all';query='';element<HTMLInputElement>('search').value='';updateFilters();
  setPanel('assets-panel',true);revealAsset=id;
  try{selectNode(id);}finally{revealAsset='';}
  element('asset-tree').querySelector<HTMLElement>('.node.selected')?.scrollIntoView({block:'nearest'});
}
function setDirty(value:boolean){dirty=value;element('dirty').hidden=!value;if(project)document.title=studioWindowTitle();void desktop?.setDirty(value);}
function updateDirty(){setDirty(project!==cleanProject||scriptSourceDrafts.size>0);}
function markClean(snapshot=project){cleanProject=snapshot;updateDirty();}
function beginDocument(next:Project,stem=next.name,blank=false){
  guide.clear();
  simulatedSide=initialRecordedSide(next);
  motionKind=preferredMotion(next,core);
  if(studioSource==='recording'||studioSource==='clip'){
    pendingMedia=sourcePicker.querySelector<HTMLInputElement>('input:checked')?.value!==selectedSource();
    if(pendingMedia)releaseInput();
  }
  planeFit=undefined;
  simulateTarget=true;
  planeTap=undefined;
  personMatte?.dispose();personMatte=undefined;delete element('device-view').dataset.personMatteTime;
  scriptSourceDrafts.clear();
  experienceTip.hidden=!blank;
  document.dispatchEvent(new Event('sparkle-source-restarted'));
  documentNumber++;
  exportOptions.replaceChildren();
  attachmentOrigin=missingReferences(next)&&['arproj','arprojpkg'].includes(next.source_extension??'')?next:undefined;
  history.length=0;
  future.length=0;
  workingStem=stem;
  commit(next,false);
  markClean();
}
function mayReplaceDocument():boolean{
  return !dirty||window.confirm('Discard unsaved changes to '+(workingStem||project.name)+'?');
}
window.addEventListener('beforeunload',event=>{if(scriptSourceDrafts.size){event.preventDefault();event.returnValue='';}});
function hasTextHistory(target:EventTarget|null):boolean{
  if(!(target instanceof HTMLElement))return false;
  return target.isContentEditable||target instanceof HTMLTextAreaElement||
    (target instanceof HTMLInputElement&&['text','search','url','email','tel','password','number'].includes(target.type));
}
function syncDesktopHistory():void{
  if(!desktop?.setEditHistory)return;
  const focused=document.activeElement;
  const typing=hasTextHistory(focused);
  void desktop.setEditHistory(typing?document.queryCommandEnabled('undo'):history.length>0,
    typing?document.queryCommandEnabled('redo'):future.length>0);
}
if(desktop?.setEditHistory){
  for(const event of ['focusin','focusout','input'])document.addEventListener(event,()=>queueMicrotask(syncDesktopHistory));
}
function commit(next:Project,record=true){
  const previous=project;
  if(record&&project){history.push(project);if(history.length>20)history.shift();future.length=0;}
  // A newly inserted tracker can change the appropriate default without
  // reopening the document. Leave live and custom camera selections alone.
  const kind=preferredMotion(next,core);
  if(kind!==motionKind){
    const current=selectedSource();
    motionKind=kind;
    if(!customClips.has(current)&&
      (studioSource==='recording'||studioSource==='clip')&&selectedSource()!==current){
      pendingMedia=true;releaseInput();
    }
  }
  project=next;
  updateDirty();
  if(!project.nodes.some(n=>n.id===selected))selected='';
  render();
  if(previous)guide.change(previous,next);
}
function acceptAuthoring(change:AuthoredChange){
  selected=change.select;commit(change.project);
}
function flushScriptSourceDrafts(){
  for(const [key,draft] of [...scriptSourceDrafts]){
    const matches=project.nodes.filter(node=>node.model==='script'&&node.identifier===draft.identifier);
    if(matches.length!==1)throw Error('A script with unsaved source could not be matched to this project. Reopen that project and save or revert its script edits.');
    const node=matches[0];
    let sourcePath:string;
    try{sourcePath=JSON.parse(node.properties_json).assetLocator??JSON.parse(node.properties_json).referenceLocator?.path;}catch{throw Error('The script with unsaved source no longer has a readable asset path.');}
    if(sourcePath!==draft.locator)throw Error('The script path changed while code edits were unsaved. Reopen that project before saving the code.');
    const next=saveScriptSource(core,project,node,draft.source);
    scriptSourceDrafts.delete(key);
    const nextNode=next.nodes.find(item=>item.model==='script'&&item.identifier===draft.identifier);
    if(selected===node.id&&nextNode)selected=nextNode.id;
    commit(next);
  }
}
function render(){
  element<HTMLButtonElement>('new-material-asset').disabled=!canCreateMaterial(project);
  element<HTMLButtonElement>('new-material-menu').disabled=!canCreateMaterial(project);
  const settingsDisabled=!Object.keys(project.source_documents).length&&!exportSimulator.originalFile(project);
  for(const button of document.querySelectorAll<HTMLButtonElement>('#project-settings, [data-command="project-settings"]')){
    button.disabled=settingsDisabled;
  }
  (element('import-asset') as HTMLButtonElement).disabled=!project.nodes.some(n=>n.model==='document'&&!n.pointer)||!['arproj','arprojpkg','arexport'].includes(project.source_extension??'');
  document.querySelector<HTMLButtonElement>('#asset-empty button')!.disabled=element<HTMLButtonElement>('import-asset').disabled;
  element<HTMLButtonElement>('add-layer').disabled=!canAddLayer(project);
  element<HTMLButtonElement>('insert-3d-model').disabled=!mainSourceScene(project);
  for(const b of document.querySelectorAll<HTMLButtonElement>('[data-insert]')){
    const kind=b.dataset.insert;
    b.disabled=!isSceneInsertion(kind)||!canInsertSceneObject(project,kind);
  }
  for(const b of document.querySelectorAll<HTMLButtonElement>('[data-add-cube]'))b.hidden=!project.nodes.some(n=>n.model==='revival.scene');
  element('title').textContent=workingStem||project.name;element('format').textContent=project.versions.length?`Spark ${project.versions.join(' / ')}`:project.source_format;
  const nativeExportable=['arproj','arprojpkg','arexport'].includes(project.source_extension||'');
  const viewerAction=element<HTMLButtonElement>('view-current-export');
  viewerAction.hidden=!!desktop || !/^https?:$/.test(location.protocol) || !nativeExportable;
  element('standalone-viewer').hidden=!viewerAction.hidden;
  const exportLabel=project.source_extension==='arexport'?'Export .arexport':'Export Spark';
  element('export-native').textContent=exportLabel;
  element('recover-project').textContent=exportSimulator.originalFile(project)?'Recover Original Project…':'Recover Project from .arexport…';
  element('export-native').hidden=!nativeExportable;
  element('export-effect').hidden=!['arproj','arprojpkg'].includes(project.source_extension||'');
  element('compile-effect').hidden=element('export-effect').hidden;
  const linkedFile=recoveredEffects.original(project);
  element('compile-effect').title=linkedFile?'Update supported edits using '+linkedFile.name:'Compile this project from source';
  document.querySelectorAll<HTMLButtonElement>('[data-command="export-native"]').forEach(button=>{button.hidden=!nativeExportable;button.textContent=exportLabel;});
  for(const button of document.querySelectorAll<HTMLButtonElement>('#undo, [data-command="undo"]'))button.disabled=!history.length;
  for(const button of document.querySelectorAll<HTMLButtonElement>('#redo, [data-command="redo"]'))button.disabled=!future.length;
  syncDesktopHistory();
  renderTree();renderInspector();
  document.title=studioWindowTitle();
  void updateViews(project);
  element('preview-mode').textContent=project.preview.nodes.length?'STATIC SCENE PREVIEW':project.rendering_supported?'NATIVE SCENE PREVIEW':'IMPORTED SCENE DATA';
  element('summary').textContent=`${Object.keys(project.source_documents).length} sources · ${project.edits.length} edits`;
  const box=element('diagnostics');box.replaceChildren();
  if(!project.diagnostics.length){const p=document.createElement('p');p.className='ready';p.textContent='Native primitive scene ready. Camera tracking and Spark effect playback are future stages.';box.append(p);}
  if(project.preview.nodes.length){const p=document.createElement('p');p.className='preview-note';p.textContent=`${project.preview.mesh_instances} preserved mesh instances · ${project.preview.dynamic_face_meshes} face objects · neutral face templates, saved pose, approximate materials`;box.append(p);const details=document.createElement('details');const summary=document.createElement('summary');summary.textContent='Preview assumptions';details.append(summary);for(const note of project.preview.notes){const row=document.createElement('p');row.textContent=note==='Material factors are approximated with Three.js. Spark environments, texture inputs and advanced shading remain unimplemented.'?'Materials remain approximate. Saved lighting uses preserved environment textures where available; original orientation, mip filtering and complete shading remain unverified.':note;details.append(row);}box.append(details);}
  for(const d of project.diagnostics){const row=document.createElement('div');row.className='diagnostic';const number=document.createElement('span');number.textContent=d.count.toLocaleString();const message=document.createElement('p');message.textContent=d.message;row.append(number,message);box.append(row);}
}
function movePatchPosition(nodeId:string,position:[number,number],positionOwner?:string){
  try{
    selected=nodeId;
    commit(core.edit(project,positionOwner??nodeId,JSON.stringify({position})));
    notify('Patch layout changed. Save a project copy to keep this edit.');
  }catch(error){notify(error instanceof Error?error.message:String(error),true);}
}
function renderTree(){
  const sourceNodes=new Map(project.nodes.map(n=>[n.id,n]));
  const previewNodes=new Map(project.preview.nodes.map(n=>[n.id,n]));
  const sceneNodes=includeLayoutNodes(project,previewNodes.size?project.preview.nodes.map(n=>sourceNodes.get(n.id)!):project.nodes.filter(n=>n.category==='scene'));
  element('object-count').textContent=sceneNodes.length.toLocaleString();
  const sceneIds=new Set(sceneNodes.map(n=>n.id));
  const displayedNodes=sceneNodes.filter(n=>n.model!=='scene');
  libraryControls.updateTypes(displayedNodes.map(n=>n.model));
  sceneTree.update(displayedNodes.map(n=>({id:n.id,identity:n.identifier?JSON.stringify([n.document,n.identifier]):n.id,name:n.name,model:n.model,parent:previewNodes.get(n.id)?.parent??n.parent,
    draggable:canEditSceneObject(project,n),nullObject:n.model==='sceneObject'&&!project.preview.compiled_document})),selected,sceneQuery,String(documentNumber),libraryControls.type);
  const layerList=element('layer-list');layerList.replaceChildren();
  const rootDocument=project.preview.compiled_document??mainSourceScene(project)?.owner.document??sceneNodes.find(n=>n.model==='scene')?.document??project.nodes.find(n=>!n.pointer&&n.model==='document')?.document;
  const stack=rootDocument?layerNodes(project,rootDocument):undefined;
  if(stack){
    for(const source of stack){
      if(!source.name.toLowerCase().includes(layersQuery))continue;
      const row=document.createElement('button');row.type='button';row.className='node'+(source.id===selected?' selected':'');
      row.textContent=source.name;row.dataset.layerId=source.id;row.setAttribute('aria-pressed',String(source.id===selected));
      row.onclick=()=>{
        selectNode(source.id);
        Array.from(layerList.querySelectorAll<HTMLButtonElement>('button[data-layer-id]'))
          .find(item=>item.dataset.layerId===source.id)?.focus();
      };
      if(canMoveSceneLayer(project,source)){
        row.draggable=true;
        const mime='application/x-sparkle-layer';
        const lower=(event:DragEvent)=>event.clientY>row.getBoundingClientRect().top+row.offsetHeight/2;
        row.ondragstart=event=>{if(event.dataTransfer){event.dataTransfer.setData(mime,source.id);event.dataTransfer.effectAllowed='move';}};
        row.ondragover=event=>{
          if(!event.dataTransfer?.types.includes(mime))return;
          event.preventDefault();event.dataTransfer.dropEffect='move';row.dataset.layerDrop=lower(event)?'after':'before';
        };
        row.ondragleave=()=>{delete row.dataset.layerDrop;};
        row.ondragend=()=>{for(const item of layerList.querySelectorAll<HTMLElement>('[data-layer-drop]'))delete item.dataset.layerDrop;};
        row.ondrop=event=>{
          const id=event.dataTransfer?.getData(mime);if(!id)return;
          event.preventDefault();delete row.dataset.layerDrop;
          const from=project.nodes.find(n=>n.id===id);
          if(from&&from.id!==source.id)attempt(()=>{const change=moveSceneLayer(core,project,from,source,lower(event));if(change.project!==project)acceptAuthoring(change);});
        };
      }
      layerList.append(row);
    }
  }else{
    const layers=new Map<string,SceneNode[]>();
    for(const node of displayedNodes){
      const key=JSON.parse(node.properties_json).layerIdentifier||'Unassigned';
      const rows=layers.get(key)??[];rows.push(node);layers.set(key,rows);
    }
    for(const [label,nodes] of layers){
      const members=label.toLowerCase().includes(layersQuery)?nodes:nodes.filter(n=>n.name.toLowerCase().includes(layersQuery));
      if(!members.length)continue;
      const group=document.createElement('details');group.open=true;
      const heading=document.createElement('summary');heading.textContent=label;group.append(heading);
      for(const node of members){const item=document.createElement('button');item.className='node'+(node.id===selected?' selected':'');item.textContent=node.name;item.onclick=()=>selectNode(node.id);group.append(item);}
      layerList.append(group);
    }
  }
  const assets=project.nodes.filter(n=>!sceneIds.has(n.id));
  const groups=assetGroups(assets,project);
  const publicGroups=groups.map(([name])=>name).filter(name=>name!=='Source records');
  if(filter!=='all'&&filter!=='records'&&!publicGroups.includes(filter))filter='all';
  const controls=element('assets-filters').querySelector<HTMLElement>('.filters')!;
  const signature=JSON.stringify(publicGroups);
  if(controls.dataset.groups!==signature){
    controls.dataset.groups=signature;
    controls.replaceChildren(...['all',...publicGroups].map(name=>{
      const item=document.createElement('button');item.type='button';item.dataset.filter=name;
      item.textContent=name==='all'?'All Assets':name;
      item.setAttribute('aria-label',item.textContent);
      item.onclick=()=>{filter=name;updateFilters();element<HTMLDetailsElement>('assets-filters').open=false;renderTree();};
      return item;
    }));
  }
  updateFilters();
  const materialByNode=new Map(Object.values(project.preview.materials).map(material=>[material.source_node_id,material]));
  const authoredCount=groups.reduce((sum,[group,rows])=>sum+(group==='Source records'?0:rows.length),0);
  const empty=!authoredCount&&!query&&filter==='all';
  element('asset-empty').hidden=!empty;
  const filteredIds=filter==='all'?undefined:new Set(groups.find(([group])=>group===(filter==='records'?'Source records':filter))?.[1].map(n=>n.id));
  const assetRows=assets.filter(n=>(!filteredIds||filteredIds.has(n.id))&&`${n.name} ${n.model} ${n.model==='shader_interface_model'?JSON.parse(n.properties_json).functionName:''}`.toLowerCase().includes(query));
  element('asset-count').textContent=String(authoredCount);
  const tree=element('asset-tree');
  const previous=tree.dataset.source===project.source_sha256?new Map(Array.from(tree.querySelectorAll<HTMLDetailsElement>('details'),d=>[d.dataset.group,d.open])):new Map();
  tree.dataset.source=project.source_sha256;tree.replaceChildren();
  const matching=new Set(assetRows.map(n=>n.id));
  tree.hidden=empty;
  for(const [name,all] of groups){
    const rows=all.filter(n=>matching.has(n.id));if(!rows.length)continue;
    const group=document.createElement('details');group.dataset.group=name;
    group.open=(!!revealAsset&&rows.some(n=>n.id===revealAsset))||query!==''||filter==='records'||(previous.get(name)??name!=='Source records');
    const heading=document.createElement('summary');heading.textContent=name;group.append(heading);
    const fill=()=>{
      if(group.childElementCount>1)return;
      const fragment=document.createDocumentFragment();
      const shaderChildren=new Map<string,HTMLDetailsElement>();
      for(const node of rows){
        const button=document.createElement('button');button.className='node'+(node.id===selected?' selected':'');button.dataset.nodeId=node.id;
        const icon=document.createElement('span');icon.className='node-icon';icon.textContent=node.category==='material'?'●':node.category==='texture'?'▧':'◇';
        const label=document.createElement('span');label.textContent=node.name;button.title=node.name+' · '+node.model;button.append(icon,label);button.onclick=()=>selectNode(node.id);
        const material=materialByNode.get(node.id);
        if(material){
          icon.style.color=materialColorHex(material);icon.classList.add('material-swatch');
          button.draggable=true;
          button.ondragstart=e=>{if(e.dataTransfer){e.dataTransfer.setData('application/x-spark-material',node.id);e.dataTransfer.effectAllowed='link';}};
        }else if(blockLocation(node)){
          button.draggable=true;button.title=node.name+' · Drag to Scene or double-click to add';
          button.ondragstart=e=>{if(e.dataTransfer){e.dataTransfer.setData('application/x-spark-block',node.id);e.dataTransfer.effectAllowed='copy';}};
          button.ondblclick=()=>attempt(()=>acceptAuthoring(placeBlock(core,project,node)));
        }else if(node.model==='master3_d_object_model'){
          button.draggable=true;button.ondragstart=e=>{if(e.dataTransfer){e.dataTransfer.setData('application/x-spark-model',node.id);e.dataTransfer.effectAllowed='copy';}};
        }else if(node.model==='patch_data_base_model'||node.model==='texture'){
          button.draggable=true;
          button.ondragstart=e=>{if(e.dataTransfer){e.dataTransfer.setData('application/x-spark-asset',node.id);e.dataTransfer.effectAllowed='copy';}};
        }
        if(node.model==='shader_code_asset_model'&&rows.some(n=>n.model==='shader_interface_model'&&n.parent===node.id)){
          const shell=document.createElement('details');shell.className='asset-shader-branches';shell.open=true;
          const summary=document.createElement('summary');summary.append(button);shell.append(summary);
          shaderChildren.set(node.id,shell);fragment.append(shell);
        }else if(node.model==='shader_interface_model'){
          label.textContent=String(JSON.parse(node.properties_json).functionName||node.name).split('::').pop()!;
          (shaderChildren.get(node.parent!)||fragment).append(button);
        }else fragment.append(button);
      }
      group.append(fragment);
    };
    group.ontoggle=()=>{if(group.open)fill();};if(group.open)fill();tree.append(group);
  }
  element('list-note').textContent=empty?'No imported assets':`${assetRows.length} matching asset records`;
  renderPatchGraph(project,element<HTMLSelectElement>('patch-graph-document'),document.querySelector<SVGSVGElement>('#patch-canvas')!,
    element('patch-count'),element('patch-note'),selected,selectNode,movePatchPosition,(group,wire)=>attempt(()=>{
      if(group.connections){const next=wirePatches(core,project,group.connections,wire);if(next!==project)commit(next);return;}
      if(group.modernOwner){const variadic=connectVariadicMathInput(core,project,group.document,group.modernOwner,wire);if(variadic){
        const target=project.nodes.find(node=>node.document===group.document&&node.identifier===wire.toPatch);if(target)selected=target.id;
        commit(variadic);return;
      }}
      if(group.modernOwner&&wire.fromPort.startsWith('script_patch_read_variable_model:')){
        const sourceNode=project.nodes.find(node=>node.document===group.document&&node.identifier===wire.fromPatch);
        const typedOutput=sourceNode&&modernPatchPorts(project,sourceNode).find(port=>!port.input&&port.id===wire.fromPort);
        if(typedOutput?.enabled){commit(connectScriptVariablePort(core,project,group.document,group.modernOwner,wire));return;}
        try{acceptAuthoring(core.authorAsset(project,{action:'connect_modern',document:group.document,graph:group.modernOwner,from_patch:wire.fromPatch,from_port:wire.fromPort,to_patch:wire.toPatch,to_port:wire.toPort}));return;}
        catch(error){if(!(error instanceof Error)||!error.message.includes("Spark's shipped schemas do not define this output port"))throw error;}
        commit(connectScriptVariablePort(core,project,group.document,group.modernOwner,wire));return;
      }
      if(group.modernOwner)acceptAuthoring(core.authorAsset(project,{action:'connect_modern',document:group.document,graph:group.modernOwner,from_patch:wire.fromPatch,from_port:wire.fromPort,to_patch:wire.toPatch,to_port:wire.toPort}));
    }),(group,toPatch,toPort)=>attempt(()=>{
      if(group.connections){commit(disconnectLegacyWire(core,project,group.connections,toPatch,toPort));return;}
      if(group.modernOwner){
        const next=disconnectDynamicWire(core,project,group.document,group.modernOwner,toPatch,toPort);
        if(next){commit(next);return;}
        acceptAuthoring(core.authorAsset(project,{action:'disconnect_modern',document:group.document,graph:group.modernOwner,to_patch:toPatch,to_port:toPort}));
      }
    }),(group,patch)=>attempt(()=>{
      if(group.modernOwner){const target=project.nodes.find(node=>node.document===group.document&&node.identifier===patch);if(target)selected=target.id;
        commit(addVariadicMathInput(core,project,group.document,group.modernOwner,patch));}
    }),core);
}
function renderModernPatchValues(node:SceneNode){
  if(node.category!=='patch'||!node.identifier||(node.model!=='patch_group_model'&&!node.model.endsWith('_patch_model')))return;
  const prefix=node.document+'#/visual_programming@',key=element<HTMLSelectElement>('patch-graph-document').value;
  if(!key.startsWith(prefix))return;
  const graph=key.slice(prefix.length),ports=modernPatchPorts(project,node,core),values=modernPatchValues(project,node),host=element('transform');
  const wires=currentPatchProgram(project,node.document)?.connections;
  const driven=new Set((Array.isArray(wires)?wires:[]).filter(w=>w?.toPatch===node.identifier).map(w=>String(w.toPort)));
  const saveValue=(portId:string,type:string,next:unknown)=>attempt(()=>{
    if(node.model==='patch_group_model'||node.model==='block_input_patch_model'||node.model==='shader_code_patch_model'){
      commit(setPatchGroupValue(core,project,node.document,graph,node.identifier!,portId,{t:type,v:next}));return;
    }
    if(portId==='101'&&type==='vec3'){
      const edited=editTransformPort(core,project,node,next);
      if(edited){commit(edited);return;}
    }
    const variadic=setVariadicMathValue(core,project,node.document,graph,node.identifier!,portId,{t:type,v:next});
    if(variadic){commit(variadic);return;}
    acceptAuthoring(core.authorAsset(project,{action:'set_modern_value',document:node.document,graph,patch:node.identifier!,port:portId,value:{t:type,v:next}}));
  });
  // Variadic number patches omit untouched constants. Expose those sockets
  // without materializing a guessed default in the saved Spark graph.
  const properties=JSON.parse(node.properties_json);
  const constants=new Set<string>();
  if(isVariadicMathTemplate(properties.templateId)&&(properties.variantInfo===0||properties.variantInfo==='float')){
    const saved=new Set(values.map(item=>item.port));
    for(const port of ports){
      if(!port.input||!port.enabled||!/^\d+$/.test(port.id)||saved.has(port.id))continue;
      constants.add(port.id);
      values.push({port:port.id,value:{t:'double',v:undefined}});
    }
    values.sort((a,b)=>Number(a.port)-Number(b.port));
  }
  for(const item of values){
    const portId=String(item.port),port=ports.find(record=>record.id===portId&&record.input);if(!port)continue;
    const value=item.value,type=value.t,payload=value.v;
    const section=document.createElement('div');section.className='transform-group';
    const title=document.createElement('label');title.className='field-label';title.textContent=port.label;section.append(title);
    if(type==='bool'){
      const control=document.createElement('input');control.type='checkbox';control.checked=payload===true;
      control.setAttribute('aria-label',port.label);control.onchange=()=>saveValue(portId,type,control.checked);section.append(control);
    }else if(type==='int'||type==='double'){
      const control=document.createElement('input');control.type='number';control.step=type==='int'?'1':'any';control.value=String(payload??'');
      if(item.min!==undefined)control.min=String(item.min);
      if(item.max!==undefined)control.max=String(item.max);
      if(constants.has(portId))control.placeholder=driven.has(portId)?'Connected':'Set number';
      control.setAttribute('aria-label',constants.has(portId)?port.label+' constant':port.label);
      control.onchange=()=>{if(control.value!==''&&control.validity.valid&&(type!=='int'||Number.isInteger(control.valueAsNumber)))saveValue(portId,type,control.valueAsNumber);};section.append(control);
    }else if(type==='string'){
      const control=document.createElement('input');control.type='text';control.value=typeof payload==='string'?payload:'';
      control.setAttribute('aria-label',port.label);control.onchange=()=>saveValue(portId,type,control.value);section.append(control);
    }else if(/^vec[234]$/.test(type)&&Array.isArray(payload)&&payload.length===Number(type.slice(3))&&payload.every(v=>typeof v==='number')){
      if(port.kind==='color'&&type==='vec4'&&payload.slice(0,3).every(v=>v>=0&&v<=1)){
        const swatch=document.createElement('input');swatch.type='color';
        swatch.setAttribute('aria-label',/\bcolor$/i.test(port.label)?port.label:port.label+' color');
        swatch.value='#'+payload.slice(0,3).map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
        swatch.onchange=()=>saveValue(portId,type,[1,3,5].map(i=>parseInt(swatch.value.slice(i,i+2),16)/255).concat(payload[3]));
        section.append(swatch);
      }
      const axes=['X','Y','Z','W'].slice(0,payload.length),row=document.createElement('div');row.className='vector';
      payload.forEach((component,index)=>{
        const label=document.createElement('label');label.textContent=axes[index];const control=document.createElement('input');
        control.type='number';control.step='any';control.value=String(component);control.setAttribute('aria-label',port.label+' '+axes[index]);
        control.onchange=()=>{if(control.value!==''&&control.validity.valid){const next=[...payload];next[index]=control.valueAsNumber;saveValue(portId,type,next);}};
        label.append(control);row.append(label);
      });
      section.append(row);
    }else continue;
    if(driven.has(portId)){
      for(const input of section.querySelectorAll('input'))input.disabled=true;
      title.textContent=port.label+' · Connected';
      section.title='Disconnect this input to edit its saved default.';
    }
    host.append(section);
  }
}
function chooseMaterialImage(material:SceneNode,target:SceneNode,field:string,enabled:string){
  const snapshot=project,picker=document.createElement('input');
  picker.type='file';picker.accept='.png,.jpg,.jpeg,image/png,image/jpeg';
  picker.onchange=async()=>{
    const file=picker.files?.[0];if(!file)return;
    try{acceptCapturedAsset(snapshot,await importMaterialImage(core,snapshot,material,target,field,enabled,file));}
    catch(error){notify(error instanceof Error?error.message:String(error),true);}
  };
  picker.click();
}
function renderInspector(){
  const node=selectedNode();
  for(const action of ['duplicate','delete'] as const)element<HTMLButtonElement>(action+'-object').disabled=!canEditSceneObject(project,node,action);
  element('selected-properties').hidden=!node;element('empty-properties').hidden=!!node;
  element('selected-inspector-heading').hidden=!node;
  element('category').textContent='';
  const binding=node&&inspectorTransform(project,node);
  const options=node&&binding&&!binding.layoutObject?transformOptions(project,node):undefined;
  transformInspector.update(binding,options,field=>attempt(()=>{
    if(!node)return;
    const opened=openTransformPatch(core,project,node,field);
    setPanel('patch-editor',true);
    if(opened.project!==project)acceptAuthoring(opened);
    const selector=element<HTMLSelectElement>('patch-graph-document');
    selector.value=opened.key;
    selectNode(opened.select);
    requestAnimationFrame(()=>{
      const card=document.querySelector<SVGGElement>('#patch-canvas .patch-node.selected');
      if(!card)return;
      card.scrollIntoView({block:'nearest',inline:'center'});
      card.focus({preventScroll:true});
    });
  }));
  if(!node)return;
  const visible=element<HTMLInputElement>('object-visible');
  const properties=JSON.parse(node.properties_json);
  const editSelected=(fields:Record<string,unknown>)=>attempt(()=>commit(core.edit(project,node.id,JSON.stringify(fields))));
  renderSceneLight(element('light-controls'),project,node,properties,editSelected);
  renderSceneLayer(element('light-layer'),project,node,properties,editSelected,()=>attempt(()=>acceptAuthoring(createAndAssignSceneLayer(core,project,node))));
  const compiledObject=node.identifier&&project.compiled_scenes?.[node.document]?.objects.find(object=>object.pointer===node.pointer);
  const layer=node.model==='layer';
  const canSetVisibility=layer||!!compiledObject||typeof properties.hidden==='boolean'||typeof properties.visible==='boolean';
  visible.disabled=!canSetVisibility;
  visible.checked=compiledObject?!compiledObject.base.hidden:layer||typeof properties.hidden==='boolean'?!properties.hidden:properties.visible===true;
  visible.onchange=()=>attempt(()=>commit(core.edit(project,node.id,JSON.stringify(layer||compiledObject||typeof properties.hidden==='boolean'?{hidden:!visible.checked}:{visible:visible.checked}))));
  element('node-title').textContent=node.name;element('model').textContent=node.model;element('category').textContent=project.preview.nodes.some(n=>n.id===node.id)?'SCENE':node.category.toUpperCase();
  element<HTMLInputElement>('node-name').value=node.name;element<HTMLTextAreaElement>('properties').value=node.properties_json;
  element('location').textContent=`${node.document}${node.pointer||' /'}\n${node.identifier||'No source identifier'}`;
  const transforms=element('transform');transforms.replaceChildren();
  if(node.model==='emitter'&&supportsAuthoredTinsel(project)){
    const properties=JSON.parse(node.properties_json);
    const vectorGroups=new Map<string,HTMLElement>();
    for(const control of particleNumberControls){
      const group=document.createElement('div');group.className='transform-group';
      const label=document.createElement('label');label.className='field-label';label.textContent=control.axis?.toUpperCase()??control.label;
      const input=document.createElement('input');input.type='number';if(control.min!==undefined)input.min=String(control.min);input.step=control.step;
      input.value=String(properties[control.source]??'');input.setAttribute('aria-label',control.label);
      input.onchange=()=>attempt(()=>{
        const value=Number(input.value);
        if(!input.value.trim())throw new Error('Enter a particle value.');
        particleControlValue(control,value);
        commit(core.edit(project,node.id,JSON.stringify({[control.source]:value})));
      });
      label.append(input);
      if(control.group){
        let row=vectorGroups.get(control.group);
        if(!row){
          const title=document.createElement('label');title.className='field-label';title.textContent=control.group;
          row=document.createElement('div');row.className='vector';group.append(title,row);transforms.append(group);vectorGroups.set(control.group,row);
        }
        row.append(label);
      }else{group.append(label);transforms.append(group);}
    }
  }
  renderModernPatchValues(node);
  renderLegacyPatchControls(transforms,core,project,node,commit,error=>notify(String(error),true));
  renderScriptSourceEditor(transforms,core,project,node,scriptSourceDrafts,
    source=>saveScriptSource(core,project,node,source),next=>{
      const updated=next.nodes.find(item=>item.model==='script'&&item.identifier===node.identifier);
      if(updated)selected=updated.id;commit(next);notify('Script source updated locally. Save a copy to keep this change.');
    },updateDirty);
  const material=Object.values(project.preview.materials).find(item=>item.source_node_id===node.id);
  const slots=material?[]:materialSlots(project,node);
  const edit=(target:SceneNode,fields:Record<string,unknown>)=>attempt(()=>commit(core.edit(project,target.id,JSON.stringify(fields))));
  renderMaterialSlots(element('material-slots'),project,node,slots,edit,openMaterial);
  renderMaterialSettings(element('material-controls'),project,node,material,!!project.compiled_scenes?.[node.document],edit,selectNode,chooseMaterialImage);
  element('scene-visibility').hidden=!!material;
  element('scene-transforms').hidden=!binding&&!transforms.childElementCount;
  renderFaceProperties(element('face-properties'),project,node,
    data=>attempt(()=>commit(core.edit(project,node.id,JSON.stringify(data)))),
    slot=>attempt(()=>acceptAuthoring(setTrackedFace(core,project,node,slot))));
  renderSparkInspector(element('spark-inspector'),project,node,{
    hasMaterialSlots:!!slots.length,hasMaterialSettings:!!material,
    pickFont:face=>{
      const before=project,request=++fontSelectionRequest;
      void stockFontBytes(face).then(bytes=>{
        if(project!==before||fontSelectionRequest!==request)return;
        attempt(()=>{const next=setStockTextFont(core,before,node,face,bytes);if(next!==before)commit(next);});
      }).catch(error=>{if(project===before&&fontSelectionRequest===request){renderInspector();notify(String(error),true);}});
    },
    edit:values=>attempt(()=>commit(Array.isArray(values.tags)?editSceneTags(core,project,node,values.tags):
      ['2_d_text_model','text_extrusion_model'].includes(node.model)&&typeof values.text==='string'?editNativeText(core,project,node,values):core.edit(project,node.id,JSON.stringify(values)))),
    bindTexture:(graph,port,texture)=>attempt(()=>acceptAuthoring(core.authorAsset(project,{action:'bind_texture',graph,port,texture}))),
    place:()=>placeAsset(node.id),
    material:()=>attempt(()=>acceptAuthoring(createSurfaceMaterial(core,project,node))),
    extract:action=>attempt(()=>acceptAuthoring(extractCameraTexture(core,project,node,action))),selectAsset:selectNode,
    faceTexture:action=>attempt(()=>acceptAuthoring(changeTrackerTexture(core,project,node,action))),
    segmentationPipeline:kind=>attempt(()=>acceptAuthoring(createSegmentationPipeline(core,project,node,kind)))
  });
  const source=mainSourceScene(project);
  if(source?.owner.document===node.document&&blockLocation(node)){
    const host=element('spark-inspector');
    const add=(label:string,action:()=>void)=>{
      const button=document.createElement('button');button.type='button';button.textContent=label;
      button.onclick=()=>attempt(action);host.append(button);
    };
    add('Add to Scene',()=>acceptAuthoring(placeBlock(core,project,node)));
    add('Export Block…',()=>{
      const {name,bytes}=packBlock(core,project,node);
      downloadCopy(new File([bytes as BlobPart],name,{type:'application/octet-stream'}));
    });
    const ids=JSON.parse(node.properties_json).instances;
    if(Array.isArray(ids))for(const instance of project.nodes.filter(n=>n.document===source.scene.document&&ids.includes(n.identifier)))
      add('Select '+instance.name,()=>selectNode(instance.id));
  }
  if(source?.owner.document===node.document)renderSequenceInspector(element('spark-inspector'),core,project,node,change=>attempt(()=>acceptAuthoring(change())));
  if(source?.scene.document===node.document){
    if(node.model==='device')renderDeviceInspector(element('spark-inspector'));
    renderBlockInputs(element('spark-inspector'),core,project,node,change=>attempt(()=>acceptAuthoring(change())));
  }
  const authoredScene=source&&node.document===source.scene.document&&
    (node.pointer===source.scene.pointer||node.pointer.startsWith(source.scene.pointer+'/'));
  const producerModels=['device','camera','microphone_model','plane','sceneObject','facetracker','facehigh','text_extrusion_model','vector_object_model','composition_model','rectangle_model','two_d_stack_model','2_d_text_model','ambient_light_source_model','directional_light_source_model','environment_light_source_model','point_light_source_model','spot_light_source_model','audiosource','emitter','moving_target_tracker_model','block_scene_model'];
  if(authoredScene&&node.identifier&&producerModels.includes(node.model)){
    const host=element('spark-inspector');
    const graph=element<HTMLSelectElement>('patch-graph-document'),marker='#/visual_programming@';
    if(!graph.value.includes(marker))return;
    const group=document.createElement('details');group.open=true;
    const title=document.createElement('summary');title.textContent='Interactions';
    const row=document.createElement('div');row.className='prop-line';
    const label=document.createElement('span');label.textContent='Producer Patch';
    const create=document.createElement('button');create.type='button';create.textContent='Create';create.setAttribute('aria-label','Create Producer Patch');
    create.onclick=()=>attempt(()=>{
      const key=graph.value,at=key.lastIndexOf(marker);if(at<0)throw Error('Select an editable patch graph.');
      setPanel('patch-editor',true);const surface=document.querySelector<SVGSVGElement>('#patch-canvas')!,box=surface.viewBox.baseVal;
      const next=createProducerPatch(core,project,node,key.slice(0,at),key.slice(at+marker.length),[Math.round(box.x+64),Math.round(box.y+64)]);
      if(next.project===project)selectNode(next.select);else acceptAuthoring(next);
      if(node.model==='facetracker')requestAnimationFrame(()=>element('patch-zoom-fit').click());
    });
    row.append(label,create);group.append(title,row);host.hidden=false;host.append(group);
  }
}
function placeAsset(id:string,position?:[number,number]){
  const canvas=document.querySelector<SVGSVGElement>('#patch-canvas')!;
  const box=canvas.viewBox.baseVal;
  const fallback:[number,number]=[Math.round(box.x+48+element('patch-canvas-wrap').scrollLeft),Math.round(box.y+48+element('patch-canvas-wrap').scrollTop)];
  attempt(()=>{
    const next=placeStudioAsset(core,project,id,element<HTMLSelectElement>('patch-graph-document').value,position??fallback);
    setPanel('patch-editor',true);acceptAuthoring(next);
  });
}
const assetFile=element<HTMLInputElement>('asset-file');
for(const id of ['new-material-asset','new-material-menu'])element(id).onclick=()=>attempt(()=>{
  element<HTMLDetailsElement>('add-asset-menu').open=false;
  const change=createMaterial(core,project);acceptAuthoring(change);openMaterial(change.select);
});
element('import-asset').onclick=()=>{element<HTMLDetailsElement>('add-asset-menu').open=false;assetFile.click();};
assetFile.onchange=async()=>{
  const original=project,files=Array.from(assetFile.files??[]);assetFile.value='';
  if(!files.length)return;
  try{
    notify('Importing assets…');let next=original,select='';
    for(const file of files){
      const change=await importCapturedFile(core,next,file);
      next=change.project;select=change.select;
    }
    if(project!==original)throw Error('The project changed during import. Choose the files again.');
    filter='all';query='';element<HTMLInputElement>('search').value='';updateFilters();
    selected=select;revealAsset=select;
    try{
      if(next.source_sha256!==original.source_sha256||next.edits.length!==original.edits.length||Object.keys(next.package?.added_files??{}).length!==Object.keys(original.package?.added_files??{}).length)commit(next);else render();
    }finally{revealAsset='';}
    const folder=Array.from(element('asset-tree').querySelectorAll<HTMLButtonElement>('button[data-node-id]')).find(row=>row.dataset.nodeId===select)?.closest('details');if(folder)folder.open=true;
    notify(files.length===1?files[0].name+' is available in Assets.':files.length+' files are available in Assets.');
  }catch(error){notify(error instanceof Error?error.message:String(error),true);}
};
const dropArea=element('patch-canvas-wrap');
const blockDrop=element('tree');
blockDrop.addEventListener('dragover',e=>{
  if(e.dataTransfer?.types.includes('application/x-spark-block')){e.preventDefault();e.dataTransfer.dropEffect='copy';}
});
blockDrop.addEventListener('drop',e=>{
  const id=e.dataTransfer?.getData('application/x-spark-block');
  if(!id)return;
  e.preventDefault();
  const target=(e.target as Element).closest<HTMLElement>('[data-node-id]')?.dataset.nodeId;
  const asset=project.nodes.find(n=>n.id===id);
  if(asset)attempt(()=>acceptAuthoring(placeBlock(core,project,asset,target)));
});
dropArea.ondragover=e=>{if(e.dataTransfer?.types.includes('application/x-spark-asset')){e.preventDefault();e.dataTransfer.dropEffect='copy';}};
dropArea.ondrop=e=>{
  const id=e.dataTransfer?.getData('application/x-spark-asset');if(!id)return;e.preventDefault();
  const asset=project.nodes.find(n=>n.id===id);if(!asset)return;
  const port=e.target instanceof Element?e.target.closest<SVGGElement>('g.patch-port')?.dataset.port:undefined;
  const input=port&&project.patch_playback?.port_inputs.find(p=>p.port===port);
  if(asset.model==='texture'&&input&&asset.identifier){
    attempt(()=>acceptAuthoring(core.authorAsset(project,{action:'bind_texture',graph:input.graph,port:input.port,texture:asset.identifier!})));return;
  }
  const canvas=document.querySelector<SVGSVGElement>('#patch-canvas')!,matrix=canvas.getScreenCTM();
  if(!matrix){placeAsset(id);return;}
  const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
  placeAsset(id,[Math.round(point.x),Math.round(point.y)]);
};
function attempt(action:()=>void){try{action();notify('Project updated locally. Save a copy to keep your changes.');}catch(error){notify(error instanceof Error?error.message:String(error),true);}}
installProjectProperties(()=>project,()=>core,commit,()=>documentNumber,p=>exportSimulator.originalFile(p));
function activateImported(next:Project,stem=next.name){
  filter='all';query='';sceneQuery='';layersQuery='';
  libraryControls.reset();
  updateFilters();beginDocument(next,stem);
}
function missingReferences(next:Project){
  return next.diagnostics.filter(row=>row.code==='unresolved_assets'||row.code==='unresolved_sections').reduce((count,row)=>count+row.count,0);
}
export function studioWindowTitle():string { return (workingStem||project.name)+(dirty?' *':'')+' — '+productName; }

function noteRecent(next:Project, file:File, parentPath?:string):void {
  // Opening artwork remains independent of storage quota and private-mode settings.
  const id=parentPath ? JSON.stringify([next.source_sha256,parentPath,next.name]) : next.source_sha256;
  void rememberProject(id,next.name,file,parentPath).catch(()=>{});
}

function recoverExport(file?:File){
  const current=documentNumber;
  recoverProject(async(source,parent)=>{
    if(current!==documentNumber)throw Error('The open project changed. Choose Recover Project again.');
    return openStudioFile(source,undefined,parent.name,parent);
  },message=>notify(message,true),file);
}

export async function openStudioFile(file:File, name?:string, parentPath?:string, original?:File):Promise<boolean> {
  if(isLargeBrowserExport(file)){
    recoverExport(file);return false;
  }
  await initializeStudio();
  const initial=project;
  const bytes=await readBrowserFile(file);
  if(!/\.zip$/i.test(file.name)){
    const opened=await openBytes(bytes,name,file.name,file,parentPath,original);
    const template=templateIdForFile(file);
    if(opened&&template)guide.start(template,project);
    return opened;
  }
  const {readProjectZip,singleZippedProject}=await import('./project-zip');
  const files=readProjectZip(bytes,file.lastModified);
  const packed=await singleZippedProject(files,file.lastModified);
  if(initial!==project)throw Error('The open project changed. Choose the ZIP again.');
  if(!packed)return openProjectFolder(files);
  return openBytes(await readBrowserFile(packed),name,packed.name,packed,parentPath);
}

async function openBytes(bytes:Uint8Array,name?:string,sourceFilename?:string,sourceFile?:File,parentPath?:string,original?:File){
  notify('Importing with Rust…');await new Promise(requestAnimationFrame);
  try{
    const next=core.import(bytes,sourceFilename);
    if(name)next.name=name;
    // Spark can store the generic document name "Effect" even when the artist
    // saved a named project. Use the selected filename in the window and Recents.
    if(sourceFilename && /\.(?:arproj(?:pkg)?|arexport|arfx)$/i.test(sourceFilename)){
      const genericTitle=!next.name?.trim()||/^(effect|untitled)$/i.test(next.name.trim());
      const playbackExport=!name&&next.source_format==='Spark playback-only export'&&/\.arexport$/i.test(sourceFilename);
      if(genericTitle||playbackExport)next.name=sourceFilename.replace(/\.[^.]+$/,'')||next.name;
    }
    if(!mayReplaceDocument())return false;
    const exportFile=sourceFile??(sourceFilename&&/\.arexport$/i.test(sourceFilename)
      ?new File([bytes as BlobPart],sourceFilename):undefined);
    exportSimulator.setInput(next,exportFile);
    if(original)recoveredEffects.recovered(next,original);
    const openStem=sourceFilename?.replace(/\.(?:arproj(?:pkg)?|arexport|arfx|sparkrevival\.json)$/i,'');
    activateImported(next,name||(openStem!==sourceFilename?openStem:undefined)||next.name);
    if(sourceFile)noteRecent(next,sourceFile,parentPath);
    if(next.source_format==='Spark playback-only export'){
      notify('Opened compiled playback. Use File → Export .arexport to save supported changes, or Project → Open current effect in Viewer to play or share.');
      return true;
    }
    const unresolved=missingReferences(next);
    if(!unresolved&&original&&recoveredEffects.original(next)){
      notify('Recovered '+sourceFilename+'. Export Effect can reuse the original playback files for supported edits in this tab.');
      return true;
    }
    const isPackedExport=/\.arexport$/i.test(sourceFilename??'');
    notify(unresolved
      ?isPackedExport
        ?`Imported ${next.nodes.length.toLocaleString()} objects. ${unresolved} asset or section references could not be verified from this export. See diagnostics below.`
        :`Imported ${next.nodes.length.toLocaleString()} objects. Attach the project folder to locate ${unresolved} missing references.`
      :`Imported ${next.nodes.length.toLocaleString()} objects. No missing asset or section references were reported.`);
    return true;
  }catch(error){notify(error instanceof Error?error.message:String(error),true);throw error;}
}
export async function openProjectFolder(files:File[]):Promise<boolean>{
  const initial=project;
  const choices=projectRoots(files);
  const dialog=element<HTMLDialogElement>('project-choice');
  // Welcome keeps the editor inert until a project is selected. Mount the
  // native chooser outside that subtree so mouse, keyboard and AT can use it.
  if(choices.length>1&&dialog.parentElement!==document.body)document.body.append(dialog);
  const root=await chooseProjectRoot(choices,dialog);
  if(!root)return false;
  notify('Reading '+root.name+' and its project files…');await new Promise(requestAnimationFrame);
  const bytes=await readBrowserFile(root),original=core.import(bytes,root.name);
  const bundle=await buildProjectFolder(files,root,bytes,original);
  const next=bundle.attached?core.import(bundle.bytes,bundle.filename):original;
  if(project!==initial)throw Error('The open project changed. Choose the folder again to open this project.');
  if(!mayReplaceDocument())return false;
  next.name=root.name.replace(/\.arproj$/i,'')||root.name;
  exportSimulator.setInput(next);
  activateImported(next);
  const parentPath=root.webkitRelativePath.replaceAll('\\','/').split('/').slice(0,-1).join('/');
  noteRecent(next,bundle.attached ? new File([bundle.bytes.slice().buffer],bundle.filename) : root,parentPath);
  const unresolved=missingReferences(next);
  const message=unresolved||bundle.missing.size?'Some references are missing. '+[...bundle.missing].slice(0,3).join(', '):'All referenced files were found.';
  notify(`Opened ${next.name} with ${bundle.attached} companion files. ${message}`);
  return true;
}

async function attachCurrentFolder(files:File[]){
  if(!attachmentOrigin)return openProjectFolder(files);
  const before=project,origin=attachmentOrigin,doc=documentNumber,selection=selectedNode();
  const result=await attachProjectFiles(core,before,origin,files,element<HTMLDialogElement>('project-choice'),workingStem||before.name);
  if(!result)return;
  if(project!==before||doc!==documentNumber)throw Error('The open project changed. Choose the folder again.');
  if(!result.attached||!result.bytes){notify('No additional project files were found in that folder.');return;}
  const next=result.project;
  if(selection?.identifier){
    const matches=next.nodes.filter(n=>n.identifier===selection.identifier);
    selected=(matches.find(n=>n.document===selection.document)??(matches.length===1?matches[0]:undefined))?.id??'';
  }
  exportSimulator.setInput(next);
  commit(next);
  const filename=result.root.name.replace(/\.arproj$/i,'.arprojpkg');
  const folder=result.root.webkitRelativePath.replaceAll('\\','/').split('/').slice(0,-1).join('/');
  noteRecent(next,new File([result.bytes.slice().buffer],filename),folder);
  const remaining=missingReferences(next)||result.missing.size;
  const filesLabel=result.attached===1?'project file':'project files';
  const remainingLabel=remaining===1?'reference is':'references are';
  notify(`Attached ${result.attached} ${filesLabel}.`+(remaining?` ${remaining} ${remainingLabel} still missing.`:' All referenced files were found.'));
}
function updateFilters(){
  for(const button of document.querySelectorAll<HTMLButtonElement>('[data-filter]')){
    const active=button.dataset.filter===filter;
    button.classList.toggle('active',active);
    button.setAttribute('aria-pressed',String(active));
  }
  element('assets-filters').classList.toggle('has-filter',filter!=='all');
}
async function save(mode:'save'|'save-as'|'workspace'='save'){
  if(!project||saving)return;
  saving=true;
  try{
    flushScriptSourceDrafts();
    const snapshot=project;
    const sourceNumber=documentNumber;
    const useNative=mode!=='workspace'&&['arproj','arprojpkg','arexport'].includes(snapshot.source_extension??'');
    // The writer can promote an .arproj to .arprojpkg when an edit adds companion files.
    const native=useNative?core.exportNative(snapshot):undefined;
    const extension=native?.extension??workspaceExtension;
    let stem=suggestedStem(workingStem||snapshot.name);
    if(mode==='save-as'&&!desktop){
      const chosen=await chooseSaveName(stem,extension);
      if(!chosen)return;
      stem=chosen;
    }
    if(sourceNumber!==documentNumber)return;
    let outputName:string;
    if(desktop){
      const result=native
        ?await desktop.exportNative(stem,native.extension,native.bytes,native.sha256)
        :await desktop.saveCopy(stem,JSON.stringify(snapshot,null,2));
      if(!result)return;
      outputName=result.name;
    }else{
      const file=native?sparkExportFile(stem,native):new File([JSON.stringify(snapshot,null,2)],stem+'.'+extension,{type:'application/json'});
      downloadCopy(file);
      outputName=file.name;
    }
    if(sourceNumber!==documentNumber){void desktop?.setDirty(dirty);return;}
    if(native)recoveredEffects.saved(snapshot,native);
    if(mode!=='workspace'){
      workingStem=filenameStem(outputName,extension);
      element('title').textContent=workingStem;
      document.title=studioWindowTitle();
      markClean(snapshot);
    }else void desktop?.setDirty(dirty);
    notify(desktop?`Saved ${outputName}`:`Download started for ${outputName}`);
  }catch(error){notify(error instanceof Error?error.message:String(error),true);}
  finally{saving=false;}
}
element('view-current-export').onclick=()=>void viewCurrentEffect();
async function viewCurrentEffect(editableOnly=false){
  if(!project)return;
  let sentEditable=editableOnly;
  try{
    flushScriptSourceDrafts();
    const snapshot=project;
    await openCurrentEffect(async()=>{
      if(editableOnly||snapshot.source_extension==='arexport')return sparkExportFile(snapshot.name,core.exportNative(snapshot));
      try{
        return sparkExportFile(snapshot.name,(await recoveredEffects.build(core,snapshot)).output);
      }catch(compileError){
        // The Viewer also opens editable documents and their packaged assets.
        // Serialize this snapshot so unsaved edits and imports travel with it.
        try{
          const editable=core.exportNative(snapshot);
          const file=sparkExportFile(snapshot.name,editable);
          sentEditable=true;
          return file;
        }catch(saveError){
          throw Error(`Could not open the current project in the Viewer. Export: ${compileError instanceof Error?compileError.message:compileError} Save: ${saveError instanceof Error?saveError.message:saveError}`);
        }
      }
    });
    notify(sentEditable?'Sent the current editable project to the Viewer.':'Sent the current effect to the Viewer.');
  }catch(error){notify(error instanceof Error?error.message:String(error),true);}
}
function offerExportOptions(snapshot:Project,error:unknown){
  const problem=exportProblem(error,snapshot.versions);
  if(!problem||recoveredEffects.original(snapshot))return false;
  notify(problem.message,true);
  element('status').title=problem.detail;
  studioConsoleMessage('error',problem.detail);
  const offer=(label:string,title:string,run:()=>void)=>{
    const button=document.createElement('button');
    button.type='button';button.textContent=label;button.title=title;
    button.onclick=run;exportOptions.append(button);
  };
  offer('Use original…','Choose the matching .arexport to apply supported edits',()=>element('export-effect').click());
  if(!element('view-current-export').hidden)
    offer('Preview project','Open the editable project directly in Viewer',()=>void viewCurrentEffect(true));
  offer('Save project','Keep the editable file and assets',()=>void save());
  return true;
}
async function exportNative(reference?:File,compile=false){
  if(!project)return;
  let compiling:Project|undefined;
  try{
    flushScriptSourceDrafts();
    const snapshot=project;
    if(compile){document.dispatchEvent(new Event('sparkle-source-restarted'));notify('Compiling effect from the editable project…');await new Promise(resolve=>setTimeout(resolve,0));}
    if(compile)compiling=snapshot;
    const effect=compile||reference?await recoveredEffects.build(core,snapshot,reference):undefined;
    compiling=undefined;
    if(project!==snapshot)throw Error('The project changed during export. Try again.');
    const exported=effect?.output??core.exportNative(snapshot);
    const detail=effect?.route==='updated'?' Updated the original playback files.':effect?.route==='original'?' Preserved the original effect.':'';
    if(desktop){const result=await desktop.exportNative(workingStem||snapshot.name,exported.extension,exported.bytes,exported.sha256);if(!result){notify('Export canceled.');return;}void desktop.setDirty(dirty);notify(`Exported ${result.name}`);}
    else {const file=sparkExportFile(workingStem||snapshot.name,exported);downloadCopy(file);notify(`Download started for ${file.name}.${detail}`);}
  }catch(error){
    if(compiling&&compiling!==project)return;
    if(compiling&&offerExportOptions(compiling,error))return;
    notify(error instanceof Error?error.message:String(error),true);
  }
}
async function openProject(){
  try{if(desktop){const result=await desktop.openProject();if(result){await openBytes(result.bytes,undefined,result.name);}}else element<HTMLInputElement>('file').click();}
  catch(error){notify(error instanceof Error?error.message:String(error),true);}
}
async function openPlayer(){
  if(!project)return;
  try{flushScriptSourceDrafts();const text=JSON.stringify(project);if(desktop)await desktop.openPlayer(text);else openBrowserPlayer(text);notify('Opened a snapshot of this work in Player. Reopen Player after further edits.');}
  catch(error){notify(error instanceof Error?error.message:String(error),true);}
}
element('save').onclick=()=>void save();
element('save-as').onclick=()=>void save('save-as');
element('save-workspace').onclick=()=>void save('workspace');
element('export-native').onclick=()=>void exportNative();
element('recover-project').onclick=()=>recoverExport(exportSimulator.originalFile(project));
element('compile-effect').onclick=()=>void exportNative(undefined,true);
const originalExportInput=element<HTMLInputElement>('original-export');
let referenceProject:Project|undefined;
element('export-effect').onclick=()=>{
  referenceProject=project;
  notify('Choose the original .arexport for this project revision.');
  originalExportInput.click();
};
originalExportInput.onchange=async()=>{
  const file=originalExportInput.files?.[0];originalExportInput.value='';
  if(!file)return;
  const snapshot=referenceProject;referenceProject=undefined;
  try{
    if(!snapshot||project!==snapshot)throw Error('The open project changed. Choose the original export again.');
    await exportNative(file);
  }catch(error){notify(error instanceof Error?error.message:String(error),true);}
};
element('open').onclick=()=>void openProject();
const projectFolderInput=element<HTMLInputElement>('project-folder');
const openFolderButton=element<HTMLButtonElement>('open-folder');
if(!('webkitdirectory' in projectFolderInput))openFolderButton.hidden=true;
let attachingFolder=false;
function chooseFolder(attach:boolean){attachingFolder=attach;projectFolderInput.click();}
openFolderButton.onclick=()=>chooseFolder(false);
element('preview-folder').onclick=()=>chooseFolder(true);
element('attach-project-folder').onclick=()=>chooseFolder(true);
const projectZipInput=element<HTMLInputElement>('project-zip');
element('attach-project-zip').onclick=()=>projectZipInput.click();
projectZipInput.onchange=async()=>{
  const file=projectZipInput.files?.[0],before=project;
  projectZipInput.value='';
  if(!file)return;
  try{
    const {readProjectZip}=await import('./project-zip');
    const files=readProjectZip(await readBrowserFile(file),file.lastModified);
    if(project!==before)throw Error('The open project changed. Choose the ZIP again.');
    await attachCurrentFolder(files);
  }catch(error){notify(error instanceof Error?error.message:String(error),true);}
};
projectFolderInput.onchange=async()=>{
  const files=Array.from(projectFolderInput.files??[]),attach=attachingFolder;
  attachingFolder=false;projectFolderInput.value='';if(!files.length)return;
  try{if(attach)await attachCurrentFolder(files);else await openProjectFolder(files);}
  catch(error){notify(error instanceof Error?error.message:String(error),true);}
};
element('player').onclick=()=>void openPlayer();
function blankDocument():Project {
  const next = newSparkDocument(core);
  blankSource = next.source_sha256;
  return next;
}
element('new').onclick=()=>{if(mayReplaceDocument()){selected='';beginDocument(blankDocument(),undefined,true);notify('Ready');}};
const insertObject=(kind:SceneInsertion)=>attempt(()=>acceptAuthoring(insertSceneObject(core,project,selected,kind)));
const chooseModel=installModelPicker({project:()=>project,core:()=>core,selected:()=>selected,commit:acceptAuthoring,error:e=>notify(e instanceof Error?e.message:String(e),true)});
installScenePicker(element<HTMLButtonElement>('add'),element('add-objects'),kind=>kind==='3D Object'?chooseModel():insertObject(kind),kind=>kind==='3D Object'?!!mainSourceScene(project):canInsertSceneObject(project,kind));
for(const button of document.querySelectorAll<HTMLButtonElement>('[data-insert]'))button.onclick=()=>{
  const kind=button.dataset.insert;if(!isSceneInsertion(kind))return;
  insertObject(kind);
  element('add-objects').hidden=true;element('add').setAttribute('aria-expanded','false');
};
for(const button of document.querySelectorAll<HTMLButtonElement>('[data-add-cube]'))button.onclick=()=>attempt(()=>{
  const next=core.add(project);selected=next.nodes.filter(n=>n.model==='revival.cube').at(-1)!.id;commit(next);
  element('add-objects').hidden=true;element('add').setAttribute('aria-expanded','false');
});
function applyInspectorProperties(json:string){
  const node=selectedNode();
  if(node)commit(node.model==='layer'?editLayerProperties(core,project,node,json):core.edit(project,node.id,json));
}
element('rename').onclick=()=>attempt(()=>applyInspectorProperties(JSON.stringify({name:element<HTMLInputElement>('node-name').value})));
element('apply').onclick=()=>attempt(()=>applyInspectorProperties(element<HTMLTextAreaElement>('properties').value));
element('undo').onclick=()=>{if(history.length){future.push(project);commit(history.pop()!,false);notify('Undid the last edit.');}};
element('redo').onclick=()=>{if(future.length){history.push(project);commit(future.pop()!,false);notify('Restored the edit.');}};
for(const action of ['duplicate','delete'] as const)element(action+'-object').onclick=()=>attempt(()=>{
  const node=selectedNode();if(!canEditSceneObject(project,node,action))return;
  acceptAuthoring(editSceneObject(core,project,node,action));
  element('tree').querySelector<HTMLElement>('[aria-selected="true"]')?.focus({preventScroll:true});
});
window.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.altKey||event.shiftKey||document.querySelector('dialog[open],#scene-object-menu:not([hidden])'))return;
  const target=event.target;
  if(!(target instanceof HTMLElement)||target.isContentEditable||target.closest('input,textarea,select,#patch-editor,#assets-panel'))return;
  const duplicate=(event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='d';
  const remove=!event.ctrlKey&&!event.metaKey&&(event.key==='Delete'||(macShortcuts&&event.key==='Backspace'));
  if(!duplicate&&!remove)return;
  if(remove&&!target.closest('#tree,.scene-stage')&&target!==document.body)return;
  const command=element<HTMLButtonElement>(duplicate?'duplicate-object':'delete-object');
  if(!command.disabled){event.preventDefault();command.click();}
});
element<HTMLInputElement>('file').onchange=async event=>{
  const input=event.target as HTMLInputElement;const file=input.files?.[0];
  try{if(file)await openStudioFile(file);}catch(error){notify(String(error),true);}finally{input.value='';}
};
const searchValue=(field:HTMLInputElement)=>field.hidden?'':field.value.toLowerCase();
element<HTMLInputElement>('scene-search').oninput=event=>{sceneQuery=searchValue(event.target as HTMLInputElement);if(project)renderTree();};
element<HTMLInputElement>('layers-search').oninput=event=>{layersQuery=searchValue(event.target as HTMLInputElement);if(project)renderTree();};
element<HTMLInputElement>('search').oninput=event=>{query=searchValue(event.target as HTMLInputElement);if(project)renderTree();};
document.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach(b=>b.onclick=()=>{
  filter=b.dataset.filter!;updateFilters();
  const menu=element<HTMLDetailsElement>('assets-filters');menu.open=false;menu.querySelector('summary')!.focus();
  if(project)renderTree();
});
document.querySelectorAll<HTMLButtonElement>('[data-sample]').forEach(b=>b.onclick=async()=>{try{const key=b.dataset.sample!;const r=await fetch(publicAsset(`/samples/${key}.json`));if(!r.ok)throw new Error('Sample is missing. Run tools/build-editor.ps1.');await openBytes(new Uint8Array(await r.arrayBuffer()),key==='gaze'?'Gaze':'Tinsel Polycarbonate');}catch(error){notify(String(error),true);}});
document.querySelectorAll<HTMLButtonElement>('[data-command]').forEach(b=>b.onclick=()=>element(b.dataset.command!).click());
installCapturedMenuActions({viewport:()=>viewport, project:()=>project, core:()=>core, selected:selectedNode, select:selectNode, commit:acceptAuthoring, openFile:openStudioFile, notify});
installGuideFilter(()=>viewport);
installCapturedViewOptions(()=>viewport,()=>project);
installStudioConsole(open=>setPanel('patch-editor',open));
installStudioPreferences(()=>{
  const p=editorPreferences;viewport?.setEditorNavigation(p.pan,p.orbit,p.zoom,p.invertZoom,p.animateView,p.energySaving);
  const panel=element('patch-editor');panel.dataset.hideDistant=String(p.hideDistantPorts);panel.dataset.liveValues=String(p.realTimeValues);
  const profile=currentDevice();simulator.toggleAttribute('data-custom-device',!!profile.id);
  simulator.style.setProperty('--custom-portrait',profile.width+' / '+profile.height);simulator.style.setProperty('--custom-landscape',profile.height+' / '+profile.width);
  const menu=simulator.querySelector('.device-options-pop')!;menu.querySelector('.custom-device-label')?.remove();
  if(p.devices.length){const label=document.createElement('label');label.className='custom-device-label';label.append('Device ',deviceSelector('Preview device'));menu.prepend(label);}
  if(project&&selectedNode()?.model==='device')renderInspector();
});
function refreshPatchClock(){
  if(document.hidden||!editorPreferences.realTimeValues||element('patch-editor').hidden)return;
  const time=(device??viewport)?.patchClockSeconds;
  if(time!==undefined)for(const output of document.querySelectorAll('#patch-canvas .patch-runtime-value:not([data-motion-port])'))output.textContent=time.toFixed(2);
  const faces=document.querySelectorAll<SVGTextElement>('#patch-canvas .face-readout');
  if(faces.length&&project){
    const values=faceReadouts(project,element<HTMLSelectElement>('patch-graph-document').value,currentFacePoints);
    for(const output of faces){
      const value=values.get(output.dataset.motionPort!)??'';
      if(output.textContent!==value)output.textContent=value;
    }
  }
  const outputs=document.querySelectorAll<SVGTextElement>('#patch-canvas .body-readout');
  if(outputs.length&&project){
    const profile=currentDevice(),landscape=simulator.classList.contains('landscape');
    const graph=element<HTMLSelectElement>('patch-graph-document').value;
    const values=recordedBodyPoints&&bodyReadouts(project,graph,recordedBodyPoints,
      landscape?profile.height:profile.width,landscape?profile.width:profile.height);
    for(const output of outputs){
      const value=values?.get(output.dataset.motionPort!);
      const display=value?value.map(v=>String(Math.round(v))).join(', '):'';
      if(output.textContent!==display)output.textContent=display;
    }
  }
}
let patchClockTimer=window.setInterval(refreshPatchClock,125);
window.addEventListener('pagehide',()=>window.clearInterval(patchClockTimer));
window.addEventListener('pageshow',event=>{
  if(event.persisted)patchClockTimer=window.setInterval(refreshPatchClock,125);
});
const assetError=(e:unknown)=>notify(e instanceof Error?e.message:String(e),true);
function acceptCapturedAsset(original:Project,result:AuthoredChange){
  if(original!==project)throw Error('The project changed during import. Choose the asset again.');
  acceptAuthoring(result);openMaterial(result.select);
}
function chooseCapturedFile(accept:string,importer:(core:CompatibilityCore,project:Project,name:string,bytes:Uint8Array)=>AuthoredChange){
  const source=project,picker=document.createElement('input');picker.type='file';picker.accept=accept;
  picker.onchange=async()=>{
    const file=picker.files?.[0];
    if(!file)return;
    try{const bytes=await readBrowserFile(file);acceptCapturedAsset(source,importer(core,source,file.name,bytes));}
    catch(error){assetError(error);}
  };
  picker.click();
}
installCapturedAssetMenu({
  create:kind=>attempt(()=>acceptCapturedAsset(project,createCapturedAsset(core,project,kind))),
  importFile:async file=>{const source=project;acceptCapturedAsset(source,await importCapturedFile(core,source,file));},
  importAnimation:()=>{const source=project;openTextureAnimation(async(name,frames,rate,addPlane)=>acceptCapturedAsset(source,importTextureFrames(core,source,name,frames,rate,addPlane)));},
  importLut:()=>chooseCapturedFile('.png',importColorLut),
  scriptReference:()=>chooseCapturedFile('.arblock,.arblockpkg,.js,.ts',importAssetReference),
  onError:assetError,
});
installPatchBrowser({
  graph:()=>element<HTMLSelectElement>('patch-graph-document').value,
  insert:(template,document,graph,position)=>acceptAuthoring(insertPatch(core,project,document,graph,template,position)),
  notify
});
function setPanel(id:string,open:boolean){
  element(id).hidden=!open;
  if(open&&id==='patch-editor')focusStudioPatchTab();
  for(const button of document.querySelectorAll<HTMLButtonElement>('[data-toggle-panel]'))if(button.dataset.togglePanel===id)button.setAttribute('aria-pressed',String(open));
  const main=document.querySelector('main')!;
  main.classList.toggle('closed-inspector',!!element('inspector-panel').hidden);
  main.classList.toggle('closed-library',!!element('scene-panel').hidden&&!!element('assets-panel').hidden);
}
for(const b of document.querySelectorAll<HTMLButtonElement>('[data-toggle-panel]')){const id=b.dataset.togglePanel!;b.setAttribute('aria-pressed',String(!element(id).hidden));b.onclick=()=>id==='patch-editor'?toggleStudioPatchTab():setPanel(id,!!element(id).hidden);}
window.addEventListener('keydown',e=>{if(!e.defaultPrevented&&e.ctrlKey&&e.altKey&&!e.shiftKey&&e.code==='KeyP'){e.preventDefault();toggleStudioPatchTab();}});
desktop?.onMenu(action=>{if((action==='undo'||action==='redo')&&hasTextHistory(document.activeElement)){document.execCommand(action);syncDesktopHistory();return;}element(action)?.click();});
window.addEventListener('beforeunload',event=>{if(dirty&&!desktop){event.preventDefault();event.returnValue='';}});
window.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.altKey||!(event.ctrlKey||event.metaKey)||document.querySelector('dialog[open]'))return;
  const key=event.key.toLowerCase();
  if(desktop&&!(key==='z'&&event.shiftKey&&!macShortcuts))return;
  if(key==='s'&&!event.shiftKey){event.preventDefault();void save();return;}
  const target=event.target;
  if(hasTextHistory(target))return;
  if(key==='z'||(key==='y'&&!event.shiftKey)){
    event.preventDefault();element(key==='y'||event.shiftKey?'redo':'undo').click();
  }
});
let initializing:Promise<void>|undefined;
export function initializeStudio():Promise<void> {
  initializing ??= loadStudio().catch(error=>{initializing=undefined;throw error;});
  return initializing;
}
async function loadStudio():Promise<void> {
  const source=await fetch(publicAsset('/studio-core.wasm'));if(!source.ok)throw Error('Studio compatibility core is missing.');
  core=await CompatibilityCore.load(new Uint8Array(await source.arrayBuffer()));viewport?.setCore(core);device?.setCore(core);element('core-status').textContent='RUST / WASM · READY';
  beginDocument(blankDocument(),undefined,true);notify('Ready');
  if(new URLSearchParams(location.search).get('sample')==='gaze')document.querySelector<HTMLButtonElement>('[data-sample="gaze"]')?.click();
}
try{await initializeStudio();}catch(error){element('core-status').textContent='CORE UNAVAILABLE';notify(String(error),true);}
