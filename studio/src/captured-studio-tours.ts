import catalog from './artwork/tours/tours.json';
import {showTemplateGallery,type StudioTemplate} from './studio-templates';
import './captured-studio-tours.css';

export type StudioTour=keyof typeof catalog;
interface Card{header:string;title:string;description:string;asset?:string}
interface Step{identifier:string;title:string;description:string;image?:string;secondary?:string;selection_identifier?:string}
interface Tour{filename:string;sha256:string;intro:Card;steps:Step[];recap:{title:string;items:{title:string;learn_more_url:string}[]};outros:Card[];nextTour?:string;nextTourTitle?:string}
const tours:Record<StudioTour,Tour>=catalog;
const resources=import.meta.glob<string>('./artwork/tours/*.{arprojpkg,webp}',{eager:true,query:'?url',import:'default'});
const resource=(name:string)=>resources['./artwork/tours/'+name];
type Options={open:(file:File,name:string)=>Promise<boolean>;select:(identifier:string)=>void;useTemplate:(template:StudioTemplate)=>void;notify:(text:string,error?:boolean)=>void};
const targets:Record<string,string>={
  viewport:'#viewport',simulator_primary:'#device-simulator',camera_controls:'#rail-video',scene_panel:'#scene-panel',
  assets_panel_primary:'#assets-panel',library_button:'#add-asset-menu > summary',inspector_primary:'#inspector-panel',
  help_button_primary:'.spark-menu > .menu:last-of-type > button',simulator_dropdown:'#device-options > summary',
  inspector_row_flip_object:'#scene-transforms',patch_insert_picker:'#add-builtin-patch',
};

export function installStudioTours(options:Options){
  const popup=document.createElement('dialog');popup.className='studio-tour';popup.setAttribute('aria-label','Studio tour');
  popup.innerHTML='<header><small></small><button type="button" aria-label="Close tour">×</button></header><section aria-live="polite"></section><footer></footer>';
  document.body.append(popup);
  const heading=popup.querySelector('small')!,body=popup.querySelector('section')!,footer=popup.querySelector('footer')!;
  let id:StudioTour='welcome',position=-1,serial=0,loading=false;
  let target:HTMLElement|undefined;
  const resetTarget=()=>{target?.classList.remove('studio-tour-target');target=undefined;delete popup.dataset.anchored;popup.style.removeProperty('left');popup.style.removeProperty('top');};
  function close(){serial++;loading=false;resetTarget();if(popup.open)popup.close();}
  popup.querySelector('header button')!.addEventListener('click',close);
  popup.addEventListener('cancel',event=>{event.preventDefault();close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&popup.open){e.preventDefault();close();}});
  function anchor(){
    if(!popup.open||!target)return;
    const box=target.getBoundingClientRect(),p=popup.getBoundingClientRect();
    if(box.width<=0||box.height<=0){resetTarget();return;}
    const pad=9,maxX=Math.max(pad,innerWidth-p.width-pad),maxY=Math.max(pad,innerHeight-p.height-pad);
    const x=box.right+p.width+pad<=innerWidth?box.right+pad:box.left>=p.width+pad?box.left-p.width-pad:box.left+(box.width-p.width)/2;
    const y=box.width>innerWidth/2&&box.height>innerHeight/2?box.top+pad:box.top+(box.height-p.height)/2;
    popup.dataset.anchored='true';popup.style.left=Math.min(maxX,Math.max(pad,x))+'px';popup.style.top=Math.min(maxY,Math.max(pad,y))+'px';
  }
  window.addEventListener('resize',anchor);
  document.addEventListener('scroll',anchor,true);
  function button(label:string,action:()=>void){
    const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=action;return b;
  }
  function text(tag:'h2'|'p',value:string){const el=document.createElement(tag);el.textContent=value;body.append(el);}
  function picture(asset?:string){
    if(!asset)return;
    const src=resource(asset.replace('assets/','')+'.webp');if(!src)return;
    const img=new Image();img.alt='';img.src=src;img.addEventListener('load',anchor,{once:true});body.append(img);
  }
  function card(c:Card){heading.textContent=c.header;picture(c.asset);text('h2',c.title);text('p',c.description);}
  function attach(step:Step){
    if(step.selection_identifier)options.select(step.selection_identifier);
    if(step.identifier==='patch_insert_picker'&&document.getElementById('patch-editor')?.hidden){
      document.querySelector<HTMLButtonElement>('[data-toggle-panel="patch-editor"]')?.click();
    }
    const selector=targets[step.identifier];if(!selector)return;
    const node=document.querySelector<HTMLElement>(selector);
    if(!node||!node.getClientRects().length)return;
    target=node;target.classList.add('studio-tour-target');anchor();
  }
  function display(){
    const tour=tours[id],count=tour.steps.length;
    resetTarget();body.replaceChildren();footer.replaceChildren();heading.textContent=tour.intro.header;
    if(position<0){
      card(tour.intro);footer.append(button('Start',()=>void begin()));return;
    }
    if(position<count){
      const step=tour.steps[position];
      picture(step.image);text('h2',step.title);text('p',step.description);if(step.secondary)text('p',step.secondary);
      const counter=document.createElement('span');counter.textContent=(position+1)+' / '+count;
      const back=button('Previous',()=>{position--;display();});back.disabled=position===0;
      footer.append(counter,back,button('Next',()=>{position++;display();}));attach(step);return;
    }
    if(position===count){
      heading.textContent='Recap';text('h2',tour.recap.title);
      const list=document.createElement('ul');
      for(const item of tour.recap.items){
        const entry=document.createElement('li'),link=document.createElement('a');
        const source=new URL(item.learn_more_url);source.search='';
        link.href='https://web.archive.org/web/*/'+source.href;link.target='_blank';link.rel='noopener noreferrer';
        link.textContent=item.title;entry.append(link);list.append(entry);
      }
      body.append(list);
      if(tour.nextTour==='multipeer')body.append(button(tour.nextTourTitle||'Multipeer',()=>start('multipeer')));
    }else card(tour.outros[position-count-1]);
    footer.append(button('Previous',()=>{position--;display();}));
    if(position<count+tour.outros.length)footer.append(button('Next',()=>{position++;display();}));
    else{
      if(id==='welcome')footer.append(button('Templates',()=>{
        resetTarget();heading.textContent='Templates';body.replaceChildren();footer.replaceChildren();
        showTemplateGallery(body,t=>{close();options.useTemplate(t);});
      }));
      footer.append(button('Done',close));
    }
  }
  async function begin(){
    if(loading)return;
    loading=true;const request=serial,tour=tours[id];
    const start=footer.querySelector('button')!;start.disabled=true;start.textContent='Opening project…';
    try{
      const reply=await fetch(resource(tour.filename));if(!reply.ok)throw Error('The original tutorial project could not be opened.');
      const bytes=await reply.arrayBuffer(),hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
      if(Array.from(hash,v=>v.toString(16).padStart(2,'0')).join('')!==tour.sha256)throw Error('The tutorial project file changed.');
      if(request!==serial)return;
      if(!await options.open(new File([bytes],tour.filename),tour.intro.header)){if(request===serial)close();return;}
      if(request!==serial)return;
      position=0;display();
    }catch(error){if(request===serial){options.notify(String(error),true);display();}}
    finally{if(request===serial)loading=false;}
  }
  function start(next:StudioTour){
    serial++;loading=false;id=next;position=-1;
    if(!popup.open)popup.show();display();footer.querySelector('button')?.focus();
  }
  return start;
}
