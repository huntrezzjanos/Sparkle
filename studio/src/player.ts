import {publicAsset} from './public-asset';
import {installCameraControls} from './camera-controls';
import './style.css';
import {CompatibilityCore, type Project} from './core';
import {assetBytes} from './compiled-values';
import {Viewport,type RenderStatus} from './viewport';
import {hasScreenContent} from './native-layout-tree';
import {StudioRecording} from './studio-recording';
import {desktop,readBrowserFile,receiveBrowserProject} from './platform';

document.body.classList.add('player');
document.title='Sparkle Player';
document.querySelector<HTMLDivElement>('#app')!.innerHTML=`
<header class="player-header"><div><strong id="title">Sparkle Player</strong><small id="core-status">Loading Rust core…</small></div><button id="open">Open .arexport</button><input id="file" type="file" accept=".arexport" hidden></header>
<div class="player-tools"><button id="gaze">Gaze</button><button id="tinsel">Tinsel</button><button id="frame-all">Frame scene</button><button id="frame-faces">Face view</button><label>Lighting <select id="lighting" aria-label="Preview lighting"><option value="studio">Studio</option><option value="source">Saved lighting</option><option value="recovered" disabled>Recovered lighting</option></select></label><button id="fullscreen">Full screen</button></div>
<div class="motion-controls"><select id="face-motion-source" aria-label="Recorded motion source"><option value="temporal">Automatic tracking + smoothing</option><option value="legacy">Earlier reference recording</option></select><button id="face-motion" disabled>▶ Recorded face motion</button><button id="face-neutral" hidden>Neutral pose</button><button id="face-camera" aria-pressed="false" hidden>Camera view</button><input id="face-motion-frame" type="range" min="0" max="59" value="0" aria-label="Recorded face frame" hidden><span id="face-motion-status">Preserved sample · camera input pending</span></div>
<section id="viewport"><div id="render-status" class="render-status" role="status"></div><div id="player-empty" class="preview-message" hidden><h1>Scene data loaded</h1><p>This project's rendering support is still in development.</p></div></section>
<div class="player-caption"><strong id="playback-kind">STATIC PREVIEW</strong><p id="limitations">Preserved geometry and primitive scenes. Tracking and full Spark behavior are still in development.</p></div>
<footer><span id="status" role="status">Starting player</span></footer>`;
const element=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const notify=(text:string,error=false)=>{element('status').textContent=text;element('status').classList.toggle('error',error);};
let core:CompatibilityCore;
let viewport:Viewport;
let recordedMotion=false;let lastStatus:RenderStatus|undefined;let hasPreview=false;let renderingSupported=false;let compiledPreview=false;
let runtimeNote='';
let canvasPlayback=false,openGeneration=0;
const canvasRecording=new StudioRecording((pose,image,camera,_index,mediaTimeSeconds)=>viewport.applySimulatorFrame(pose,image,camera,true,mediaTimeSeconds),state=>{
  if(!canvasPlayback)return;
  const button=element<HTMLButtonElement>('face-motion');button.disabled=!state.ready;button.textContent=state.playing?'Pause recording':'Play recording';
  element('face-motion-status').textContent=state.ready?'Dolapo · '+(state.frame+1)+' / '+state.count:'Loading recording…';
},error=>notify(String(error),true));
window.addEventListener('pagehide',()=>canvasRecording.dispose(),{once:true});
function describePlayback(){
  if(canvasPlayback){element('playback-kind').textContent='SCREEN CANVAS';element('limitations').textContent='';return;}
  element('playback-kind').textContent=recordedMotion?'RECORDED FACE MOTION':compiledPreview?'COMPILED GEOMETRY PREVIEW':hasPreview?'STATIC GEOMETRY PREVIEW':renderingSupported?'PRIMITIVE SCENE PREVIEW':'SCENE DATA ONLY';
  const base=recordedMotion?'Recorded face deformation, head pose and camera image extraction from the preserved sample. Original camera calibration, final appearance and complete effect behavior remain under reconstruction.':hasPreview?(viewport?.trackingAvailable?'Neutral face preview with saved topology and pose. Recorded playback and local Windows camera tracking are available. Full Spark behavior and original appearance remain under reconstruction.':'Partial geometry preview with saved transforms. Unsupported surfaces and behaviors are reported in the preview status.'):'Full Spark behavior remains under reconstruction.';
  element('limitations').textContent=base+runtimeNote;
}
function applyRuntimeConfiguration(project:Project){
  runtimeNote='';
  const box=element('limitations');
  delete box.dataset.runtimeConfiguration;
  delete box.dataset.runtimeConfigurationKeys;
  const packaged=project.package;
  if(packaged){
    try{
      const asset=core.packageAssets(packaged,['manifest.json'])['manifest.json'];
      if(asset){
        const text=new TextDecoder('utf-8',{fatal:true}).decode(assetBytes(asset.data_hex));
        const fields=core.inspectCompiledManifest({studio_version:181,document_json:text});
        box.dataset.runtimeConfiguration=fields.runtime_configuration_resolved?'selected':'absent';
        box.dataset.runtimeConfigurationKeys=String(fields.runtime_configuration_key_count);
        if(fields.runtime_configuration_resolved)runtimeNote=` Runtime configuration selected ${fields.runtime_configuration_key_count} change keys.`;
        if(fields.optional_capabilities.length){
          runtimeNote+=` Optional gate: ${fields.optional_capabilities.map(item=>`${item.name} ${item.allowed?'allowed':'denied'}`).join(', ')}.`;
        }
        if(fields.enabled_features.includes('componentEvaluation'))runtimeNote+=' Required componentEvaluation admitted.';
      }
    }catch{/* Source packages are not compiled manifests. */}
  }
  describePlayback();
}
function renderStatus(status:RenderStatus){
  lastStatus=status;const box=element('render-status');box.dataset.loading=String(status.loading);box.dataset.meshes=String(status.meshes);box.dataset.triangles=String(status.triangles);box.dataset.errors=String(status.errors.length);box.dataset.neutralFaces=String(status.neutralFaces);box.dataset.extractionFaces=String(status.extractionFaces);box.dataset.motion=recordedMotion?'recorded':'neutral';
  box.dataset.particleEmitters=String(status.particleEmitters);
  box.textContent=`${status.loading?'Loading · ':''}${status.meshes.toLocaleString()} meshes · ${status.triangles.toLocaleString()} triangles${status.particleEmitters?` · ${status.particleEmitters} particle emitters`:''}${status.neutralFaces?` · ${status.neutralFaces} ${recordedMotion?'tracked':'neutral'} faces`:''}${status.errors.length?(compiledPreview?' · Known limitations':' · Asset errors'):''}`;
  box.dataset.environmentMaterials=String(status.environmentMaterials);
  box.dataset.recoveredMaterials=String(status.recoveredMaterials);
  const recovered=element<HTMLSelectElement>('lighting').querySelector<HTMLOptionElement>('option[value="recovered"]')!;
  recovered.disabled=status.loading||status.recoveredMaterials===0;
  if(!status.loading&&recovered.disabled&&element<HTMLSelectElement>('lighting').value==='recovered'){
    element<HTMLSelectElement>('lighting').value='source';viewport?.setLighting('source');
  }
  box.title=[...(status.recoveredMaterials?[`Recovered lighting is available for ${status.recoveredMaterials} ${status.recoveredMaterials===1?'material':'materials'} in this scene.`]:status.environmentMaterials?[`${status.environmentMaterials} materials have preserved environment textures; choose Saved lighting to use them.`]:[]),...status.errors].join('\n');box.classList.toggle('error',status.errors.length>0);element('player-empty').hidden=status.meshes>0||status.loading;
}
async function openBytes(bytes:Uint8Array,name?:string){
  const project=core.import(bytes);if(name)project.name=name;
  const ticket=++openGeneration;canvasRecording.suspend();canvasPlayback=hasScreenContent(project);
  element('face-motion-source').hidden=canvasPlayback;
  element('title').textContent=project.name;document.title=project.name+' — Sparkle Player';
  compiledPreview=!!project.preview.compiled_document;hasPreview=project.preview.nodes.length>0;renderingSupported=project.rendering_supported;applyRuntimeConfiguration(project);
  await viewport.update(project,'');if(ticket!==openGeneration)return;
  if(canvasPlayback)await canvasRecording.attach();
  if(ticket===openGeneration)notify(canvasPlayback?'Screen canvas ready':'Drag to orbit · pinch or scroll to zoom');
}
const attempt=async(action:()=>Promise<void>)=>{try{await action();}catch(error){notify(error instanceof Error?error.message:String(error),true);}};
element('open').onclick=()=>void attempt(async()=>{
  if(desktop){const result=await desktop.openProject();if(result){if(!/\.arexport$/i.test(result.name))throw Error('Player opens compiled .arexport files. Open editable .arproj projects in Sparkle Studio.');await openBytes(result.bytes,result.name);}}
  else element<HTMLInputElement>('file').click();
});
element<HTMLInputElement>('file').onchange=event=>void attempt(async()=>{
  const input=event.target as HTMLInputElement;const file=input.files?.[0];
  try{if(file){if(!/\.arexport$/i.test(file.name))throw Error('Player opens compiled .arexport files. Open editable .arproj projects in Sparkle Studio.');await openBytes(await readBrowserFile(file),file.name);}}finally{input.value='';}
});
async function openSample(key:'gaze'|'tinsel'){
  const name=key==='gaze'?'Gaze':'Tinsel Polycarbonate';
  const response=await fetch(publicAsset(`/samples/${key}.json`));if(!response.ok)throw new Error(`${name} sample is unavailable.`);
  await openBytes(new Uint8Array(await response.arrayBuffer()),name);
}
for(const key of ['gaze','tinsel'] as const)element(key).onclick=()=>void attempt(()=>openSample(key));
element('frame-all').onclick=()=>viewport?.frame();
element('frame-faces').onclick=()=>viewport?.frameFaces();
element('face-motion').onclick=()=>void attempt(async()=>{if(canvasPlayback){await canvasRecording.toggle();return;}element<HTMLButtonElement>('face-motion').disabled=true;element<HTMLSelectElement>('face-motion-source').disabled=true;try{await viewport.toggleMotion(element<HTMLSelectElement>('face-motion-source').value==='temporal'?'temporal':'legacy');}catch(error){element<HTMLButtonElement>('face-motion').disabled=false;element<HTMLSelectElement>('face-motion-source').disabled=recordedMotion;throw error;}});
element('face-neutral').onclick=()=>{viewport?.resetMotion();viewport?.frameFaces();};
element('face-camera').onclick=()=>viewport?.toggleCameraView();
element<HTMLInputElement>('face-motion-frame').oninput=e=>viewport?.seekMotion(Number((e.target as HTMLInputElement).value));
element<HTMLSelectElement>('lighting').onchange=event=>viewport?.setLighting((event.target as HTMLSelectElement).value);
element('fullscreen').onclick=()=>void attempt(async()=>{
  if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();
});
if(!document.fullscreenEnabled)element('fullscreen').hidden=true;
await attempt(async()=>{
  viewport=new Viewport(element('viewport'));installCameraControls(viewport);viewport.setPresentation(true);
  viewport.onStatus=renderStatus;
  viewport.onMotion=s=>{
    if(canvasPlayback){element('face-neutral').hidden=true;element('face-camera').hidden=true;element('face-motion-frame').hidden=true;return;}
    recordedMotion=s.active;element<HTMLSelectElement>('face-motion-source').disabled=s.active||s.loading;const button=element<HTMLButtonElement>('face-motion');button.disabled=!s.available||s.loading;button.textContent=s.loading?'Loading recorded motion…':s.active?(s.playing?'Ⅱ Pause motion':'▶ Resume motion'):'▶ Recorded face motion';
    element('face-neutral').hidden=!s.active;element('face-camera').hidden=!s.active;element('face-camera').setAttribute('aria-pressed',String(s.cameraView));element('face-camera').textContent=s.cameraView?'Orbit view':'Camera view';const slider=element<HTMLInputElement>('face-motion-frame');slider.hidden=!s.active;slider.value=String(s.frame);slider.max=String(Math.max(0,s.count-1));
    element('face-motion-status').textContent=s.loading?'Loading the preserved recording…':s.active?`Preserved sample · frame ${s.frame+1} / ${s.count} · ${s.cameraView?'camera + recorded image':'orbit view'}`:s.available?'Recorded sample ready · local camera available in Windows':'Tracking unavailable for this project profile';
    describePlayback();if(lastStatus)renderStatus(lastStatus);
  };
  const source=await fetch(publicAsset('/studio-core.wasm'));if(!source.ok)throw Error('Studio compatibility core is missing.');
  core=await CompatibilityCore.load(new Uint8Array(await source.arrayBuffer()));viewport.setCore(core);element('core-status').textContent='RUST / WASM · READY';
  const params=new URLSearchParams(location.search);
  const initial=desktop?await desktop.initialProject():params.has('transfer')?await receiveBrowserProject(params.get('transfer')!):null;
  if(initial)await openBytes(new TextEncoder().encode(initial));
  else if(params.get('sample')==='gaze'||params.get('sample')==='tinsel')await openSample(params.get('sample') as 'gaze'|'tinsel');
  else await openBytes(new TextEncoder().encode(JSON.stringify(core.create())));
});

