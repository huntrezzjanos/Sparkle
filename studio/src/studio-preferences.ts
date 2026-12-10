import {currentDevice,defaultDevice,editorPreferences as prefs,updatePreferences,type CustomDevice} from './editor-preferences';
import {renderShortcutPreferences,installStudioShortcuts} from './studio-shortcuts';
import './editor-preferences.css';

const make=<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
function button(text:string,label:string,action:()=>void){const b=make('button',text);b.type='button';b.setAttribute('aria-label',label);b.onclick=action;return b;}
function row(host:HTMLElement,name:string){const wrap=make('div'),body=make('div');wrap.className='pref-row';body.className='pref-options';wrap.append(make('strong',name),body);host.append(wrap);return body;}
function checkbox(host:HTMLElement,label:string,checked:boolean,change?:(value:boolean)=>void,reason?:string){const wrap=make('label'),input=make('input');input.type='checkbox';input.checked=checked;input.disabled=!change;if(reason)wrap.title=reason;input.onchange=()=>change?.(input.checked);wrap.append(input,label);host.append(wrap);}
function slider(host:HTMLElement,key:'pan'|'orbit'|'zoom',name:string){
  const body=row(host,name),control=make('input');control.type='range';control.min='0';control.max='20';control.step='2';control.value=String(prefs[key]);control.setAttribute('aria-label',name);
  control.oninput=()=>updatePreferences({[key]:control.valueAsNumber});const range=make('div');range.className='range-labels';range.append(make('span','Slow'),make('span','Fast'));body.append(control,range);
}
export function deviceSelector(label:string){
  const s=make('select');s.setAttribute('aria-label',label);
  for(const profile of [defaultDevice,...prefs.devices])s.add(new Option(profile.name,profile.id));
  s.value=currentDevice().id;s.onchange=()=>updatePreferences({device:s.value});return s;
}
export function renderDeviceInspector(host:HTMLElement){
  const d=currentDevice(),group=make('details');group.className='source-inspector-section';group.open=true;
  group.append(make('summary',d.name));
  for(const [label,control] of [['Device',deviceSelector('Simulator device')],['Size',make('span',`${d.width} × ${d.height}`)],['Scale',make('span',String(d.scale))]] as const){
    const line=make('label');line.className='spark-field material-field';line.append(make('span',label),control);group.append(line);
  }
  host.hidden=false;host.prepend(group);
}
function devices(host:HTMLElement){
  let selected=prefs.devices.find(d=>d.id===prefs.device)?.id??prefs.devices[0]?.id;
  const draw=()=>{
    host.replaceChildren(make('h3','Custom Devices'),make('p','Add custom devices to the Simulator.'));
    const table=make('div');table.className='device-table';table.setAttribute('role','group');table.setAttribute('aria-label','Custom devices');host.append(table);
    if(!prefs.devices.length){const hint=make('p','No Custom Devices');hint.className='device-empty';table.append(hint);}
    for(const d of prefs.devices){const b=button(`${d.name}   ${d.width} × ${d.height}   ${d.scale}×`,d.name,()=>{selected=d.id;draw();});b.setAttribute('aria-pressed',String(d.id===selected));b.ondblclick=()=>edit(d);table.append(b);}
    const actions=make('div');actions.className='device-actions';const chosen=prefs.devices.find(d=>d.id===selected);
    const add=button('+','Add custom device',()=>edit()),modify=button('Edit','Edit custom device',()=>edit(chosen));
    const remove=button('−','Remove custom device',()=>{if(!chosen)return;const rest=prefs.devices.filter(d=>d.id!==chosen.id);updatePreferences({devices:rest,device:prefs.device===chosen.id?'':prefs.device});selected=rest[0]?.id;draw();});
    remove.disabled=modify.disabled=!chosen;actions.append(add,remove,modify);host.append(actions);
  };
  const edit=(device?:CustomDevice)=>{
    host.replaceChildren(make('h3','Custom Devices'));const form=make('form');form.className='device-fields';host.append(form);
    const field=(title:string,control:HTMLElement)=>{const l=make('label');l.append(make('span',title),control);form.append(l);};
    const name=make('input');name.required=true;name.value=device?.name??'';field('Device Name',name);
    const platform=make('select');for(const n of ['iOS','Android'])platform.add(new Option(n));platform.value=device?.platform??'iOS';field('Device Type',platform);
    const numeric=(title:string,value:number,step:string)=>{const i=make('input');i.type='number';i.step=step;i.min=step==='1'?'1':'0.01';i.required=true;i.value=String(value);field(title,i);return i;};
    const width=numeric('Width',device?.width??0,'1'),height=numeric('Height',device?.height??0,'1'),scale=numeric('Scale',device?.scale??1,'any');
    const status=make('span');status.setAttribute('role','alert');form.append(status);
    const cancel=button('Cancel','Cancel custom device',draw),save=make('button',device?'Save':'Add');save.type='submit';form.append(cancel,save);name.focus();
    form.onsubmit=event=>{event.preventDefault();const title=name.value.trim();if(!title||[defaultDevice,...prefs.devices].some(d=>d.id!==device?.id&&d.name.toLowerCase()===title.toLowerCase())){status.textContent='Enter a unique device name.';name.focus();return;}
      const item:CustomDevice={id:device?.id??crypto.randomUUID(),name:title,platform:platform.value,width:width.valueAsNumber,height:height.valueAsNumber,scale:scale.valueAsNumber};
      const next=device?prefs.devices.map(d=>d.id===item.id?item:d):[...prefs.devices,item];selected=item.id;updatePreferences({devices:next});draw();};
  };
  draw();
}
export function installStudioPreferences(onChange:()=>void){
  const dialog=make('dialog');dialog.className='studio-preferences';dialog.setAttribute('aria-label','Preferences');
  const header=make('div');header.className='pref-titlebar';header.append(make('h2','Preferences – Sparkle'),button('×','Close Preferences',()=>dialog.close()));
  const wrap=make('div'),nav=make('nav'),page=make('section');wrap.className='preference-tabs';nav.setAttribute('aria-label','Preferences sections');page.className='preference-page';wrap.append(nav,page);dialog.append(header,wrap);document.body.append(dialog);
  installStudioShortcuts();
  const tabs=['General','Simulator','Viewports','Shortcuts','AR Library','Account'] as const;let active:typeof tabs[number]='General';
  const show=(tab:typeof active)=>{
    active=tab;for(const b of nav.querySelectorAll('button'))b.setAttribute('aria-selected',String(b.textContent===tab));page.replaceChildren();
    if(tab==='General'){
      const compression=row(page,'Texture Compression');checkbox(compression,'Precache when project opens',false,undefined,'Native ETC compression precaching is unavailable in the browser.');checkbox(compression,'Precache when adding textures',false,undefined,'Native ETC compression precaching is unavailable in the browser.');
      checkbox(row(page,'Assets'),'Automatically scale imported 3D models',false,undefined,'Requires the native model import scaling rules.');
      const patch=row(page,'Patch Editor');checkbox(patch,'Display real-time values',prefs.realTimeValues,v=>updatePreferences({realTimeValues:v}));checkbox(patch,'Hide patch details when completely zoomed out',prefs.hideDistantPorts,v=>updatePreferences({hideDistantPorts:v}));
      checkbox(row(page,'Console'),'Preserve logs',prefs.preserveLogs,v=>updatePreferences({preserveLogs:v}));
      checkbox(row(page,'Android SDK'),'Use custom ADB path',false,undefined,'A browser cannot launch an Android SDK executable from a local path.');
      const releases=row(page,'Version Updates');checkbox(releases,'Do not alert about project version upgrades',false,undefined,'The browser editor serves its current version.');checkbox(releases,'Do not alert about new features',false,undefined,'The browser editor serves its current version.');
      checkbox(row(page,'Audio'),'Do not alert about live microphone preview',false,undefined,'Live microphone preview alerts require the audio simulator.');
      checkbox(row(page,'Performance'),'Energy saving mode',prefs.energySaving,v=>updatePreferences({energySaving:v}));
    }
    if(tab==='Viewports'){
      slider(page,'pan','Panning Speed');slider(page,'orbit','Orbit Speed');slider(page,'zoom','Zoom Speed');
      checkbox(row(page,'Zoom'),'Invert zoom direction',prefs.invertZoom,v=>updatePreferences({invertZoom:v}));checkbox(row(page,'Animation'),'Change camera view',prefs.animateView,v=>updatePreferences({animateView:v}));
    }
    if(tab==='Simulator')devices(page);
    if(tab==='Shortcuts')renderShortcutPreferences(page);
    if(tab==='AR Library'){page.append(make('h3','Manage Libraries'));const resources=row(page,'Public Libraries');resources.append(button('AR Library','Open preserved AR Library',()=>{dialog.close();document.querySelector<HTMLButtonElement>('#add-asset-menu [data-asset-command="Search AR Library"]')?.click();}));const sketch=make('a','Sketchfab');sketch.href='https://sketchfab.com/';sketch.target='_blank';sketch.rel='noopener noreferrer';resources.append(sketch);}
    if(tab==='Account'){page.append(make('h3','Accounts Center'),make('p','No Meta account is connected to this browser workspace.'));const account=make('a','Go to Accounts Center');account.href='https://accountscenter.meta.com/';account.target='_blank';account.rel='noopener noreferrer';page.append(account);}
  };
  for(const tab of tabs)nav.append(button(tab,tab,()=>show(tab)));
  document.querySelector<HTMLButtonElement>('[data-menu-action="preferences"]')!.onclick=()=>{show(active);dialog.showModal();};
  document.addEventListener('sparkle-preferences-changed',onChange);onChange();
}
