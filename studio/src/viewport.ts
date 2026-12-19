import {FaceWarpPreview} from './face-warp-preview';
import {ElementFeedback} from './element-feedback';
import {sceneSkin} from './scene-skin';
import {compiledWarpVersion,loadCompiledFaceWarpMask} from './compiled-face-warp-mask';
import {PaintCamera} from './paint-camera';
import {writesWindowDepthBeforeHardware} from './window-depth-pass';
import {publicAsset} from './public-asset';
import {ScreenCanvas} from './screen-canvas';
import {ImageAntialias} from './image-antialias';
import {sourceAntialias} from './scene-antialias';
import {compiledAntialias} from './compiled-antialias';
import type {BodyTrack} from './simulation-motion';
import {bodyPositions} from './body-position';
import {compiledBodyPositions} from './compiled-body';
import {hasScreenContent,sourceLayouts} from './native-layout-tree';
import {TapInstructionOverlay} from './tap-instruction-overlay';
import {warheadShellTexture} from './warhead-shell';
import {bindMakeupDiffuseSlot,warheadMakeupMaterial} from './warhead-makeup';
import {hasEditableMakeupSink} from './authored-stock-makeup.mjs';
import {supportsAuthoring135Preview,supportsLegacyMobilePreview} from './legacy-mobile-profile';
import * as THREE from 'three';
import {measureEditorRuler,type RulerCanvas} from './editor-ruler';
import {createStudioFloor} from './studio-floor';
import {guideForModel,selectionGuide,type GuideOption} from './captured-guides';
import {sceneLayer} from './scene-layer';
import {applyFaceSurfaces,validateTrackedFace,type TrackedFaceGeometry,type FaceSurface} from './tracked-face-surface';
import {AuthoredFaceDeformation,authoredFaceTargets,compiledShapeTargets,compiledFaceTargets,supportsAuthoredTinsel} from './authored-face';
import {TinselFaceMaterials,type FaceTextureBinding} from './tinsel-face-materials';
import {TinselFaceWarp,isTinselWarpCollectionMember,type TinselWarpProducerGeometry} from './tinsel-face-warp';
import {createSparkFallbackTexture,createSparkFallbackMaterial,emptySparkSlots} from './fallback-surface';
import {loadTinselParticles} from './particle-assets';
import {loadSourceParticles} from './source-particles';
import {loadCompiledParticles} from './compiled-particles';
import {particleDefinition,particleNumberControls,type ParticleBinding} from './particle-authoring';
import {ParticleSession} from './particle-session';
import {ParticleDraw} from './particle-draw';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import type {StudioManipulator} from './studio-manipulator';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {AssetLibrary} from './assets';
import {FaceLibrary} from './faces';
import {loadFaceMotion,type FaceMotion} from './face-motion';
import {applyTrackedWorldTransform,releaseTrackedWorldTransform} from './face-scene';
import {applySourceLocalTransform} from './scene-transform';
import {contactDelta,modernGestureTransformRoutes,ModernGestureTransforms} from './modern-gesture-transforms';
import {applyRecordedCamera,recordedCameraRequest,trackedCameraRequest,projectCameraClipping,type CameraClipping} from './recorded-camera';
import {TrackedImagery} from './tracked-imagery';
import {cameraImageCrop} from './recorded-imagery';
import type {Calibration} from './studio-recording';
import {RecordedImagery} from './recorded-imagery';
import {FaceExtraction,extractionSource,identityDiffuseTransform,faceSlotUv,bindFaceSlotUv} from './face-extraction';
import {sparkPbrVertexColorEnabled} from './material-vertex-color.mjs';
import {EnvironmentRuntime} from './environment-runtime';
import {ClassicGazeRuntime} from './classic-gaze-runtime';
import {CompiledSceneRuntime} from './compiled-scene-runtime';
import {CompiledImageTextures} from './compiled-image-textures';
import {FaceRetouch,retouchSurfaces} from './face-retouch';
import {authoredFacePassMask,loadAuthoredFacePassMask} from './authored-retouch';
import {authoredFaceProcessors} from './authored-face-passes';
import {patchMaskedBaseColors} from './patch-masked-base-color';
import {authoredTrackerSlots} from './authored-tracker-slots';
import {faceTrackerOverrides} from './face-ports';
import {admitPackagedBlockSceneMeshes,isBlockAdmitEyeMesh} from './block-scene-admit';
import {getEyeColorSdfTexture} from './eyecolor-sdf-runtime';
import {previewLegacySignals,authoredSignalTexture,bindLegacyEyes,compiledEyeDrivers,bindEyeDrivers} from './legacy-signal-preview';
import {modernDiffuseProgram} from './modern-diffuse-program';
import {PatchMaterial,isStaticSurfaceProgram,bindSurfaceDiffuse,type PatchProgram} from './patch-material';
import {admitCompiledTexturePaint,admitCompiledSolidColorPaint} from './compiled-color-paint';
import {createCompiledColorPaintMaterial} from './solid-color-paint';
import {loadMissingCompiledSourceTextures,loadSourceFileNormalMaps,loadSourceFileTextures,loadSourceTextureSequences,nativeMaterialTextureBindings,nativeSpecularColorTexture,sourceAlphaSlot,sourceEmissiveSlot,sourceMultiplyAlphaSlot} from './source-file-textures';
import {mountAuthoredBlockMeshes,type MountedBlockPlane} from './authored-block-instances';
import {blockPlaneSurface} from './block-plane';
import type {TrackedBlock} from './tracked-blocks';
import {bindLegacyBaseColorAlpha} from './legacy-base-color-alpha';
import {legacyCompiledMaterialImages} from './legacy-compiled-material-images';
import {surfacePatchPlayback} from './surface-patch-playback';
import {EyelidTransforms} from './eyelid-transform-patches';
import {eyelidMaterialPatches} from './eyelid-material-patches';
import {applyFacePositions,applyEyeBindings,facePositionPatches,type EyeBinding} from './face-position-patches';
import {compiledLandmarks} from './compiled-landmarks';
import type {scriptVectorPatches} from './script-vector-patches';
import {applyAuthoredDiffuse} from './compiled-image-textures';
import {setDefaultDiffuseTexture} from './default-gaze-materials';
import {FacePaintMaterials} from './face-paint-materials';
import {NativeTransformAnimation} from './native-transform-animation';
import {PointLightRuntime} from './point-light-runtime';
import {bindSparkPointAttenuation} from './spark-point-attenuation';
import {renderCadence} from './render-cadence';
import {sourceBlendOptions} from './material-blend';
import {earlierLayerFaces,leadsImportedModels} from './face-depth-order';
import {faceNeedsDepthPass} from './face-depth-pass';
import {SourceCameraVisibility,sourceCameraRestrictions,manualWorldOrder,fitRecordedDepth,pointAtDepth,type CameraSide} from './source-camera-visibility';
import {sourceDefaultMaterials,bindDefaultLighting,bindGraphLighting} from './source-default-lighting';
import type {CompatibilityCore,PreviewMaterial,Project} from './core';

export interface RenderStatus {loading:boolean;meshes:number;triangles:number;requested:number;errors:string[];consoleLevels?:Map<string,'info'|'warning'>;dynamicFaces:number;neutralFaces:number;extractionFaces:number;environmentMaterials:number;recoveredMaterials:number;sourceLights:number;particleEmitters:number}
function renderNotices(status:RenderStatus,level:'info'|'warning',...messages:string[]){
  if(!messages.length)return;
  const levels=status.consoleLevels??=new Map();
  for(const message of messages){levels.set(message,level);status.errors.push(message);}
}
const rgb=(v:number[],encoding='linear')=>new THREE.Color().setRGB(v[0],v[1],v[2],encoding==='srgb'?THREE.SRGBColorSpace:THREE.LinearSRGBColorSpace);
const SPARK_DRAW_ORDER_STRIDE=128;
/** Map saved layer order to Three's group order. Preserve depth ordering
 * except for world nodes with an explicit manual alpha-sort manifest. */
function sparkDrawOrders(project:Project){
  const integer=(value:unknown)=>{
    const parsed=typeof value==='number'?value:typeof value==='string'&&/^-?\d+$/.test(value)?Number(value):0;
    return Number.isSafeInteger(parsed)?parsed:0;
  };
  const sourceById=new Map(project.nodes.map(node=>[node.id,node]));
  const hiddenNodes=new Set<string>();
  const layerByNode=new Map<string,number>();
  const objectOrders=new Map<string,number>();
  let maxObjectOrder=0;
  for(const node of project.preview.nodes){
    let properties:Record<string,unknown>={};
    try{
      const parsed=JSON.parse(sourceById.get(node.id)?.properties_json??'{}') as unknown;
      if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))properties=parsed as Record<string,unknown>;
    }catch{/* Use native default layer and rendering order. */}
    const source=sourceById.get(node.id);
    const layer=source&&sceneLayer(project,source.document,properties.layerIdentifier);
    if(layer?.hidden)hiddenNodes.add(node.id);
    layerByNode.set(node.id,layer?.order??0);
    const order=integer(properties.renderingOrder);
    objectOrders.set(node.id,order);
    if(node.asset_locator||node.face||node.model==='emitter')maxObjectOrder=Math.max(maxObjectOrder,order);
  }
  return {layerByNode,objectOrders,hiddenNodes,manual:manualWorldOrder(project),lateRenderOrder:(maxObjectOrder+1)*SPARK_DRAW_ORDER_STRIDE};
}
// Only these recovered saved controls may change without rebuilding the scene.
// Preserve all other project/source/preview data in this comparison.
function particleSceneIdentity(project:Project):string{
  const {nodes,edits:_edits,diagnostics:_diagnostics,...rest}=project;
  // Import attaches the file extension in JavaScript. The next Rust edit
  // returns it in schema order, which is the same scene for live playback.
  const metadata=Object.fromEntries(Object.keys(rest).sort().map(key=>[key,rest[key as keyof typeof rest]]));
  return JSON.stringify({...metadata,nodes:nodes.map(node=>{
    if(node.model!=='emitter')return node;
    const properties=JSON.parse(node.properties_json);for(const c of particleNumberControls)delete properties[c.source];
    return {...node,properties_json:JSON.stringify(properties)};
  })});
}
export class Viewport {
  private renderer:THREE.WebGLRenderer;
  private scene=new THREE.Scene();
  private camera=new THREE.PerspectiveCamera(45,1,0.001,1000);
  private orthographicCamera=new THREE.OrthographicCamera();
  private orthographic=false;
  private editorGrid=true;
  private previous3DView?:{position:THREE.Vector3;target:THREE.Vector3;orthographic:boolean;cameraView:boolean};
  renderedFrames=0;
  private objects=new THREE.Group();
  private screenCanvas?:ScreenCanvas;
  private finalAntialias?:ImageAntialias;
  private feedback?:ElementFeedback;
  private studioLights=new THREE.Group();
  private sourceLights=new Set<THREE.Light>();
  private sceneGrid=new THREE.GridHelper(20,40,0x4a5355,0x272e30);
  private studioFloor?:THREE.GridHelper;
  private grid=this.sceneGrid;
  private controls:OrbitControls;
  private library?:AssetLibrary;
  private faces?:FaceLibrary;
  private core?:CompatibilityCore;
  private generation=0;
  private framedDocument='';
  private nodeGroups=new Map<string,THREE.Object3D>();
  private sourceCamera=new SourceCameraVisibility();
  private recordedHands:THREE.Group[]=[];
  get usesHandTracking(){return this.recordedHands.length>0;}
  private bodyMotion?:ReturnType<typeof bodyPositions>;
  placeRecordedBody(track:BodyTrack,frame:number,width:number,height:number){
    this.screenCanvas?.body?.seek(track,frame);
    this.bodyMotion?.seek(track.frames[frame]??[],width,height);
  }
  placeDetectedBody(points:number[],seconds:number,reset:boolean,width:number,height:number){
    this.screenCanvas?.body?.present(points,seconds,reset);
    this.bodyMotion?.seek(points,width,height);
  }
  placeRecordedHands(centers:readonly number[],offset:number,image:{width:number;height:number},camera:Calibration){
    // Apply the detected box center in camera space, above the original
    // local transform. Both views use the image's uncropped calibration.
    for(const [slot,gate] of this.recordedHands.entries()){
      const u=centers[offset+slot*2],v=centers[offset+slot*2+1];
      gate.visible=u>=0&&v>=0;
      if(gate.visible)gate.position.set((image.width*u/4096-camera.cx)*this.focalDepth/camera.fx,
        (camera.cy-image.height*v/4096)*this.focalDepth/camera.fy,0);
    }
  }
  private startingPose=new Map<THREE.Object3D,THREE.Matrix4>();
  private simulatedTarget?:string;
  setCameraSide(side:CameraSide){
    this.sourceCamera.setSide(side);
    this.instructions.setCameraSide(side,this.simulatorTimeSeconds);
    this.surfacePatches?.event('back',side==='back');
    this.surfacePatches?.event('front',side==='front');
    this.motionLoadDrawRequested=true;
  }
  setSimulatedTarget(id?:string){
    if(this.simulatedTarget&&this.simulatedTarget!==id)this.surfacePatches?.event('target:'+this.simulatedTarget,false);
    this.simulatedTarget=id;
    if(id)this.surfacePatches?.event('target:'+id,true);
    this.motionLoadDrawRequested=true;
  }
  recordedDepth(id:string,depth:number){
    const tracker=this.nodeGroups.get(id);
    if(this.cameraView&&this.simulatorBackdrop&&this.cameraClipping&&tracker)
      return fitRecordedDepth(this.camera,tracker,depth,this.startingPose);
  }
  recordedPoint(x:number,y:number,depth:number){
    if(this.cameraView&&this.simulatorBackdrop&&this.cameraClipping)return pointAtDepth(this.camera,x,y,depth);
  }
  placeRecordedPlane(id?:string,point?:THREE.Vector3){
    this.sourceCamera.place(id?this.nodeGroups.get(id):undefined,point);
    this.motionLoadDrawRequested=true;
  }
  private releaseLegacyAlpha?:()=>void;
  private legacyMaterialImages?:ReturnType<typeof legacyCompiledMaterialImages>;
  private surfacePatches?:ReturnType<typeof surfacePatchPlayback>;
  private eyelidTransforms?:EyelidTransforms;
  private trackedBlocks:TrackedBlock[]=[];
  private eyelidMaterials?:ReturnType<typeof eyelidMaterialPatches>;
  private facePositions:ReturnType<typeof facePositionPatches>=[];
  private landmarkMotion?:ReturnType<typeof compiledLandmarks>;
  private sourceEyes:EyeBinding[]=[];
  private scriptPositions?:{bindings:ReturnType<typeof scriptVectorPatches>;apply:typeof import('./script-vector-patches').applyScriptVectors};
  private authoring?:StudioManipulator;
  installAuthoring(factory:(scene:THREE.Scene,camera:THREE.PerspectiveCamera,canvas:HTMLCanvasElement,orbit:(enabled:boolean)=>void)=>StudioManipulator){
    this.authoring=factory(this.scene,this.camera,this.renderer.domElement,enabled=>{this.controls.enabled=enabled&&!this.cameraView;});return this.authoring;
  }
  private selection?:THREE.BoxHelper;
  private showEditorGizmos=true;
  private guideOptions?:ReadonlyMap<GuideOption,boolean>;
  private guideWire?:THREE.LineSegments;
  private guideTarget?:THREE.Object3D;
  private guideReport?: (orientation:THREE.Quaternion,spacing:number,view:string,direction:string)=>void;
  private lastGuidePose='';
  private selected='';
  private environment:THREE.Texture;
  private savedEnvironments?:EnvironmentRuntime;
  private compiledImages?:CompiledImageTextures;
  private retouch?:FaceRetouch;
  private sourceFileTextures=new Map<string,THREE.Texture>();
  private surfaceExpression?:(id:string,material:THREE.Material)=>string|null|undefined;
  private sourceNativeTextureBindings=new Map<string,Record<string,string>>();
  private sourceNativeSpecularColors=new Map<string,number[]>();
  private solidDefaults=new Set<string>();
  private nativeLighting={value:false};
  private textureSequences?:Awaited<ReturnType<typeof loadSourceTextureSequences>>;
  private sourceFileNormalMaps=new Map<string,{texture:THREE.Texture;scale:number}>();
  private transformAnimation?:NativeTransformAnimation;
  private animationClock=0;
  private lastAnimationMs?:number;
  private classic?:ClassicGazeRuntime|CompiledSceneRuntime;
  private tinselMaterials?:TinselFaceMaterials;
  private compiledWarp?:{pass:FaceWarpPreview;mask:THREE.DataTexture;surfaces:{shape:AuthoredFaceDeformation;group:THREE.Object3D;tail:number[]}[]};
  private warpPositions?:number[];
  private tinselWarp?:TinselFaceWarp;
  private tinselWarpSurfaces:{name:string;mesh:THREE.Mesh;neutral:THREE.BufferGeometry;base:number[]}[]=[];
  /** faceMesh2 draws no color and still writes depth in the original. Its eye
   * holes have no triangles, so the sphere caps stay visible there. */
  private tinselFaceDepth?:THREE.Mesh;
  private tinselFaceDepthMaterial=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:true,depthTest:true,side:THREE.FrontSide});
  private fallbackTexture?:THREE.DataTexture;
  private particles?:ParticleSession;
  private particleDraws=new Map<string,ParticleDraw>();
  private authoredFaces=new Set<AuthoredFaceDeformation>();
  private particleClock=0;
  private simulatorTimeSeconds?:number;
  private energySaving=false;
  private animateViewChanges=false;
  private orbitAnimation?:{started:number;direction:THREE.Vector3;rotation:THREE.Quaternion;distance:number};
  private particleSimulatorTimeSeconds?:number;
  private particleSeekPending=false;
  /** A timeline drag must not inherit the random stream consumed by the
   * brief autoplay before a pause. Re-seed on delivery of the requested frame. */
  seekParticlesOnNextFrame(){this.particleSeekPending=!!this.particles;}
  private particleFailed=false;
  private particleBindings=new Map<string,ParticleBinding>();
  private particleIdentity='';
  private particleDefinitionValues='';
  private materialPairs=new Map<THREE.Material,THREE.ShaderMaterial>();
  private materialBases=new Map<THREE.Material,THREE.Material>();
  private classicFailed=false;
  private recoveredLightState?:ReturnType<ClassicGazeRuntime['update']>;
  private renderStatus?:RenderStatus;
  private lighting='studio';
  private motion?:FaceMotion;
  private imagery?:RecordedImagery;
  private extractions=new Map<string,{bake:FaceExtraction;source:THREE.Object3D}>();
  private extractionMaterials:{material:THREE.MeshBasicMaterial|THREE.MeshPhongMaterial|THREE.MeshStandardMaterial;recovered?:THREE.ShaderMaterial;textureId:string;role:'diffuse'|'emissive'}[]=[];
  private facePaint?:FacePaintMaterials;
  private solidColorPaint:THREE.ShaderMaterial[]=[];
  private readonly paintCamera=new PaintCamera();
  private warheadMakeupPaint:THREE.ShaderMaterial[]=[];
  private liveImagery?:TrackedImagery;
  private compiledCameraCanvas=false;
  private screenVideo?:{video:HTMLVideoElement;texture:THREE.VideoTexture;scene:THREE.Scene};
  private simulatorImage?:THREE.CanvasTexture;
  private simulatorBackdrop?:THREE.CanvasTexture;
  private cameraPlane?:THREE.Mesh<THREE.PlaneGeometry,THREE.MeshBasicMaterial>;
  private cameraOutline?:THREE.LineSegments<THREE.BufferGeometry,THREE.LineBasicMaterial>;
  private focalDepth=0;
  private liveCamera?:{fx:number;fy:number;cx:number;cy:number};
  private liveTracking=false;
  private motionActive=false;
  private motionPlaying=false;
  private motionLoading=false;
  private motionLoadRequest=0;
  private motionLoadDrawRequested=false;
  private motionFrame=0;
  private motionClock=0;
  private motionAllowed=false;
  private motionMeshes:FaceSurface[]=[];
  private firstFaceSurfaces:FaceSurface[]=[];
  private motionRig?:THREE.Object3D;
  private motionRigs:{object:THREE.Object3D;base:THREE.Matrix4;visible:boolean;faceSlot:number}[]=[];
  private trackedEyes:{object:THREE.Object3D;side:'left'|'right';neutral:number[];baseMatrix:number[]}[]=[];
  private cameraView=false;
  private viewportSize:[number,number]=[1,1];
  private cameraKey='';
  private cameraClipping?:CameraClipping;
  private presentation=false;
  private lightingDirty=true;
  /** Shared Spark packed point attenuation (c,l,sqrt(q)) for MeshStandard/Phong host path. */
  private sparkPointAttenuationPacked?:THREE.Vector3;
  onMotion:(state:{active:boolean;playing:boolean;loading:boolean;frame:number;count:number;available:boolean;cameraView:boolean})=>void=()=>{};
  onStatus:(status:RenderStatus)=>void=()=>{};
  onSelect:(id:string)=>void=()=>{};
  simulateTouch=true;
  private gestureTransforms?:ModernGestureTransforms;
  private gestureClockStart=0;
  onScreenTap:()=>void=()=>{};
  onSurfaceGesture:(name:string,on:boolean)=>void=()=>{};
  onScenePan:(dx:number,dy:number)=>void=()=>{};
  panScene(dx:number,dy:number){this.gestureTransforms?.pan(dx,dy);this.motionLoadDrawRequested=true;}
  surfaceGesture(name:string,on:boolean){
    if(!this.surfacePatches?.handlesGestures&&!this.gestureTransforms?.handlesPress)return;
    const seconds=this.patchClockSeconds;
    this.gestureTransforms?.event(name,on,seconds);
    this.surfacePatches?.event(name,on);
    this.surfacePatches?.step(seconds,this.eyelidTransforms?.blinkCount);
    this.motionLoadDrawRequested=true;
  }
  onPlaneTap?:(x:number,y:number)=>boolean;
  onScreenPinch:(ratio:number,angle:number)=>void=()=>{};
  onScreenPan:(x:number,y:number)=>void=()=>{};
  panCanvas(x:number,y:number){this.screenCanvas?.setPan(x,y);}
  setScriptScalars(values:ReadonlyMap<string,number>){
    this.screenCanvas?.scriptScalars(values);this.surfacePatches?.scriptScalars(values);
    this.motionLoadDrawRequested=true;
  }
  pinchCanvas(ratio:number,angle=0){this.screenCanvas?.pinch(ratio);this.gestureTransforms?.update(ratio,angle);}
  private instructions=new TapInstructionOverlay();
  toggleCanvasTap(){
    const canvasHandled=this.screenCanvas?.toggleTap(this.eyelidTransforms?.blinkCount)??false;
    const surfaceHandled=this.surfacePatches?.tap(this.eyelidTransforms?.blinkCount)??false;
    const resetPan=this.gestureTransforms?.tap()??false;
    return this.instructions.tap()||canvasHandled||surfaceHandled||resetPan;
  }
  restartPatches(){this.screenCanvas?.restart();this.surfacePatches?.restart();this.gestureClockStart=performance.now();this.gestureTransforms?.restart();this.instructions.reset();}
  constructor(container:HTMLElement,options:{pixelRatioCap?:number;maxRenderFps?:number;clearColor?:string}={}){
    const drawDue=renderCadence(options.maxRenderFps);
    const energyDrawDue=renderCadence(Math.min(options.maxRenderFps??30,30));
    // The viewer already draws its background and camera into the scene.
    // Subtractive Spark materials can leave zero destination alpha while
    // retaining visible RGB. Present the completed camera composite opaquely.
    const canvas=document.createElement('canvas');
    const context=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,stencil:false});
    if(!context)throw new Error('WebGL 2 is required to display the mirror.');
    this.renderer=new THREE.WebGLRenderer({canvas,context,antialias:true});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,options.pixelRatioCap??2));this.renderer.setClearColor(options.clearColor??'#131718');
    container.append(this.renderer.domElement);this.renderer.domElement.setAttribute('aria-label','3D preview of preserved geometry and authored scenes');
    container.append(this.instructions.element);
    this.camera.position.set(4,3,5);
    this.controls=new OrbitControls(this.camera,this.renderer.domElement);this.controls.target.set(0,0.5,0);this.controls.enableDamping=true;
    this.controls.addEventListener('start',()=>{this.orbitAnimation=undefined;});
    this.studioLights.add(new THREE.HemisphereLight(0xe4f8ff,0x463c38,2.0));
    const key=new THREE.DirectionalLight(0xfff1db,2.5);key.position.set(3,6,4);this.studioLights.add(key);
    const environmentScene=new RoomEnvironment();const pmrem=new THREE.PMREMGenerator(this.renderer);
    this.environment=pmrem.fromScene(environmentScene,0.04).texture;environmentScene.dispose();pmrem.dispose();
    this.scene.add(this.studioLights,this.grid,this.objects);this.scene.environment=this.environment;
    new ResizeObserver(()=>{const w=Math.max(1,container.clientWidth),h=Math.max(1,container.clientHeight);this.viewportSize=[w,h];this.renderer.setSize(w,h);this.screenCanvas?.setSize(w,h);this.camera.aspect=w/h;if(this.cameraView)this.updateRecordedCamera();else this.camera.updateProjectionMatrix();this.motionLoadDrawRequested=true;}).observe(container);
    this.renderer.setAnimationLoop(now=>{this.advanceMotion();if(!this.cameraView){this.advanceOrbit(now);this.controls.update();}
      const wallTime=performance.now(),mediaTime=this.simulatorTimeSeconds;
      if(this.gestureTransforms?.animated)this.gestureTransforms.step(mediaTime??(wallTime-this.gestureClockStart)/1000);
      const effectTime=mediaTime===undefined?undefined:mediaTime*1000;
      const animationMs=effectTime??wallTime-this.animationClock;
      this.textureSequences?.step(animationMs);
      if(this.transformAnimation&&this.lastAnimationMs!==animationMs)this.stepTransformAnimation(animationMs);
      if(this.particles&&!this.particleFailed){
        if(mediaTime===undefined)this.stepParticles(wallTime-this.particleClock);
        else if(this.particleSimulatorTimeSeconds!==mediaTime){
          const previous=this.particleSimulatorTimeSeconds;
          if(previous===undefined||mediaTime<previous){
            if(previous!==undefined)this.particles.reset();
            // The first native tick establishes the emitter start time.
            this.stepParticles(0);
          }
          if(mediaTime>0)this.stepParticles(mediaTime*1000);
          this.particleSimulatorTimeSeconds=mediaTime;
        }
      }
      // Keep the last preview while recorded assets download and decode. Redraw
      // after a resize; simulation and controls continue advancing throughout.
      if((this.energySaving?energyDrawDue:drawDue)(now)&&(!this.motionLoading||this.motionLoadDrawRequested)){this.motionLoadDrawRequested=false;this.renderFrame();}});
    let pointerStart:{id:number;x:number;y:number}|undefined;
    const contacts=new Map<number,{x:number;y:number}>();
    let previousPair:[number,number]|undefined,contactGeneration=-1;
    let hold:number|undefined,longPress=false,panning=false;
    let panFrom:{x:number;y:number}|undefined;
    const gesture=(name:string,on:boolean)=>{this.surfaceGesture(name,on);this.onSurfaceGesture(name,on);};
    const releaseHold=()=>{if(hold!==undefined)window.clearTimeout(hold);hold=undefined;};
    const contactLine=():[number,number]|undefined=>{
      if(contacts.size!==2)return;
      const [a,b]=contacts.values();return [b.x-a.x,b.y-a.y];
    };
    canvas.addEventListener('pointerdown',e=>{
      if(contactGeneration!==this.generation){contacts.clear();contactGeneration=this.generation;}
      pointerStart=e.isPrimary&&e.button===0?{id:e.pointerId,x:e.clientX,y:e.clientY}:undefined;
      longPress=false;panning=false;
      panFrom=pointerStart;
      if(this.presentation&&this.cameraView&&this.simulateTouch&&(this.surfacePatches?.handlesGestures||this.gestureTransforms?.handlesPress||this.gestureTransforms?.handlesPan)){
        releaseHold();
        if(pointerStart){
          canvas.setPointerCapture(e.pointerId);
          if(this.surfacePatches?.handlesGestures||this.gestureTransforms?.handlesPress)hold=window.setTimeout(()=>{
            if(contactGeneration!==this.generation||!this.simulateTouch||pointerStart?.id!==e.pointerId)return;
            longPress=true;gesture('longPress',true);
          },500);
        }
      }
      if(e.pointerType!=='touch'||!this.presentation||!this.cameraView||!this.simulateTouch||!this.screenHandlesPinch)return;
      contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});previousPair=contactLine();
      if(contacts.size>1)pointerStart=undefined;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove',e=>{
      if(pointerStart?.id===e.pointerId&&contactGeneration===this.generation&&this.presentation&&this.simulateTouch&&
        (this.surfacePatches?.handlesGestures||this.gestureTransforms?.handlesPress||this.gestureTransforms?.handlesPan)&&
        (panning||Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.y)>4)){
        panning=true;
        releaseHold();
        gesture('pan',true);
        if(this.gestureTransforms?.handlesPan&&panFrom){
          const dx=e.clientX-panFrom.x,dy=e.clientY-panFrom.y;
          this.panScene(dx,dy);
          this.onScenePan(dx,dy);
          panFrom={x:e.clientX,y:e.clientY};
        }
      }
      if(!contacts.has(e.pointerId)||contactGeneration!==this.generation)return;
      contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
      const next=contactLine(),delta=previousPair&&next?contactDelta(previousPair,next):undefined;
      if(delta){
        if(this.surfacePatches?.handlesGestures){
          if(delta.ratio!==1)gesture('pinch',true);
          if(delta.angle!==0)gesture('rotate',true);
        }
        this.pinchCanvas(delta.ratio,delta.angle);this.onScreenPinch(delta.ratio,delta.angle);
      }
      previousPair=next;
    });
    const releaseContact=(e:PointerEvent)=>{
      contacts.delete(e.pointerId);previousPair=contactLine();
      if(e.isPrimary)releaseHold();
      if(this.presentation&&(this.surfacePatches?.handlesGestures||this.gestureTransforms?.handlesPress)&&contactGeneration===this.generation){
        releaseHold();
        if(!previousPair){gesture('pinch',false);gesture('rotate',false);}
        if(e.isPrimary){gesture('longPress',false);gesture('pan',false);}
      }
    };
    canvas.addEventListener('pointercancel',e=>{releaseContact(e);pointerStart=undefined;});
    canvas.addEventListener('lostpointercapture',e=>{releaseContact(e);if(pointerStart?.id===e.pointerId)pointerStart=undefined;});
    this.renderer.domElement.addEventListener('pointerup',e=>{
      releaseContact(e);
      const start=pointerStart;pointerStart=undefined;
      if(!start||start.id!==e.pointerId||longPress||panning||this.authoring?.busy||Math.hypot(e.clientX-start.x,e.clientY-start.y)>4)return;
      const rect=this.renderer.domElement.getBoundingClientRect();const pointer=new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
      if(this.presentation&&this.cameraView&&this.onPlaneTap?.(pointer.x,pointer.y)){
        if(this.toggleCanvasTap())this.onScreenTap();
        return;
      }
      if(this.presentation&&this.cameraView&&this.simulateTouch&&this.toggleCanvasTap()){this.onScreenTap();return;}
      const ray=new THREE.Raycaster();ray.setFromCamera(pointer,this.editorCamera());
      const hit=ray.intersectObject(this.objects,true).find(h=>h.object instanceof THREE.Mesh && this.visible(h.object));
      if(hit){let object:THREE.Object3D|null=hit.object;while(object&&!object.userData.sourceId)object=object.parent;if(object)this.onSelect(object.userData.sourceId);}
    });
  }
  get trackingAvailable(){return this.motionAllowed;}
  get screenCameraAvailable(){return !!this.feedback||this.compiledCameraCanvas||!!this.screenCanvas?.count;}
  get screenLayerCount(){return (this.screenCanvas?.count??0)+(this.feedback?1:0);}
  get needsPersonMatte(){return !!this.screenCanvas?.needsPersonMatte;}
  setPersonMatte(mask:Float32Array){this.screenCanvas?.setPersonMatte(mask,this.renderer);}
  get screenHandlesTap(){return !!(this.screenCanvas?.handlesTap||this.surfacePatches?.handlesTap||this.gestureTransforms?.handlesPan);}
  get screenHandlesPinch(){return !!(this.screenCanvas?.handlesPinch||this.gestureTransforms?.handlesGesture||this.surfacePatches?.handlesGestures);}
  get compiledCameraWarpAvailable(){return !!this.compiledWarp;}
  get compiledWarpProducerCount(){return this.compiledWarp?.pass.producerCount??0;}
  get usesTrackedEyes(){return this.trackedEyes.length>0||this.sourceEyes.length>0;}
  get sceneGeneration(){return this.generation;}
  setExternalMeshes(project:Project,meshes?:Parameters<AssetLibrary['setExternalMeshes']>[1]){
    this.library?.setExternalMeshes(project,meshes);
  }
  setCore(core:CompatibilityCore){this.core=core;this.library=new AssetLibrary(core);this.faces=new FaceLibrary(core);}
  private reportMotion(){this.onMotion({active:this.motionActive,playing:this.motionPlaying,loading:this.motionLoading,frame:this.motionFrame,count:this.motion?.frames.length??0,available:this.motionAllowed,cameraView:this.cameraView});}
  /** ImageWarp of the live camera through pass-2 facehighs. The face meshes stay in the main scene. */
  private applyCameraWarp(image:THREE.Texture){
    const warp=this.compiledWarp;
    if(warp){
      const positions=this.warpPositions;
      if(!positions)return;
      const projection=new THREE.Matrix4().multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse);
      const frames=warp.surfaces.map(surface=>{
        const visible=this.visible(surface.group),base=positions.concat(surface.tail);
        return {base,distorted:visible?surface.shape.apply(base):base,visible,
          mvp:new THREE.Matrix4().multiplyMatrices(projection,surface.group.matrixWorld)};
      });
      if(frames.some(frame=>frame.visible))this.scene.background=warp.pass.render(this.renderer,frames,image,...this.viewportSize);
      return;
    }
    if(!this.tinselWarp||this.tinselWarpSurfaces.length!==this.tinselWarp.producerCount)return;
    const width=Math.round(this.viewportSize[0]),height=Math.round(this.viewportSize[1]);
    try{
      if(this.tinselWarpSurfaces.some(({mesh,base})=>{
        const attribute=mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
        return attribute.count*attribute.itemSize!==base.length;
      }))return;
      const frames=this.tinselWarpSurfaces.map(({mesh,base})=>{
        const attribute=mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
        const count=attribute.count*attribute.itemSize;
        return {
          base,distorted:attribute.array.subarray(0,count),
          mvp:new THREE.Matrix4().multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse).multiply(mesh.matrixWorld),
        };
      });
      const output=this.tinselWarp.render(this.renderer,frames,image,width,height);
      output.matrix.identity();output.matrixAutoUpdate=false;
      this.scene.background=output;
    }catch(error){
      const message='Tinsel camera warp unavailable: '+(error instanceof Error?error.message:String(error));
      if(this.renderStatus&&!this.renderStatus.errors.includes(message)){this.renderStatus.errors.push(message);this.onStatus({...this.renderStatus});}
    }
  }
  private applyCameraEffects(image:THREE.Texture){
    this.applyCameraWarp(image);
    const current=this.scene.background;
    if(this.retouch&&current instanceof THREE.Texture){
      this.scene.background=this.retouch.render(this.renderer,this.camera,current,this.viewportSize);
    }
  }
  private updateRecordedCamera(){
    this.lightingDirty=true;
    if(this.screenVideo){this.resizeScreenVideo();return;}
    if(this.simulatorBackdrop&&this.liveCamera&&this.core&&this.cameraView){
      const image=this.simulatorBackdrop.image as HTMLCanvasElement;
      const request=this.cameraClipping?trackedCameraRequest({width:image.width,height:image.height,orientation:0},this.liveCamera,...this.viewportSize,this.cameraClipping):undefined;
      const key=request?JSON.stringify(request):[image.width,image.height,...this.viewportSize].join('/');
      if(key!==this.cameraKey){
        if(request&&this.cameraClipping)applyRecordedCamera(this.camera,this.core.cameraProjection(request).perspective,this.cameraClipping);
        const crop=cameraImageCrop(image.width,image.height,...this.viewportSize);
        this.simulatorBackdrop.repeat.set(...crop.repeat);this.simulatorBackdrop.offset.set(...crop.offset);
        // GPU camera passes sample the transform before Three draws the background.
        this.simulatorBackdrop.updateMatrix();this.cameraKey=key;
      }
      this.screenCanvas?.cameraImage(this.simulatorBackdrop);
      this.scene.background=this.simulatorBackdrop;this.applyCameraEffects(this.simulatorBackdrop);return;
    }
    if(!this.cameraClipping)return;
    if(this.liveTracking&&this.liveImagery&&this.liveCamera&&this.core){
      const request=trackedCameraRequest({...this.liveImagery,orientation:0},this.liveCamera,...this.viewportSize,this.cameraClipping);
      applyRecordedCamera(this.camera,this.core.cameraProjection(request).perspective,this.cameraClipping);
      this.liveImagery.resize(...this.viewportSize);this.scene.background=this.liveImagery.background;this.applyCameraEffects(this.liveImagery.background);return;
    }
    if(!this.cameraView||!this.motion||!this.core)return;
    const request=recordedCameraRequest(this.motion,this.motion.frames[this.motionFrame],...this.viewportSize,this.cameraClipping),key=JSON.stringify(request);
    if(key!==this.cameraKey){applyRecordedCamera(this.camera,this.core.cameraProjection(request).perspective,this.cameraClipping);this.cameraKey=key;}
    this.imagery?.resize(...this.viewportSize);this.scene.background=this.imagery?.background??null;if(this.imagery)this.applyCameraEffects(this.imagery.background);
  }
  toggleCameraView(){
    if(!this.motionActive&&!this.simulatorImage)return;
    this.orbitAnimation=undefined;
    if(this.cameraView){this.frameFaces();return;}
    this.cameraView=true;if(this.cameraPlane)this.cameraPlane.visible=false;if(this.cameraOutline)this.cameraOutline.visible=false;this.authoring?.select('');this.cameraKey='';this.controls.enabled=false;this.grid.visible=false;this.updateRecordedCamera();this.reportMotion();
  }
  private orbitView(){this.orbitAnimation=undefined;const wasCamera=this.cameraView;this.cameraView=false;if(this.cameraPlane)this.cameraPlane.visible=true;if(this.cameraOutline)this.cameraOutline.visible=this.guideEnabled('Camera');if(wasCamera&&this.authoring)this.select(this.selected);this.cameraKey='';this.controls.enabled=true;this.grid.visible=this.editorGrid&&!this.presentation;this.scene.background=null;this.camera.updateProjectionMatrix();this.reportMotion();}
  /** Idle mirror preview: play the preserved selfie and face motion in camera view. Does not pause a clip that is already playing. */
  async playRecordedPreview():Promise<boolean>{
    if(this.liveTracking||!this.motionAllowed)return false;
    if(this.motionActive){
      this.motionPlaying=true;this.motionClock=performance.now()-this.motionFrame/this.motion!.fps*1000;
      if(!this.cameraView)this.toggleCameraView();else this.updateRecordedCamera();
      this.reportMotion();return this.cameraView;
    }
    await this.toggleMotion('legacy');
    return this.motionActive&&this.cameraView;
  }
  async toggleMotion(variant:'legacy'|'temporal'='legacy'){
    if(this.liveTracking)this.resetMotion();
    if(!this.motionAllowed)throw new Error('Recorded motion currently supports one face tracker with high-resolution surfaces and halo disabled.');
    if(this.motionActive){this.motionPlaying=!this.motionPlaying;this.motionClock=performance.now()-this.motionFrame/this.motion!.fps*1000;this.reportMotion();return;}
    const generation=this.generation,request=++this.motionLoadRequest;this.motionLoading=true;this.motionLoadDrawRequested=true;this.reportMotion();
    try{
      const clip=await loadFaceMotion(variant);if(generation!==this.generation||request!==this.motionLoadRequest)return;
      const imagery=await RecordedImagery.load(clip);
      if(generation!==this.generation||request!==this.motionLoadRequest){imagery.dispose();return;}
      this.imagery?.dispose();this.imagery=imagery;
      this.motion=clip;this.motionActive=true;this.motionPlaying=true;this.motionFrame=0;this.motionClock=performance.now();this.applyMotion();this.toggleCameraView();
    }finally{if(request===this.motionLoadRequest){this.motionLoading=false;this.reportMotion();}}
  }
  seekMotion(index:number){if(!this.motionActive||!this.motion)return;this.motionFrame=Math.max(0,Math.min(this.motion.frames.length-1,Math.round(index)));this.motionPlaying=false;this.applyMotion();this.reportMotion();}
  /** Apply one image-driven face. Null means loss; no stale face stays visible.
   * Camera imagery/extraction is supplied by the future capture bridge. */
  applyTrackedFace(frame:TrackedFaceGeometry|null,timeMs=performance.now()){
    this.lightingDirty=true;
    if(!this.motionAllowed||!this.motionRig||!this.core)throw new Error('Project does not support tracked face playback');
    if(frame)validateTrackedFace(frame);
    if(!this.liveTracking){this.resetMotion();for(const rig of this.motionRigs)rig.visible=rig.object.visible;this.liveTracking=true;}
    for(const rig of this.motionRigs)rig.object.visible=!!frame&&rig.faceSlot===0&&rig.visible;
    const selectedObject=this.nodeGroups.get(this.selected);if(this.selection&&selectedObject)this.selection.visible=this.selectedGuideEnabled(selectedObject)&&this.visible(selectedObject);
    if(this.compiledWarp)this.warpPositions=frame?.positions;
    for(const rig of this.trackedBlocks)rig.update(frame);
    if(!frame){this.landmarkMotion?.reset();this.surfacePatches?.facePose();this.eyelidTransforms?.sampleParticles();this.scriptPositions?.apply(this.scriptPositions.bindings,undefined,timeMs);this.retouch?.track(undefined);this.facePaint?.reset();this.resetSolidColorPaint();this.resetWarheadMakeupPaint();this.selection?.update();return;}
    this.retouch?.track(frame.positions);
    applyFaceSurfaces(this.firstFaceSurfaces,frame);
    applyFacePositions(this.facePositions,frame.positions);
    this.landmarkMotion?.update(frame.positions,frame.matrix,timeMs);
    this.surfacePatches?.facePose(frame.matrix);
    this.eyelidTransforms?.update(frame.positions,this.surfacePatches?.usesBlink||this.screenCanvas?.usesBlink,frame.matrix);
    this.eyelidMaterials?.update(frame.positions);
    this.applyTrackedEyes(frame);
    applyEyeBindings(this.sourceEyes,frame);
    for(const rig of this.motionRigs)if(rig.faceSlot===0)applyTrackedWorldTransform(rig.object,new THREE.Matrix4().fromArray(this.core.faceScene(frame.matrix,rig.base.elements)));
    if(this.scriptPositions)this.scriptPositions.apply(this.scriptPositions.bindings,new THREE.Matrix4().fromArray(this.core.faceScene(frame.matrix,new THREE.Matrix4().elements)),timeMs);
    this.objects.updateMatrixWorld(true);this.selection?.update();
  }
  applyTrackedImage(frame:TrackedFaceGeometry|null,image:{width:number;height:number;rgba:Uint8Array;camera:{fx:number;fy:number;cx:number;cy:number}}){
    // Validate before changing rig state or allocating GPU textures.
    if(!this.cameraClipping)throw new Error('Tracked camera clipping is unavailable for this project.');
    trackedCameraRequest({...image,orientation:0},image.camera,...this.viewportSize,this.cameraClipping);
    if(!Number.isInteger(image.width)||!Number.isInteger(image.height)||image.width>1920||image.height>1080||!(image.rgba instanceof Uint8Array)||image.rgba.length!==image.width*image.height*4)throw new Error('Invalid tracked image');
    this.applyTrackedFace(frame);
    if(!this.liveImagery)this.liveImagery=new TrackedImagery();
    this.liveImagery.setFrame(image.width,image.height,image.rgba);this.liveCamera={...image.camera};
    this.cameraView=true;this.controls.enabled=false;this.grid.visible=false;this.updateRecordedCamera();
    this.screenCanvas?.cameraImage(this.liveImagery.source);
    this.updateCameraMaterials(frame,image.width,image.height,image.camera,this.liveImagery.source);
  }
  /** A screen-space composition needs camera pixels and viewport dimensions. */
  startScreenCamera(video:HTMLVideoElement){
    if(!this.screenCameraAvailable||!video.videoWidth||!video.videoHeight)throw Error('Screen camera input is unavailable.');
    this.resetMotion();
    const texture=new THREE.VideoTexture(video);
    texture.colorSpace=this.feedback?THREE.NoColorSpace:THREE.SRGBColorSpace;
    const scene=new THREE.Scene();scene.background=texture;
    this.screenVideo={video,texture,scene};
    this.cameraView=true;this.controls.enabled=false;this.grid.visible=false;
    video.addEventListener('resize',this.resizeScreenVideo);
    this.resizeScreenVideo();this.reportMotion();
  }
  private resizeScreenVideo=()=>{
    if(!this.screenVideo)return;
    const {video,texture}=this.screenVideo;
    if(!video.videoWidth||!video.videoHeight)return;
    const crop=cameraImageCrop(video.videoWidth,video.videoHeight,...this.viewportSize);
    texture.repeat.set(...crop.repeat);texture.offset.set(...crop.offset);texture.updateMatrix();
    this.screenCanvas?.cameraImage(texture);
  };
  /** One decoded source drives both renderers; the scene keeps its own orbit camera. */
  applySimulatorFrame(frame:TrackedFaceGeometry|null,image:HTMLCanvasElement,camera:Calibration,deviceView:boolean,mediaTimeSeconds:number){
    if(!Number.isFinite(mediaTimeSeconds)||mediaTimeSeconds<0)throw new Error('Simulator media time must be a finite nonnegative number.');
    // Keep the shared recording clock and camera plate active for scenes that lack validated camera clipping or a screen rectangle.
    if(this.motionAllowed)this.applyTrackedFace(frame,mediaTimeSeconds*1000);
    if(this.simulatorTimeSeconds===undefined||this.particleSeekPending){
      this.particleSeekPending=false;
      this.particles?.reset();this.particleSimulatorTimeSeconds=undefined;this.particleClock=performance.now();
    }
    this.simulatorTimeSeconds=mediaTimeSeconds;
    if(!this.simulatorImage){
      this.simulatorImage=new THREE.CanvasTexture(image);
      this.simulatorImage.colorSpace=this.feedback?THREE.NoColorSpace:THREE.SRGBColorSpace;
      this.simulatorImage.generateMipmaps=false;this.simulatorImage.minFilter=THREE.LinearFilter;
      this.simulatorBackdrop=this.simulatorImage.clone() as THREE.CanvasTexture;
      if(!deviceView&&this.focalDepth>0){
        const depth=this.focalDepth;
        // The white Dolapo backdrop measures 134 over the v181 viewport's
        // neutral 82 background: (134 - 82) / (255 - 82) = 0.30.
        const material=new THREE.MeshBasicMaterial({map:this.simulatorImage,transparent:true,opacity:0.30,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
        this.cameraPlane=new THREE.Mesh(new THREE.PlaneGeometry(image.width*depth/camera.fx,image.height*depth/camera.fy),material);
        this.cameraPlane.position.z=-depth;this.cameraPlane.renderOrder=-1;this.scene.add(this.cameraPlane);
        const corners=[[0,0],[image.width,0],[image.width,image.height],[0,image.height]].map(([u,v])=>
          [(u-camera.cx)*depth/camera.fx,(camera.cy-v)*depth/camera.fy,-depth]);
        const segments:number[]=[];
        for(let i=0;i<4;i++)segments.push(0,0,0,...corners[i],...corners[i],...corners[(i+1)%4]);
        const lineGeometry=new THREE.BufferGeometry();lineGeometry.setAttribute('position',new THREE.Float32BufferAttribute(segments,3));
        this.cameraOutline=new THREE.LineSegments(lineGeometry,new THREE.LineBasicMaterial({color:0x9c9c9c,transparent:true,opacity:.45,depthWrite:false}));
        this.cameraOutline.visible=this.guideEnabled('Camera')&&!this.cameraView;this.scene.add(this.cameraOutline);
      }
    }
    this.simulatorImage.needsUpdate=true;this.simulatorBackdrop!.needsUpdate=true;
    this.liveCamera=camera;
    if(deviceView){this.cameraView=true;this.controls.enabled=false;this.grid.visible=false;}
    if(this.cameraView)this.updateRecordedCamera();else this.screenCanvas?.cameraImage(this.simulatorImage);
    if(this.motionAllowed)this.updateCameraMaterials(frame,image.width,image.height,camera,this.simulatorImage);
  }
  private updateCameraMaterials(frame:TrackedFaceGeometry|null,width:number,height:number,camera:Calibration,texture:THREE.Texture){
    if(frame&&(this.extractions.size||(this.facePaint?.sourceCount??0)>0||this.solidColorPaint.length||this.warheadMakeupPaint.length)){
      const projection=this.core!.cameraProjection(trackedCameraRequest({width,height,orientation:0},camera,width,height,this.cameraClipping!));
      const matrix=new THREE.Matrix4().fromArray(projection.perspective);
      if(this.extractions.size){
        for(const {bake,source} of this.extractions.values())if(this.rigSlot(source)===0)bake.render(this.renderer,frame.positions,new THREE.Matrix4().multiplyMatrices(matrix,source.matrixWorld),projection.video_texture_scale,texture);
        this.bindExtractionTextures(true);
      }
      if(this.facePaint?.sourceCount)this.facePaint.updateFrame(matrix,projection.video_texture_scale,texture,id=>this.extractions.get(id)?.bake.target.texture??this.sourceFileTextures.get(id));
      this.bindSolidColorPaint(matrix,projection.video_texture_scale,texture);
      this.bindWarheadMakeupPaint(matrix,projection.video_texture_scale,texture);
    }
  }
  private applyTrackedEyes(frame?:TrackedFaceGeometry){
    for(const eye of this.trackedEyes){
      const center=frame?.eyes?.[eye.side]??eye.neutral;
      const matrix=new THREE.Matrix4().fromArray(eye.baseMatrix);
      const rotation=frame?.eyes?.rotation?.[eye.side];
      if(rotation){
        const position=new THREE.Vector3(),authored=new THREE.Quaternion(),scale=new THREE.Vector3();
        matrix.decompose(position,authored,scale);
        matrix.compose(position,new THREE.Quaternion().fromArray(rotation),scale);
      }
      for(let axis=0;axis<3;axis++)matrix.elements[12+axis]=center[axis];
      eye.object.matrix.copy(matrix);
      eye.object.matrixWorldNeedsUpdate=true;
    }
  }
  resetMotion(){
    for(const rig of this.trackedBlocks)rig.update(null);
    this.landmarkMotion?.reset();
    this.scriptPositions?.apply(this.scriptPositions.bindings,undefined,0);
    this.bodyMotion?.reset();
    this.screenCanvas?.body?.reset();
    this.feedback?.reset();
    for(const gate of this.recordedHands){gate.visible=true;gate.position.set(0,0,0);}
    if(this.screenVideo){
      this.screenVideo.video.removeEventListener('resize',this.resizeScreenVideo);
      this.screenVideo.scene.background=null;this.screenVideo.texture.dispose();this.screenVideo=undefined;
    }
    this.particleSeekPending=false;
    this.simulatorTimeSeconds=undefined;this.particleSimulatorTimeSeconds=undefined;this.particleClock=performance.now();this.particles?.reset();
    this.screenCanvas?.cameraImage(null);
    this.motionLoadRequest++;this.motionLoading=false;
    this.facePaint?.reset();this.resetSolidColorPaint();this.resetWarheadMakeupPaint();
    this.liveImagery?.dispose();this.liveImagery=undefined;this.liveCamera=undefined;
    if(this.cameraPlane){this.cameraPlane.removeFromParent();this.cameraPlane.geometry.dispose();this.cameraPlane.material.dispose();this.cameraPlane=undefined;}
    if(this.cameraOutline){this.cameraOutline.removeFromParent();this.cameraOutline.geometry.dispose();this.cameraOutline.material.dispose();this.cameraOutline=undefined;}
    this.simulatorImage?.dispose();this.simulatorImage=undefined;this.simulatorBackdrop?.dispose();this.simulatorBackdrop=undefined;
    if(this.liveTracking||this.motionActive)for(const rig of this.motionRigs)rig.object.visible=rig.visible;
    this.warpPositions=undefined;
    this.retouch?.track(undefined);
    this.liveTracking=false;
    this.motionActive=false;this.motionPlaying=false;this.motionFrame=0;
    this.bindExtractionTextures(false);
    this.orbitView();
    const released=new Set<THREE.BufferGeometry>();
    for(const {mesh,neutral} of this.motionMeshes){if(mesh.geometry!==neutral){if(!released.has(mesh.geometry)){mesh.geometry.dispose();released.add(mesh.geometry);}mesh.geometry=neutral;}}
    for(const rig of this.motionRigs){releaseTrackedWorldTransform(rig.object);applySourceLocalTransform(rig.object,rig.base.elements);}
    this.applyTrackedEyes();
    this.surfacePatches?.facePose();
    this.eyelidTransforms?.reset();
    this.eyelidMaterials?.reset();
    applyEyeBindings(this.sourceEyes);
    this.objects.updateMatrixWorld(true);this.select(this.selected);this.reportMotion();
  }
  private rigSlot(object:THREE.Object3D):number|undefined{
    for(let parent:THREE.Object3D|null=object;parent;parent=parent.parent){
      const rig=this.motionRigs.find(entry=>entry.object===parent);
      if(rig)return rig.faceSlot;
    }
  }
  private advanceMotion(){
    if(!this.motionActive||!this.motionPlaying||!this.motionAllowed||!this.motion)return;
    const next=Math.floor((performance.now()-this.motionClock)*this.motion.fps/1000)%this.motion.frames.length;
    if(next!==this.motionFrame){this.motionFrame=next;this.applyMotion();this.reportMotion();}
  }
  private applyMotion(){
    if(!this.motionActive||!this.motion||!this.motionRig)return;
    const frame=this.motion.frames[this.motionFrame];
    for(const rig of this.trackedBlocks)rig.update(frame);
    this.imagery?.setFrame(this.motionFrame);
    this.retouch?.track(frame.positions);
    if(this.compiledWarp)this.warpPositions=frame.positions;
    applyFaceSurfaces(this.firstFaceSurfaces,frame);
    applyFacePositions(this.facePositions,frame.positions);
    this.landmarkMotion?.update(frame.positions,frame.matrix,1000*this.motionFrame/this.motion.fps);
    this.surfacePatches?.facePose(frame.matrix);
    this.eyelidTransforms?.update(frame.positions,this.surfacePatches?.usesBlink||this.screenCanvas?.usesBlink,frame.matrix);
    this.eyelidMaterials?.update(frame.positions);
    applyEyeBindings(this.sourceEyes,frame);
    // Original 1458dbdc0 writes the global face transform; inheriting the saved
    // Focal Distance parent here would apply an additional 0.536 m translation.
    for(const rig of this.motionRigs){
      rig.object.visible=rig.faceSlot===0&&rig.visible;
      if(rig.faceSlot!==0)continue;
      const world=this.core!.faceScene(frame.matrix,rig.base.elements);
      applyTrackedWorldTransform(rig.object,new THREE.Matrix4().fromArray(world));
    }
    if(this.scriptPositions)this.scriptPositions.apply(this.scriptPositions.bindings,new THREE.Matrix4().fromArray(this.core!.faceScene(frame.matrix,new THREE.Matrix4().elements)),1000*this.motionFrame/this.motion.fps);
    this.objects.updateMatrixWorld(true);this.selection?.update();
    if(this.imagery&&(this.extractions.size||(this.facePaint?.sourceCount??0)>0||this.solidColorPaint.length||this.warheadMakeupPaint.length)){
      const projection=this.core!.cameraProjection(recordedCameraRequest(this.motion,frame,this.motion.capture.width,this.motion.capture.height,this.cameraClipping!));
      const matrix=new THREE.Matrix4().fromArray(projection.perspective);
      if(this.extractions.size){
        for(const {bake,source} of this.extractions.values())if(this.rigSlot(source)===0)bake.render(this.renderer,frame.positions,new THREE.Matrix4().multiplyMatrices(matrix,source.matrixWorld),projection.video_texture_scale,this.imagery.source);
        this.bindExtractionTextures(true);
      }
      if(this.facePaint?.sourceCount)this.facePaint.updateFrame(matrix,projection.video_texture_scale,this.imagery.source,id=>this.extractions.get(id)?.bake.target.texture??this.sourceFileTextures.get(id));
      this.bindSolidColorPaint(matrix,projection.video_texture_scale,this.imagery.source);
      this.bindWarheadMakeupPaint(matrix,projection.video_texture_scale,this.imagery.source);
    }
    this.updateRecordedCamera();
  }
  private bindExtractionTextures(active:boolean){
    for(const {material,recovered,textureId,role} of this.extractionMaterials){
      const texture=active?this.extractions.get(textureId)!.bake.target.texture:null;
      if(role==='diffuse'){
        if(material.map!==texture){material.map=texture;material.needsUpdate=true;}
        if(recovered)setDefaultDiffuseTexture(recovered,texture);
      }else if(material instanceof THREE.MeshPhongMaterial||material instanceof THREE.MeshStandardMaterial){
        if(material.emissiveMap!==texture){material.emissiveMap=texture;material.needsUpdate=true;}
        if(recovered){
          recovered.uniforms.defaultEmissiveTexture.value=texture;
          recovered.uniforms.defaultEmissivePresent.value=texture!==null;
        }
      }
    }
  }
  /** A source face may feed a different face, mesh or plane material. Register
   * only exact face-image IDs; packaged texture roles use their own loader. */
  private recordFaceExtractionBindings(project:Project,material:THREE.Material,source:PreviewMaterial,nodeName:string,status:RenderStatus){
    if(source.kind==='color_paint')return;
    const base=this.materialBases.get(material)??material;
    const recovered=this.materialPairs.get(base);
    const owner=project.nodes.find(n=>n.id===source.source_node_id);
    const props=owner&&JSON.parse(owner.properties_json);
    const id=source.diffuse_texture_id;
    const authoredPair=!project.preview.compiled_document&&id?.startsWith('image_sourced_texture_model:')&&
      props?.lightingEnabled===true&&props.isDiffuseTextureIdentifierEnabled===true&&props.diffuseTextureName===id&&
      props.emissiveEnabled===true&&props.isEmissiveTextureIdentifierEnabled===true&&props.emissiveTextureName===id;
    const emission=authoredPair?id:source.emissive_face_texture_id;
    for(const [role,textureId] of [
      ['diffuse',source.diffuse_texture_id],['emissive',emission],
    ] as const){
      if(!textureId?.startsWith('image_sourced_texture_model:'))continue;
      const hostMap=base instanceof THREE.MeshBasicMaterial||base instanceof THREE.MeshPhongMaterial||base instanceof THREE.MeshStandardMaterial;
      const hostEmission=base instanceof THREE.MeshPhongMaterial||base instanceof THREE.MeshStandardMaterial;
      const uv=id===emission&&props&&faceSlotUv(props[role+'TextureTransform']);
      if((!uv&&!identityDiffuseTransform(source))||!hostMap||(role==='emissive'&&!hostEmission)||!this.extractions.has(textureId)||
        (role==='diffuse'&&recovered&&recovered.userData.sparkDiffuseTextureId!==textureId)){
        status.errors.push(`${nodeName}: ${role} face texture binding is not supported by the recorded extraction adapter.`);
        continue;
      }
      if(this.extractionMaterials.some(item=>item.material===base&&item.role===role&&item.textureId===textureId))continue;
      if(uv)bindFaceSlotUv(base,role,uv);
      this.extractionMaterials.push({material:base as THREE.MeshBasicMaterial|THREE.MeshPhongMaterial|THREE.MeshStandardMaterial,
        recovered:role==='diffuse'||recovered?.userData.sparkEmissiveTextureId===textureId?recovered:undefined,textureId,role});
    }
  }
  setPresentation(enabled:boolean){this.presentation=enabled;this.grid.visible=this.editorGrid&&!enabled&&!this.cameraView;this.instructions.setPresentation(enabled);}
  get patchClockSeconds(){return this.simulatorTimeSeconds??Math.max(0,(performance.now()-this.gestureClockStart)/1000);}
  setEditorNavigation(pan:number,orbit:number,zoom:number,invert:boolean,animated:boolean,energySaving:boolean){
    this.controls.panSpeed=1+pan/10;this.controls.rotateSpeed=1+orbit/10;this.controls.zoomSpeed=(1+zoom/10)*(invert?-1:1);
    this.animateViewChanges=animated;this.energySaving=energySaving;
  }
  private advanceOrbit(now:number){
    const a=this.orbitAnimation;if(!a)return;
    const t=Math.min(1,Math.max(0,(now-a.started)/180)),smooth=t*t*(3-2*t);
    this.camera.position.copy(a.direction).applyQuaternion(new THREE.Quaternion().identity().slerp(a.rotation,smooth)).multiplyScalar(a.distance).add(this.controls.target);
    if(t===1)this.orbitAnimation=undefined;
  }
  setEditorGrid(enabled:boolean){
    this.editorGrid=enabled;
    this.grid.visible=enabled&&!this.presentation&&!this.cameraView;
  }
  setEditorMode2D(enabled:boolean){
    if(enabled===Boolean(this.previous3DView))return;
    this.orbitAnimation=undefined;
    if(enabled){
      this.previous3DView={position:this.camera.position.clone(),target:this.controls.target.clone(),
        orthographic:this.orthographic,cameraView:this.cameraView};
      this.setViewDirection('Front',false);
      this.setOrthographic(true);
      this.controls.enableRotate=false;
    }else{
      const saved=this.previous3DView!;
      this.previous3DView=undefined;
      this.controls.enableRotate=true;
      this.orthographic=saved.orthographic;
      this.camera.position.copy(saved.position);
      this.controls.target.copy(saved.target);
      this.controls.update();
      if(saved.cameraView&&!this.cameraView)this.toggleCameraView();
    }
    if(this.authoring)this.authoring.gizmo.showZ=!enabled;
    this.renderFrame();
  }
  moveEditorCamera(direction:string){
    const axes:Record<string,[number,number,number]>={forward:[0,0,-1],backward:[0,0,1],left:[-1,0,0],right:[1,0,0],up:[0,1,0],down:[0,-1,0]};
    const axis=axes[direction];
    if(!axis)return;
    this.orbitView();
    const distance=Math.max(this.camera.near*2,this.camera.position.distanceTo(this.controls.target))*.1;
    const delta=new THREE.Vector3(...axis).applyQuaternion(this.camera.quaternion).multiplyScalar(distance);
    this.camera.position.add(delta);
    this.controls.target.add(delta);
    this.controls.update();
  }
  setLighting(mode:string){
    this.lightingDirty=true;
    if(!['studio','source','recovered'].includes(mode))throw new Error('Unknown lighting mode');
    this.nativeLighting.value=mode!=='studio';
    this.lighting=mode;this.studioLights.visible=mode==='studio';this.scene.environment=mode==='studio'?this.environment:null;
    for(const light of this.sourceLights)light.visible=mode!=='studio';
    this.savedEnvironments?.setEnabled(mode!=='studio');
    if(this.classic instanceof CompiledSceneRuntime&&this.classic.environments!==this.savedEnvironments){
      this.classic.environments.setEnabled(mode==='recovered');
    }
    const recovered=mode==='recovered'&&!this.classicFailed;
    this.objects.traverse(object=>{if(object instanceof THREE.Mesh){
      const choose=(material:THREE.Material)=>{
        const base=this.materialBases.get(material)??material;
        const alternate=recovered&&this.materialPairs.get(base);
        if(!alternate||(object.userData.particleEmitter&&!alternate.userData.sparkParticle))return base;
        return alternate;
      };
      object.material=Array.isArray(object.material)?object.material.map(choose):choose(object.material);
    }});
  }
  private createParticleDraw(geometry:THREE.BufferGeometry,material:THREE.Material,id:string,billboarding=false){
    const base=this.materialBases.get(material)??material;
    const alternate=this.materialPairs.get(base);
    const draw=new ParticleDraw(this.core!,geometry,base,id,billboarding,alternate);
    if(material===alternate&&alternate.userData.sparkParticle)draw.mesh.material=alternate;
    return draw;
  }
  setOrthographic(enabled:boolean){
    this.orbitView();
    this.orthographic=enabled;
    this.lightingDirty=true;
    this.renderFrame();
  }
  private editorCamera(){
    if(!this.orthographic||this.cameraView||this.presentation)return this.camera;
    const ortho=this.orthographicCamera;
    const halfHeight=Math.max(this.camera.near,this.camera.position.distanceTo(this.controls.target))
      *Math.tan(THREE.MathUtils.degToRad(this.camera.getEffectiveFOV()/2));
    ortho.top=halfHeight;ortho.bottom=-halfHeight;
    ortho.right=halfHeight*this.camera.aspect;ortho.left=-ortho.right;
    ortho.near=this.camera.near;ortho.far=this.camera.far;
    ortho.position.copy(this.camera.position);ortho.quaternion.copy(this.camera.quaternion);
    ortho.updateProjectionMatrix();ortho.updateMatrixWorld();
    return ortho;
  }
  getEditorRulerState(canvases:readonly RulerCanvas[]){
    if(!this.orthographic||this.presentation||this.cameraView)return;
    const camera=this.orthographicCamera;
    if(!this.previous3DView)return measureEditorRuler(camera,this.selection);
    const selected=this.nodeGroups.get(this.selected);
    let candidate=canvases[0];
    for(let o:THREE.Object3D|null=selected??null;o;o=o.parent){
      const owned=canvases.find(c=>c.id===o!.userData.sourceId);
      if(owned){candidate=owned;break;}
    }
    const object=candidate&&this.nodeGroups.get(candidate.id);
    return measureEditorRuler(camera,this.selection,object?{object,...candidate}:undefined);
  }
  /** Also used by deterministic frame capture; update saved lights after pose/camera changes. */
  renderFrame(){
    this.renderContents();
    if(this.cameraView)this.finalAntialias?.draw(this.renderer);
  }
  private renderContents(){
    this.instructions.sample(this.simulatorTimeSeconds);
    this.renderedFrames++;
    this.screenCanvas?.step(this.patchClockSeconds,this.eyelidTransforms?.blinkCount);
    this.surfacePatches?.cameraImage((this.cameraView?this.simulatorBackdrop:this.simulatorImage)??
      this.liveImagery?.source??this.screenVideo?.texture??null);
    if(this.gestureTransforms?.animated&&this.simulatorTimeSeconds!==undefined)this.gestureTransforms.step(this.simulatorTimeSeconds);
    this.surfacePatches?.step(this.patchClockSeconds,this.eyelidTransforms?.blinkCount);
    const camera=this.editorCamera();
    if(this.guideReport){
      if(this.guideWire&&this.guideTarget){
        this.guideWire.visible=!this.cameraView&&!this.presentation&&this.selectedGuideEnabled(this.guideTarget)&&this.visible(this.guideTarget);
        if(this.guideWire.visible&&!(this.guideWire instanceof THREE.SkeletonHelper)){
          this.guideTarget.updateWorldMatrix(true,false);
          this.guideWire.matrix.copy(this.guideTarget.matrixWorld);this.guideWire.matrixWorldNeedsUpdate=true;
        }
      }
      const spacing=(this.grid===this.studioFloor?100:50)*this.grid.scale.x;
      const view=this.cameraView?'Camera':'User (Sharing)';
      const key=camera.quaternion.toArray().map(v=>v.toFixed(4)).join(',')+'|'+spacing+'|'+view+'|'+this.sourceCamera.direction;
      if(key!==this.lastGuidePose){
        this.lastGuidePose=key;this.guideReport(camera.quaternion.clone().invert(),spacing,view,this.sourceCamera.direction==='back'?'Back':'Front');
      }
    }
    if(this.authoring && this.authoring.gizmo.camera!==camera)this.authoring.gizmo.camera=camera;
    if(this.feedback&&this.cameraView){
      const video=this.screenVideo,texture=video?.texture??this.simulatorBackdrop;
      if(texture){
        this.feedback.draw(this.renderer,texture,video?video.video.currentTime:this.simulatorTimeSeconds??0);
        return;
      }
    }
    if(this.screenVideo){
      this.screenCanvas?.setView(true);
      if(this.screenCanvas)this.screenCanvas.draw(this.renderer,{scene:this.scene,camera:this.camera,plate:this.screenVideo.scene});
      else this.renderer.render(this.screenVideo.scene,this.camera);
      return;
    }
    if(this.lighting==='recovered'&&this.classic&&!this.classicFailed&&(!this.presentation||!this.liveTracking||this.lightingDirty)){
      this.lightingDirty=false;
      this.objects.updateMatrixWorld(true);
      try{this.recoveredLightState=this.classic.update(camera,id=>{const object=this.nodeGroups.get(id);return object?{globalMatrix:object.matrixWorld.elements,visible:this.visible(object)}:undefined;});}
      catch(error){
        this.recoveredLightState=undefined;
        this.classicFailed=true;this.setLighting(this.lighting);
        if(this.renderStatus){this.renderStatus.errors.push('Recovered lighting unavailable: '+(error instanceof Error?error.message:String(error)));this.onStatus({...this.renderStatus});}
      }
    }
    const occluder=this.tinselFaceDepth;
    this.screenCanvas?.setView(this.cameraView);
    if(!occluder){
      if(this.cameraView&&this.screenCanvas)this.screenCanvas.draw(this.renderer,{scene:this.scene,camera});
      else this.renderer.render(this.scene,camera);
      return;
    }
    const keep=new Set<THREE.Object3D>();
    let object:THREE.Object3D|null=occluder;
    while(object){keep.add(object);object=object.parent;}
    const hidden:THREE.Object3D[]=[];
    this.scene.traverse(item=>{if(item!==this.scene&&item.visible&&!keep.has(item)){hidden.push(item);item.visible=false;}});
    const previous=occluder.material;
    occluder.material=this.tinselFaceDepthMaterial;
    const autoClear=this.renderer.autoClear;
    this.renderer.autoClear=false;
    try{
      this.renderer.clear(true,true,false);
      this.renderer.render(this.scene,camera);
      occluder.material=previous;
      for(const item of hidden)item.visible=true;
      this.renderer.clear(true,false,false);
      this.renderer.render(this.scene,camera);
    }finally{
      occluder.material=previous;
      for(const item of hidden)item.visible=true;
      this.renderer.autoClear=autoClear;
    }
  }
  private visible(object:THREE.Object3D):boolean{let current:THREE.Object3D|null=object;while(current){if(!current.visible)return false;current=current.parent;}return true;}
  stepTransformAnimation(elapsedMs:number){
    if(!this.transformAnimation||!this.core)return [];
    this.lastAnimationMs=elapsedMs;
    return this.transformAnimation.apply(this.nodeGroups,this.core,elapsedMs);
  }
  /** Preserve the diagnostics that earlier recording tools call. */
  stepMaskToWig(elapsedMs:number){
    const found=this.stepTransformAnimation(elapsedMs).find(row=>row.field==='position');
    return found?{...found,position:found.value}:null;
  }
  stepChandeliriumSpin(elapsedMs:number){
    const found=this.stepTransformAnimation(elapsedMs).filter(row=>row.field==='rotation');
    return found.length?found.map(row=>({name:row.name,progress:row.progress,rotation:row.value})):null;
  }
  /** Explicit clock entry for deterministic playback/capture, in milliseconds. */
  stepParticles(elapsedMs:number){
    if(!this.particles||this.particleFailed)return;
    try{
      const camera=this.editorCamera();this.objects.updateMatrixWorld(true);camera.updateMatrixWorld(true);
      const matrices=new Map(Array.from(this.particleDraws.keys(),id=>[id,this.nodeGroups.get(id)!.matrixWorld.elements]));
      const frames=this.particles.step(Math.round(elapsedMs*1e6),matrices,this.eyelidTransforms?.particleOverrides,this.simulatorTimeSeconds!==undefined);
      for(const frame of frames){
        const draw=this.particleDraws.get(frame.id)!,emitter=this.nodeGroups.get(frame.id)!;
        let view=camera.matrixWorldInverse;
        if(!frame.worldSpace)view=new THREE.Matrix4().multiplyMatrices(view,emitter.matrixWorld);
        draw.update(frame,view.elements,camera.projectionMatrix.elements,this.visible(emitter));
      }
    }catch(error){
      this.particleFailed=true;for(const draw of this.particleDraws.values())draw.mesh.visible=false;
      if(this.renderStatus){this.renderStatus.particleEmitters=0;this.renderStatus.errors.push('Particle playback stopped: '+(error instanceof Error?error.message:String(error)));this.onStatus({...this.renderStatus});}
    }
  }
  private clear(){
    this.finalAntialias?.dispose();this.finalAntialias=undefined;
    for(const rig of this.trackedBlocks.splice(0))rig.dispose();
    this.clearGuideWire();
    this.simulatorTimeSeconds=undefined;this.particleSimulatorTimeSeconds=undefined;
    if(this.screenHandlesPinch)this.renderer.domElement.style.setProperty('touch-action','none');
    this.releaseLegacyAlpha?.();this.releaseLegacyAlpha=undefined;
    this.legacyMaterialImages?.dispose();this.legacyMaterialImages=undefined;
    this.surfacePatches?.dispose();this.surfacePatches=undefined;
    this.eyelidTransforms=undefined;
    this.eyelidMaterials=undefined;
    this.gestureTransforms=undefined;this.bodyMotion=undefined;this.startingPose.clear();
    this.screenCanvas?.dispose();this.screenCanvas=undefined;
    this.feedback?.dispose();this.feedback=undefined;
    this.authoring?.select('');
    this.motionLoadRequest++;this.motionLoading=false;
    for(const face of this.authoredFaces)face.dispose();this.authoredFaces.clear();
    for(const draw of this.particleDraws.values())draw.dispose();this.particleDraws.clear();this.particles=undefined;this.particleFailed=false;
    this.particleBindings.clear();this.particleIdentity='';this.particleDefinitionValues='';
    // Restore bases before traversing so each material has exactly one owner.
    for(const material of this.materialPairs.keys())material.dispose();
    this.objects.traverse(object=>{if(object instanceof THREE.Mesh){
      const base=(m:THREE.Material)=>this.materialBases.get(m)??m;
      object.material=Array.isArray(object.material)?object.material.map(base):base(object.material);
    }});
    const pairedBases=new Set(this.materialPairs.keys());
    this.classic?.dispose();this.classic=undefined;this.materialPairs.clear();this.materialBases.clear();this.classicFailed=false;this.recoveredLightState=undefined;this.renderStatus=undefined;
    this.savedEnvironments?.dispose();this.savedEnvironments=undefined;
    this.retouch?.dispose();this.retouch=undefined;
    this.compiledImages?.dispose();this.compiledImages=undefined;
    this.textureSequences?.dispose();this.textureSequences=undefined;
    for(const texture of new Set(this.sourceFileTextures.values()))texture.dispose();this.sourceFileTextures.clear();
    for(const texture of new Set([...this.sourceFileNormalMaps.values()].map(value=>value.texture)))texture.dispose();this.sourceFileNormalMaps.clear();
    this.transformAnimation=undefined;this.animationClock=0;this.lastAnimationMs=undefined;
    this.tinselMaterials?.dispose();this.tinselMaterials=undefined;
    if(this.compiledWarp){
      this.scene.background=null;this.compiledWarp.pass.dispose();this.compiledWarp.mask.dispose();for(const surface of this.compiledWarp.surfaces)surface.shape.dispose();
      this.compiledWarp=undefined;this.warpPositions=undefined;
    }
    if(this.scene.background&&this.tinselWarp)this.scene.background=null;
    for(const surface of this.tinselWarpSurfaces)if(surface.neutral!==surface.mesh.geometry)surface.neutral.dispose();
    this.tinselWarp?.dispose();this.tinselWarp=undefined;this.tinselWarpSurfaces=[];this.tinselFaceDepth=undefined;
    this.facePaint?.clear();this.facePaint=undefined;this.paintCamera.dispose();this.solidColorPaint=[];this.resetWarheadMakeupPaint();
    this.fallbackTexture?.dispose();this.fallbackTexture=undefined;
    if(this.liveTracking||this.simulatorImage||this.screenVideo)this.resetMotion();
    this.compiledCameraCanvas=false;
    this.warheadMakeupPaint=[];
    this.extractionMaterials=[];for(const {bake} of this.extractions.values())bake.dispose();this.extractions.clear();
    const releasedMotion=new Set<THREE.BufferGeometry>();
    for(const {mesh,neutral} of this.motionMeshes)if(mesh.geometry!==neutral&&!releasedMotion.has(mesh.geometry)){mesh.geometry.dispose();releasedMotion.add(mesh.geometry);if(!neutral.userData.preservedAsset)neutral.dispose();}
    this.landmarkMotion=undefined;
    this.motionMeshes=[];this.firstFaceSurfaces=[];this.motionRig=undefined;this.motionRigs=[];this.trackedEyes=[];this.sourceEyes=[];this.surfaceExpression=undefined;this.motionAllowed=false;
    if(this.selection){this.scene.remove(this.selection);this.selection.geometry.dispose();(this.selection.material as THREE.Material).dispose();this.selection=undefined;}
    const materials=new Set<THREE.Material>();
    this.objects.traverse(child=>{if(child instanceof THREE.SkinnedMesh)child.skeleton.dispose();});
    this.objects.traverse(child=>{if(child instanceof THREE.Mesh){if(!child.geometry.userData.preservedAsset)child.geometry.dispose();for(const m of Array.isArray(child.material)?child.material:[child.material])materials.add(m);}});
    for(const material of materials)if(!pairedBases.has(material))material.dispose();this.objects.clear();this.sourceLights.clear();this.nodeGroups.clear();this.sourceCamera.clear();
    this.sparkPointAttenuationPacked=undefined;
  }
  private bindSolidColorPaint(projection:THREE.Matrix4,scale:readonly number[],camera:THREE.Texture){
    if(!this.solidColorPaint.length)return;
    if(!projection.elements.every(Number.isFinite)||scale.length!==2||!scale.every(Number.isFinite))return;
    const sampler=this.paintCamera.sample(camera,this.classic instanceof CompiledSceneRuntime?this.classic.profile.requiredSdkVersion:undefined,
      this.compiledWarp?.mask.userData.sparkCompiledWarpMask?.version);
    for(const material of this.solidColorPaint){
      (material.uniforms.paintVideoProjection.value as THREE.Matrix4).copy(projection);
      (material.uniforms.paintVideoScale.value as THREE.Vector2).fromArray(scale);
      material.uniforms.paintCameraTexture.value=material.userData.sparkMaterialFamily==='colorPaintMissingDiffuse'?camera:sampler;
      material.uniforms.paintActive.value=true;
    }
  }
  private resetSolidColorPaint(){
    this.paintCamera.dispose();
    for(const material of this.solidColorPaint){
      material.uniforms.paintCameraTexture.value=null;
      material.uniforms.paintActive.value=false;
    }
  }
  private bindWarheadMakeupPaint(projection:THREE.Matrix4,scale:readonly number[],camera:THREE.Texture){
    if(!projection.elements.every(Number.isFinite)||scale.length!==2||!scale.every(Number.isFinite))return;
    for(const material of this.warheadMakeupPaint){
      (material.uniforms.paintVideoProjection.value as THREE.Matrix4).copy(projection);
      (material.uniforms.paintVideoScale.value as THREE.Vector2).fromArray(scale);
      material.uniforms.paintCameraTexture.value=camera;
      material.uniforms.paintActive.value=true;
    }
  }
  private resetWarheadMakeupPaint(){
    for(const material of this.warheadMakeupPaint){
      material.uniforms.paintCameraTexture.value=null;
      material.uniforms.paintActive.value=false;
    }
  }
  private material(value:PreviewMaterial,geometry:THREE.BufferGeometry,block?:{textures:Map<string,THREE.Texture>;normals:Map<string,{texture:THREE.Texture;scale:number}>;nativeTextureBindings:Map<string,Record<string,string>>}):THREE.Material{
    if(value.omitted_features.some(f=>['compiledColorPaintSolid','compiledColorPaintFile','compiledColorPaintMissingDiffuse'].includes(f))){
      const id=value.image_textures?.diffuse?.texture_id;
      const image=id?this.compiledImages?.paintSampler(id):undefined;
      const material=createCompiledColorPaintMaterial(this.core!,value,image,geometry.hasAttribute('paintBasePosition'));
      this.solidColorPaint.push(material);
      return material;
    }
    if(value.kind==='color_paint'){
      const recovered=this.facePaint?.create(value,geometry);
      if(recovered)return recovered;
    }
    // v181's default-material uniform writer takes three diffuse components
    // and sets column[2].w to 1. Transparency is its own output multiplier.
    const authoredClassic=!!block&&value.kind==='phong';
    const opacity=authoredClassic?value.opacity:value.opacity*value.color[3];
    const blend=sourceBlendOptions(value.blend_mode,true);
    // Replace's captured descriptor disables blending, so a stored transparency
    // below 1 does not composite. The jaw pieces stay on that opaque path.
    // Face extractions use the opaque draw list. Packaged image textures use
    // their material's blend mode, including the alpha channel of a new PNG.
    const textures=block?.textures??this.sourceFileTextures;
    const nativeBindings=value.texture_bindings??block?.nativeTextureBindings.get(value.source_node_id)??this.sourceNativeTextureBindings.get(value.source_node_id)??{};
    const diffuseTextureId=value.diffuse_texture_id??nativeBindings.diffuseTextureName;
    const sourceMultiplyTexture=nativeBindings.multiplyTextureName?textures.get(nativeBindings.multiplyTextureName):undefined;
    const sourceFile=(!block?this.textureSequences?.textures.get(value.source_node_id):undefined)??textures.get(value.source_node_id)??(diffuseTextureId?textures.get(diffuseTextureId):undefined);
    const faceExtractOpaque=!!diffuseTextureId&&value.blend_mode==='alpha'&&!sourceFile&&!value.omitted_features.includes('blockEyeColorSdfDiffuse');
    if(faceExtractOpaque)blend.transparent=false;
    const common={color:rgb(value.color,value.color_encoding),opacity,...blend,
      side:value.double_sided||value.cull_mode==='none'?THREE.DoubleSide:value.cull_mode==='front'?THREE.BackSide:THREE.FrontSide,
      depthTest:value.depth_test,depthWrite:value.depth_write,alphaTest:value.alpha_test};
    const lit={...common,emissive:rgb(value.emissive,value.color_encoding),emissiveIntensity:value.emissive_strength};
    let material:THREE.Material;
    if(value.kind==='pbr'){
      const surface={...lit,metalness:value.metallic,roughness:value.roughness,
        vertexColors:sparkPbrVertexColorEnabled(value.vertex_color_enabled,geometry.hasAttribute('color'))};
      const standard=value.clearcoat
        ?new THREE.MeshPhysicalMaterial({...surface,clearcoat:value.clearcoat.strength,clearcoatRoughness:value.clearcoat.roughness})
        :new THREE.MeshStandardMaterial(surface);
      standard.userData.sparkSourceMaterialId=value.source_node_id;
      if(!block)this.savedEnvironments?.apply(standard,value.source_node_id);
      material=standard;
    }else if(value.kind==='unlit')material=new THREE.MeshBasicMaterial(common);
    else {
      // Specular must be explicit: Three.js MeshPhongMaterial defaults to 0x111111,
      // which contradicts compiled/Gaze black specularFactor (0xff000000). Prefer
      // projected specular_color (factor and/or solid colorTexture product).
      material=new THREE.MeshPhongMaterial({...lit,shininess:value.shininess,
        specular:rgb(value.specular_color??this.sourceNativeSpecularColors.get(value.source_node_id)??[0,0,0,1],value.color_encoding)});
    }
    // eyeColor occluder_mat: opacity 0 packaged; host writes depth only (Tinsel faceMesh2 pattern).
    if(value.omitted_features.includes('blockEyeOccluderDepth'))material.colorWrite=false;
    try{
      if(Object.keys(value.image_textures??{}).length){
        if(!this.compiledImages)throw new Error('Packaged image resources are unavailable');
        this.compiledImages.apply(value,geometry,material as THREE.MeshBasicMaterial|THREE.MeshPhongMaterial|THREE.MeshStandardMaterial);
      }
      const fileTexture=sourceFile;
      if(fileTexture&&geometry.hasAttribute('uv')&&'map' in material){
        const host=material as THREE.MeshBasicMaterial|THREE.MeshPhongMaterial|THREE.MeshStandardMaterial;
        host.map=fileTexture;
        const premultiplied=diffuseTextureId&&textures.get(sourceAlphaSlot(diffuseTextureId));
        if(premultiplied&&host instanceof THREE.MeshBasicMaterial)applyAuthoredDiffuse(host,premultiplied);
      }
      const multiplyAlpha=textures.get(sourceMultiplyAlphaSlot(value.source_node_id));
      if(multiplyAlpha&&geometry.hasAttribute('uv')&&'alphaMap' in material){
        const host=material as THREE.MeshBasicMaterial|THREE.MeshPhongMaterial|THREE.MeshStandardMaterial;
        host.alphaMap=multiplyAlpha;host.needsUpdate=true;
      }
      const fileEmission=textures.get(sourceEmissiveSlot(value.source_node_id));
      if(fileEmission&&geometry.hasAttribute('uv')&&'emissiveMap' in material){
        (material as THREE.MeshPhongMaterial|THREE.MeshStandardMaterial).emissiveMap=fileEmission;
      }
      const fileNormal=(block?.normals??this.sourceFileNormalMaps).get(value.source_node_id);
      if(fileNormal&&material instanceof THREE.MeshStandardMaterial&&geometry.hasAttribute('uv')){
        material.normalMap=fileNormal.texture;
        material.normalScale.setScalar(fileNormal.scale);
        material.needsUpdate=true;
      }
      if(value.omitted_features.includes('blockEyeColorSdfDiffuse')&&geometry.hasAttribute('uv')&&'map' in material){
        const key=diffuseTextureId?.startsWith('eyecolor-sdf:')
          ?diffuseTextureId.slice('eyecolor-sdf:'.length):undefined;
        const bake=key?getEyeColorSdfTexture(key):authoredSignalTexture(value);
        if(bake){
          const data=new Uint8Array(bake.rgba);
          const map=new THREE.DataTexture(data,bake.size,bake.size,THREE.RGBAFormat);
          map.minFilter=map.magFilter=THREE.LinearFilter;
          map.colorSpace=THREE.SRGBColorSpace;
          map.needsUpdate=true;
          map.flipY=false;
          const host=material as THREE.MeshBasicMaterial|THREE.MeshPhongMaterial|THREE.MeshStandardMaterial;
          host.map=map;
          host.color=new THREE.Color(1,1,1);
          host.needsUpdate=true;
        }
      }
    }catch(error){material.dispose();throw error;}
    if(this.sparkPointAttenuationPacked&&
      (material instanceof THREE.MeshStandardMaterial||material instanceof THREE.MeshPhongMaterial)){
      bindSparkPointAttenuation(material,this.sparkPointAttenuationPacked);
    }
    // Keep unsupported image combinations on the host material so they don't
    // lose their texture when entering the recovered shader path.
    const extractedFaceImage=!!diffuseTextureId&&this.extractions.has(diffuseTextureId);
    const expression=!block&&geometry.hasAttribute('uv')&&this.surfaceExpression?.(value.source_node_id,material);
    if(!block&&this.solidDefaults.has(value.source_node_id)&&material instanceof THREE.MeshPhongMaterial&&
        !material.map&&!material.emissiveMap&&!material.normalMap&&!material.alphaMap)
      bindDefaultLighting(material,this.nativeLighting);
    if(expression===null)return material; // animated expression binds to this host after scene assembly
    if(expression){bindSurfaceDiffuse(material,expression);return material;}
    const profile=this.classic instanceof CompiledSceneRuntime?this.classic.profile:undefined;
    const imageCount=Object.keys(value.image_textures??{}).length;
    const packaged=(profile?.name==='sdk133-standard-directional'||profile?.name==='sdk170-textured-standard')&&
      material instanceof THREE.MeshPhongMaterial&&imageCount===1&&value.image_textures?.diffuse?.texture_id?material.map:null;
    const compiledExtraction=profile?.name==='sdk148-extracted-face-specular'||
      profile?.requiredSdkVersion==='171.0'&&diffuseTextureId===value.emissive_face_texture_id;
    if(!block&&this.classic&&!value.clearcoat&&(!imageCount||packaged)&&(!extractedFaceImage||compiledExtraction)){
      try{
        const recovered=this.classic.create(value,geometry,undefined,packaged??sourceFile,this.sourceFileTextures.get(sourceEmissiveSlot(value.source_node_id)),sourceMultiplyTexture);
        if(recovered){this.materialPairs.set(material,recovered);this.materialBases.set(recovered,material);if(this.lighting==='recovered'&&!this.classicFailed)return recovered;}
      }catch(error){this.renderStatus?.errors.push(`${value.name}: ${error instanceof Error?error.message:String(error)}`);}
    }
    return material;
  }
  select(id:string){
    this.selected=id;
    const target=this.nodeGroups.get(id);
    this.authoring?.select(id,this.cameraView||this.motionRigs.some(r=>r.object===target)||this.trackedEyes.some(r=>r.object===target)?undefined:target);
    if(this.selection){this.scene.remove(this.selection);this.selection.geometry.dispose();(this.selection.material as THREE.Material).dispose();this.selection=undefined;}
    this.clearGuideWire();
    const object=this.nodeGroups.get(id);if(object){
      const box=new THREE.Box3().setFromObject(object);
      if(!box.isEmpty()){this.selection=new THREE.BoxHelper(object,0xd5ff9a);this.selection.visible=this.selectedGuideEnabled(object);this.scene.add(this.selection);}
      const kind=guideForModel(object.userData.sourceModel||'');
      if(kind&&this.guideOptions){
        this.guideWire=selectionGuide(kind,object);
        if(this.guideWire){this.guideTarget=object;this.guideWire.matrixAutoUpdate=false;this.scene.add(this.guideWire);}
      }
    }
  }
  private clearGuideWire(){
    if(this.guideWire){this.guideWire.removeFromParent();this.guideWire.geometry.dispose();
      for(const mat of ([] as THREE.Material[]).concat(this.guideWire.material))mat.dispose();}
    this.guideWire=undefined;this.guideTarget=undefined;
  }
  private guideEnabled(kind:GuideOption){return this.guideOptions?.get(kind)??this.showEditorGizmos;}
  private selectedGuideEnabled(object:THREE.Object3D){
    const kind=guideForModel(object.userData.sourceModel||'');return kind?this.guideEnabled(kind):this.showEditorGizmos;
  }
  setGuideFilter(values:ReadonlyMap<GuideOption,boolean>){
    this.guideOptions=values;this.lastGuidePose='';this.setEditorGizmos([...values.values()].some(Boolean));
  }
  setGuideReadout(callback:(orientation:THREE.Quaternion,spacing:number,view:string,direction:string)=>void){this.guideReport=callback;}
  setEditorGizmos(visible:boolean){
    this.showEditorGizmos=visible;
    if(this.cameraOutline)this.cameraOutline.visible=this.guideEnabled('Camera')&&!this.cameraView;
    const selectedObject=this.nodeGroups.get(this.selected);
    if(this.selection)this.selection.visible=!!selectedObject&&this.selectedGuideEnabled(selectedObject)&&this.visible(selectedObject);
  }
  setPickerSelection(targets:ReadonlyArray<{nodeId:string;index:number}>,selected:number){
    for(const target of targets){
      const object=this.nodeGroups.get(target.nodeId);
      if(object)object.visible=target.index===selected;
    }
  }
  setViewDirection(direction:string,animate=this.animateViewChanges){
    const axes:Record<string,[number,number,number]>={
      "Bird's Eye":[.38,.22,1],Left:[-1,0,0],Right:[1,0,0],Front:[0,0,1],Back:[0,0,-1],Top:[0,1,0],Bottom:[0,-1,0],
    };
    const axis=axes[direction];
    if(!axis)return;
    this.orbitView();
    const distance=Math.max(this.controls.target.distanceTo(this.camera.position),this.camera.near*2);
    const targetDirection=new THREE.Vector3(...axis).normalize();this.orbitAnimation=undefined;
    if(animate&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      const direction=this.camera.position.clone().sub(this.controls.target).normalize();
      this.orbitAnimation={direction,rotation:new THREE.Quaternion().setFromUnitVectors(direction,targetDirection),distance,started:performance.now()};
    }else this.camera.position.copy(targetDirection).multiplyScalar(distance).add(this.controls.target);
    this.controls.update();
  }
  private useGrid(grid:THREE.GridHelper){
    if(grid===this.grid)return;
    this.grid.removeFromParent();
    this.grid=grid;
    grid.visible=this.editorGrid&&!this.cameraView&&!this.presentation;
    this.scene.add(grid);
  }
  private frameAuthoringCamera():boolean {
    if(!this.authoring||this.focalDepth<=0)return false;
    this.orbitAnimation=undefined;
    this.orbitView();
    // Two grid vanishing points and the four video-plate corners in capture
    // 010 constrain the orbit independently. The status bar measures 1 m
    // between lines. See verify/measure-reference-grid.py for the fit.
    const depth=this.focalDepth;
    this.controls.target.set(.00090*depth,-.00518*depth,-depth);
    this.camera.position.set(2.41509*depth,1.35383*depth,2.07306*depth);
    this.camera.fov=50.2223;
    this.camera.near=0.001;this.camera.far=1000;this.camera.updateProjectionMatrix();this.controls.update();
    this.studioFloor??=createStudioFloor();
    this.useGrid(this.studioFloor);
    this.grid.position.set(.905,-1.255,-.128);
    return true;
  }
  frame(selected=false){
    this.orbitAnimation=undefined;
    this.orbitView();
    const box=new THREE.Box3();const target=selected?this.nodeGroups.get(this.selected):this.objects;if(!target)return;
    target.updateWorldMatrix(true,true);target.traverse(child=>{if(child instanceof THREE.Mesh&&this.visible(child))box.union(new THREE.Box3().setFromObject(child));});
    if(box.isEmpty()){
      if(!selected)this.frameAuthoringCamera();
      return;
    }
    if(this.grid===this.studioFloor){
      this.useGrid(this.sceneGrid);this.camera.fov=45;
    }
    const center=box.getCenter(new THREE.Vector3());const radius=Math.max(box.getSize(new THREE.Vector3()).length()/2,0.01);
    const fit=radius/Math.sin(THREE.MathUtils.degToRad(this.camera.fov/2))/Math.min(1,this.camera.aspect)*1.12;
    this.camera.position.copy(center).add(new THREE.Vector3(0.38,0.22,1).normalize().multiplyScalar(fit));
    this.controls.target.copy(center);this.camera.near=Math.max(0.0001,fit/1000);this.camera.far=Math.max(100,fit*100);this.camera.updateProjectionMatrix();this.controls.update();
    this.grid.position.set(center.x,box.min.y-radius*0.02,center.z);this.grid.scale.setScalar(Math.max(radius/5,0.005));
  }
  frameFaces(){
    this.orbitView();
    const box=new THREE.Box3();this.objects.updateWorldMatrix(true,true);
    this.objects.traverse(child=>{if(child instanceof THREE.Mesh&&child.userData.neutralFace&&this.visible(child))box.union(new THREE.Box3().setFromObject(child));});
    if(box.isEmpty())return;
    const center=box.getCenter(new THREE.Vector3());const size=box.getSize(new THREE.Vector3());
    const distance=Math.max(size.y,size.x/this.camera.aspect)/2/Math.tan(THREE.MathUtils.degToRad(this.camera.fov/2))*1.3+size.z/2;
    this.camera.position.set(center.x,center.y,center.z+distance);this.controls.target.copy(center);
    this.camera.near=0.0001;this.camera.updateProjectionMatrix();this.controls.update();
  }
  async update(project:Project,selected:string,documentIdentity=project.source_sha256):Promise<void>{
    // Match later edits against the incoming document, before converting
    // legacy material fields for this viewport.
    const inputProject=project;
    this.instructions.load(project);
    if(this.framedDocument===documentIdentity&&this.particles&&!this.particleFailed&&!this.renderStatus?.loading&&this.particleIdentity===particleSceneIdentity(project)){
      try{
        const definitions=project.nodes.filter(n=>this.particleBindings.has(n.id)).map(n=>particleDefinition(n,this.particleBindings.get(n.id)!));
        const values=JSON.stringify(definitions);
        if(values!==this.particleDefinitionValues){
          this.particles.applyDefinitions(definitions);this.particleDefinitionValues=values;
          this.select(selected);return;
        }
      }catch{ /* Full load reports invalid edits and removes stale particle output. */ }
    }
    if(this.framedDocument!==documentIdentity&&this.motionActive)this.resetMotion();
    const generation=++this.generation;this.clear();this.selected=selected;
    const antialias=project.preview.compiled_document?compiledAntialias(project):this.core&&sourceAntialias(project,this.core);
    if(antialias)this.finalAntialias=new ImageAntialias(antialias);
    // v66–73 editable DefaultMaterial stores RGB24. Its matching FBFX
    // expands this to opaque ARGB; transparency is controlled separately.
    if(!project.preview.compiled_document&&project.versions.length===1&&project.versions[0]>=66&&project.versions[0]<=73){
      const colors=new Set(project.nodes.filter(node=>{
        if(node.model!=='defaultMaterial')return false;
        const {diffuseFactor}=JSON.parse(node.properties_json);
        return Number.isInteger(diffuseFactor)&&diffuseFactor>=0&&diffuseFactor<=0xffffff;
      }).map(node=>node.id));
      if(colors.size){
        const materials=Object.fromEntries(Object.entries(project.preview.materials).map(([id,material])=>[
          id,colors.has(material.source_node_id)?{...material,color:[...material.color.slice(0,3),1]}:material,
        ]));
        project={...project,preview:{...project.preview,materials}};
      }
    }
    this.sourceNativeTextureBindings=new Map(Object.values(project.preview.materials).map(material=>[
      material.source_node_id,nativeMaterialTextureBindings(project,material.source_node_id),
    ]));
    this.sourceNativeSpecularColors=new Map();
    for(const material of Object.values(project.preview.materials)){
      const color=nativeSpecularColorTexture(project,material.source_node_id);
      if(color)this.sourceNativeSpecularColors.set(material.source_node_id,color);
    }
    this.solidDefaults=sourceDefaultMaterials(project,this.sourceNativeSpecularColors);
    this.reportMotion();
    const status:RenderStatus={loading:false,meshes:0,triangles:0,requested:project.preview.mesh_instances,errors:[],dynamicFaces:project.preview.dynamic_face_meshes,neutralFaces:0,extractionFaces:0,environmentMaterials:0,recoveredMaterials:0,sourceLights:0,particleEmitters:0};this.renderStatus=status;
    const compiledDocument=project.preview.compiled_document;
    const unresolvedDiffuse=new Map<THREE.Material,string>();
    const sourcePrograms=new Map<THREE.Material,PatchProgram>();
    const programOwners=new Map<PatchProgram,Project>();
    if(!compiledDocument&&this.core){
      const core=this.core,expressions=new Map<string,string|undefined>();
      const animated=new Map<string,PatchProgram>();
      const diffuseErrors=new Map<string,string>();
      this.surfaceExpression=(id,material)=>{
        if(!expressions.has(id)){
          expressions.set(id,undefined);
          const node=project.nodes.find(n=>n.id===id&&n.model==='defaultMaterial');
          if(node)try{
            const program=modernDiffuseProgram(project,core,node);
            if(program&&isStaticSurfaceProgram(program)){
              const patch=new PatchMaterial(core,project,program,1);
              expressions.set(id,patch.surfaceExpression);patch.dispose();
            }else if(program&&!program.terms.some(t=>['screenSize','pinch','panOffset','sampleRandom'].includes(t.op))){
              animated.set(id,program);
            }
          }catch(error){diffuseErrors.set(id,node.name+': '+(error instanceof Error?error.message:String(error)));}
        }
        const issue=diffuseErrors.get(id);
        if(issue)unresolvedDiffuse.set(material,issue);
        const program=animated.get(id);
        if(program){sourcePrograms.set(material,program);return null;}
        return expressions.get(id);
      };
    }
    const compiledGraph=compiledDocument?project.compiled_scenes?.[compiledDocument]:undefined;
    if(compiledDocument&&this.core&&this.presentation){
      const feedback=await ElementFeedback.load(project,this.core);
      if(generation!==this.generation){feedback?.dispose();return;}
      if(feedback){this.feedback=feedback;status.meshes++;status.triangles+=2;}
    }
    if(compiledGraph?.textures.some(texture=>texture.model==='cameraTexture')){
      const canvases=new Set(compiledGraph.objects.filter(node=>node.model==='canvas').map(node=>node.base.identifier));
      this.compiledCameraCanvas=compiledGraph.objects.some(node=>node.model==='image'&&node.parent_identifier!==null&&canvases.has(node.parent_identifier));
    }
    const authoredProcessors=authoredFaceProcessors(project);
    const retouchInputs=retouchSurfaces(project,authoredProcessors);
    let signals:ReturnType<typeof previewLegacySignals>;
    if(this.core&&!project.preview.compiled_document){
      try{
        signals=previewLegacySignals(this.core,project);
        if(signals)project=signals.project;
      }catch(error){status.errors.push('Legacy patch preview: '+(error instanceof Error?error.message:String(error)));}
    }
    const drivers=compiledEyeDrivers(project);
    if(this.core)status.errors.push(...admitPackagedBlockSceneMeshes(this.core,project,drivers));
    const sparkOrder=sparkDrawOrders(project);
    status.requested=project.preview.mesh_instances;
    admitCompiledTexturePaint(project);
    admitCompiledSolidColorPaint(project);
    if(Object.values(project.preview.materials).some(m=>m.kind==='color_paint')){
      try{this.facePaint=new FacePaintMaterials(project,this.core!);}
      catch(error){status.errors.push(error instanceof Error?error.message:String(error));}
    }
    if(compiledDocument)status.errors.push(...project.preview.notes.map(note=>
      note==='Compiled renderingOrder is retained; native draw ordering is not implemented'
        ?'Saved layer group order and object renderingOrder are mapped separately; native cross-queue transparency behavior and dynamic changes remain unverified.'
        :note.replace('layer/render order','dynamic layer changes and native render-pass ordering')));
    this.cameraClipping=undefined;this.cameraKey='';
    const focus=project.preview.nodes.find(node=>node.model.toLowerCase()==='focaldistance');
    this.focalDepth=focus ? -focus.transform.position[2] : 0;
    this.recordedHands=[];
    try{this.cameraClipping=projectCameraClipping(project);}catch(error){status.errors.push(error instanceof Error?error.message:String(error));}
    if(compiledDocument){
      if(retouchInputs.length||CompiledImageTextures.screenTextureIds(project).length||
         Object.values(project.preview.materials).some(m=>Object.keys(m.image_textures??{}).length)){
        status.loading=true;this.onStatus({...status});
        try{
          const images=await CompiledImageTextures.load(project,this.core!,retouchInputs.map(surface=>surface.texture));
          if(generation!==this.generation){images.dispose();return;}
          this.compiledImages=images;status.errors.push(...images.issues);
        }catch(error){if(generation!==this.generation)return;status.errors.push('Compiled images unavailable: '+String(error));}
      }
      try{
        const textures=await loadMissingCompiledSourceTextures(project,this.core!);
        if(generation!==this.generation){for(const texture of textures.values())texture.dispose();return;}
        this.sourceFileTextures=textures;
      }catch(error){if(generation!==this.generation)return;status.errors.push('Packaged source images unavailable: '+(error instanceof Error?error.message:String(error)));}
      try{
        const compiled=new CompiledSceneRuntime(project,this.core!,true);this.classic=compiled;
        this.savedEnvironments=compiled.environments;compiled.environments.setEnabled(this.lighting!=='studio');
        status.environmentMaterials=compiled.environments.size;
        status.errors[0]=compiled.profile.pbrOnly
          ?'Compiled preview offers the recovered classic PBR shader for admitted material nodes. Unsupported material inputs, dynamic layer changes, other project features, environment details and whole-effect appearance remain unverified.'
          :'Compiled preview offers recovered classic/default shaders and archived environment textures. Native output context, environment orientation/mips, dynamic layer changes, scripts and whole-effect appearance remain unverified.';
      }catch(error){
        status.errors.push('Recovered compiled lighting unavailable: '+(error instanceof Error?error.message:String(error)));
        // SDK profiles outside Gaze 178 still keep archived environment pixels on
        // the host MeshStandardMaterial path when a static pair or scene
        // environmentLightSource binding can be resolved.
        try{
          const environments=EnvironmentRuntime.loadCompiled(project,this.core!);
          this.savedEnvironments=environments;environments.setEnabled(this.lighting!=='studio');
          status.environmentMaterials=environments.size;
          status.errors.push(...environments.issues);
          if(environments.size){
            status.errors.push('Compiled host environment textures bound without recovered SDK178 classic shaders. Native orientation/mips and whole-effect appearance remain unverified.');
          }
        }catch(environmentError){
          status.errors.push('Compiled environments unavailable: '+(environmentError instanceof Error?environmentError.message:String(environmentError)));
        }
      }
    }else{
      if(project.package&&(patchMaskedBaseColors(project).length||Object.values(project.preview.materials).some(material=>material.diffuse_texture_id?.startsWith('texture:')||material.diffuse_texture_id?.startsWith('dependent_texture_model:')||material.omitted_features.includes('isBaseColorTextureIdentifierEnabled')||material.omitted_features.includes('isEmissiveTextureIdentifierEnabled')||!!this.sourceNativeTextureBindings.get(material.source_node_id)?.multiplyTextureName))){
        status.loading=true;this.onStatus({...status});
        try{
          const textures=await loadSourceFileTextures(project,this.core!,status.errors);
          if(generation!==this.generation){for(const texture of new Set(textures.values()))texture.dispose();return;}
          this.sourceFileTextures=textures;
        }catch(error){if(generation!==this.generation)return;status.errors.push('Packaged images unavailable: '+(error instanceof Error?error.message:String(error)));}
      }
      if(project.package&&project.nodes.some(n=>n.model==='sequenceTexture')){
        const playback=await loadSourceTextureSequences(project,this.core!,status.errors);
        if(generation!==this.generation){playback.dispose();return;}
        this.textureSequences=playback;
      }
      try{
        const normalMaps=await loadSourceFileNormalMaps(project,this.core!,status.errors);
        if(generation!==this.generation){for(const texture of new Set([...normalMaps.values()].map(value=>value.texture)))texture.dispose();return;}
        this.sourceFileNormalMaps=normalMaps;
      }catch(error){if(generation!==this.generation)return;status.errors.push('Packaged normal maps unavailable: '+(error instanceof Error?error.message:String(error)));}
      const shell=await warheadShellTexture(project);
      if(generation!==this.generation){shell?.texture.dispose();shell?.normalMap?.dispose();return;}
      if(shell){
        this.sourceFileTextures.set(shell.material,shell.texture);
        if(shell.normalMap)this.sourceFileNormalMaps.set(shell.material,{texture:shell.normalMap,scale:shell.normalScale});
      }
      if(Object.values(project.preview.materials).some(material=>material.kind==='pbr'&&material.omitted_features.includes('environmentEnabled'))){
      status.loading=true;this.onStatus({...status});
      try{
        const environments=await EnvironmentRuntime.load(project,this.core!);
        if(generation!==this.generation){environments.dispose();return;}
        // Match setLighting / compiled path: source and recovered both need env.
        this.savedEnvironments=environments;environments.setEnabled(this.lighting!=='studio');
        if(ClassicGazeRuntime.supports(project))this.classic=ClassicGazeRuntime.borrow(project,this.core!,true,environments);
        status.environmentMaterials=environments.size;status.errors.push(...environments.issues);
      }catch(error){if(generation!==this.generation)return;status.errors.push(error instanceof Error?error.message:String(error));}
      }
      if(project.package&&project.versions.includes(161)){
        try{
          const {projectLegacyShading}=await import('./legacy-effect.mjs');
          if(generation!==this.generation)return;
          const core=this.core!;
          const projected=core.import(projectLegacyShading(core.exportNative(project)),'source-shading.arfx');
          this.classic=new CompiledSceneRuntime(projected,core,true,project);
        }catch(error){
          status.errors.push('Source shading projection unavailable: '+(error instanceof Error?error.message:String(error)));
        }
      }
    }
    for(const node of project.nodes){
      if(node.model!=='revival.cube')continue;
      const p=JSON.parse(node.properties_json);const n=(v:unknown,f:number)=>typeof v==='number'&&Number.isFinite(v)?v:f;
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:typeof p.color==='string'?p.color:'#b8ff65',roughness:0.3,metalness:0.18}));
      mesh.position.set(n(p.position?.x,0),n(p.position?.y,0.5),n(p.position?.z,0));mesh.rotation.set(n(p.rotation?.x,0),n(p.rotation?.y,0),n(p.rotation?.z,0));mesh.scale.set(n(p.scale?.x,1),n(p.scale?.y,1),n(p.scale?.z,1));
      mesh.userData.sourceId=node.id;this.objects.add(mesh);this.nodeGroups.set(node.id,mesh);status.meshes++;status.triangles+=12;
    }
    const placeEyes=project.preview.nodes.some(node=>!drivers.get(node.id)?.position&&(node.name==='eyeball_left'||node.name==='eyeball_right'));
    let eyeCenters:{left:THREE.Vector3;right:THREE.Vector3}|undefined;
    const eyeScene=project.preview.compiled_document?project.compiled_scenes?.[project.preview.compiled_document]:undefined;
    if(placeEyes&&this.faces&&eyeScene?.scripting_world_unit==='m'){
      try{eyeCenters=await this.faces.eyeCenters();if(generation!==this.generation)return;}
      catch(error){if(generation!==this.generation)return;status.errors.push('Eye openings unavailable: '+(error instanceof Error?error.message:String(error)));}
    }
    const cameraRestrictions=sourceCameraRestrictions(project);
    let placedEyes=false;
    for(const node of project.preview.nodes){
      const group=node.model==='joint'?new THREE.Bone():new THREE.Group();group.name=node.name;group.userData.sourceId=node.id;group.visible=(cameraRestrictions.get(node.id)?.visibleInPreview??node.visible)&&!sparkOrder.hiddenNodes.has(node.id);group.renderOrder=sparkOrder.layerByNode.get(node.id)??0;
      group.userData.sourceModel=node.model;
      applySourceLocalTransform(group,node.local_matrix);
      if(eyeCenters&&!drivers.get(node.id)?.position&&(node.name==='eyeball_left'||node.name==='eyeball_right')){
        const elements=group.matrix.elements;
        if(elements[12]===0&&elements[13]===0&&elements[14]===0){
          // Original IrisTracking enum: Left=0 uses vertices 119/66 (negative X).
          const center=node.name==='eyeball_left'?eyeCenters.left:eyeCenters.right;
          elements[12]=center.x;elements[13]=center.y;elements[14]=center.z;
          this.trackedEyes.push({object:group,side:node.name==='eyeball_left'?'left':'right',neutral:[center.x,center.y,center.z],baseMatrix:group.matrix.toArray()});
          placedEyes=true;
        }
      }
      this.nodeGroups.set(node.id,group);
    }
    if(placedEyes)status.errors.push('Inline eyeballs use original neutral fallback and recovered live center tracking. Iris position and eye rotation remain unresolved.');
    for(const node of project.preview.nodes){
      const parent=node.parent?this.nodeGroups.get(node.parent):this.objects;
      if(!parent)continue;
      const object=this.nodeGroups.get(node.id)!;
      if(node.model==='handtracker'&&node.parent===focus?.id&&this.focalDepth>0&&this.recordedHands.length<2){
        const gate=new THREE.Group();
        this.recordedHands.push(gate);gate.add(object);
        this.sourceCamera.attach(parent,gate,cameraRestrictions.get(node.id));
      }else this.sourceCamera.attach(parent,object,cameraRestrictions.get(node.id));
    }
    this.sourceEyes=[];
    this.facePositions=facePositionPatches(project,this.nodeGroups,this.sourceEyes);
    this.sourceEyes.push(...bindEyeDrivers(drivers,this.nodeGroups));
    if(signals)this.sourceEyes.push(...bindLegacyEyes(project,signals.document,signals.components,this.nodeGroups));
    this.landmarkMotion=compiledLandmarks(project,this.nodeGroups);
    if(compiledDocument)this.bodyMotion=compiledBodyPositions(project,this.nodeGroups);
    applyEyeBindings(this.sourceEyes);
    this.scriptPositions=undefined;
    if(!compiledDocument&&project.nodes.some(n=>n.model==='script_read_variable_patch_model'||
      n.model==='template_patch_model'&&/builtin\.(?:expSmoothScalar|group\.shaderVectorUnpack|mathAbs)/.test(n.properties_json)||
      n.model==='consumer_patch_model'&&/"objectProperty"\s*:\s*(?:3\b|"rotation")/.test(n.properties_json))){
      const {faceMotionGraph}=await import('./landmark-export');
      if(generation!==this.generation)return;
      const names=new Set(project.nodes.filter(n=>n.model==='script_patch_read_variable_model'&&
        n.document===project.package?.root_document&&JSON.parse(n.properties_json).type===4).map(n=>n.name));
      const graph=faceMotionGraph(project,names);
      if(graph)this.landmarkMotion=compiledLandmarks(project,this.nodeGroups,graph.rows,graph.document);
    }
    if(this.core&&project.nodes.some(n=>compiledDocument?n.document===compiledDocument&&n.model==='component'&&
      n.properties_json.includes('builtin.fromScript'):n.model==='script_patch_read_variable_model')){
      const runtime=await import('./script-vector-patches');
      if(generation!==this.generation)return;
      const bindings=runtime.scriptVectorPatches(project,this.core,this.nodeGroups,status.errors);
      if(bindings.length)this.scriptPositions={bindings,apply:runtime.applyScriptVectors};
    }
    if(!compiledDocument&&this.core){
      this.bodyMotion=bodyPositions(project,this.core,this.nodeGroups);
      const routes=modernGestureTransformRoutes(project,this.core);
      this.gestureTransforms=new ModernGestureTransforms(routes,this.nodeGroups,this.core);
      if(this.gestureTransforms.active){
        this.gestureClockStart=performance.now();this.gestureTransforms.restart();
        for(const route of routes){
          const group=this.nodeGroups.get(route.node.id);
          if(group)this.startingPose.set(group,group.matrix.clone());
        }
        if(this.gestureTransforms.handlesGesture)this.renderer.domElement.style.setProperty('touch-action','none','important');
      }
    }
    let mountedLegacyLayout=false;
    if(!compiledDocument){
      // Older 2D objects store their transform in layout fields. The scene
      // projection only includes nodes with a separate 3D transform record.
      for(const {node,data} of sourceLayouts(project).values()){
        const parent=node.parent&&this.nodeGroups.get(node.parent);
        if(!parent||this.nodeGroups.has(node.id)||Object.hasOwn(data,'transform'))continue;
        const group=new THREE.Group();
        group.name=node.name;
        group.visible=data.hidden!==true&&(typeof data.outputVisibility!=='number'||!!(data.outputVisibility&1));
        group.userData.sourceId=node.id;
        group.userData.sourceModel=node.model;
        group.renderOrder=sparkOrder.layerByNode.get(node.id)??parent.renderOrder;
        parent.add(group);
        this.nodeGroups.set(node.id,group);
        mountedLegacyLayout=true;
      }
    }
    const bodyCanvas=!compiledDocument&&project.preview.nodes.some(n=>n.model==='composition_model')&&
      project.nodes.some(n=>n.model==='patch_model'&&n.properties_json.includes('builtin.bodyFinder'));
    if(hasScreenContent(project)||mountedLegacyLayout||bodyCanvas){
      this.screenCanvas=new ScreenCanvas(project,this.nodeGroups,this.core,this.sourceFileTextures,this.compiledImages??undefined);
      await this.screenCanvas.ready;if(generation!==this.generation)return;
      this.gestureClockStart=performance.now();
      this.screenCanvas.bindPan(this.renderer.domElement,()=>this.presentation&&this.cameraView&&this.simulateTouch,(x,y)=>this.onScreenPan(x,y));
      this.screenCanvas.setSize(...this.viewportSize);
      if(this.screenCanvas.handlesPinch)this.renderer.domElement.style.setProperty('touch-action','none','important');
      status.meshes+=this.screenCanvas.count;status.triangles+=2*this.screenCanvas.count;
      if(compiledGraph&&this.screenCanvas.count>0){
        const allImages=this.screenCanvas.count===compiledGraph.objects.filter(row=>row.model==='image').length;
        status.errors=status.errors.flatMap(note=>{
          if(note==='Compiled components contents retained; execution remains unresolved')return ['Additional compiled patch outputs have partial support.'];
          if(allImages&&['canvas','image'].some(model=>note==='Model-specific execution is unresolved: '+model+'; common scene fields are inspected only'))return [];
          return [note];
        });
      }
      status.errors.push(...this.screenCanvas.issues);
    }
    this.objects.updateMatrixWorld(true);
    const animation=compiledDocument?NativeTransformAnimation.load(project):
      await NativeTransformAnimation.loadEditableLegacy(project,status.errors,this.screenCanvas?.body?.positions);
    if(generation!==this.generation)return;
    this.transformAnimation=animation??undefined;
    this.animationClock=performance.now();this.stepTransformAnimation(0);
    const trackers=project.preview.nodes.filter(n=>n.model==='facetracker');
    // The preserved recording and tracker frames each contain one detected face.
    // The project may request more slots; keep their native hierarchy intact.
    const authoringSlots=compiledGraph?undefined:authoredTrackerSlots(project,trackers);
    const compiledSlots=compiledGraph?new Map(compiledGraph.objects
      .filter(o=>o.model==='facetracker'&&/^[0-4]$/.test(o.tracker_face_id_decimal??''))
      .map(o=>[`${compiledDocument}#${o.pointer}`,Number(o.tracker_face_id_decimal)])):undefined;
    const overrides=compiledGraph?new Map<string,number>():faceTrackerOverrides(project);
    const trackerSlots=compiledSlots??(authoringSlots&&new Map([...authoringSlots,...overrides]));
    // Each tracking component writes a global pose. Nested trackers do not
    // accumulate the parent's detected transform a second time.
    if(authoringSlots||compiledGraph){
      this.motionRigs=trackers.map(node=>{const object=this.nodeGroups.get(node.id)!;return {object,base:object.matrix.clone(),visible:object.visible,faceSlot:trackerSlots?.get(node.id)??-1};});
      // The recording has one detection. Keep sampling even if every
      // producer asks for a different slot, so its children are hidden.
      this.motionRig=this.motionRigs.find(rig=>rig.faceSlot===0)?.object??(overrides.size?this.motionRigs[0]?.object:undefined);
    }
    // Parent authoring lights to their real scene nodes. The light then inherits
    // visibility, transforms, tracker poses and animation just like its siblings.
    const attachLight=(group:THREE.Object3D,light:THREE.Light)=>{
      group.add(light);
      this.sourceLights.add(light);
    };
    const previewPointIds=new Set<string>();
    let previewLightCount=0;
    for(const node of project.preview.nodes){
      const projectedLight=node.light;
      if(!projectedLight)continue;previewLightCount++;const group=this.nodeGroups.get(node.id)!;
      if(projectedLight.kind==='ambient')attachLight(group,new THREE.AmbientLight(rgb(projectedLight.color),projectedLight.intensity));
      else if(projectedLight.kind==='point'){
        // WASM compiled_preview projection (captured omitted-intensity default 1.0).
        // decay=0 disables THREE's default 1/d^2 (not Spark 1/(c+l*d+q*d^2));
          // locate-prayer-attenuation-decay-2026-10-30 — not an invented equivalence.
        const light=new THREE.PointLight(rgb(projectedLight.color),projectedLight.intensity,0,0);
        light.userData.sourceId=node.id;
        light.userData.intensitySource='preview';
        light.userData.sparkAttenuationNote='three-decay-disabled';
        attachLight(group,light);
        previewPointIds.add(node.id);
      }
      else {
        const light=new THREE.DirectionalLight(rgb(projectedLight.color),projectedLight.intensity);
        light.position.set(0,0,0);
        light.target.position.set(0,0,-1);
        group.add(light.target);
        attachLight(group,light);
      }
    }
    status.sourceLights=previewLightCount;
    // Host point lights fill gaps when preview WASM has not yet projected them.
    // Omitted compiled intensity uses the captured model constructor default 1.0.
    // Shared Spark packed attenuation (Prayer 1/(1+d^2)) patches MeshStandard/Phong
    // via recovered light-inputs formula — not a THREE.decay invent mapping.
    try{
      const points=PointLightRuntime.load(project);
      status.errors.push(...points.issues);
      renderNotices(status,'info',...points.notes);
      for(const binding of points.lights){
        if(previewPointIds.has(binding.previewNodeId))continue;
        const group=this.nodeGroups.get(binding.previewNodeId);
        if(!group){status.errors.push(`${binding.name}: preview group missing for host point light`);continue;}
        const light=new THREE.PointLight(rgb(binding.color),binding.intensity,0,0);
        light.userData.sourceId=binding.previewNodeId;
        light.userData.intensitySource=binding.intensitySource;
        light.userData.sparkAttenuation=binding.attenuation;
        light.userData.sparkPackedAttenuation=binding.packedAttenuation;
        light.userData.sparkAttenuationNote=points.sharedPackedAttenuation
          ?'spark-light-inputs-shared'
          :'three-decay-disabled';
        attachLight(group,light);
        status.sourceLights++;
      }
      if(points.sharedPackedAttenuation){
        this.sparkPointAttenuationPacked=new THREE.Vector3(
          points.sharedPackedAttenuation[0],
          points.sharedPackedAttenuation[1],
          points.sharedPackedAttenuation[2],
        );
        renderNotices(status,'info',
          `Host Spark point attenuation: shared packed [${points.sharedPackedAttenuation.join(',')}] queued for MeshStandard/Phong materials (locate-prayer-attenuation-decay 1/(c+l*d+(sqrt(q)*d)^2)).`,
        );
      }else this.sparkPointAttenuationPacked=points.materialBinding();
    }catch(error){
      status.errors.push('Host point-light staging unavailable: '+(error instanceof Error?error.message:String(error)));
    }
    this.setLighting(this.lighting);
    // Only material-bound high-resolution face nodes are visible surfaces.
    // Extraction-only nodes retain their bindings without an invented material.
    const authoring135=supportsAuthoring135Preview(project);
    const compiledTargets=compiledFaceTargets(project,status.errors);
    if(!compiledDocument&&project.package&&project.versions.length===1&&project.versions[0]===133){
      for(const node of project.preview.nodes){
        if(!node.face||node.face.distortion_mode!=='vertex'||node.face.draw_halo||authoredProcessors.has(node.id)||!node.visible)continue;
        try{
          const targets=authoredFaceTargets(project,node.id);
          if(targets.length)compiledTargets.set(node.id,targets);
        }catch(error){status.errors.push('Authored face deformation unavailable: '+String(error));}
      }
    }
    const warpCandidates=compiledGraph?.objects.filter(object=>object.base.render_pass==='preProcessorWarp'&&object.face?.halo==='on')??[];
    const warpBindings:{id:string;targets:ReturnType<typeof compiledShapeTargets>;loadMask:()=>Promise<THREE.DataTexture>;eyes:string;mouth:string}[]=[];
    if(warpCandidates.length){
      try{
        const warpVersion=compiledWarpVersion(project,this.core!);
        if(warpVersion){
          for(const object of warpCandidates){
            if(!object.face||!/^[0-4]$/.test(object.face.face_id_decimal))throw Error('Invalid tracked face slot');
            const id=compiledDocument+'#'+object.pointer,node=project.nodes.find(n=>n.id===id);
            const materials=compiledGraph!.materials.filter(m=>m.identifier===object.base.material_identifier);
            if(!node||materials.length!==1)throw Error('Missing or ambiguous face warp binding');
            warpBindings.push({id,targets:compiledShapeTargets(project,node),eyes:object.face.eyes,mouth:object.face.mouth,
              loadMask:()=>loadCompiledFaceWarpMask(project,this.core!,materials[0].pointer,warpVersion)});
          }
        }
      }catch(error){warpBindings.length=0;status.errors.push('Compiled face warp unavailable: '+String(error));}
    }
    if(!compiledDocument&&project.package&&project.versions.length===1&&[68,74,133].includes(project.versions[0])){
      try{
        for(const preview of project.preview.nodes){
          if(authoredProcessors.get(preview.id)!=='preProcessorWarp'||!preview.face)continue;
          const face=preview.face,node=project.nodes.find(row=>row.id===preview.id);
          if(!node||!face.material_enabled||!face.draw_halo||face.distortion_mode!=='vertex'||face.resolution!=='high')continue;
          const object=JSON.parse(node.properties_json);
          const materials=project.nodes.filter(row=>row.document===node.document&&row.model==='blend_shape_to_warp_map_material_model'&&row.identifier===object.materialIdentifier);
          const mask=materials.length===1&&authoredFacePassMask(project,node.document,JSON.parse(materials[0].properties_json),face);
          if(!mask)throw Error('Missing or unsupported authored face warp mask');
          warpBindings.push({id:node.id,targets:authoredFaceTargets(project,node.id),eyes:face.eyes_mode,mouth:face.mouth_mode,
            loadMask:async()=>loadAuthoredFacePassMask(this.core!,project,mask)});
        }
      }catch(error){warpBindings.length=0;status.errors.push('Authored face warp unavailable: '+String(error));}
    }
    const targetFiles=[...new Set([...compiledTargets.values(),...warpBindings.map(b=>b.targets)].flat().map(target=>target.locator))];
    // Pass inputs retain their scene groups for their own compositors. Main
    // geometry and its tracked attachments can use a different face topology.
    const nonMainFacePassIds=new Set<string>();
    if(compiledDocument&&compiledGraph){
      for(const object of compiledGraph.objects){
        if(object.face&&object.base.render_pass!=='mainScene')nonMainFacePassIds.add(`${compiledDocument}#${object.pointer}`);
      }
    }else if(!compiledDocument){
      for(const id of authoredProcessors.keys())nonMainFacePassIds.add(id);
      if(!warpBindings.length&&[...authoredProcessors.values()].includes('preProcessorWarp'))status.errors.push('Authored preProcessorWarp is retained separately. Its Scene compositor is pending.');
    }
    // A transparent, depth-writing face in an earlier Spark layer masks
    // geometry drawn behind the face. Three otherwise sorts it after opaques.
    const earlierDepth=earlierLayerFaces(project);
    const authoredFaces=project.preview.nodes.filter(node=>node.face&&!nonMainFacePassIds.has(node.id));
    if(compiledTargets.size)status.dynamicFaces=authoredFaces.length;
    // Warhead's halo-on retouch pass requires a different topology. Its
    // supported rigid attachments and halo-off faces share the tracked rig.
    const faceNodes=authoring135?authoredFaces.filter(node=>!node.face!.draw_halo):authoredFaces;
    if(faceNodes.length!==authoredFaces.length)status.errors.push('The authored halo-on retouch surface is pending.');
    const authoredTinsel=supportsAuthoredTinsel(project);
    const sourceFaces=faceNodes.filter(n=>n.face!.resolution==='high'&&n.face!.distortion_mode==='vertex'&&!n.face!.draw_halo);
    const admittedFaces=!!compiledGraph||authoredTinsel||authoring135||supportsLegacyMobilePreview(project)||
      project.versions.includes(178)||sourceFaces.length>0;
    const supportedFaces=compiledGraph||authoredTinsel||authoring135||project.versions.includes(178)?faceNodes:sourceFaces;
    for(const node of faceNodes)if(!supportedFaces.includes(node))status.errors.push(node.name+': unsupported authored face topology or distortion.');
    if(supportsLegacyMobilePreview(project))status.errors.push('Partial v150 geometry with recovered v181 tracking. Original textures, retouching, visual patches and whole-filter appearance remain unfinished.');
    const emitters=project.preview.nodes.filter(node=>node.model==='emitter').length;
    if(faceNodes.length&&!admittedFaces)status.errors.push('Legacy face topology, distortion and retouching are preserved but not rendered. Tracking is unavailable for this project profile.');
    if((faceNodes.length&&admittedFaces)||warpBindings.length){
      status.loading=true;this.onStatus({...status});
      let loadAuthored:((locator:string)=>Promise<import('./assets').Geometry>)|undefined;
      if(authoredTinsel||compiledTargets.size||warpBindings.length){
        try{loadAuthored=await this.library!.bind(project,targetFiles);}catch(error){if(generation!==this.generation)return;status.errors.push(error instanceof Error?error.message:String(error));}
        if(generation!==this.generation)return;
      }
      if(authoredTinsel){
        status.errors.push('Tinsel uses recovered v181 face deformation and fallback materials, plus original compiled textures. Original v150 tracking, texture upload orientation, lighting, retouching and full appearance remain unverified.');
        try{
          const materials=await TinselFaceMaterials.load(project);
          if(generation!==this.generation){materials.dispose();return;}this.tinselMaterials=materials;
        }catch(error){if(generation!==this.generation)return;status.errors.push(error instanceof Error?error.message:String(error));}
      }
      const textureIds=new Set(project.preview.nodes.flatMap(n=>n.material_ids.flatMap(id=>{
        const material=project.preview.materials[id];
        return [material?.diffuse_texture_id,material?.emissive_face_texture_id]
          .filter((value):value is string=>!!value?.startsWith('image_sourced_texture_model:'));
      })));
      for(const textureId of textureIds){
        try{
          const sourceId=extractionSource(project,textureId),node=faceNodes.find(n=>n.id===sourceId)!;
          const {mouth_mode,eyes_mode,draw_halo}=node.face!;
          const asset=await this.faces!.neutral({mouth_mode,eyes_mode,draw_halo});if(generation!==this.generation)return;
          this.extractions.set(textureId,{bake:new FaceExtraction(asset.geometry),source:this.nodeGroups.get(sourceId)!});
        }catch(error){status.errors.push(error instanceof Error?error.message:String(error));}
      }
      const warpProducers:{name:string;mesh:THREE.Mesh;neutral:THREE.BufferGeometry;base:number[]}[]=[];
      for(const node of supportedFaces){
        try{
          if(!node.face!.material_enabled||!node.material_ids.length){
            const sourceNode=project.nodes.find(n=>n.id===node.id);
            const unassigned=!compiledGraph&&project.versions.includes(171)&&sourceNode
              &&!JSON.parse(sourceNode.properties_json).materialIdentifier&&!node.face!.extracted_texture_ids.length;
            if(!unassigned){status.extractionFaces++;continue;}
            const {mouth_mode,eyes_mode,draw_halo}=node.face!;
            const asset=await this.faces!.neutral({mouth_mode,eyes_mode,draw_halo});
            if(generation!==this.generation)return;
            const material=createSparkFallbackMaterial(this.fallbackTexture??=createSparkFallbackTexture(),asset.geometry.hasAttribute('uv'));
            const mesh=new THREE.Mesh(asset.geometry,material);
            mesh.userData.sourceId=node.id;mesh.userData.neutralFace=true;
            mesh.renderOrder=(sparkOrder.objectOrders.get(node.id)??0)*SPARK_DRAW_ORDER_STRIDE+faceNodes.indexOf(node);
            this.nodeGroups.get(node.id)!.add(mesh);
            this.motionMeshes.push({mesh,neutral:asset.geometry});
            status.neutralFaces++;status.meshes++;status.triangles+=asset.triangles;
            continue;
          }
          if(node.face!.resolution!=='high')throw new Error('This face resolution is not yet available.');
          if(node.material_ids.length!==1)throw new Error('Expected one face material binding.');
          const source=project.preview.materials[node.material_ids[0]];
          if(!source)throw new Error('Face material binding is unresolved.');
          let textureBinding:FaceTextureBinding|null=null;
          if(authoredTinsel){
            if(!loadAuthored)throw new Error('No verified authored face asset bundle.');
            if(node.face!.distortion_mode!=='vertex'||node.face!.draw_halo)throw new Error('Only verified vertex deformation with halo disabled is supported.');
            const materialNode=project.nodes.find(n=>n.id===source.source_node_id);
            if(!materialNode)throw new Error('Original face material is missing.');
            const properties=JSON.parse(materialNode.properties_json);
            const textures=Object.keys(properties).filter(k=>/^is.+TextureIdentifierEnabled$/.test(k)&&properties[k]===true)
              .map(k=>k.slice(2,-'IdentifierEnabled'.length)).filter(k=>properties[k[0].toLowerCase()+k.slice(1)+'Name']);
            if(textures.length&&!this.tinselMaterials)throw new Error('Verified Tinsel face texture resources are unavailable.');
            textureBinding=this.tinselMaterials?.prepare(project,source)??null;
          }
          const {mouth_mode,eyes_mode,draw_halo}=node.face!;
          const asset=await this.faces!.neutral({mouth_mode,eyes_mode,draw_halo});if(generation!==this.generation)return;
          let geometry=asset.geometry,deform:FaceSurface['deform'],templatePositions:number[]|undefined;
          if(authoredTinsel||compiledTargets.has(node.id)){
            if(!loadAuthored)throw new Error('Face target assets unavailable.');
            const authored=await AuthoredFaceDeformation.load(this.core!,project,node.id,asset.geometry,loadAuthored,compiledTargets.get(node.id));
            if(generation!==this.generation){authored.dispose();return;}
            this.authoredFaces.add(authored);
            deform=positions=>authored.apply(positions);
            templatePositions=Array.from(asset.geometry.getAttribute('position').array);
            const positions=deform(templatePositions);
            geometry=asset.geometry.clone();geometry.userData={...asset.geometry.userData,preservedAsset:false};
            if(source.omitted_features.includes('compiledColorPaintFile'))geometry.setAttribute('paintBasePosition',asset.geometry.getAttribute('position').clone());
            geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.computeBoundingBox();geometry.computeBoundingSphere();
          }
          let material:THREE.Material;
          try{
            material=this.material(source,geometry);
            try{if(authoredTinsel)this.tinselMaterials?.apply(project,source,material,textureBinding);}catch(error){material.dispose();throw error;}
          }catch(error){if(geometry!==asset.geometry)geometry.dispose();throw error;}
          const mesh=new THREE.Mesh(geometry,material);mesh.userData.sourceId=node.id;mesh.userData.neutralFace=true;
          if(earlierDepth.has(node.id)&&source.blend_mode==='alpha'&&source.opacity===0&&source.depth_test&&source.depth_write){
            // Preserve the surface's own sidedness and the rest of the layers.
            // The depth-only surface stays in the opaque pass.
            const base=this.materialBases.get(material)??material;
            for(const candidate of [base,this.materialPairs.get(base)]){
              if(candidate){candidate.colorWrite=false;candidate.transparent=false;candidate.blending=THREE.NoBlending;}
            }
            mesh.userData.sparkEarlierDepth=true;
          }else if(earlierDepth.has(node.id)&&source.depth_test&&source.depth_write){
            const base=this.materialBases.get(material)??material;
            for(const variant of [base,this.materialPairs.get(base)]){
              if(variant?.blending===THREE.CustomBlending&&variant.depthWrite&&variant.depthTest)variant.transparent=false;
            }
          }
          if(authoredTinsel&&node.name==='faceMesh2'&&material.depthWrite!==false&&material.depthTest!==false)this.tinselFaceDepth=mesh;
          // Authored faceTracker child order is paint order. Three.js opaque
          // front-to-back distance sorting can invert coplanar overlays
          // (Gaze material0 before Cartoon7D9CFE / Standard0A00FF).
          const faceSiblings=faceNodes.filter(n=>n.parent===node.parent&&n.face!.material_enabled&&n.material_ids.length);
          const siblingOrder=faceSiblings.indexOf(node);
          const objectOrder=sparkOrder.objectOrders.get(node.id)??0;
          mesh.renderOrder=objectOrder*SPARK_DRAW_ORDER_STRIDE+(siblingOrder>=0?siblingOrder:0);
          if(siblingOrder>=0)mesh.userData.sparkFaceSiblingOrder=siblingOrder;
          // The v133 player draws the first alpha face before the tracker's
          // hardware. Otherwise the later depth pass punches holes in its paint.
          if(this.classic instanceof CompiledSceneRuntime&&this.classic.profile.requiredSdkVersion==='133.0'&&
            source.kind==='phong'&&source.image_textures?.diffuse&&source.blend_mode==='alpha'&&
            material.transparent&&material.depthWrite&&material.depthTest&&leadsImportedModels(node,project.preview.nodes))
            mesh.renderOrder=objectOrder*SPARK_DRAW_ORDER_STRIDE-.5;
          // Keep a leading screen-blended face in the same depth queue as the
          // following objects. Its existing screen factors still composite its color.
          if(source.blend_mode==='screen'&&source.diffuse_texture_id&&this.extractions.has(source.diffuse_texture_id)&&
            material.depthWrite&&material.depthTest&&material.blending===THREE.CustomBlending&&
            leadsImportedModels(node,project.preview.nodes)){
            material.transparent=false;
            mesh.renderOrder=objectOrder*SPARK_DRAW_ORDER_STRIDE-1;
          }
          this.recordFaceExtractionBindings(project,material,source,node.name,status);
          this.nodeGroups.get(node.id)!.add(mesh);status.neutralFaces++;status.meshes++;status.triangles+=asset.triangles;
          this.motionMeshes.push({mesh,neutral:geometry,deform});
          if(material.depthWrite&&material.depthTest&&faceNeedsDepthPass(node,source,project.preview.nodes)){
            const depth=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
              colorWrite:false,depthTest:true,depthWrite:true,side:material.side,blending:THREE.NoBlending
            }));
            depth.name='Face depth';depth.renderOrder=-10000;
            this.nodeGroups.get(node.id)!.add(depth);
            this.motionMeshes.push({mesh:depth,neutral:geometry,deform});
          }
          if(compiledGraph||node.name==='facemeshMakeup'||hasEditableMakeupSink(project,node.material_ids)){
            const makeup=await warheadMakeupMaterial(project,node.name,this.core!,node.material_ids);
            if(generation!==this.generation){makeup?.dispose();return;}
            if(makeup){
              this.warheadMakeupPaint.push(makeup);
              const destination=(compiledGraph||makeup.userData.authoredDiffuseSlot)&&project.nodes.find(item=>item.id===source.source_node_id);
              if(destination&&destination.model==='defaultMaterial'){
                const base=this.materialBases.get(material)??material;
                if(compiledGraph)bindGraphLighting(base,this.nativeLighting);
                bindMakeupDiffuseSlot(base,makeup);
                const recovered=this.materialPairs.get(base);
                if(recovered)bindMakeupDiffuseSlot(recovered,makeup);
                unresolvedDiffuse.delete(base);
                base.addEventListener('dispose',()=>makeup.dispose());
              }else{
                if(compiledGraph){makeup.depthTest=source.depth_test;makeup.depthWrite=source.depth_write;}
                material.colorWrite=false;material.depthWrite=false;
                const layer=new THREE.Mesh(geometry,makeup);
                layer.name='Authored makeup';layer.renderOrder=mesh.renderOrder+1;
                mesh.add(layer);this.motionMeshes.push({mesh:layer,neutral:geometry,deform});
              }
            }
          }
          if(authoredTinsel){
            const sceneNode=project.nodes.find(n=>{
              if(n.name!==node.name)return false;
              try{return JSON.parse(n.properties_json).modelName==='facehigh';}catch{return false;}
            });
            if(sceneNode){
              const sceneProperties=JSON.parse(sceneNode.properties_json) as Record<string,unknown>;
              if(isTinselWarpCollectionMember(sceneProperties)){
                // Tracking publishes 1293 vertices. The preserved template has 1351;
                // the extra vertices are outside the tracked face and cannot share
                // one BlendShapeToWarpMap submission with the live positions.
                const trackedVertices=1293;
                const position=geometry.getAttribute('position');
                const uv=geometry.getAttribute('uv');
                const index=geometry.getIndex();
                if(!uv||uv.itemSize!==2||!index||position.count<trackedVertices||uv.count<trackedVertices)throw new Error('Warp producer is missing tracked face UVs.');
                // The visible mesh is already one blend of the 1351 template.
                // Live frames blend the tracked 1293 once. Blending that result
                // again would add mouth_scale and the eye offsets a second time.
                if(!templatePositions)throw new Error('Warp producer is missing its template.');
                if(!deform)throw new Error('Warp producer is missing deformation.');
                const rest=deform(templatePositions.slice(0,trackedVertices*3));
                if(rest.length!==trackedVertices*3)throw new Error('Warp producer rest pose is not the tracked face.');
                const producer=new THREE.BufferGeometry();
                producer.setAttribute('position',new THREE.Float32BufferAttribute(rest,3));
                producer.setAttribute('uv',new THREE.Float32BufferAttribute(Array.from(uv.array).slice(0,trackedVertices*2),2));
                const kept:number[]=[];
                const src=index.array;
                for(let i=0;i<src.length;i+=3){
                  const a=src[i],b=src[i+1],c=src[i+2];
                  if(a<trackedVertices&&b<trackedVertices&&c<trackedVertices)kept.push(a,b,c);
                }
                if(!kept.length){producer.dispose();throw new Error('Warp producer has no tracked triangles.');}
                producer.setIndex(kept);
                warpProducers.push({name:node.name,mesh,neutral:producer,base:rest.slice()});
              }
            }
          }
        }catch(error){if(generation!==this.generation)return;status.errors.push(`${node.name}: ${error instanceof Error?error.message:String(error)}`);}
      }
      if(warpBindings.length&&loadAuthored){
        const surfaces:{shape:AuthoredFaceDeformation;group:THREE.Object3D;tail:number[]}[]=[],geometries:THREE.BufferGeometry[]=[];
        let mask:THREE.DataTexture|undefined;
        try{
          for(const binding of warpBindings){
            const checked=await binding.loadMask();
            if(!mask)mask=checked;
            else{
              const same=(checked.userData.sparkCompiledWarpMask?.sha256??checked.userData.sparkSourcePassMaskHash)===
                (mask.userData.sparkCompiledWarpMask?.sha256??mask.userData.sparkSourcePassMaskHash);
              checked.dispose();if(!same)throw Error('Distinct masks in a shared warp pass');
            }
            if(generation!==this.generation)return;
            const group=this.nodeGroups.get(binding.id);
            if(!group)throw Error('Missing face warp scene transform');
            const {geometry}=await this.faces!.neutral({mouth_mode:binding.mouth,eyes_mode:binding.eyes,draw_halo:true});
            const shape=await AuthoredFaceDeformation.load(this.core!,project,binding.id,geometry,loadAuthored,binding.targets);
            surfaces.push({shape,group,tail:Array.from(geometry.getAttribute('position').array).slice(1293*3)});
            geometries.push(geometry);
            if(generation!==this.generation)return;
          }
          if(!mask)throw Error('Face warp mask unavailable');
          this.compiledWarp={pass:new FaceWarpPreview(geometries,mask),mask,surfaces:surfaces.splice(0)};
          mask=undefined;
        }catch(error){if(generation!==this.generation)return;status.errors.push('Compiled face warp unavailable: '+String(error));}
        finally{for(const surface of surfaces)surface.shape.dispose();mask?.dispose();}
      }
      if(authoredTinsel&&warpProducers.length){
        const order=['faceMesh2','faceMesh3','faceMesh4','faceMesh0'];
        warpProducers.sort((a,b)=>order.indexOf(a.name)-order.indexOf(b.name));
        try{
          const producers:TinselWarpProducerGeometry[]=warpProducers.map(s=>({name:s.name,geometry:s.neutral}));
          const warp=await TinselFaceWarp.load(project,producers);
          if(generation!==this.generation){warp.dispose();return;}
          this.tinselWarp=warp;this.tinselWarpSurfaces=warpProducers;
          status.errors.push('Tinsel WarpPreProcessor ImageWarp composites the camera (inputImage) through the multi-surface pass-2 facehighs. Those meshes stay visible. This is not a camera-skin underlay.');
        }catch(error){if(generation!==this.generation)return;status.errors.push('Tinsel camera warp unavailable: '+(error instanceof Error?error.message:String(error)));}
      }
    }
    if(!compiledDocument){
      const textNodes=project.preview.nodes.filter(node=>node.model==='text_extrusion_model');
      if(textNodes.length){
        const {loadSourceTextExtrusion,textSurfaces}=await import('./text-extrusion');
        if(generation!==this.generation)return;
        const records=new Map(project.nodes.map(record=>[record.id,record]));
        const slots=new Map<string,Map<string,string>>();
        for(const record of project.nodes){
          if(!record.parent||!textSurfaces.some(model=>model===record.model))continue;
          const fields=JSON.parse(record.properties_json);
          const references=slots.get(record.parent)??new Map<string,string>();
          references.set(record.model,fields.isMaterialIdentifierEnabled===false?'':fields.materialIdentifier??'');
          slots.set(record.parent,references);
        }
        status.requested+=textNodes.length;
        for(const text of textNodes){
          const group=this.nodeGroups.get(text.id),record=records.get(text.id);
          if(!group||!record)continue;
          let geometry:THREE.BufferGeometry|undefined;
          const materials:THREE.Material[]=[];
          try{
            const references=slots.get(text.id);
            if(!textSurfaces.every(slot=>references?.has(slot)))throw Error('A font surface is missing.');
            geometry=await loadSourceTextExtrusion(project,record);
            if(generation!==this.generation){geometry?.dispose();return;}
            if(!geometry)continue;
            for(const slot of textSurfaces){
              const ref=references!.get(slot)!,material=project.preview.materials[ref];
              if(ref&&!material)throw Error('The assigned text surface material is unavailable.');
              materials.push(material?this.material(material,geometry):createSparkFallbackMaterial(this.fallbackTexture??=createSparkFallbackTexture(),true));
            }
            const mesh=new THREE.Mesh(geometry,materials);mesh.name=text.name;mesh.userData.sourceId=text.id;
            mesh.renderOrder=(sparkOrder.objectOrders.get(text.id)??0)*SPARK_DRAW_ORDER_STRIDE;
            group.add(mesh);status.meshes++;status.triangles+=(geometry.index?.count??geometry.getAttribute('position').count)/3;
          }catch(error){geometry?.dispose();materials.forEach(material=>material.dispose());status.errors.push(text.name+': '+String(error));}
        }
      }
      const planes=project.preview.nodes.filter(node=>node.model==='plane'&&!node.asset_locator&&!this.screenCanvas?.body?.planes.has(node.id));
      if(planes.length){
        const records=new Map(project.nodes.filter(node=>node.model==='plane').map(node=>[node.id,node]));
        const {geometry,triangles}=this.library!.defaultPlane();
        for(const node of planes){
          const record=records.get(node.id);
          if(!record)continue;
          const props=JSON.parse(record.properties_json);
          const width=props.textureWidth??0.1,height=props.textureHeight??0.1;
          const source=project.preview.materials[props.materialIdentifier];
          const unassigned=!props.materialIdentifier&&props.isMaterialIdentifierEnabled!==true&&
            (props.renderPass===2||props.renderPass==='main_scene')&&
            !props.renderPassIdentifiers?.length&&!props.deformationPrefabIdentifier;
          if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||
             (!unassigned&&(!props.isMaterialIdentifierEnabled||!source))){
            status.errors.push(node.name+': source plane size or material binding is unresolved.');
            continue;
          }
          try{
            const material=unassigned
              ?createSparkFallbackMaterial(this.fallbackTexture??=createSparkFallbackTexture(),geometry.hasAttribute('uv'))
              :this.material(source,geometry);
            if(!unassigned)this.recordFaceExtractionBindings(project,material,source,node.name,status);
            const mesh=new THREE.Mesh(geometry,material);
            mesh.scale.set(width/0.1,height/0.1,1);
            mesh.userData.sourceId=node.id;
            mesh.renderOrder=(sparkOrder.objectOrders.get(node.id)??0)*SPARK_DRAW_ORDER_STRIDE;
            if(material.transparent)mesh.renderOrder+=sparkOrder.manual.get(node.id)??0;
            this.nodeGroups.get(node.id)!.add(mesh);
            status.meshes++;status.triangles+=triangles;
          }catch(error){status.errors.push(node.name+': '+String(error));}
        }
      }
    }
    const blockPlanes:MountedBlockPlane[]=[];
    let mounted=this.core?mountAuthoredBlockMeshes(project,this.core,this.nodeGroups,status.errors,blockPlanes):[];
    if(this.core&&this.library&&(project.compiled_block_links?.length||mounted.some(m=>m.project.nodes.some(n=>n.model==='skeleton')))){
      try{
        const {mountTrackedBlocks}=await import('./tracked-blocks');
        if(generation!==this.generation)return;
        await mountTrackedBlocks(this.core,project,this.library,mounted,this.nodeGroups,sparkOrder.objectOrders,
          SPARK_DRAW_ORDER_STRIDE,()=>generation===this.generation,rig=>{
            this.trackedBlocks.push(rig);
            status.requested+=rig.meshes;status.meshes+=rig.meshes;status.triangles+=rig.triangles;
          });
      }catch(error){status.errors.push('Tracked block: '+String(error));}
      if(generation!==this.generation)return;
      // Successful mounts replace the original static draw exactly once.
      mounted=mounted.filter(m=>!this.trackedBlocks.some(r=>r.id===m.instance));
    }
    status.requested+=mounted.length+blockPlanes.length;
    const own=project.preview.nodes.filter(n=>n.asset_locator);
    const items=[...own,...mounted.map(m=>m.node)];
    if(items.length||blockPlanes.length){
      status.loading=true;this.onStatus({...status});
      try{
        const load=await this.library!.bind(project,targetFiles);let next=0;const materialCache=new Map<string,THREE.Material>();
        const screenDepthSurfaces = new Set<string>();
        const blocks=new Map<Project,{load:typeof load;textures:Map<string,THREE.Texture>;normals:Map<string,{texture:THREE.Texture;scale:number}>;nativeTextureBindings:Map<string,Record<string,string>>}>();
        for(const child of new Set([...mounted,...blockPlanes].map(m=>m.project))){
          try{
            const id=child.package!.sha256;
            const read=await this.library!.bind(child);
            const textures=await loadSourceFileTextures(child,this.core!,status.errors);
            if(generation!==this.generation){for(const texture of new Set(textures.values()))texture.dispose();return;}
            for(const [key,texture] of textures)this.sourceFileTextures.set(id+'/'+key,texture);
            const normals=await loadSourceFileNormalMaps(child,this.core!,status.errors);
            if(generation!==this.generation){for(const texture of new Set([...normals.values()].map(entry=>entry.texture)))texture.dispose();return;}
            for(const [key,normal] of normals)this.sourceFileNormalMaps.set(id+'/'+key,normal);
            const nativeTextureBindings=new Map(Object.values(child.preview.materials).map(material=>[
              material.source_node_id,nativeMaterialTextureBindings(child,material.source_node_id),
            ]));
            blocks.set(child,{load:read,textures,normals,nativeTextureBindings});
          }catch(error){
            if(generation!==this.generation)return;
            status.errors.push('Block assets: '+(error instanceof Error?error.message:String(error)));
          }
        }
        for(const plane of blockPlanes){
          try{
            const block=blocks.get(plane.project);
            if(!block)throw Error('Block resources could not be loaded.');
            const {source,program,opacity,width,height}=blockPlaneSurface(this.core!,plane);
            const {geometry,triangles}=this.library!.defaultPlane();
            const material=source?this.material(source,geometry,block):
              createSparkFallbackMaterial(this.fallbackTexture??=createSparkFallbackTexture(),geometry.hasAttribute('uv'));
            if(opacity!==undefined)material.opacity=opacity;
            if(program){
              sourcePrograms.set(material,program);
              programOwners.set(program,plane.project);
            }
            const mesh=new THREE.Mesh(geometry,material);
            mesh.scale.set(width/.1,height/.1,1);
            mesh.userData.sourceId=plane.instance;
            mesh.renderOrder=(sparkOrder.objectOrders.get(plane.instance)??0)*SPARK_DRAW_ORDER_STRIDE;
            if(material.transparent)mesh.renderOrder+=sparkOrder.manual.get(plane.instance)??0;
            plane.group.add(mesh);
            status.meshes++;status.triangles+=triangles;
          }catch(error){status.errors.push(plane.node.name+': '+String(error));}
        }
        const loaded:({asset:Awaited<ReturnType<typeof load>>}|{error:unknown})[]=new Array(items.length);
        const worker=async()=>{while(next<items.length){const index=next++,node=items[index];
          const child=mounted[index-own.length];
          try{
            const reader=child?blocks.get(child.project)?.load:load;
            if(!reader)throw Error('Block resources could not be loaded');
            loaded[index]={asset:await reader(node.asset_locator!)};
          }catch(error){loaded[index]={error};}
          if(generation!==this.generation)return;
        }};
        await Promise.all(Array.from({length:4},worker));
        if(generation!==this.generation)return;
        const emptySlot=emptySparkSlots(project);
        // Allocate materials and meshes in saved scene order. Request completion
        // must not change renderer tie-breaking at overlapping surface edges.
        for(let index=0;index<items.length;index++){const node=items[index];
          try{
            const result=loaded[index];if('error' in result)throw result.error;const asset=result.asset;
            const child=mounted[index-own.length];
            const owner=child?.project??project;
            const block=child?blocks.get(owner):undefined;
            const authoredFallback=!child&&!node.material_ids.length&&authoredTinsel;
            const surfaces=asset.surfaces??[asset];
            if(node.material_ids.length&&node.material_ids.length!==surfaces.length)throw new Error('Saved material bindings do not match the GLB surface count.');
            for(let surfaceIndex=0;surfaceIndex<surfaces.length;surfaceIndex++){
            try{
            const surface=surfaces[surfaceIndex];
            const id=node.material_ids[surfaceIndex],source=owner.preview.materials[id];
            // Match the Player path. A UV-bearing primitive still uses glTF's
            // default material. A checker on that path overwrites real shading.
            const fallback=authoredFallback||(!child&&!id&&surface.embeddedMaterialInfo===null&&!surface.geometry.hasAttribute('uv')&&
              emptySlot(node.id,surfaceIndex,surfaces.length));
            const gltfInfo=!fallback&&!id?surface.embeddedMaterialInfo:undefined;
            const gltfDefault=gltfInfo===null;
            const gltfEmbedded=!!gltfInfo;
            if(!fallback&&!gltfDefault&&!gltfEmbedded&&!source)throw new Error('Material binding is unresolved.');
            // The same source material can bind meshes with and without a color stream.
            const earlyWindow=!child&&writesWindowDepthBeforeHardware(owner,node,id,surfaceIndex);
            const materialKey=JSON.stringify([earlyWindow,child?.project.package?.sha256,fallback?'spark-fallback':gltfDefault?'gltf-default-no-properties':gltfEmbedded?gltfInfo:id,surface.geometry.hasAttribute('color'),surface.geometry.hasAttribute('uv'),!!source?.image_textures?.normal&&surface.geometry.hasAttribute('tangent')]);
            let material=materialCache.get(materialKey);
            if(!material){
              if(fallback){
                this.fallbackTexture??=createSparkFallbackTexture();
                material=createSparkFallbackMaterial(this.fallbackTexture,surface.geometry.hasAttribute('uv'));
              }else if(gltfDefault){
                // glTF default material: white, black emissive, fully rough,
                // opaque, front-sided. Preserve a primitive color stream.
                material=new THREE.MeshStandardMaterial({name:'glTF default material (no properties)',color:0xffffff,
                  emissive:0x000000,metalness:1,roughness:1,transparent:false,depthTest:true,side:THREE.FrontSide,
                  vertexColors:surface.geometry.hasAttribute('color')});
              }else if(gltfEmbedded){
                const embedded=gltfInfo!;
                const c=embedded.baseColorFactor,e=embedded.emissiveFactor;
                const linearColor=(v:number[])=>new THREE.Color().setRGB(v[0],v[1],v[2],THREE.LinearSRGBColorSpace);
                material=new THREE.MeshStandardMaterial({name:embedded.name||`glTF material ${embedded.index}`,
                  color:linearColor(c),emissive:linearColor(e),metalness:embedded.metallicFactor,roughness:embedded.roughnessFactor,
                  opacity:embedded.alphaMode==='OPAQUE'?1:c[3],transparent:embedded.alphaMode==='BLEND',
                  alphaTest:embedded.alphaMode==='MASK'?embedded.alphaCutoff:0,side:embedded.doubleSided?THREE.DoubleSide:THREE.FrontSide,
                  vertexColors:surface.geometry.hasAttribute('color')});
              }else material=this.material(source!,surface.geometry,block);
              materialCache.set(materialKey,material);
            }
             if(source&&!child)this.recordFaceExtractionBindings(project,material,source,node.name,status);
             const base=this.materialBases.get(material)??material;
            const active=this.lighting==='recovered'&&!this.classicFailed?(this.materialPairs.get(base)??base):base;
            const mesh=surface.geometry.hasAttribute('skinIndex')?sceneSkin(owner,node.id,child?.groups??this.nodeGroups,surface.geometry,active):new THREE.Mesh(surface.geometry,active);
            const selectionId=child?.instance??node.id;
            mesh.userData.sourceId=selectionId;mesh.userData.surfaceIndex=surfaceIndex;
            mesh.renderOrder=(sparkOrder.objectOrders.get(selectionId)??0)*SPARK_DRAW_ORDER_STRIDE;
            if(active.transparent)mesh.renderOrder+=sparkOrder.manual.get(selectionId)??0;
            // The Viewer draws an alpha instance after an earlier screen-blended
            // instance of the same surface when both test and write depth.
            if (source?.depth_test && source.depth_write && active.transparent) {
              const surfaceKey = JSON.stringify([child?.instance, node.parent, node.asset_locator,
                surfaceIndex, sparkOrder.layerByNode.get(selectionId), mesh.renderOrder]);
              if (source.blend_mode === 'screen') screenDepthSurfaces.add(surfaceKey);
              if (source.blend_mode === 'alpha' && screenDepthSurfaces.has(surfaceKey)) mesh.renderOrder += 0.25;
            }
            // Keep the window's native alpha factors while submitting its depth
            // before the later hardware. The cache key isolates this draw state.
            if(earlyWindow&&active.blending===THREE.CustomBlending){
              for(const variant of [base,this.materialPairs.get(base)]){
                if(variant?.blending===THREE.CustomBlending)variant.transparent=false;
              }
              mesh.renderOrder-=1;
            }
            // Keep material surfaces at one Spark object rank so view-depth sorting can resolve overlap.
            // eyeColor eyeballs (grafted or inlined) must draw after translucent helms.
            const drivenEyeSurface=!!node.parent&&drivers.has(node.parent)&&!!source?.omitted_features.includes('blockEyeDepthOrdering');
            if(!child&&isBlockAdmitEyeMesh(node,project.preview.nodes,drivenEyeSurface))mesh.renderOrder=sparkOrder.lateRenderOrder;
            (child?.group??this.nodeGroups.get(node.id)!).add(mesh);status.meshes++;status.triangles+=surface.triangles;
            }catch(error){status.errors.push(`${node.name} surface ${surfaceIndex+1}: ${error instanceof Error?error.message:String(error)}`);}
            }
          }catch(error){if(generation!==this.generation)return;status.errors.push(`${node.name}: ${error instanceof Error?error.message:String(error)}`);}
          if(status.meshes%16===0)this.onStatus({...status});
        }
      }catch(error){status.errors.push(error instanceof Error?error.message:String(error));}
    }
    if(emitters&&!authoredTinsel){
      const draws=new Map<string,ParticleDraw>();
      let assets:ReturnType<typeof loadSourceParticles>=[];
      try{
        assets=loadSourceParticles(this.core!,project);
        if(!assets.length)throw new Error('No preserved particle export for this project.');
        const session=new ParticleSession(this.core!,assets.map(asset=>asset.definition),181);
        for(const asset of assets){
          const source=asset.materialId?project.preview.materials[asset.materialId]:undefined;
          if(asset.materialId&&!source)throw new Error('Particle material binding is unresolved.');
          const material=source?this.material(source,asset.geometry):createSparkFallbackMaterial(this.fallbackTexture??=createSparkFallbackTexture(),asset.geometry.hasAttribute('uv'));
          let draw:ParticleDraw;
          try{draw=this.createParticleDraw(asset.geometry,material,asset.definition.id,asset.definition.billboarding);}catch(error){material.dispose();throw error;}
          draw.mesh.renderOrder=(sparkOrder.objectOrders.get(asset.definition.id)??0)*SPARK_DRAW_ORDER_STRIDE;
          draws.set(asset.definition.id,draw);
        }
        for(const asset of assets){
          const draw=draws.get(asset.definition.id)!;
          const parent=this.core!.particleConfig(asset.definition.source).world_space?this.objects:this.nodeGroups.get(asset.definition.id)!;
          parent.add(draw.mesh);
        }
        this.particleDraws=draws;this.particles=session;this.particleClock=performance.now();
        this.particleBindings=new Map(assets.map(asset=>[asset.definition.id,asset.binding]));
        this.particleIdentity=particleSceneIdentity(inputProject);
        this.particleDefinitionValues=JSON.stringify(project.nodes.filter(node=>this.particleBindings.has(node.id)).map(node=>particleDefinition(node,this.particleBindings.get(node.id)!)));
        status.particleEmitters=draws.size;
        if(draws.size<emitters)renderNotices(status,'warning',`${emitters-draws.size} particle emitters have unsupported settings.`);
      }catch(error){
        for(const draw of draws.values())draw.dispose();
        const message=error instanceof Error?error.message:String(error);
        if(message==='No preserved particle export for this project.')renderNotices(status,'warning',`${emitters} particle emitters have no verified runtime binding for this project generation.`);
        else status.errors.push('Particles unavailable: '+message);
      }finally{for(const asset of assets)asset.geometry.dispose();}
    }
    if(!this.particles&&compiledGraph){
      const draws=new Map<string,ParticleDraw>();
      let assets:ReturnType<typeof loadCompiledParticles>=[];
      try{
        assets=loadCompiledParticles(this.core!,project);
        if(assets.length){
          for(const asset of assets){
            const group=new THREE.Group();group.name=asset.definition.name;
            group.visible=asset.visible;group.renderOrder=asset.layerOrder;
            applySourceLocalTransform(group,asset.localMatrix);
            const parent=asset.parentKey?this.nodeGroups.get(asset.parentKey):this.objects;
            if(!parent)throw new Error('Particle emitter parent is not in the scene.');
            parent.add(group);this.nodeGroups.set(asset.definition.id,group);
          }
          const session=new ParticleSession(this.core!,assets.map(asset=>asset.definition),181);
          for(const asset of assets){
            const source=project.preview.materials[asset.materialId];
            if(!source)throw new Error('Particle material binding is unresolved.');
            const material=this.material(source,asset.geometry);
            let draw:ParticleDraw;
            try{draw=this.createParticleDraw(asset.geometry,material,asset.definition.id,asset.definition.billboarding);}catch(error){material.dispose();throw error;}
            draw.mesh.renderOrder=asset.objectOrder*SPARK_DRAW_ORDER_STRIDE;
            draws.set(asset.definition.id,draw);
          }
          for(const asset of assets){
            const draw=draws.get(asset.definition.id)!;
            if(this.core!.particleConfig(asset.definition.source).world_space){
              const world=new THREE.Group();world.renderOrder=asset.layerOrder;
              this.objects.add(world);world.add(draw.mesh);
            }else this.nodeGroups.get(asset.definition.id)!.add(draw.mesh);
          }
          this.particleDraws=draws;this.particles=session;this.particleClock=performance.now();
          this.particleIdentity=particleSceneIdentity(inputProject);this.particleDefinitionValues='[]';
          status.particleEmitters=draws.size;
          status.errors.push(`${draws.size} particle emitters use the compiled prefab and recovered simulation. Original effect RNG ordering and camera sorting remain unverified.`);
        }
      }catch(error){
        for(const draw of draws.values())draw.dispose();
        status.errors.push('Particles unavailable: '+(error instanceof Error?error.message:String(error)));
      }finally{for(const asset of assets)asset.geometry.dispose();}
    }
    if(emitters&&authoredTinsel){
      status.loading=true;this.onStatus({...status});
      const draws=new Map<string,ParticleDraw>();
      let assets:Awaited<ReturnType<typeof loadTinselParticles>>=[];
      try{
        assets=await loadTinselParticles(this.core!,project);
        if(generation!==this.generation)return;
        const session=new ParticleSession(this.core!,assets.map(a=>a.definition),181);
        for(const asset of assets){
          let material:THREE.Material;
          if(asset.materialId){
            const source=project.preview.materials[asset.materialId];if(!source)throw new Error('Particle material binding is unresolved.');
            if(!this.tinselMaterials)throw new Error('Verified particle texture resources are unavailable.');
            const binding=this.tinselMaterials.prepare(project,source);material=this.material(source,asset.geometry);
            try{this.tinselMaterials.apply(project,source,material,binding);}catch(error){material.dispose();throw error;}
          }else{
            this.fallbackTexture??=createSparkFallbackTexture();material=createSparkFallbackMaterial(this.fallbackTexture,asset.geometry.hasAttribute('uv'));
          }
          let draw:ParticleDraw;
          try{draw=this.createParticleDraw(asset.geometry,material,asset.definition.id,asset.definition.billboarding);}catch(error){material.dispose();throw error;}
          draw.mesh.renderOrder=(sparkOrder.objectOrders.get(asset.definition.id)??0)*SPARK_DRAW_ORDER_STRIDE;
          draws.set(asset.definition.id,draw);
        }
        for(const asset of assets){
          const draw=draws.get(asset.definition.id)!;
          const parent=this.core!.particleConfig(asset.definition.source).world_space?this.objects:this.nodeGroups.get(asset.definition.id)!;
          parent.add(draw.mesh);
        }
        this.particleDraws=draws;this.particles=session;this.particleClock=performance.now();
        this.particleBindings=new Map(assets.map(a=>[a.definition.id,a.binding]));
        this.particleIdentity=particleSceneIdentity(inputProject);
        this.particleDefinitionValues=JSON.stringify(project.nodes.filter(n=>this.particleBindings.has(n.id)).map(n=>particleDefinition(n,this.particleBindings.get(n.id)!)));
        status.particleEmitters=draws.size;
        status.errors.push(`${draws.size} particle emitters use recovered simulation, prefab geometry and vertex/color shaders. Original effect RNG ordering, camera sorting mode, curves, v150 lighting and final appearance remain unverified.`);
      }catch(error){for(const draw of draws.values())draw.dispose();status.errors.push('Particles unavailable: '+(error instanceof Error?error.message:String(error)));}
      finally{for(const asset of assets)asset.geometry.dispose();}
    }
    if(generation!==this.generation)return;
    if(this.sparkPointAttenuationPacked){
      let patched=0;
      const seen=new Set<THREE.Material>();
      this.objects.traverse(object=>{
        if(!(object instanceof THREE.Mesh))return;
        for(const material of Array.isArray(object.material)?object.material:[object.material]){
          if(seen.has(material))continue;seen.add(material);
          if(material.userData.sparkPointAttenuationBound)patched++;
        }
      });
      renderNotices(status,'info',`Host Spark point attenuation materials patched: ${patched}`);
    }
    if(retouchInputs.length>1)status.errors.push('Multiple face retouch inputs are not yet rendered.');
    else if(retouchInputs.length===1){
      try{
        const input=retouchInputs[0],node=project.nodes.find(candidate=>candidate.id===input.node&&candidate.model==='facehigh'),source=this.nodeGroups.get(input.node);
        if(!node||!source||!this.faces)throw new Error('Saved face-retouch geometry is unresolved.');
        const neutral=input.authored?await this.faces.neutral(input.authored.topology):await this.faces.neutralCompiled(JSON.parse(node.properties_json));
        if(generation!==this.generation)return;
        const mask=input.authored?loadAuthoredFacePassMask(this.core!,project,input.authored):this.compiledImages?.paintSampler(input.texture).texture;
        if(!mask)throw new Error('Saved face-retouch texture is unresolved.');
        this.retouch=new FaceRetouch(input,neutral.geometry,mask,source);
      }catch(error){if(generation!==this.generation)return;status.errors.push('Face retouch unavailable: '+(error instanceof Error?error.message:String(error)));}
    }
    if(this.core&&compiledDocument){
      this.legacyMaterialImages=legacyCompiledMaterialImages(project,this.core,this.nodeGroups,status.errors);
      await this.legacyMaterialImages?.ready;
      if(generation!==this.generation)return;
    }
    if(this.core)try{this.releaseLegacyAlpha=bindLegacyBaseColorAlpha(project,this.core,this.nodeGroups,status.errors);}
    catch(error){status.errors.push('Base-color alpha: '+String(error));}
    this.eyelidMaterials=eyelidMaterialPatches(project,this.objects);
    if(this.core)try{
      this.surfacePatches=surfacePatchPlayback(project,this.core,this.nodeGroups,status.errors,this.materialBases,this.materialPairs,sourcePrograms,programOwners);
      await this.surfacePatches?.ready;
      if(generation!==this.generation)return;
      this.setCameraSide(this.sourceCamera.direction);
      this.setSimulatedTarget(this.simulatedTarget);
    }catch(error){status.errors.push('Surface patches: '+String(error));}
    status.errors.push(...new Set(unresolvedDiffuse.values()));
    try{this.eyelidTransforms=new EyelidTransforms(project,this.nodeGroups);}
    catch(error){status.errors.push('Eyelid transforms: '+String(error));}
    status.loading=false;status.recoveredMaterials=(this.classic?.sourceCount??0)+(this.facePaint?.sourceCount??0);this.objects.updateMatrixWorld(true);this.select(this.selected);
    const withinRig=(object:THREE.Object3D)=>this.rigSlot(object)!==undefined;
    this.firstFaceSurfaces=trackerSlots?this.motionMeshes.filter(surface=>this.rigSlot(surface.mesh)===0):this.motionMeshes;
    const compiledTrackingAllowed=!compiledGraph||!!compiledSlots&&
      trackers.length>0&&trackers.every(node=>compiledSlots.has(node.id));
    // A tracker parents rigid attachments in Spark even in a scene with no
    // deforming face surface. Each child inherits the detected parent pose.
    // World-space particles are drawn outside their tracker hierarchy, but
    // their spawn point can still depend on tracked face geometry.
    const hasFaceTransformBindings=!!(this.eyelidTransforms?.axes||this.eyelidTransforms?.trackedParticleFields||
      this.eyelidTransforms?.trackedVisibilityFields||this.surfacePatches?.usesBlink||this.screenCanvas?.usesBlink);
    const canDriveTrackers=!!this.compiledWarp||!!this.retouch||admittedFaces||(!!authoringSlots&&authoredFaces.length===0)||(hasFaceTransformBindings&&!authoredFaces.length);
    let hasTrackedGeometry=!!this.compiledWarp||!!this.retouch||this.motionMeshes.length>0||hasFaceTransformBindings;
    if(canDriveTrackers)this.objects.traverse(object=>{if(object instanceof THREE.Mesh&&withinRig(object))hasTrackedGeometry=true;});
    const supportedFaceSlots=faceNodes.every(n=>{
      if(n.face!.draw_halo||n.face!.resolution!=='high')return false;
      const group=this.nodeGroups.get(n.id);
      const slot=group&&this.rigSlot(group);
      if(compiledGraph)return slot!==undefined;
      if(!authoringSlots)return false;
      if(slot===n.face!.face_id)return true;
      // Check the mesh against its original tracker before applying a
      // connected Face Select signal to the entire rig.
      for(let parent=group?.parent;parent;parent=parent.parent){
        const owner=trackers.find(t=>this.nodeGroups.get(t.id)===parent);
        if(owner)return overrides.has(owner.id)&&authoringSlots.get(owner.id)===n.face!.face_id;
      }
      return false;
    });
    this.motionAllowed=canDriveTrackers&&compiledTrackingAllowed&&!!this.cameraClipping&&!!this.motionRig&&hasTrackedGeometry&&this.motionMeshes.every(m=>withinRig(m.mesh))&&[...this.extractions.values()].every(e=>withinRig(e.source))&&supportedFaceSlots;
    if(this.motionActive&&this.motionAllowed)this.applyMotion();else if(this.motionActive)this.resetMotion();
    if(this.framedDocument!==documentIdentity){
      if(!this.frameAuthoringCamera())this.frame();
      this.framedDocument=documentIdentity;
    }
    this.onStatus({...status});
    this.reportMotion();
  }
}
