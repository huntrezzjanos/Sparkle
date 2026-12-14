import type {CompatibilityCore,Project} from './core';
import {assetBytes} from './compiled-values';
import {mainSourceScene} from './source-scene';
import {patchProgramOwner} from './patch-program-owner';
import handTracks from './simulation-hand-centers.json';

// These are separately credited recordings for Sparkle. They are not the
// originals served by Skylight's dynamic preview media service.
const recordings=import.meta.glob<string>('./artwork/simulation/movement/*.webm',{eager:true,query:'?url',import:'default'});
const covers=import.meta.glob<string>('./artwork/simulation/movement/*.jpg',{eager:true,query:'?url',import:'default'});
export interface BodyTrack {sha256:string;fps:number;frames:number[][]}
const tracks=import.meta.glob<BodyTrack>('./simulation-body-*.json',{import:'default'});
const items=[
  {"key":"robot","label":"Robot dance","kind":"body","author":"Nesnad","license":"by/4.0","title":"Robotdance -Japan-2016 11 5.webm","frames":288},
  {"key":"charleston","label":"Charleston","kind":"body","author":"ARTSEDGE The Kennedy Center","license":"by/3.0","title":"Charleston-dance.webm","frames":288},
  {"key":"two-step","label":"Two-step","kind":"body","author":"VincaniTV","license":"by/3.0","title":"Demonstration of a 2-step.webm","frames":144},
  {"key":"jump","label":"Jumping jacks","kind":"body","author":"Taco Fleur","license":"by-sa/4.0","title":"Jumping jacks and burpees.webm","frames":312},
  {"key":"alphabet","label":"Hand alphabet","kind":"hand","author":"Vera de Kok","license":"by-sa/4.0","title":"NGT handalfabet.webm","frames":960},
  {"key":"counting","label":"Counting","kind":"hand","author":"Mvolz","license":"zero/1.0","title":"Woman counting on fingers.webm","frames":304},
] as const;
export type MotionKind='body'|'hand';
interface Sample {
  label:string;kind:MotionKind;cover:string;frames:readonly number[];centers:readonly number[];
  bodies?:()=>Promise<BodyTrack>;
}
export const motionVideos=new Map<string,Sample>();
for(const item of items){
  const base='./artwork/simulation/movement/'+item.key;
  const source=recordings[base+'.webm'],cover=covers[base+'.jpg'];
  const load=tracks['./simulation-body-'+item.key+'.json'];
  if(source&&cover)motionVideos.set(source,{label:item.label,kind:item.kind,cover,centers:handTracks[item.key].centers,
    bodies:item.kind==='body'?async()=>{
      const data=await load();
      if(data.sha256!==handTracks[item.key].sha256||data.fps!==24||data.frames.length!==item.frames||
        data.frames.some(row=>row.length%24))throw Error('The body data does not match this recording.');
      return data;
    }:undefined,
    frames:Array.from({length:item.frames},(_,i)=>Math.round(i*1000/24))});
}

const deviceMotion = new WeakMap<NonNullable<Project['package']>,MotionKind|undefined>();

function manifestMotion(core:CompatibilityCore,project:Project):MotionKind|undefined {
  const pkg=project.package;
  if(!pkg)return;
  if(deviceMotion.has(pkg))return deviceMotion.get(pkg);
  let kind:MotionKind|undefined;
  try{
    const manifest=core.packageAssets(pkg,['manifest.json'])['manifest.json'];
    const record=manifest&&JSON.parse(new TextDecoder().decode(assetBytes(manifest.data_hex)));
    if(record?.version===1&&Array.isArray(record.capabilities)){
      const tags=new Set(record.capabilities.map((cap:{name?:string})=>cap?.name));
      if(tags.has('bodyTracking')||tags.has('bodyTracking2DKeyPoints'))kind='body';
      else if(tags.has('handTracker'))kind='hand';
    }
  }catch{ /* Profiles can omit the manifest. Their scene still describes local trackers. */ }
  deviceMotion.set(pkg,kind);
  return kind;
}

export function preferredMotion(project:Project,core?:CompatibilityCore):MotionKind|undefined {
  const compiled=project.preview.compiled_document;
  const scene=compiled?undefined:mainSourceScene(project);
  // Source authoring has a narrower version range than reading saved settings.
  // Older files can still declare trackers using the same host manifest or graph.
  const roots=scene||compiled?[]:project.nodes.filter(n=>n.model==='document'&&!n.pointer);
  const owner=scene?.owner??(project.package?.root_document?
    roots.find(n=>n.document===project.package!.root_document):roots.length===1?roots[0]:undefined);
  const doc=compiled??owner?.document;
  if(!doc)return;
  const manifests=owner&&!scene?project.nodes.filter(n=>n.parent===owner.id&&n.document===doc&&n.model==='manifest'):[];
  const manifest=scene?.manifest??(manifests.length===1?manifests[0]:undefined);
  const flags=manifest&&JSON.parse(manifest.properties_json);
  let body=flags?.effectUsesBodyTracking===true||flags?.effectUsesBodyTracking2DKeyPoints===true;
  let hand=flags?.effectUsesHandTracker===true||flags?.effectUsesHandGestureKeypoints===true||
    flags?.effectUsesSpatialHandTracking===true;
  // Default instruction toggles exist in ordinary face projects too.
  // Read actual capabilities, tracker nodes and saved producer patches.
  function operator(t:unknown){
    if(t==='builtin.bodyFinder'||t==='builtin.bodySelect')body=true;
    if(t==='builtin.handTracker'||t==='builtin.handPicker')hand=true;
  }
  const scope=owner&&patchProgramOwner(project,owner);
  const vp=scope?.program;
  if(Array.isArray(vp?.patches))for(const p of vp.patches)operator(p?.templateId);
  for(const n of project.nodes){
    if(n.document!==doc&&n.document!==scene?.scene.document&&!scope?.objectDocuments.has(n.document))continue;
    if(n.model==='handtracker'||n.model==='hand_tracker_model'||n.model==='handTracker')hand=true;
    if(n.model==='patch_model')operator(JSON.parse(n.properties_json).prototype);
    if(n.model==='component')operator(JSON.parse(n.properties_json).type);
  }
  if(body)return 'body';
  const saved=compiled&&core?manifestMotion(core,project):undefined;
  return saved??(hand?'hand':undefined);
}

export function motionMovie(kind:MotionKind){
  return Array.from(motionVideos).find(([,sample])=>sample.kind===kind)?.[0];
}

export function installVideoCredits(host:HTMLElement){
  const button=document.createElement('button');
  button.type='button';button.className='simulation-credits';button.textContent='Motion video credits';
  const dialog=document.createElement('dialog');
  dialog.className='motion-video-credits';dialog.setAttribute('aria-labelledby','motion-video-title');
  const heading=document.createElement('h2');heading.id='motion-video-title';heading.textContent='Motion video credits';
  const description=document.createElement('p');
  description.textContent='Sparkle adds these dance, exercise and hand recordings to the Spark previews. Each silent clip, cropped thumbnail and derived hand or body motion track retains the license shown.';
  dialog.append(heading,description);
  for(const item of items){
    const line=document.createElement('p');
    const original=document.createElement('a'),terms=document.createElement('a');
    original.textContent=item.title;
    original.href='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(item.title.replaceAll(' ','_'));
    const cc0=item.license==='zero/1.0';
    terms.textContent=cc0?'CC0 1.0':'CC '+item.license.toUpperCase().replace('/',' ');
    terms.href='https://creativecommons.org/'+(cc0?'publicdomain/':'')+item.license+'/';
    for(const a of [original,terms]){a.target='_blank';a.rel='noopener noreferrer';}
    line.append(original,document.createElement('br'),item.author+' · ',terms);
    dialog.append(line);
  }
  const close=document.createElement('button');close.type='button';close.textContent='Done';
  close.onclick=()=>dialog.close();dialog.append(close);
  button.onclick=()=>dialog.showModal();
  host.append(button);document.body.append(dialog);
}
