import {editorPreferences} from './editor-preferences';
import './studio-console.css';

type Level='info'|'warning'|'error';
type Source='Studio'|'Simulator'|'Viewport';
type Entry={level:Level;source:Source;text:string;time:Date;count:number};
const entries:Entry[]=[];
const snapshots=new Map<Source,Set<string>>();
let paint:(()=>void)|undefined;
let toggle:(()=>void)|undefined;
let focusPatch:(()=>void)|undefined;
let togglePatch:(()=>void)|undefined;

export function studioConsoleMessage(level:Level,text:string,source:Source='Studio'){
  if(!text.trim())return;
  const previous=entries.at(-1);
  if(previous&&previous.source===source&&previous.level===level&&previous.text===text){
    previous.count++;previous.time=new Date();
  }else{
    entries.push({source,level,text,time:new Date(),count:1});
    if(entries.length>1000)entries.shift();
  }
  paint?.();
}

/** RenderStatus is a snapshot. An unchanged error is not a new event on every frame. */
export function studioConsoleDiagnostics(source:Source,messages:readonly string[],level:Level='error',levels?:ReadonlyMap<string,Level>){
  const current=new Set(messages);
  const previous=snapshots.get(source);
  snapshots.set(source,current);
  for(const line of current)if(!previous?.has(line))studioConsoleMessage(levels?.get(line)??level,line,source);
}

export function toggleStudioConsole(){toggle?.();}
export function focusStudioPatchTab(){focusPatch?.();}
export function toggleStudioPatchTab(){togglePatch?.();}

export function installStudioConsole(setPatchOpen:(open:boolean)=>void){
  const patch=document.getElementById('patch-editor')!;
  const parent=patch.parentElement!;
  const dock=document.createElement('section');dock.className='studio-bottom-dock';
  dock.setAttribute('aria-label','Editor panels');
  dock.innerHTML=`<div class="bottom-resizer" role="separator" aria-label="Resize editor panels" aria-orientation="horizontal" tabindex="0"></div>
    <div class="bottom-tabs" role="tablist" aria-label="Editor panels">
      <div data-panel-tab="patch"><button type="button" role="tab" id="patch-panel-tab" aria-controls="patch-editor">Patch Editor</button><button type="button" aria-label="Close Patch Editor" data-close-tab>×</button></div>
      <div data-panel-tab="console"><button type="button" role="tab" id="console-panel-tab" aria-controls="studio-console">Console</button><button type="button" aria-label="Close Console" data-close-tab>×</button></div>
    </div>
    <section id="studio-console" role="tabpanel" aria-labelledby="console-panel-tab">
      <div class="console-header">
        <span class="console-count error" aria-label="Errors" title="Errors"><output>0</output></span>
        <span class="console-count warning" aria-label="Warnings" title="Warnings"><output>0</output></span>
        <select aria-label="Console source"><option value="">All devices</option><option>Studio</option><option>Viewport</option><option>Simulator</option></select>
        <select aria-label="Console level"><option value="">All levels</option><option value="info">Info</option><option value="warning">Warnings</option><option value="error">Errors</option></select>
        <input type="search" aria-label="Search Console messages" placeholder="Search">
        <button type="button" data-clear-console>Clear</button>
      </div>
      <div class="console-messages" role="log" aria-label="Console messages" aria-live="off" tabindex="0"></div>
    </section>`;
  parent.insertBefore(dock,patch);dock.append(patch);
  // Keep transient import messages out of the Patch Editor and Console,
  // including after a dock resize. The folder and dismiss actions stay usable.
  const status=document.getElementById('studio-status');
  if(status)new ResizeObserver(()=>{
    status.style.bottom=(dock.hidden?25:25+Math.max(0,innerHeight-dock.getBoundingClientRect().top))+'px';
  }).observe(dock);
  const panel=dock.querySelector<HTMLElement>('#studio-console')!;
  const output=panel.querySelector<HTMLElement>('.console-messages')!;
  const tabs=Array.from(dock.querySelectorAll<HTMLElement>('[data-panel-tab]'));
  const [sourceFilter,levelFilter]=Array.from(panel.querySelectorAll('select'));
  const search=panel.querySelector('input')!,clear=panel.querySelector('button')!;
  const counts=panel.querySelectorAll('output');
  const menu=document.querySelector<HTMLElement>('[data-menu-action="console"]')!;
  const time=new Intl.DateTimeFormat(undefined,{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
  let consoleOpen=false,active:'patch'|'console'='patch',pending=0;

  function render(){
    pending=0;
    if(!consoleOpen||active!=='console')return;
    const atEnd=output.scrollHeight-output.scrollTop-output.clientHeight<=3;
    const list=document.createDocumentFragment();
    let errors=0,warnings=0;
    const filter=search.value.trim().toLocaleLowerCase();
    for(const entry of entries){
      if(sourceFilter.value&&sourceFilter.value!==entry.source)continue;
      if(entry.level==='error')errors+=entry.count;
      if(entry.level==='warning')warnings+=entry.count;
      if((levelFilter.value&&levelFilter.value!==entry.level)||(filter&&!entry.text.toLocaleLowerCase().includes(filter)))continue;
      const row=document.createElement('div');row.className='console-row';row.dataset.level=entry.level;row.dataset.source=entry.source;
      const text=document.createElement('span');text.className='console-message';text.textContent=entry.text;
      const label=document.createElement('span');label.className='console-location';label.textContent=entry.source;
      const stamp=document.createElement('time');stamp.dateTime=entry.time.toISOString();stamp.textContent=time.format(entry.time);
      if(entry.count>1){const count=document.createElement('span');count.className='console-repeat';count.textContent=String(entry.count);row.append(count);}
      row.append(text,label,stamp);list.append(row);
    }
    counts[0].value=String(errors);counts[1].value=String(warnings);
    for(const count of counts)count.parentElement!.classList.toggle('active',count.value!=='0');
    clear.disabled=!entries.length;output.replaceChildren(list);
    if(atEnd)output.scrollTop=output.scrollHeight;
  }
  const queue=()=>{if(consoleOpen&&active==='console'&&!pending)pending=requestAnimationFrame(render);};
  paint=queue;search.oninput=queue;sourceFilter.onchange=queue;levelFilter.onchange=queue;
  function clearLog(){entries.length=0;queue();}
  clear.onclick=clearLog;
  function restart(){snapshots.clear();if(!editorPreferences.preserveLogs)clearLog();}
  document.addEventListener('sparkle-source-restarted',restart);
  window.addEventListener('error',event=>{if(event.message)studioConsoleMessage('error',event.message);});
  window.addEventListener('unhandledrejection',event=>{const value=event.reason;studioConsoleMessage('error',value instanceof Error?value.message:String(value));});
  function update(){
    const hasPatches=!patch.hidden;
    if(!consoleOpen)active='patch';
    if(!hasPatches&&consoleOpen)active='console';
    dock.hidden=!consoleOpen&&!hasPatches;dock.dataset.active=active;
    panel.hidden=!consoleOpen||active!=='console';tabs[0].hidden=!hasPatches;tabs[1].hidden=!consoleOpen;
    menu.setAttribute('aria-pressed',String(consoleOpen));
    for(const tab of tabs){
      const selected=tab.dataset.panelTab===active;
      const button=tab.querySelector<HTMLButtonElement>('[role=tab]')!;
      tab.classList.toggle('selected',selected);button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;
    }
    queue();
  }
  toggle=()=>{
    if(consoleOpen&&active==='console')consoleOpen=false;
    else{consoleOpen=true;active='console';}
    update();
  };
  focusPatch=()=>{active='patch';update();};
  togglePatch=()=>{
    if(!patch.hidden&&active!=='patch')focusPatch!();
    else setPatchOpen(!!patch.hidden);
  };
  for(const tab of tabs){
    const name=tab.dataset.panelTab as 'patch'|'console';
    const button=tab.querySelector<HTMLButtonElement>('[role=tab]')!;
    button.onclick=()=>{active=name;update();};
    button.onkeydown=event=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      const visible=tabs.filter(x=>!x.hidden),i=visible.indexOf(tab);
      const other=event.key==='Home'?visible[0]:event.key==='End'?visible.at(-1)!:visible[(i+(event.key==='ArrowRight'?1:visible.length-1))%visible.length];
      const next=other.querySelector<HTMLButtonElement>('[role=tab]')!;
      event.preventDefault();next.click();next.focus();
    };
    tab.querySelector<HTMLButtonElement>('[data-close-tab]')!.onclick=()=>{
      if(name==='console')consoleOpen=false;else setPatchOpen(false);
      update();
      if(!dock.hidden)tabs.find(t=>!t.hidden)?.querySelector<HTMLButtonElement>('[role=tab]')?.focus();
    };
  }
  new MutationObserver(()=>{if(!patch.hidden)active='patch';update();}).observe(patch,{attributes:true,attributeFilter:['hidden']});
  const resize=dock.querySelector<HTMLElement>('.bottom-resizer')!;
  function setHeight(value:number){dock.style.setProperty('--panel-height',Math.min(Math.max(75,value),parent.clientHeight*.85)+'px');}
  new ResizeObserver(()=>{
    if(dock.hidden)return;
    resize.setAttribute('aria-valuemin','75');
    resize.setAttribute('aria-valuemax',String(Math.max(75,Math.floor(parent.clientHeight*.85))));
    resize.setAttribute('aria-valuenow',String(Math.round(dock.getBoundingClientRect().height)));
  }).observe(dock);
  let drag:{y:number;height:number}|undefined;
  resize.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();resize.setPointerCapture(e.pointerId);drag={y:e.clientY,height:dock.getBoundingClientRect().height};};
  resize.onpointermove=e=>{if(drag)setHeight(drag.height+drag.y-e.clientY);};
  resize.onlostpointercapture=()=>{drag=undefined;};
  resize.onkeydown=e=>{if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;e.preventDefault();setHeight(dock.clientHeight+(e.key==='ArrowUp'?1:-1)*(e.shiftKey?32:8));};
  patch.setAttribute('role','tabpanel');patch.setAttribute('aria-labelledby','patch-panel-tab');
  update();
}
