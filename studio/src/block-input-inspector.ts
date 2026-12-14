import type {CompatibilityCore,Project,SceneNode} from './core';
import {modernInputs,editModernInput} from './modern-block-inputs';
import {legacyInputs,editLegacyInput} from './legacy-block-inputs';
import {check,inspectorRow,inspectorSection,scalar} from './source-inspector-fields';
import type {AuthoredChange} from './spark-authoring';

const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);

export function renderBlockInputs(host:HTMLElement,core:CompatibilityCore,project:Project,node:SceneNode,apply:(change:()=>AuthoredChange)=>void){
  let section:HTMLElement|undefined;
  function control(name:string,type:number,value:unknown,info:{minimumValue?:{value?:unknown};maximumValue?:{value?:unknown};rawSubtype?:number},slider:boolean,write:(v:unknown)=>void,locked=false){
    const vector=Array.isArray(value)&&type>=1&&type<=3&&value.length===type+1&&value.every(finite);
    if(!(type===0&&finite(value)||type===4&&typeof value==='boolean'||vector))return;
    const panel=section??=inspectorSection(host,'Inputs');
    if(locked){
      const label=document.createElement('span');label.textContent='Read only';label.title='Connected to a patch or inconsistent with the stored signal.';
      inspectorRow(panel,name,label);return;
    }
    if(type===4){check(panel,name,value,write);return;}
    if(type===0){
      const lo=info.minimumValue?.value,hi=info.maximumValue?.value;
      scalar(panel,name,value,write,{min:finite(lo)?lo:undefined,max:finite(hi)?hi:undefined,slider});
      return;
    }
    const v=value as number[],color=type===3&&info.rawSubtype===1;
    if(color&&v.slice(0,3).every(c=>c>=0&&c<=1)){
      const swatch=document.createElement('input');swatch.type='color';
      swatch.value='#'+v.slice(0,3).map(c=>Math.round(c*255).toString(16).padStart(2,'0')).join('');
      swatch.onchange=()=>write([1,3,5].map(i=>parseInt(swatch.value.slice(i,i+2),16)/255).concat(v[3]));
      inspectorRow(panel,name,swatch);
      scalar(panel,name+' alpha',v[3],a=>write([...v.slice(0,3),a]),{min:0,max:1});
    }else{
      v.forEach((c,i)=>scalar(panel,name+' '+'XYZW'[i],c,newValue=>write(v.map((old,j)=>i===j?newValue:old))));
    }
  }
  if(node.model==='block_scene_object_model'){
    for(const row of legacyInputs(project,node)){
      control(row.port.name,row.current.type,row.current.value,row.info,row.slider,
        value=>apply(()=>editLegacyInput(core,project,row,value)),row.locked);
    }
    return;
  }
  if(node.model!=='block_scene_model'||!node.identifier)return;
  for(const row of modernInputs(core,project,node)){
    control(row.name,row.current.type,row.sourceValue,row.info,row.slider,
      value=>apply(()=>editModernInput(core,project,row,value)),row.locked);
  }
}
