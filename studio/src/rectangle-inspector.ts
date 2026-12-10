type Fields=Record<string,unknown>;
interface Dimension {unit:{unitBase:number;multiplier:number};value:number}

function dimension(input:unknown):input is Dimension{
  const dim=input as Dimension|undefined;
  return !!dim&&typeof dim.value==='number'&&Number.isFinite(dim.value)&&dim.unit?.multiplier===1&&[10,20].includes(dim.unit.unitBase);
}

export function renderRectangleDimensions(host:HTMLElement,rect:Fields,canvas:Fields,edit:(change:Fields)=>void,showPosition=true){
  const row=(label:string,el:HTMLElement)=>{
    const field=document.createElement('label');field.className='spark-field';
    field.append(label,el);el.setAttribute('aria-label',label);host.append(field);
  };
  for(const [title,axis,flex] of [['Width','width','usesFlexibleWidth'],['Height','height','usesFlexibleHeight']]){
    const dim=rect[axis],extent=canvas[axis];
    if(!dimension(dim)||typeof extent!=='number'||!Number.isFinite(extent)||extent<=0)continue;
    const relative=dim.unit.unitBase===20||rect[flex]===true;
    const value=dim.unit.unitBase===10&&rect[flex]===true?100:dim.value;
    const set=(next:number,percent:boolean)=>edit({[axis]:{...dim,value:next,unit:{...dim.unit,unitBase:percent?20:10}},[flex]:percent});
    const number=document.createElement('input');number.type='number';number.min='0';number.step='any';number.value=String(value);
    number.onchange=()=>{if(number.value!==''&&number.validity.valid)set(number.valueAsNumber,relative);};row(title,number);
    const mode=document.createElement('select');mode.add(new Option('Fixed','fixed'));mode.add(new Option('Relative','relative'));
    mode.value=relative?'relative':'fixed';
    mode.onchange=()=>{
      const percent=mode.value==='relative';
      set(Number((percent?100*value/extent:extent*value/100).toPrecision(12)),percent);
    };
    row(title+' units',mode);
    const fill=document.createElement('button');fill.type='button';fill.textContent='Fill '+axis;
    fill.setAttribute('aria-label','Fill '+title);fill.onclick=()=>set(100,true);host.append(fill);
  }
  if(!showPosition)return;
  for(const [label,key] of [['2D position X','positionX'],['2D position Y','positionY']]){
    const dim=rect[key];if(!dimension(dim))continue;
    const input=document.createElement('input');input.type='number';input.step='any';input.value=String(dim.value);
    input.onchange=()=>{if(input.value!==''&&input.validity.valid)edit({[key]:{...dim,value:input.valueAsNumber}});};
    row(label,input);
  }
}
