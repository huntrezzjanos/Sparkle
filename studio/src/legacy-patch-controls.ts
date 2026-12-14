import type {CompatibilityCore,Project,SceneNode} from './core';
import {indexLegacyPorts} from './legacy-ports';
import {validBlockValue} from './legacy-block-inputs';

const data=(node:SceneNode)=>JSON.parse(node.properties_json);
function valid(type:number,value:unknown){
  return validBlockValue(type,value)||(type===5&&Number.isSafeInteger(value))||(type===6&&typeof value==='string');
}

export function legacyPatchControls(project:Project,node:SceneNode){
  if(node.model!=='patch_model'||project.preview.compiled_document)return [];
  const prototype=data(node).prototype;
  // Block overrides also have a scene-side record. Their dedicated editor
  // updates both copies. Parameters and enums have distinct authoring contracts.
  if(typeof prototype!=='string'||!prototype.startsWith('builtin.')||/^builtin\.(block(Input|Output)|group\.(input|output)$)/.test(prototype))return [];
  const graphs=project.nodes.filter(n=>n.model==='patch_graph_model'&&n.document===node.document&&node.pointer.startsWith(n.pointer+'/'));
  if(graphs.length!==1)return [];
  const graph=graphs[0],index=indexLegacyPorts(project,graph);
  const children=new Map<string,SceneNode[]>();
  for(const n of project.nodes)if(n.document===graph.document&&n.parent){
    const list=children.get(n.parent)??[];list.push(n);children.set(n.parent,list);
  }
  const inputGroup=(children.get(node.id)??[]).filter(n=>n.model==='patch_input_ports_model');
  if(inputGroup.length!==1)return [];
  return (children.get(inputGroup[0].id)??[]).flatMap(port=>{
    if(port.model!=='port_model'||!port.identifier)return [];
    const pin=index.pins.get(port.identifier);
    if(!pin?.input||pin.owner!==node||!pin.value||!valid(pin.value.type,pin.value.value))return [];
    const props=children.get(port.id)??[];
    const info=props.filter(n=>n.model==='port_value_type_info_model'),meta=props.filter(n=>n.model==='port_metadata_model');
    if(info.length!==1||meta.length!==1)return [];
    const schema=data(info[0]),style=data(meta[0]);
    if(schema.type!==pin.value.type||schema.rawSubtype!==0||style.hidden||style.hiddenValue||style.isParameter||style.enumOptions?.length)return [];
    // A connected input stays read-only even if its producer cannot yet run.
    const connected=index.wires.has(pin.id);
    return [{graph,id:pin.id,label:String(style.portName||port.name||pin.tag),about:String(style.about??''),field:pin.value,connected}];
  });
}

export function setLegacyPatchControl(core:CompatibilityCore,project:Project,node:SceneNode,id:string,value:unknown){
  const control=legacyPatchControls(project,node).find(p=>p.id===id);
  if(!control||control.connected||!valid(control.field.type,value))throw Error('This patch input cannot accept that value.');
  const old=data(control.graph).valuesMap??{};
  return core.edit(project,control.graph.id,JSON.stringify({valuesMap:{...old,[id]:{...control.field,value}}}));
}

export function renderLegacyPatchControls(host:HTMLElement,core:CompatibilityCore,project:Project,node:SceneNode,
    commit:(next:Project)=>void,onError:(error:unknown)=>void){
  let controls:ReturnType<typeof legacyPatchControls>;
  try{controls=legacyPatchControls(project,node);}catch{return;}
  for(const control of controls){
    const {type,value}=control.field;
    const group=document.createElement('div');group.className='transform-group';
    const label=document.createElement('span');label.className='field-label';
    label.textContent=control.label+(control.connected?' · Connected':'');
    group.title=control.about;group.append(label);
    const parts=Array.isArray(value)?value:[value];
    const row=document.createElement('div');
    if(Array.isArray(value))row.className='vector';
    const inputs=parts.map((part,i)=>{
      const input=document.createElement('input');
      input.type=type===4?'checkbox':type===6?'text':'number';
      input.step=type===5?'1':'any';input.disabled=control.connected;
      if(type===4)input.checked=part===true;else input.value=String(part);
      input.setAttribute('aria-label',control.label+(parts.length>1?' '+'XYZW'[i]:''));
      row.append(input);return input;
    });
    for(const input of inputs)input.onchange=()=>{
      if(inputs.some(e=>e.type==='number'&&(!e.value||!e.validity.valid)))return;
      const values=inputs.map(e=>e.type==='number'?e.valueAsNumber:e.type==='checkbox'?e.checked:e.value);
      try{commit(setLegacyPatchControl(core,project,node,control.id,Array.isArray(value)?values:values[0]));}catch(error){onError(error);}
    };
    group.append(row);host.append(group);
  }
}
