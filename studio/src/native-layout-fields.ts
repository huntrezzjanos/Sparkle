import type {SourceFields,SourceEdit} from './source-inspector-fields';
import {enumeration,inspectorRow,inspectorSection,scalar} from './source-inspector-fields';
import './native-layout.css';
import {canvasSizeChange} from './native-canvas-size';
import {currentDevice} from './editor-preferences';

const images=import.meta.glob<string>('./artwork/layout-controls/*.png',{eager:true,import:'default'});
type LayoutOption=readonly [ordinal:number,serialized:string,title:string,icon?:string];
export const stackDirection:readonly LayoutOption[]=[[0,'horizontal','Horizontal','stack_horizontal'],[1,'vertical','Vertical','stack_vertical']];
export const distribution:readonly LayoutOption[]=[[0,'start','Start'],[2,'end','End'],[1,'center','Center'],[3,'space_between','Space Between'],[4,'space_around','Space Around'],[5,'space_evenly','Space Evenly']];
const horizontalText:readonly LayoutOption[]=[[0,'left','Left','text_align_horizontal_left'],[1,'center','Center','text_align_horizontal_center'],[2,'right','Right','text_align_horizontal_right']];
const verticalText:readonly LayoutOption[]=[[0,'top','Top','text_align_vertical_top'],[1,'center','Middle','text_align_vertical_middle'],[2,'bottom','Bottom','text_align_vertical_bottom']];
export function ordinal(value:unknown,values:readonly LayoutOption[],fallback=0):number{return values.find(([v,text])=>value===v||value===text)?.[0]??fallback;}
function segmented(host:HTMLElement,title:string,key:string,data:SourceFields,options:readonly LayoutOption[],edit:SourceEdit){
  const raw=data[key];if(typeof raw!=='number'&&typeof raw!=='string')return;
  const row=document.createElement('div');row.className='layout-segments';row.setAttribute('role','group');
  for(const [n,code,label,image] of options){
    const button=document.createElement('button');button.type='button';button.title=label;
    button.setAttribute('aria-label',title+' '+label);button.setAttribute('aria-pressed',String(raw===n||raw===code));
    const img=document.createElement('img');img.alt='';img.src=images['./artwork/layout-controls/'+image+'.png'];button.append(img);
    button.onclick=()=>edit({[key]:typeof raw==='number'?n:code});row.append(button);
  }
  inspectorRow(host,title,row);
}
function selectEnum(host:HTMLElement,label:string,key:string,data:SourceFields,options:readonly LayoutOption[],edit:SourceEdit){
  enumeration(host,label,key,data,options.map(([n,k,l])=>[n,k,l]),edit);
}
type Dimension={unit:{unitBase:number;multiplier:number};value:number};
function dim(value:unknown):value is Dimension{return !!value&&typeof value==='object'&&typeof (value as Dimension).value==='number'&&!!(value as Dimension).unit;}
const paddingKeys=['paddingTop','paddingRight','paddingBottom','paddingLeft'] as const;
export function renderStackLayout(host:HTMLElement,data:SourceFields,edit:SourceEdit){
  const group=inspectorSection(host,'Stack');const vertical=ordinal(data.direction,stackDirection,1)===1;
  segmented(group,'Direction','direction',data,stackDirection,edit);
  selectEnum(group,'Distribute','childDistribute',data,distribution,edit);
  const align:LayoutOption[]=vertical?[[0,'start','Left','stack_align_left'],[1,'center','Center','stack_align_centre'],[2,'end','Right','stack_align_right']]:
    [[0,'start','Top','stack_align_top'],[1,'center','Middle','stack_align_middle'],[2,'end','Bottom','stack_align_bottom']];
  segmented(group,'Alignment','childAlignment',data,align,edit);
  if(ordinal(data.childDistribute,distribution)<3&&dim(data.gap)){
    const value=data.gap;scalar(group,'Gap',value.value,gap=>edit({gap:{...value,value:gap}}),{min:0});
  }
  const pads=paddingKeys.map(k=>data[k]);if(!pads.every(dim))return;
  const row=document.createElement('div');row.className='layout-padding-mode';
  const value=document.createElement('input');value.type='number';value.min='0';value.step='any';value.setAttribute('aria-label','Uniform padding');
  const mode=document.createElement('select');mode.setAttribute('aria-label','Padding mode');mode.add(new Option('Uniform','uniform'));mode.add(new Option('Per Side','separate'));
  const uniform=pads.every(n=>n.value===pads[0].value&&n.unit.unitBase===pads[0].unit.unitBase);
  mode.value=uniform?'uniform':'separate';value.value=uniform?String(pads[0].value):'';
  value.onchange=()=>{if(value.value!==''&&value.validity.valid)edit(Object.fromEntries(paddingKeys.map((k,i)=>[k,{...pads[i],value:value.valueAsNumber}])));};
  row.append(value,mode);inspectorRow(group,'Padding',row);
  const individual=document.createElement('div');group.append(individual);
  paddingKeys.forEach((k,i)=>scalar(individual,'Padding '+k.slice(7),pads[i].value,v=>edit({[k]:{...pads[i],value:v}}),{min:0}));
  const draw=()=>{value.hidden=mode.value!=='uniform';individual.hidden=mode.value==='uniform';};
  mode.onchange=draw;draw();
}

export function renderFontSize(host:HTMLElement,data:SourceFields,edit:SourceEdit){
  if(typeof data.fontSize!=='number')return;
  const input=document.createElement('input'),list=document.createElement('datalist');list.id='native-font-size-'+crypto.randomUUID();
  input.type='text';input.setAttribute('list',list.id);input.value=data.scaleToFit===true?'Scale to Fit':String(data.fontSize);
  for(const size of ['Scale to Fit','9','10','11','12','14','18','21','24','36'])list.append(new Option(size,size));
  input.onchange=()=>{
    if(input.value.trim().toLowerCase()==='scale to fit'){edit({scaleToFit:true});return;}
    const fontSize=Number(input.value);
    if(Number.isFinite(fontSize)&&fontSize>0)edit({fontSize,scaleToFit:false});
  };
  inspectorRow(host,'Font Size',input);host.append(list);
}
export function renderTextAlignment(host:HTMLElement,data:SourceFields,edit:SourceEdit){
  segmented(host,'H Alignment','horizontalTextAlignment',data,horizontalText,edit);
  segmented(host,'V Alignment','verticalTextAlignment',data,verticalText,edit);
}
export function renderMaxLines(host:HTMLElement,data:SourceFields,edit:SourceEdit){
  const input=document.createElement('input');input.type='number';input.step='1';input.min='0';input.placeholder='-';
  if(typeof data.maxLines==='number'&&data.maxLines>0)input.value=String(data.maxLines);
  input.onchange=()=>{if(input.validity.valid)edit({maxLines:input.value===''?0:input.valueAsNumber});};
  inspectorRow(host,'Max Lines',input);
}
export function renderCanvasLayout(host:HTMLElement,data:SourceFields,edit:SourceEdit){
  selectEnum(host,'Mode','spaceMode',data,[[0,'camera_space','Camera space'],[1,'world_space','World space']],value=>{
    const camera=value.spaceMode===0||value.spaceMode==='camera_space';
    const safe=data.sizingMode===1||data.sizingMode==='safe_touch_area';
    edit({...value,...(camera?canvasSizeChange(data,safe,currentDevice()):{})});
  });
  const fixed=data.spaceMode===1||data.spaceMode==='world_space';
  selectEnum(host,'Sizing','sizingMode',data,[[0,'full_screen','Full Screen'],[1,'safe_touch_area','Safe Touch Area']],value=>{
    const safe=value.sizingMode===1||value.sizingMode==='safe_touch_area';
    edit({...value,...canvasSizeChange(data,safe,currentDevice())});
  });
  const sizing=host.querySelector<HTMLSelectElement>('select[aria-label="Sizing"]');if(sizing)sizing.disabled=fixed;
  const box=document.createElement('div');box.className='layout-size';
  for(const key of ['width','height']){
    const size=document.createElement('input');size.type='number';size.min='1';size.step='any';size.disabled=!fixed;size.setAttribute('aria-label','Canvas '+key);
    size.value=String(data[key]??'');
    size.onchange=()=>{if(size.value!==''&&size.validity.valid)edit({[key]:size.valueAsNumber});};box.append(size);
  }
  inspectorRow(host,'Size',box);
}
