/** Controls write one native field at a time. Compound values retain siblings and their encoding. */
export type SourceFields=Record<string,unknown>;
export type SourceEdit=(fields:SourceFields)=>void;

const disclosures=new WeakMap<HTMLElement,{owner:string;state:Map<string,boolean>}>();
export function beginInspectorDraw(host:HTMLElement,owner:string){
  const previous=disclosures.get(host),state=new Map<string,boolean>();
  if(previous?.owner===owner)for(const row of host.querySelectorAll<HTMLDetailsElement>('details[data-section-title]')){
    state.set(row.dataset.sectionTitle!,row.open);
  }
  disclosures.set(host,{owner,state});host.dataset.inspectorSections='';
}
export function inspectorSection(parent:HTMLElement,title:string,open=true){
  const section=document.createElement('details'),heading=document.createElement('summary');
  const host=parent.closest<HTMLElement>('[data-inspector-sections]'),prior=host&&disclosures.get(host);
  section.className='source-inspector-section';section.dataset.sectionTitle=title;
  section.open=prior?.state.get(title)??open;heading.textContent=title;
  section.append(heading);parent.append(section);return section;
}
export function inspectorRow(parent:HTMLElement,title:string,input:HTMLElement,accessible=title){
  const row=document.createElement('label'),caption=document.createElement('span');
  row.className='spark-field material-field';caption.textContent=title;
  input.setAttribute('aria-label',accessible);row.append(caption,input);parent.append(row);return input;
}
export function scalar(parent:HTMLElement,title:string,value:unknown,set:(value:number)=>void,options:{min?:number;max?:number;factor?:number;accessible?:string;slider?:boolean}={}){
  if(typeof value!=='number'||!Number.isFinite(value))return;
  const input=document.createElement('input'),factor=options.factor??1;
  input.type='number';input.step='any';input.value=String(Number((value*factor).toPrecision(8)));
  if(options.min!==undefined)input.min=String(options.min);
  if(options.max!==undefined)input.max=String(options.max);
  input.onchange=()=>{if(input.value!==''&&input.validity.valid&&Number.isFinite(input.valueAsNumber))set(input.valueAsNumber/factor);};
  const percent=factor===100&&options.min===0&&options.max===100;
  if(percent||(options.slider&&options.min!==undefined&&options.max!==undefined)){
    const row=document.createElement('div'),caption=document.createElement('span'),pair=document.createElement('div');
    row.className='spark-field material-field';caption.textContent=title;pair.className='opacity-pair';
    const slider=document.createElement('input'),suffix=document.createElement('span');slider.type='range';
    slider.min=input.min;slider.max=input.max;slider.step=percent?'0.1':'any';slider.value=input.value;suffix.textContent=percent?'%':'';
    input.setAttribute('aria-label',options.accessible??title);slider.setAttribute('aria-label',(options.accessible??title)+' slider');
    slider.oninput=()=>{input.value=slider.value;};slider.onchange=()=>set(slider.valueAsNumber/factor);
    pair.append(slider,input,suffix);row.append(caption,pair);parent.append(row);return;
  }
  inspectorRow(parent,title,input,options.accessible);
}
export function check(parent:HTMLElement,title:string,value:unknown,set:(checked:boolean)=>void){
  if(typeof value!=='boolean')return;
  const input=document.createElement('input');input.type='checkbox';input.checked=value;
  input.onchange=()=>set(input.checked);inspectorRow(parent,title,input);
}
export function choice(parent:HTMLElement,title:string,value:string,items:ReadonlyArray<readonly [string,string]>,set:(value:string)=>void){
  const input=document.createElement('select');
  for(const [key,label] of items)input.add(new Option(label,key));
  if(!items.some(([key])=>key===value))input.add(new Option(value,value));
  input.value=value;input.onchange=()=>{if(input.value!==value)set(input.value);};
  inspectorRow(parent,title,input);return input;
}
export function enumeration(parent:HTMLElement,title:string,key:string,fields:SourceFields,values:ReadonlyArray<readonly [number,string,string]>,edit:SourceEdit){
  const raw=fields[key];
  if(typeof raw!=='number'&&typeof raw!=='string')return;
  const current=values.find(([ordinal,name])=>raw===ordinal||raw===name);
  choice(parent,title,current?.[1]??String(raw),values.map(([,name,label])=>[name,label]),value=>{
    const option=values.find(([,name])=>name===value);
    if(option)edit({[key]:typeof raw==='number'?option[0]:option[1]});
  });
}
export function packedColor(parent:HTMLElement,title:string,stored:unknown,set:(color:number|string)=>void,accessible=title){
  const color=typeof stored==='number'?stored:typeof stored==='string'&&/^0x[\da-f]{8}$/i.test(stored)?Number(stored):NaN;
  if(!Number.isSafeInteger(color)||color<0||color>0xffffffff)return;
  const input=document.createElement('input');input.type='color';input.value='#'+(color&0xffffff).toString(16).padStart(6,'0');
  input.onchange=()=>{const next=(color>>>24)*0x1000000+parseInt(input.value.slice(1),16);
    set(typeof stored==='string'?'0x'+next.toString(16).padStart(8,'0'):next);};
  inspectorRow(parent,title,input,accessible);
}
