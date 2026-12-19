import type {CompatibilityCore,Project,SceneNode} from './core';
import {mainSourceScene} from './source-scene';
import {nativeFaceCount,setNativeFaceCount} from './spark-authoring';
import './project-properties.css';
import {showFileSettings} from './native-file-settings';
import {bodyManifestUpdate} from './body-ports';

const sections=['Experiences','Capabilities','Compression','Licenses','File settings'] as const;
type Section=(typeof sections)[number];
const capabilities:Record<string,string>={
  effectUsesBodyTracking:'Body Tracking',effectUsesBodyTracking2DKeyPoints:'Body Tracking 2D Key Points',
  effectUsesHandTracker:'Hand Tracking',
  effectUsesTwoDimensionalText:'2D Text',effectUsesTextExtrusion:'3D Text',effectUsesAudio:'Audio',
  effectUsesComposedMaterial:'Composed Material',effectUsesFaceTracker:'Face Tracking',effectUsesFonts:'Fonts',
  effectUsesInstruction:'Instructions',effectUsesParticleSystem:'Particle System',effectUsesShaderCode:'Shader Code Asset',
  effectUsesSvg:'Vector Object',effectUsesDeviceMotion:'Device Motion',effectUsesNativeUIControlPicker:'Picker UI'
};
// Packaged Studio templates use the first three identifiers. The bundled
// Instruction module example uses both legacy identifiers below them. Keep
// any additional identifiers imported with this project available verbatim.
const instructionChoices=new Map([
  ['flip_camera','Flip camera'],
  ['switch_camera_view_to_place','Switch camera view to place'],
  ['tap_to_place','Tap to place'],
  ['open_mouth_start','Open mouth to start'],
  ['flip_the_camera','Flip the camera'],
  ['tap_to_change','Tap to change'],
]);
const manualKeys=['effectUsesDeviceMotion','effectUsesInstruction','effectUsesNativeUIControlPicker','effectUsesFaceTracker96'];
const manualLabels:Record<string,string>={...capabilities,effectUsesFaceTracker96:'Face Tracking (96 points)'};
function el<K extends keyof HTMLElementTagNameMap>(tag:K,text=''){
  const b=document.createElement(tag);b.textContent=text;return b;
}
function command(name:string,run:()=>void){
  const b=el('button',name);b.type='button';b.onclick=run;return b;
}
function select(label:string,items:string[],value:string,set:(value:string)=>void){
  const b=el('select');b.setAttribute('aria-label',label);
  for(const name of items){const option=el('option',name);option.value=name;b.append(option);}
  b.value=value;b.onchange=()=>set(b.value);return b;
}
function line(label:string,control:HTMLElement){
  const row=el('label');row.className='prop-line';row.append(el('span',label),control);return row;
}
function check(label:string,value:boolean,save:(v:boolean)=>void){
  const input=el('input');input.type='checkbox';input.checked=value;input.setAttribute('aria-label',label);
  input.onchange=()=>save(input.checked);return input;
}
const properties=(node:SceneNode|undefined):Record<string,unknown>=>node?JSON.parse(node.properties_json):{};
const names=(v:unknown):string[]=>Array.isArray(v)?v.filter((x):x is string=>typeof x==='string'):[];

export function installProjectProperties(getProject:()=>Project,getCore:()=>CompatibilityCore,commit:(p:Project)=>void,getDocumentNumber:()=>number,originalFile:(p:Project)=>File|undefined){
  const dialog=document.querySelector<HTMLDialogElement>('#project-settings-dialog')!;
  const form=dialog.querySelector('form')!,heading=dialog.querySelector<HTMLElement>('#project-settings-title')!;
  const content=el('div');content.className='prop-content';
  const nav=el('nav');nav.setAttribute('aria-label','Project properties');nav.className='prop-nav';
  const body=el('div');body.className='prop-body';body.append(nav,content);
  const error=dialog.querySelector<HTMLElement>('#project-settings-error')!,cancel=dialog.querySelector<HTMLButtonElement>('#project-settings-cancel')!;
  const footer=dialog.querySelector<HTMLElement>('.settings-actions')!;
  form.replaceChildren(heading,body,error,footer);footer.querySelector('[type=submit]')!.textContent='Done';
  const close=command('×',()=>dialog.close());close.title='Close';close.setAttribute('aria-label','Close');
  const caption=el('span');heading.replaceChildren(caption,close);
  let project:Project,config:SceneNode|undefined,manifest:SceneNode|undefined,localConfig:Record<string,unknown>,localManifest:Record<string,unknown>;
  let active:Section='Experiences',limit=1,sharing=false,picking=false,chosen='',message='';
  let openDocument=-1,sessionSharing=false;
  function render(){
    content.replaceChildren();caption.textContent='Properties - '+active+' - Sparkle';error.textContent='';
    dialog.classList.toggle('prop-tall',active==='Capabilities'||active==='Licenses'||active==='File settings');
    for(const button of nav.querySelectorAll('button'))button.setAttribute('aria-current',String(button.textContent===active));
    if(active==='File settings'){showFileSettings(content,project,originalFile(project));return;}
    if(active==='Experiences'){
      const bar=el('div');bar.className='prop-subtitle';bar.append(el('strong','Experiences'),el('span','Unsupported capabilities will be disabled in the UI.'));content.append(bar);
      const frame=el('div');frame.className='prop-frame';content.append(frame);
      if(sharing){const row=el('div','Sharing Effect');row.title='Selected in this editing session';frame.append(row);}
      else frame.append(Object.assign(el('p','No Experience Selected'),{className:'prop-empty'}));
      const buttons=el('div');buttons.className='prop-frame-actions';
      const add=command('+  Add Experience',()=>{picking=true;render();});add.disabled=sharing;buttons.append(add);
      if(sharing)buttons.prepend(command('Remove',()=>{sharing=false;render();}));
      frame.append(buttons);
      if(picking){
        const picker=el('section');picker.className='prop-picker';picker.setAttribute('aria-label','Add Experience');
        const filter=el('input');filter.type='search';filter.placeholder='Search';filter.setAttribute('aria-label','Search experiences');
        const name=el('h3','Sharing Effect'),about=el('p','Create an AR experience that people can capture and share in their stories, Reels, posts and messages.');
        const apply=command('Insert',()=>{sharing=true;picking=false;render();});filter.oninput=()=>{const shown='sharing effect'.includes(filter.value.trim().toLowerCase());name.hidden=about.hidden=!shown;apply.disabled=!shown;};
        filter.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(!apply.disabled)apply.click();}};
        picker.append(filter,name,about,command('Cancel',()=>{picking=false;render();}),apply);frame.append(picker);filter.focus();
      }
      return;
    }
    if(active==='Licenses'){
      const frame=el('div');frame.className='prop-frame';content.append(frame);
      const root=project.nodes.find(n=>n.document===mainSourceScene(project)?.owner.document&&n.model==='licenses_model');
      const records=root?project.nodes.filter(n=>n.parent===root.id):[];
      if(!records.length)frame.append(Object.assign(el('p','No licenses'),{className:'prop-empty'}));
      for(const record of records){const entry=el('details');entry.append(el('summary',record.name));const fields=properties(record);for(const [key,value] of Object.entries(fields))if(typeof value==='string'&&!['identifier','modelName','name'].includes(key))entry.append(el('p',value));frame.append(entry);}
      return;
    }
    if(active==='Compression'){
      if(!config){content.append(el('p','This project has no compression settings.'));return;}
      const method=select('Default Compression Method',['Automatic','None'],localConfig.globalCompressionDefaultOn===false?'None':'Automatic',v=>{localConfig.globalCompressionDefaultOn=v==='Automatic';});
      content.append(line('Default Compression Method',method),el('h3','Automatic Compression'));
      const resolutions=['Maximum','512','256','128','64','32'];
      const stored=Number(localConfig.globalSmartTextureTargetSizeLimit??0);
      const choice=select('Resolution',resolutions,resolutions[stored]??'',v=>{localConfig.globalSmartTextureTargetSizeLimit=resolutions.indexOf(v);});
      content.append(line('Resolution',choice));
      const quality=el('input'),number=el('input');quality.type='range';number.type='number';
      for(const input of [quality,number]){input.min='0';input.max='100';input.step='1';input.value=String(localConfig.globalSmartQuality??75);input.setAttribute('aria-label',input===quality?'Quality':'Quality percent');}
      function set(v:number){if(!Number.isInteger(v)||v<0||v>100)return;localConfig.globalSmartQuality=v;quality.value=number.value=String(v);}
      quality.oninput=()=>set(quality.valueAsNumber);number.onchange=()=>set(number.valueAsNumber);
      const pair=el('span');pair.className='prop-quality';pair.append(quality,number,el('span','%'));content.append(line('Quality',pair));
      const space=select('Color Space',['sRGB Deprecated'],'sRGB Deprecated',()=>{});space.disabled=true;content.append(line('Color Space',space));return;
    }
    const title=el('div');title.className='prop-subtitle';title.append(el('strong','Manage Capabilities'),el('span','Add or remove capabilities'));content.append(title);
    const frame=el('div');frame.className='prop-frame';content.append(frame);
    const list=el('div');list.className='prop-cap-list';frame.append(list);
    const manual=names(localManifest.manuallyEnabledItemsIds);
    const effective:Record<string,unknown>={...localManifest,...bodyManifestUpdate(project)?.fields};
    const activeKeys=[...new Set([...Object.keys(effective).filter(k=>k.startsWith('effectUses')&&effective[k]===true),...manual])];
    if(!activeKeys.includes('effectUsesFaceTracker')&&nativeFaceCount(project)>0)activeKeys.push('effectUsesFaceTracker');
    for(const key of activeKeys){
      if(key==='effectUsesAutomaticInstructions'||key==='effectUsesDynamicInstructions')continue;
      const label=manualLabels[key]??key;
      const selectRow=command(label,()=>{chosen=key;message='';render();});selectRow.className='prop-cap-name';
      selectRow.setAttribute('aria-pressed',String(chosen===key));
      const row=el('div');row.className='prop-cap-row';row.append(selectRow);
      const info=command('ⓘ',()=>{chosen=key;message=manual.includes(key)?label+' is manually enabled for this project.':label+' is a capability used by this project.';render();});
      info.setAttribute('aria-label','About '+label);row.append(info);list.append(row);
      if(key==='effectUsesFaceTracker'){
        const faces=select('Max Faces',['1','2','3','4','5'],String(limit),v=>{limit=Number(v);});faces.id='project-face-limit';list.append(line('Max Faces',faces));
        const toggle=check('3D Face Tracker',localManifest.effectUsesFaceTracker3D===true,()=>{});toggle.disabled=true;list.append(line('3D Face Tracker',toggle));
      }
      if(key==='effectUsesInstruction'){
        for(const [field,name] of [['effectUsesAutomaticInstructions','Automatic Instructions'],['effectUsesDynamicInstructions','Custom Instructions']]){
          if(typeof localManifest[field]!=='boolean')continue;
          const childControls:HTMLInputElement[]=[];
          const toggle=check(name,localManifest[field]===true,v=>{
            localManifest[field]=v;
            for(const control of childControls)control.disabled=!v;
          });
          const row=el('details'),summary=el('summary');summary.append(document.createTextNode(name),toggle);row.append(summary);
          if(field==='effectUsesAutomaticInstructions'){
            for(const side of ['Front','Back'])for(const object of ['Face','Body','Hand','Person','AnImage']){
              const child='instructionFind'+object+side+'CameraEnabled';if(typeof localManifest[child]!=='boolean')continue;
              const caption='Find '+(object==='AnImage'?'an image':object.toLowerCase())+' · '+side+' camera';
              const control=check(caption,localManifest[child]===true,v=>{localManifest[child]=v;});
              control.disabled=!toggle.checked;childControls.push(control);
              row.append(line(caption,control));
            }
          }else{
            const stored=localManifest.instructionTokens;
            if(stored===undefined||Array.isArray(stored)&&stored.every(t=>typeof t==='string')){
              const original=names(properties(manifest).instructionTokens);
              const options=new Map(instructionChoices);
              for(const t of [...original,...names(stored)])if(!options.has(t))options.set(t,t);
              for(const [token,label] of options){
                const input=check(label,names(stored).includes(token),selected=>{
                  const current=names(localManifest.instructionTokens);
                  localManifest.instructionTokens=selected?[...current,token]:current.filter(t=>t!==token);
                });
                input.disabled=!toggle.checked;input.value=token;childControls.push(input);
                row.append(line(label,input));
              }
            }
          }
          list.append(row);
        }
      }
    }
    if(message)list.append(el('p',message));
    const actions=el('div');actions.className='prop-frame-actions';
    const remove=command('−',()=>{localManifest.manuallyEnabledItemsIds=manual.filter(k=>k!==chosen);chosen='';message='';render();});
    remove.title='Remove capability';remove.setAttribute('aria-label',remove.title);remove.disabled=!manual.includes(chosen);
    const add=command('+',()=>{picking=!picking;render();});add.title='Add capability';add.setAttribute('aria-label',add.title);
    actions.append(remove,add);frame.append(actions);
    if(picking){
      const picker=el('div');picker.className='prop-picker';picker.append(el('h3','Add Capability'));
      for(const key of manualKeys.filter(k=>typeof localManifest[k]==='boolean'&&!manual.includes(k))){
        picker.append(command(manualLabels[key],()=>{localManifest.manuallyEnabledItemsIds=[...manual,key];localManifest[key]=true;chosen=key;picking=false;render();}));
      }
      picker.append(command('Cancel',()=>{picking=false;render();}));frame.append(picker);
    }
  }
  for(const section of sections)nav.append(command(section,()=>{active=section;picking=false;message='';render();}));
  document.getElementById('project-settings')!.onclick=()=>{
    project=getProject();const scope=mainSourceScene(project);
    manifest=scope?.manifest;config=project.nodes.find(n=>n.model==='exportConfig'&&n.document===scope?.owner.document);
    localManifest=properties(manifest);localConfig=properties(config);limit=nativeFaceCount(project)||1;
    if(openDocument!==getDocumentNumber()){openDocument=getDocumentNumber();sessionSharing=false;active=scope?'Experiences':'File settings';}
    sharing=sessionSharing;
    chosen='';message='';picking=false;render();dialog.showModal();
  };
  cancel.onclick=()=>dialog.close();
  form.onsubmit=event=>{
    event.preventDefault();try{
      if(project!==getProject())throw Error('Reopen Properties for the current project.');
      const core=getCore();let next=project;
      if(limit!==nativeFaceCount(project)&&nativeFaceCount(project))next=setNativeFaceCount(core,next,limit);
      for(const [node,values] of [[manifest,localManifest],[config,localConfig]] as const){
        if(!node)continue;const before=properties(node),delta=Object.fromEntries(Object.entries(values).filter(([key,value])=>JSON.stringify(before[key])!==JSON.stringify(value)));
        if(Object.keys(delta).length)next=core.edit(next,node.id,JSON.stringify(delta));
      }
      if(next!==project)commit(next);sessionSharing=sharing;
      const tip=document.getElementById('experience-notice');if(sharing&&tip)tip.hidden=true;
      dialog.close();
    }catch(e){error.textContent=e instanceof Error?e.message:String(e);}
  };
}
