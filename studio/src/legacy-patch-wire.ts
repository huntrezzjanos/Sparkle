import type {CompatibilityCore,Project,SceneNode} from './core';
import {editMember,removeNativeRecord} from './scene-edit';
import {mainSourceScene} from './source-scene';
import type {PatchWire} from './patch-graph-view';

const objects:Record<number,string>={1:'Bodies',2:'Body',3:'Face',4:'Faces',7:'Mouth',8:'2D transform',9:'Projection',10:'Sampler',11:'Scene object',12:'Transform'};
export function legacySignalName(type:number,subtype:number){
  if(type===9)return objects[subtype]??'Object signal '+subtype;
  return ['Number','Vector 2','Vector 3',subtype===1?'Color':'Vector 4','Boolean','Integer','String','Texture'][type];
}
export function sameLegacySignal(type:number,subtype:number,other:number,otherSubtype:number){
  // A face object, face collection and a transform all have type 9.
  return type===other&&((type!==4&&type!==9)||Number.isInteger(subtype)&&subtype===otherSubtype);
}
const read=(n:SceneNode)=>JSON.parse(n.properties_json);
function local(project:Project,group:SceneNode){
  if(group.model!=='connections_model'||!project.nodes.includes(group)||!group.parent||
    project.preview.compiled_document||!['arproj','arprojpkg'].includes(project.source_extension??'')||!mainSourceScene(project))
    throw Error('Select a group in an editable project.');
  const children=new Map<string,SceneNode[]>();
  for(const n of project.nodes){
    if(n.document!==group.document||!n.parent)continue;
    const rows=children.get(n.parent)??[];rows.push(n);children.set(n.parent,rows);
  }
  const one=(parent:string,model:string,key?:string)=>{
    const found=children.get(parent)?.filter(n=>n.model===model&&(key===undefined||n.identifier===key));
    if(found?.length!==1)throw Error('Missing or ambiguous patch connection endpoint.');
    return found[0];
  };
  const patches=one(group.parent,'patches_model');
  const boundary=project.nodes.find(n=>n.id===group.parent);
  const endpoint=(id:string,port:string,input:boolean)=>{
    const p=boundary?.identifier===id?boundary:one(patches.id,'patch_model',id);
    // Inside a group its published inputs supply values, and its outputs receive them.
    const owner=one(p.id,(p===boundary?!input:input)?'patch_input_ports_model':'patch_output_ports_model');
    const row=one(owner.id,'port_model',port);
    return read(one(row.id,'port_value_type_info_model'));
  };
  return {endpoint,edges:(children.get(group.id)??[]).filter(n=>n.model==='connection_model')};
}

export function validateLegacyWire(project:Project,group:SceneNode,wire:PatchWire){
  const {endpoint}=local(project,group);
  const a=endpoint(wire.fromPatch,wire.fromPort,false),b=endpoint(wire.toPatch,wire.toPort,true);
  if(!Number.isInteger(a.type)||!sameLegacySignal(a.type,a.rawSubtype,b.type,b.rawSubtype))
    throw Error('These ports have different signal types.');
}

/** Identify by native port IDs. Two patches may expose identical labels.
 * Removing a wire never changes a fallback value or reserializes its siblings. */
export function disconnectLegacyWire(core:CompatibilityCore,project:Project,group:SceneNode,toPatch:string,toPort:string){
  const {edges}=local(project,group);
  const matches=edges.filter(n=>read(n).toPort===toPort);
  const edge=matches[0];
  if(matches.length!==1||read(edge).toPatch!==toPatch||!edge.identifier)throw Error('Select one incoming connection in this group.');
  const saved=core.exportNative(project);
  const bytes=editMember(saved,project,edge.document,raw=>removeNativeRecord(raw,edge));
  const result=core.import(bytes,project.name+'.'+saved.extension);
  result.name=project.name;
  const count=(p:Project)=>p.nodes.filter(n=>n.model==='connection_model').length;
  if(count(result)!==count(project)-1||result.nodes.some(n=>n.identifier===edge.identifier))
    throw Error('The patch connection could not be removed.');
  return result;
}
