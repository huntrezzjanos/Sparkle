import * as THREE from 'three';
import type {Viewport} from './viewport';
import './captured-library.css';

export const guideKinds=['Audio Spatial Emitter','Camera','Canvas','Face Tracker','Hand Tracker','Lights','Null Object','Skeleton','Stack','Target Tracker','World Tracker'] as const;
export type GuideKind=typeof guideKinds[number];
const readouts=['Axes Guide','Active Camera','FPS Meter','Grid Spacing'] as const;
export type GuideOption=GuideKind|typeof readouts[number];

export function guideForModel(model:string):GuideKind|undefined{
  const kind=model.toLowerCase().replaceAll('_','');
  if(kind.includes('spatial')||kind.includes('speaker'))return 'Audio Spatial Emitter';
  if(kind==='camera'||kind==='cameramodel')return 'Camera';
  if(kind.includes('canvas'))return 'Canvas';
  if(kind.includes('facetracker'))return 'Face Tracker';
  if(kind.includes('handtracker'))return 'Hand Tracker';
  if(kind.includes('light'))return 'Lights';
  if(kind==='sceneobject'||kind.includes('nullobject'))return 'Null Object';
  if(kind.includes('skeleton')||kind==='joint'||kind==='bone')return 'Skeleton';
  if(kind.includes('stack'))return 'Stack';
  if(kind.includes('targettracker'))return 'Target Tracker';
  if(kind.includes('planetracker')||kind.includes('worldtracker'))return 'World Tracker';
}

/** A selection guide is editor geometry. It is attached to the viewport
 * scene, never to the author's object or to the Player camera. */
export function selectionGuide(kind:GuideKind, object:THREE.Object3D) {
  if(kind==='Skeleton'&&object.getObjectByProperty('isBone',true))return new THREE.SkeletonHelper(object);
  const bounds=new THREE.Box3().setFromObject(object);
  if(!bounds.isEmpty()||kind==='Camera')return undefined;
  const radius=.06;
  let wire:THREE.BufferGeometry;
  if(kind==='Canvas'||kind==='Stack'||kind==='Target Tracker')wire=new THREE.PlaneGeometry(radius*2,radius*2);
  else if(kind==='Audio Spatial Emitter'||kind==='Lights')wire=new THREE.OctahedronGeometry(radius);
  else if(kind==='Face Tracker'||kind==='Hand Tracker')wire=new THREE.SphereGeometry(radius,8,5);
  else return new THREE.AxesHelper(radius);
  const edges=new THREE.EdgesGeometry(wire);
  wire.dispose();
  return new THREE.LineSegments(edges,new THREE.LineBasicMaterial({color:0xc5c5c5,transparent:true,opacity:.78,depthTest:false}));
}

export function installGuideFilter(viewport:()=>Viewport|undefined){
  const body=document.querySelector<HTMLElement>('[data-gizmo-filter]')!.parentElement!;
  const shell=body.closest('details')!;
  const container=document.getElementById('viewport')!;
  const fields=[...guideKinds,...readouts];
  const values=new Map<GuideOption,boolean>(fields.map(key=>[key,key!=='FPS Meter']));
  const axes=document.createElementNS('http://www.w3.org/2000/svg','svg');
  axes.classList.add('captured-guide-axes');axes.setAttribute('viewBox','-20 -20 40 40');axes.setAttribute('aria-label','Axes Guide');
  for(const color of ['#ef5e5e','#39cf81','#3b95ff']){
    const line=document.createElementNS(axes.namespaceURI,'line');line.setAttribute('stroke',color);line.setAttribute('stroke-width','1.4');axes.append(line);
  }
  const camera=document.createElement('span');camera.className='captured-camera-status';
  const grid=document.createElement('span');grid.className='captured-grid-status';
  container.append(axes,camera,grid);
  const fpsButton=document.querySelector<HTMLButtonElement>('[data-menu-action="fps"]');
  const buttons=new Map<string,HTMLButtonElement>();
  const close=()=>{shell.open=false;shell.querySelector('summary')?.focus();};
  function refresh(){
    for(const [key,btn] of buttons){
      const checked=key==='Default'?fields.every(f=>values.get(f)===(f!=='FPS Meter')):
        key==='None'?fields.every(f=>!values.get(f)):values.get(key as GuideOption);
      btn.setAttribute('aria-pressed',String(checked));
    }
    axes.style.display=values.get('Axes Guide')?'':'none';
    camera.hidden=!values.get('Active Camera');grid.hidden=!values.get('Grid Spacing');
    viewport()?.setGuideFilter(values);
  }
  function update(active:boolean,key:GuideOption){
    values.set(key,active);
    if(key==='FPS Meter'&&fpsButton&&(fpsButton.getAttribute('aria-pressed')==='true')!==active)fpsButton.click();
  }
  for(const key of ['Default','None',...fields]){
    let btn=body.querySelector<HTMLButtonElement>('[data-gizmo-filter="'+key+'"]');
    if(!btn){btn=document.createElement('button');btn.type='button';btn.textContent=key;btn.dataset.gizmoFilter=key;body.append(btn);}
    btn.setAttribute('aria-label',key);
    buttons.set(key,btn);
    btn.onclick=()=>{
      if(key==='Default'||key==='None'){for(const field of fields)update(key==='Default'&&field!=='FPS Meter',field);}
      else update(!values.get(key as GuideOption),key as GuideOption);
      refresh();close();
    };
  }
  if(fpsButton)new MutationObserver(()=>{values.set('FPS Meter',fpsButton.getAttribute('aria-pressed')==='true');refresh();})
    .observe(fpsButton,{attributes:true,attributeFilter:['aria-pressed']});
  const lines=Array.from(axes.children);
  viewport()?.setGuideReadout((orientation,spacing,view,cameraDirection)=>{
    if(values.get('Axes Guide'))[new THREE.Vector3(1,0,0),new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1)].forEach((axis,i)=>{
      axis.applyQuaternion(orientation);lines[i].setAttribute('x2',String(axis.x*16));lines[i].setAttribute('y2',String(-axis.y*16));
    });
    if(values.get('Grid Spacing'))grid.textContent='Grid spacing: '+Number(spacing.toFixed(2))+'cm';
    if(values.get('Active Camera'))camera.textContent='Camera: '+cameraDirection+' | View: '+view;
  });
  refresh();
}

