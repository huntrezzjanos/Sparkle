import type {CompatibilityCore,Project,ProjectEdit,SceneNode} from './core';
import {applyAssetPackage} from './native-asset-package';

type Field={type:number;value:unknown};
type Props=Record<string,any>;
const read=(node:SceneNode):Props=>JSON.parse(node.properties_json);
const only=<T>(all:T[])=>all.length===1?all[0]:undefined;
const number=(v:unknown)=>typeof v==='number'&&Number.isFinite(Math.fround(v));
const equal=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
export function validBlockValue(type:number,v:unknown){
 return type===4?typeof v==='boolean':type===0?number(v):
   (type===1||type===2||type===3)&&Array.isArray(v)&&v.length===type+1&&v.every(number);
}
export interface InputBinding {
 host:SceneNode;port:SceneNode;graph:SceneNode;patch:SceneNode;pin:SceneNode;
 info:Props;slider:boolean;locked:boolean;current:Field;
}
export interface InputEdit {binding:InputBinding;next:unknown;edits:ProjectEdit[]}

// In the original hierarchy the scene instance owns block_port_model values.
// The graph keeps the same value under the ID of the outside patch's socket.
// Use actual IDs here. Color slots on two instances can have identical names.
export function legacyInputs(project:Project,host:SceneNode):InputBinding[]{
 if(host.model!=='block_scene_object_model'||!host.identifier||project.preview.compiled_document)return [];
 const rows=project.nodes.filter(n=>n.document===host.document);
 const children=new Map<string,SceneNode[]>(),counts=new Map<string,number>();
 const patches=new Map<string,SceneNode[]>(),wired=new Set<string>();
 for(const n of rows){
  if(n.parent){const list=children.get(n.parent)??[];list.push(n);children.set(n.parent,list);}
  if(n.identifier)counts.set(n.identifier,(counts.get(n.identifier)??0)+1);
  if(n.model==='connection_model')wired.add(read(n).toPort);
  if(n.model!=='patch_model')continue;
  const p=read(n);
  if(p.prototype!=='builtin.blockInputOutside'||p.propertyIdentifier!=='blockInputOutside')continue;
  const list=patches.get(p.dataModelIdentifier)??[];list.push(n);patches.set(p.dataModelIdentifier,list);
 }
 const unique=(n:SceneNode)=>n.identifier&&counts.get(n.identifier)===1;
 const nested=(n:SceneNode,kind:string)=>(children.get(n.id)??[]).filter(c=>c.model===kind);
 const inputGroup=only(nested(host,'block_inputs_model'));
 if(!inputGroup||!unique(host))return [];
 const graphs=rows.filter(n=>n.model==='patch_graph_model');
 const result:InputBinding[]=[];
 for(const port of nested(inputGroup,'block_port_model')){
  if(!unique(port)||!port.name)continue;
  const patch=only(patches.get(port.identifier!)??[]);
  if(!patch||!unique(patch))continue;
  const graph=only(graphs.filter(g=>patch.pointer.startsWith(g.pointer+'/')));
  const sockets=only(nested(patch,'patch_input_ports_model'));
  if(!graph||!sockets)continue;
  const pin=only(nested(sockets,'port_model').filter(n=>read(n).portTag===100));
  const metadata=only(nested(port,'port_value_type_info_model'));
  if(!pin||!unique(pin)||!metadata)continue;
  const info=read(metadata),widget=only(nested(port,'port_widget_style_info_model'));
  const record=read(port),current=record.customValue??record.defaultValue;
  const values=read(graph).valuesMap;
  const copy=values?.[pin.identifier!]??read(pin).defaultValue;
  if(!current||info.type!==current.type||!validBlockValue(info.type,current.value))continue;
  const locked=wired.has(pin.identifier!)||!values||copy?.type!==current.type||!equal(copy?.value,current.value);
  result.push({host,port,graph,patch,pin,info,slider:!!widget&&read(widget).widgetStyle===2,locked,current});
 }
 return result;
}
function changes(binding:InputBinding,next:unknown):InputEdit{
 const {port,pin,graph,current,locked}=binding;
 if(locked||!validBlockValue(current.type,next))throw Error('This block input is connected or has an incompatible value.');
 const field={type:current.type,value:next};
 const edits=[
  {document:port.document,pointer:port.pointer,properties_json:JSON.stringify({customValue:field})},
  {document:graph.document,pointer:graph.pointer+'/valuesMap',properties_json:JSON.stringify({[pin.identifier!]:field})},
 ];
 return {binding,next,edits};
}
export function editLegacyInput(core:CompatibilityCore,project:Project,binding:InputBinding,next:unknown){
 if(!project.nodes.includes(binding.host)||!project.nodes.includes(binding.port))throw Error('Select the current block before editing.');
 return applyAssetPackage(core,project,changes(binding,next).edits,{},binding.host.identifier!);
}

// Produce both writes from the original definition. The recovery caller then
// verifies that replay recreates the complete saved package byte for byte.
export function replayBlockInputs(base:Project,current:Project):InputEdit[]{
 const hosts=base.nodes.filter(n=>n.model==='block_scene_object_model');
 if(!hosts.length)return [];
 const result:InputEdit[]=[];
 const updated=new Map(current.nodes.map(n=>[n.id,n]));
 for(const host of hosts){
  for(const binding of legacyInputs(base,host)){
   const row=updated.get(binding.port.id);
   if(!row||row.properties_json===binding.port.properties_json)continue;
   const a=read(binding.port).customValue,b=read(row).customValue;
   if(equal(a,b))continue;
   if(!b||b.type!==binding.current.type)throw Error('Block input type changed.');
   result.push(changes(binding,b.value));
  }
 }
 return result;
}
