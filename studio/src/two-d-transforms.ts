import type {SceneNode} from './core';
import {inspectorSection,type SourceEdit,type SourceFields} from './source-inspector-fields';
import {fieldNumber} from './transform-inspector';
import './two-d-transforms.css';

const modes=new WeakMap<HTMLElement,{node:string;scale:boolean;rotation:boolean}>();
type Local=Record<string,number>;
export function renderLayoutTransforms(host:HTMLElement,node:SceneNode,data:SourceFields,edit:SourceEdit,legacy=false){
  const transform=legacy?{sx:Number(data.scaleX),sy:Number(data.scaleY),rz:Number(data.rotation)}:data.transform as Local|undefined;if(!transform)return;
  const parent=inspectorSection(host,'Transformations');
  let state=modes.get(host);
  if(!state||state.node!==node.id){state={node:node.id,scale:false,rotation:false};modes.set(host,state);}
  const selected=state;
  function row(kind:'scale'|'rotation'){
    const scaling=kind==='scale',title=scaling?'Scale':'Rotation';
    const row=document.createElement('div'),label=document.createElement('span'),fields=document.createElement('div');
    row.className='two-d-transform-row';label.textContent=title;fields.className='two-d-transform-fields';
    const top=document.createElement('div'),axes=document.createElement('div'),menu=document.createElement('select');
    top.className='two-d-transform-choice';axes.className='scene-axis-values';
    menu.setAttribute('aria-label',title+' mode');menu.add(new Option(scaling?'Uniform':'Z Axis','single'));menu.add(new Option('Per Axis','axes'));
    const value=(key:string)=>Number(transform![key]??(scaling?1:0));
    const write=(v:Local)=>{
      if(!legacy){edit({transform:{...transform,...v}});return;}
      const keys:Record<string,string>={sx:'scaleX',sy:'scaleY',rz:'rotation'};
      edit(Object.fromEntries(Object.entries(v).map(([k,n])=>[keys[k],n])));
    };
    function entry(key:string,caption:string,uniform=false){
      const slot=document.createElement('label'),input=document.createElement('input');input.type='text';input.setAttribute('role','spinbutton');
      input.setAttribute('aria-label',caption);input.inputMode='decimal';
      const raw=value(key),display=scaling?raw:raw*180/Math.PI;
      input.value=uniform&&value('sx')!==value('sy')?'':String(Number(display.toFixed(5)));
      const initial=input.value;
      input.onchange=()=>{if(input.value===initial)return;const parsed=fieldNumber(input.value);if(parsed===undefined){input.value=initial;return;}
        write(uniform?{sx:parsed,sy:parsed}:{[key]:scaling?parsed:parsed*Math.PI/180});};
      input.onkeydown=e=>{if(e.key==='Enter'){input.blur();e.preventDefault();}else if(e.key==='Escape'){input.value=initial;input.blur();e.preventDefault();}};
      slot.append(input);if(!uniform){const suffix=document.createElement('span');suffix.textContent=key.at(-1)!.toUpperCase();slot.append(suffix);}return slot;
    }
    const primary=entry(scaling?'sx':'rz',scaling?'Uniform scale':'Rotation Z',scaling);
    for(const axis of scaling?['x','y']:['x','y','z'])axes.append(entry((scaling?'s':'r')+axis,title+' '+axis.toUpperCase()));
    menu.value=selected[kind]?'axes':'single';const draw=()=>{selected[kind]=menu.value==='axes';primary.hidden=selected[kind];axes.hidden=!selected[kind];};
    menu.onchange=draw;draw();top.append(primary,menu);
    if(legacy&&!scaling){menu.remove();primary.hidden=false;fields.append(top);}
    else fields.append(top,axes);
    row.append(label,fields);parent.append(row);
  }
  row('scale');row('rotation');
}
