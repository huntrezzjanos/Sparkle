import './studio-shortcuts.css';

type Scope='editor'|'scene'|'viewport'|'tools';
interface Shortcut {id:string;group:string;title:string;defaultKey:string;selector:string;scope:Scope}
const commands:Shortcut[]=[];
function add(group:string,id:string,title:string,defaultKey:string,selector:string,scope:Scope='editor'){
  commands.push({group,id,title,defaultKey,selector,scope});
}
const action=(name:string)=>'.spark-menu [data-menu-action="'+name+'"]';
const command=(name:string)=>'.spark-menu [data-command="'+name+'"]';
const mac=/Mac|iPhone|iPad/.test(navigator.platform);
const mod=mac?'Meta':'Ctrl';
add('Edit','copy','Copy',mod+'+C',action('copy'),'scene');
add('Edit','cut','Cut',mod+'+X',action('cut'),'scene');
add('Edit','duplicate','Duplicate',mod+'+D','#duplicate-object','scene');
add('Edit','search','Search…',mod+'+F',action('search'));
add('Edit','paste','Paste',mod+'+V',action('paste'),'scene');
add('Edit','redo','Redo',mac?'Meta+Shift+Z':'Ctrl+Y',command('redo'));
add('Edit','undo','Undo',mod+'+Z',command('undo'));
add('File','new','Blank Project',mod+'+N',command('new'));
add('File','templates','Templates',mod+'+Shift+W',action('templates'));
add('File','open','Open…',mod+'+O',command('open'));
add('File','close','Close',mod+'+F4',action('close'));
add('File','save','Save…',mod+'+S',command('save'));
add('File','save-as','Save As…','',command('save-as'));
add('File','package','Package…','',action('package'));
add('Project','properties','Properties',mod+'+Shift+,',command('project-settings'));
add('Project','player','Preview in Sparkle Player…',mod+'+Shift+P',command('player'));
add('View','patch-editor','Show Patch Editor',mod+'+Alt+P','.spark-menu [data-toggle-panel="patch-editor"]');
add('View','console','Show Console',mod+'+Alt+I',action('console'));
add('View','summary','Show Asset Summary',mod+'+Alt+A',action('assets'));
add('View','fps','Show FPS Meter','',action('fps'));
add('View','grid','Show Grid','',action('grid'));
add('View','ruler','Show Ruler','','.spark-menu [data-view-option="ruler"]');
add('View','pin-simulator','Pin Simulator','','.spark-menu [data-view-option="pin"]');
add('View','focus','Focus on Selected Objects','F',command('frame-selected'),'viewport');
add('View','rotate-simulator','Rotate Simulator',mod+'+Left',command('device-rotate'));
for(const [direction,key] of [['Forward','W'],['Backward','S'],['Left','A'],['Right','D'],['Up','C'],['Down','X']]){
  add('View','move-'+direction.toLowerCase(),'Move '+direction,key,action('move-'+direction.toLowerCase()),'viewport');
}
add('Add','import','From Computer…',mod+'+I',command('import-asset'));
for(const [id,title,key] of [['translate','Move','R'],['rotate','Rotate','T'],['scale','Scale','Y']]){
  add('Viewport',id,title,key,'[data-transform-mode="'+id+'"]','tools');
}
const storageKey='sparkle.studio.shortcuts.v1';
let overrides:Record<string,string>={};
let updatePreferenceRows:(()=>void)|undefined;
const activeKey=(record:Shortcut)=>overrides[record.id]??record.defaultKey;
const display=(value:string)=>value.split('+').map(key=>key==='Meta'&&mac?'⌘':key==='Delete'?'Del':key).join('+');
const target=(record:Shortcut)=>document.querySelector<HTMLButtonElement>(record.selector);
const ariaNames:Record<string,string>={Ctrl:'Control',Left:'ArrowLeft',Right:'ArrowRight',Up:'ArrowUp',Down:'ArrowDown'};
const punctuation:Record<string,string>={Comma:',',Period:'.',Slash:'/',Backslash:'\\',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',Minus:'-',Equal:'=',Backquote:'`'};
function keySequence(event:KeyboardEvent){
  if(event.isComposing||event.getModifierState('AltGraph')||['Control','Shift','Alt','Meta','AltGraph','Escape','Tab','Dead','Unidentified','Process'].includes(event.key))return '';
  let key=event.key;
  if(key===' ')key='Space';
  else if(key.startsWith('Arrow'))key=key.slice(5);
  else if(event.shiftKey&&punctuation[event.code])key=punctuation[event.code];
  else if(event.shiftKey&&/^Digit\d$/.test(event.code))key=event.code.slice(5);
  else if(key.length===1)key=key.toUpperCase();
  if(!key||key==='+')return '';
  return [...(event.ctrlKey?['Ctrl']:[]),...(event.metaKey?['Meta']:[]),...(event.altKey?['Alt']:[]),...(event.shiftKey?['Shift']:[]),key].join('+');
}
function readSaved(){
  try{
    const raw=JSON.parse(localStorage.getItem(storageKey)||'{}');
    if(typeof raw!=='object'||!raw)return;
    const saved:Record<string,string>={};
    for(const record of commands){
      const key=raw[record.id];
      if(typeof key==='string'&&key.length<=50)saved[record.id]=key;
    }
    const keys=commands.map(row=>saved[row.id]??row.defaultKey).filter(Boolean);
    if(new Set(keys).size===keys.length)overrides=saved;
  }catch{ /* A browser with limited storage can still use session preferences. */ }
}
function refreshKeys(){
  for(const record of commands){
    const control=target(record);if(!control)continue;
    const key=activeKey(record);
    const aria=key.split('+').map(part=>ariaNames[part]??part).join('+');
    if(aria)control.setAttribute('aria-keyshortcuts',aria);else control.removeAttribute('aria-keyshortcuts');
    if(control.closest('.spark-menu')){
      let hint=control.querySelector('kbd');
      if(key&&!hint){hint=document.createElement('kbd');control.append(hint);}
      if(hint){hint.textContent=display(key);hint.hidden=!key;}
    }
  }
  updatePreferenceRows?.();
  document.dispatchEvent(new Event('sparkle-shortcuts-changed'));
}
function persist(){
  try{
    if(Object.keys(overrides).length)localStorage.setItem(storageKey,JSON.stringify(overrides));
    else localStorage.removeItem(storageKey);
  }catch{ /* Preferences still work in this tab. */ }
  refreshKeys();
}
function defaultCommand(key:string){
  // The editing code also accepts this alternative Redo chord on Windows.
  return commands.find(record=>record.defaultKey===key)||(key==='Ctrl+Shift+Z'&&!mac?commands.find(record=>record.id==='redo'):undefined);
}
function accepts(record:Shortcut,element:Element,typed:boolean){
  if(typed)return record.id==='save';
  if(record.scope==='scene')return element===document.body||!!element.closest('#tree,.spark-menu,.scene-stage');
  if(element.closest('#patch-editor'))return ['save','undo','redo','patch-editor','console'].includes(record.id);
  if(record.scope==='viewport')return (element===document.body||!!element.closest('.scene-stage'))&&!document.querySelector('.spark-menu [aria-expanded=true]');
  if(record.scope==='tools')return !!target(record)?.getClientRects().length&&!document.querySelector('.spark-menu [aria-expanded=true]');
  return true;
}
function handleStudioKey(event:KeyboardEvent){
  if(event.defaultPrevented||event.isComposing||document.querySelector('dialog[open]'))return;
  const key=keySequence(event);if(!key)return;
  const previous=defaultCommand(key);
  const found=commands.find(record=>activeKey(record)===key)
    ||(previous?.id==='redo'&&key!==previous.defaultKey&&!(previous.id in overrides)?previous:undefined);
  if(!found&&!previous)return;
  const node=event.target instanceof Element?event.target:document.body;
  const typed=!!node.closest('input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=textbox]');
  const suppressed=previous&&previous.id in overrides&&activeKey(previous)!==key;
  const welcome=document.querySelector('.studio-welcome');
  if(welcome){
    if(found&&['new','open'].includes(found.id)&&!typed){
      const button=welcome.querySelector<HTMLButtonElement>('[data-welcome-action="'+(found.id==='new'?'create':'open')+'"]');
      if(button&&!button.disabled){event.preventDefault();event.stopImmediatePropagation();button.click();}
    }else if(suppressed&&['new','open'].includes(previous.id)&&!typed){event.preventDefault();event.stopImmediatePropagation();}
    return;
  }
  if(typed&&(!found||found.id!=='save'||!event.ctrlKey&&!event.metaKey)) {
    // Keeping the default action lets native typing, text undo and clipboard
    // shortcuts work even when their editor equivalents have been remapped.
    if(suppressed)event.stopImmediatePropagation();
    return;
  }
  if(!found||!accepts(found,node,typed)){
    if(suppressed&&accepts(previous,node,typed)){event.preventDefault();event.stopImmediatePropagation();}
    return;
  }
  if(!event.ctrlKey&&!event.metaKey&&!event.altKey&&['Enter','Space','Left','Right','Up','Down'].includes(key)
     &&node.closest('button,a,summary,[role=treeitem],[role=listbox]'))return;
  const control=target(found);if(!control)return;
  if(found.scope==='scene')document.querySelector('.spark-menu')?.dispatchEvent(new Event('sparkle-refresh-commands'));
  if(control.disabled)return;
  event.preventDefault();event.stopImmediatePropagation();
  if(!event.repeat||found.id.startsWith('move-'))control.click();
}
let installed=false;
export function installStudioShortcuts(){
  if(installed)return;
  installed=true;readSaved();refreshKeys();
  window.addEventListener('keydown',handleStudioKey,true);
  window.addEventListener('storage',event=>{
    if(event.key===storageKey||event.key===null){overrides={};readSaved();refreshKeys();}
  });
}
export function renderShortcutPreferences(host:HTMLElement){
  installStudioShortcuts();
  const panel=document.createElement('div');panel.className='studio-shortcuts';
  panel.innerHTML='<label class="shortcut-search"><input type="search" autocomplete="off" spellcheck="false" placeholder="Search" aria-label="Search shortcuts"></label><div class="shortcut-list" aria-label="Keyboard shortcuts"></div><p class="shortcut-warning" role="alert" hidden></p><footer><span aria-live="polite"></span><button type="button" data-restore-shortcuts>Restore Defaults</button></footer>';
  host.replaceChildren(panel);
  const list=panel.querySelector<HTMLElement>('.shortcut-list')!,field=panel.querySelector('input')!;
  const status=panel.querySelector<HTMLElement>('footer > span')!,warning=panel.querySelector<HTMLElement>('.shortcut-warning')!;
  let selected:Shortcut|undefined;
  function select(record?:Shortcut){
    selected=record;warning.hidden=true;
    status.textContent=record?'Default Shortcut: '+(display(record.defaultKey)||'None'):'';
    for(const row of list.querySelectorAll<HTMLButtonElement>('button')){
      const active=row.dataset.shortcutId===record?.id;
      row.setAttribute('aria-pressed',String(active));
      const command=commands.find(command=>command.id===row.dataset.shortcutId)!;
      row.lastElementChild!.textContent=display(activeKey(command))||(active?'':'Click to Add…');
    }
  }
  const reserved=new Map([['Delete','Delete'],...(mac?[['Backspace','Delete'] as [string,string]]:[])]);
  function fill(){
    list.replaceChildren();
    const filter=field.value.trim().toLowerCase();
    const groups=new Map<string,HTMLDetailsElement>();
    for(const record of commands){
      if(!target(record)||![record.group,record.title,display(activeKey(record))].some(text=>text.toLowerCase().includes(filter)))continue;
      let group=groups.get(record.group);
      if(!group){
        group=document.createElement('details');group.open=true;
        const summary=document.createElement('summary');summary.textContent=record.group;group.append(summary);groups.set(record.group,group);list.append(group);
      }
      const row=document.createElement('button');row.type='button';row.dataset.shortcutId=record.id;
      const label=document.createElement('span');label.textContent=record.title;
      const value=document.createElement('span');value.textContent=display(activeKey(record))||'Click to Add…';
      row.setAttribute('aria-pressed','false');row.onclick=()=>select(record);
      row.onkeydown=event=>{
        if(selected?.id!==record.id)return;
        if(event.key==='Escape'){event.preventDefault();event.stopPropagation();select();return;}
        if(event.key==='Tab'){select();return;}
        const key=keySequence(event);if(!key)return;
        event.preventDefault();event.stopPropagation();
        if(event.repeat)return;
        const duplicate=commands.find(command=>command.id!==record.id&&activeKey(command)===key);
        const alias=defaultCommand(key);
        const conflicting=duplicate?.title||reserved.get(key)||(alias&&alias.id!==record.id&&key!==alias.defaultKey&&!(alias.id in overrides)?alias.title:'');
        if(conflicting){
          warning.textContent=display(key)+' is already assigned to '+conflicting+'.';warning.hidden=false;return;
        }
        if(key===record.defaultKey)delete overrides[record.id];else overrides[record.id]=key;
        persist();select(record);
      };
      row.append(label,value);group.append(row);
    }
  }
  field.onfocus=()=>select();
  field.oninput=()=>{select();fill();};fill();
  updatePreferenceRows=()=>{if(panel.isConnected)select(selected);else updatePreferenceRows=undefined;};
  panel.querySelector<HTMLButtonElement>('[data-restore-shortcuts]')!.onclick=()=>{
    overrides={};persist();select();fill();
  };
}
