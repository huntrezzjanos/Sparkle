import type {RulerAxis,RulerCanvas} from './editor-ruler';
import type {Viewport} from './viewport';
import type {Project} from './core';
import {installViewportMenuNavigation} from './viewport-menu-navigation.mjs';
import './captured-view-options.css';

function drawRuler(canvas:HTMLCanvasElement,axis:RulerAxis,horizontal:boolean,width:number,height:number){
  const length=horizontal?width:height,thickness=20;
  const rect={width:horizontal?length:thickness+1,height:horizontal?thickness+1:length};
  const ratio=window.devicePixelRatio||1;
  canvas.width=Math.max(1,Math.round(rect.width*ratio));canvas.height=Math.max(1,Math.round(rect.height*ratio));
  const ctx=canvas.getContext('2d');if(!ctx)return;
  ctx.scale(ratio,ratio);ctx.fillStyle='#363636';ctx.fillRect(0,0,rect.width,rect.height);
  const scale=length/(axis.last-axis.first),pixel=(n:number)=>(n-axis.first)*scale;
  const desired=72/Math.abs(scale),power=10**Math.floor(Math.log10(desired));
  const factor=[1,2,5,10].find(n=>n*power>=desired)??10;
  const major=factor*power,divisions=factor===2?4:5,minor=major/divisions;
  const selected=axis.selected;
  if(selected){
    const s=Math.min(pixel(selected[0]),pixel(selected[1])),e=Math.max(pixel(selected[0]),pixel(selected[1]));
    ctx.fillStyle='rgba(0,152,255,.4)';
    if(horizontal)ctx.fillRect(s,0,e-s,thickness);else ctx.fillRect(0,s,thickness,e-s);
  }
  ctx.font='11px "Segoe UI", sans-serif';ctx.textBaseline='top';
  const precision=Math.max(0,-Math.floor(Math.log10(major)));
  const lo=Math.min(axis.first,axis.last),hi=Math.max(axis.first,axis.last);
  const start=Math.ceil(lo/minor);
  const tickCount=Math.min(Math.ceil(length)+1,Math.max(0,Math.floor(hi/minor)-start+1));
  for(let index=0;index<tickCount;index++){
    const tick=start+index;
    const n=tick*minor,pos=Math.round(pixel(n)),majorTick=tick%divisions===0,depth=majorTick?thickness:4;
    ctx.fillStyle=selected&&n>=selected[0]&&n<=selected[1]?'#0098ff':'#808080';
    if(horizontal)ctx.fillRect(pos,thickness-depth,1,depth);else ctx.fillRect(thickness-depth,pos,depth,1);
    if(!majorTick)continue;
    const tag=String(Number(n.toFixed(Math.min(precision,12))));
    ctx.fillStyle='white';
    if(horizontal)ctx.fillText(tag,pos+4,0);
    else{ctx.save();ctx.translate(0,pos-4);ctx.rotate(-Math.PI/2);ctx.fillText(tag,0,0);ctx.restore();}
  }
  ctx.fillStyle='#808080';
  if(horizontal)ctx.fillRect(0,thickness,length,1);else ctx.fillRect(thickness,0,1,length);
}

function place(parent:HTMLElement,el:HTMLElement,next:ChildNode|null){
  const move=(parent as HTMLElement&{moveBefore?:(node:Node,before:Node|null)=>void}).moveBefore;
  if(move)move.call(parent,el,next);else parent.insertBefore(el,next);
}

export function installCapturedViewOptions(viewport:()=>Viewport|undefined,project?:()=>Project|undefined){
  installViewportMenuNavigation(document.querySelector<HTMLElement>('.viewport-heading')!);
  const main=document.querySelector<HTMLElement>('main .center')!;
  const host=document.getElementById('viewport')!;
  const sim=document.getElementById('device-simulator')!;
  const simParent=sim.parentElement!,simNext=sim.nextSibling;
  const pin=document.querySelector<HTMLButtonElement>('[data-view-option="pin"]')!;
  const ruler=document.querySelector<HTMLButtonElement>('[data-view-option="ruler"]')!;
  const dock=document.createElement('aside');dock.className='studio-simulator-dock';dock.hidden=true;
  dock.setAttribute('aria-label','Pinned simulator');main.append(dock);
  function pinned(){return sim.parentElement===dock;}
  function syncDock(){dock.hidden=!pinned()||sim.hidden;main.classList.toggle('has-simulator-dock',!dock.hidden);}
  pin.onclick=()=>{
    if(pinned())place(simParent,sim,simNext);else place(dock,sim,null);
    syncDock();pin.setAttribute('aria-pressed',String(pinned()));schedule();
  };
  new MutationObserver(syncDock).observe(sim,{attributes:true,attributeFilter:['hidden']});

  const overlay=document.createElement('div');overlay.className='studio-editor-ruler';overlay.hidden=true;
  const horizontal=document.createElement('canvas'),vertical=document.createElement('canvas');
  horizontal.className='horizontal';vertical.className='vertical';overlay.setAttribute('aria-hidden','true');
  overlay.append(horizontal,vertical);simParent.insertBefore(overlay,sim);
  let show=true;try{show=localStorage.getItem('sparkle.viewport.ruler')!=='false';}catch{}
  ruler.setAttribute('aria-pressed',String(show));
  let lastKey='',activeFrame=0,deadline=0,lastProject:Project|undefined,canvases:RulerCanvas[]=[];
  function render(){
    activeFrame=0;
    const current=project?.();
    if(lastProject!==current){
      lastProject=current;canvases=[];
      for(const node of current?.nodes??[]){
        if(node.model!=='canvas')continue;
        const data=JSON.parse(node.properties_json);
        if(data.width>0&&data.height>0)canvases.push({id:node.id,width:data.width,height:data.height});
      }
    }
    const rect=host.getBoundingClientRect();
    const state=show&&rect.width>21&&rect.height>21?viewport()?.getEditorRulerState(canvases):undefined;
    overlay.hidden=!state;simParent.classList.toggle('has-editor-ruler',!!state);
    if(state){
      const key=JSON.stringify([state,rect.width,rect.height,window.devicePixelRatio]);
      if(key!==lastKey){lastKey=key;drawRuler(horizontal,state.x,true,rect.width,rect.height);drawRuler(vertical,state.y,false,rect.width,rect.height);}
    }else lastKey='';
    if(performance.now()<deadline)activeFrame=requestAnimationFrame(render);
  }
  function schedule(){deadline=performance.now()+400;if(!activeFrame)activeFrame=requestAnimationFrame(render);}
  ruler.onclick=()=>{show=!show;ruler.setAttribute('aria-pressed',String(show));try{localStorage.setItem('sparkle.viewport.ruler',String(show));}catch{}schedule();};
  for(const event of ['click','input','keydown','pointerup'])document.addEventListener(event,schedule,true);
  host.addEventListener('wheel',schedule,{passive:true});
  host.addEventListener('pointermove',e=>{if(e.buttons)schedule();});
  new ResizeObserver(schedule).observe(host);schedule();
}
