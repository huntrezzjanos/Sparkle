import type {Project,SceneNode} from './core';

type Fields=Record<string,unknown>;
const sceneLights=new Set(['ambient_light_source_model','directional_light_source_model','point_light_source_model','spot_light_source_model']);

/** Editable Spark document fields. Playback-only archives use a different light schema. */
export function renderSceneLight(host:HTMLElement, project:Project, node:SceneNode, data:Fields, edit:(fields:Fields)=>void){
  host.replaceChildren();
  if(!sceneLights.has(node.model)||project.compiled_scenes?.[node.document])return;

  const field=(name:string,input:HTMLElement)=>{
    const label=document.createElement('label');
    label.className='spark-field';
    label.append(name,input);
    input.setAttribute('aria-label',name);
    host.append(label);
  };

  const stored=data.color;
  const argb=typeof stored==='number'?stored:typeof stored==='string'&&/^0x[\da-f]{8}$/i.test(stored)?Number(stored):NaN;
  if(Number.isSafeInteger(argb)&&argb>=0&&argb<=0xffffffff){
    const color=document.createElement('input');
    color.type='color';color.value='#'+(argb&0xffffff).toString(16).padStart(6,'0');
    color.onchange=()=>{
      const next=(argb>>>24)*0x1000000+Number.parseInt(color.value.slice(1),16);
      if(next!==argb)edit({color:typeof stored==='string'?'0x'+next.toString(16).padStart(8,'0'):next});
    };
    field('Color',color);
  }

  if(typeof data.intensity==='number'&&Number.isFinite(data.intensity)){
    const percent=data.intensity*100;
    const label=document.createElement('div');label.className='spark-field light-intensity';
    const title=document.createElement('span');title.textContent='Intensity';
    const inputs=document.createElement('div');inputs.className='light-inputs';
    const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max=String(Math.max(100,percent));slider.step='0.1';
    slider.setAttribute('aria-label','Intensity slider');
    const number=document.createElement('input');number.type='number';number.min='0';number.step='any';
    number.setAttribute('aria-label','Intensity percent');
    const suffix=document.createElement('span');suffix.textContent='%';
    // Decoded source values may have float32 tails (0.2 -> 20.000000298%).
    number.value=String(Number(percent.toFixed(5)));slider.value=number.value;
    const apply=(input:HTMLInputElement)=>{
      if(!input.value||!input.validity.valid||!Number.isFinite(input.valueAsNumber))return;
      const value=input.valueAsNumber/100;
      if(value!==data.intensity)edit({intensity:value});
    };
    slider.oninput=()=>{number.value=slider.value;};
    slider.onchange=()=>apply(slider);
    number.onchange=()=>apply(number);
    inputs.append(slider,number,suffix);label.append(title,inputs);host.append(label);
  }

  if(node.model==='point_light_source_model'&&typeof data.attenuationDistance==='number'){
    // Spark stores additional attenuation coefficients. Their edit-time relation
    // to distance is unresolved, so keep the range visible without writing stale falloff.
    const range=document.createElement('input');range.type='number';range.readOnly=true;range.value=String(data.attenuationDistance);
    range.title='Saved point-light range';field('Range',range);
  }
}
