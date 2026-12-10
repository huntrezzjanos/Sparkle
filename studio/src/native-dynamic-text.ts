import type {CompatibilityCore,Project,SceneNode} from './core';
import {mainSourceScene} from './source-scene';
import type {SourceEdit,SourceFields} from './source-inspector-fields';
import {inspectorRow} from './source-inspector-fields';

export const dynamicTextTokens=[
  ['Current City','LOCATION','currentcity'],['Temperature Value','WEATHER','temperaturevalue'],['Temperature Unit','WEATHER','temperatureunit'],
  ['Time (Short)','DATE','timeshort'],['Time (Long)','DATE','timelong'],['Day of Week','DATE','dayofweek'],
  ['Date (Short)','DATE','dateshort'],['Date (Medium)','DATE','datemedium'],['Date (Long)','DATE','datelong'],['Date (Full)','DATE','datefull'],
  ['Altitude Value','ALTITUDE','altitudevalue'],['Altitude Unit','ALTITUDE','altitudeunit'],
] as const;
const token=(type:string,key:string)=>'$'+'{'+type+'['+key+']:titlecase}';
const tokenPattern=/\$\{(DATE|LOCATION|WEATHER|ALTITUDE)\[([a-z]+)\]:titlecase\}/g;
export const hasDynamicText=(text:string)=>dynamicTextTokens.some(([,type,key])=>text.includes(token(type,key)));
const formatters=new Map<string,Intl.DateTimeFormat>();
const dateOptions:Record<string,Intl.DateTimeFormatOptions>={timeshort:{timeStyle:'short'},timelong:{timeStyle:'long'},dayofweek:{weekday:'long'},
  dateshort:{dateStyle:'short'},datemedium:{dateStyle:'medium'},datelong:{dateStyle:'long'},datefull:{dateStyle:'full'}};
export function resolveDynamicText(text:string,now:Date=new Date(),environment:Readonly<Record<string,string>>={}){
  return text.replace(tokenPattern,(_whole,type:string,key:string)=>{
    const opts=type==='DATE'&&dateOptions[key];
    if(!opts)return environment[key]??'';
    let formatter=formatters.get(key);if(!formatter){formatter=new Intl.DateTimeFormat(undefined,opts);formatters.set(key,formatter);}
    return formatter.format(now);
  });
}
export function renderDynamicInsert(group:HTMLElement,text:HTMLTextAreaElement,data:SourceFields,edit:SourceEdit){
  if(data.editable===true)return;
  const menu=document.createElement('select');menu.add(new Option('Insert',''));
  for(const [title,type,key] of dynamicTextTokens)menu.add(new Option(title,token(type,key)));
  menu.onchange=()=>{
    if(!menu.value)return;
    const start=text.dataset.caret==='true'?text.selectionStart:text.value.length;
    const end=text.dataset.caret==='true'?text.selectionEnd:start;
    edit({text:text.value.slice(0,start)+menu.value+text.value.slice(end),isDynamicText:true});
  };
  text.addEventListener('focus',()=>{text.dataset.caret='true';});
  inspectorRow(group,'Dynamic Text',menu);
}
export function editNativeText(core:CompatibilityCore,project:Project,node:SceneNode,change:SourceFields){
  const active=hasDynamicText(String(change.text));
  let next=core.edit(project,node.id,JSON.stringify({...change,isDynamicText:active}));
  const manifest=mainSourceScene(next)?.manifest;
  if(manifest){
    const enabled=next.nodes.some(n=>['2_d_text_model','text_extrusion_model'].includes(n.model)&&JSON.parse(n.properties_json).isDynamicText===true);
    if(JSON.parse(manifest.properties_json).effectUsesDynamicText!==enabled)next=core.edit(next,manifest.id,JSON.stringify({effectUsesDynamicText:enabled}));
  }
  return next;
}
