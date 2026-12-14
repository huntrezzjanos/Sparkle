import type {CompatibilityCore,Project,SceneNode} from './core';
import {mainSourceScene} from './source-scene';
import {patchProgramOwner} from './patch-program-owner';
import {editableGraph} from './variadic-patch-authoring';
import {transformKeys,transformLabels,transformPort,type TransformKey} from './transform-ports';

type Row=Record<string,unknown>;
type Option={node?:SceneNode;wired:boolean;graph:string;document:string};
const rows=(a:unknown):Row[]=>Array.isArray(a)?a.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)):[];
const eligible=new Set(['plane','sceneObject','block_scene_model','3_d_object_instance_model']);
const axes=(field:TransformKey)=>['x','y','z'].map(k=>(field==='rotation'?'r':field==='scale'?'s':'')+k);
const factor=(field:TransformKey)=>field==='rotation'?180/Math.PI:1;
const vec=(field:TransformKey,t:Row)=>axes(field).map(k=>Number(t[k]??(field==='scale'?1:0))*factor(field));
function equal(a:number,b:number){return Math.fround(a)===Math.fround(b);}

// Early group patches address a property by object ID and their input by
// port ID. The nested group.input forwarding wire isn't an external driver.
const legacyCache=new WeakMap<Project,Map<string,Map<TransformKey,Option>>>();
function legacyWires(project:Project){
  const cached=legacyCache.get(project);
  if(cached)return cached;
  const result=new Map<string,Map<TransformKey,Option>>();
  const byId=new Map(project.nodes.map(n=>[n.id,n]));
  const wirePorts=new Set<string>(),inputByPatch=new Map<string,string>();
  for(const n of project.nodes){
    if(n.model==='connection_model'){
      const link=JSON.parse(n.properties_json);
      if(link.toPatch&&link.toPort)wirePorts.add(JSON.stringify([n.document,link.toPatch,link.toPort]));
    }else if(n.model==='port_model'&&n.parent&&n.identifier){
      const ports=byId.get(n.parent);
      if(ports?.model==='patch_input_ports_model'&&ports.parent&&String(JSON.parse(n.properties_json).portTag)==='101')
        inputByPatch.set(ports.parent,n.identifier);
    }
  }
  for(const n of project.nodes){
    if(n.model!=='patch_model'||!n.identifier||!n.parent)continue;
    const p=JSON.parse(n.properties_json),field=p.propertyIdentifier as TransformKey;
    if(!p.dataModelIdentifier||!transformKeys.includes(field)||p.prototype!=='builtin.group.'+field)continue;
    const port=inputByPatch.get(n.id);
    if(!port||!wirePorts.has(JSON.stringify([n.document,n.identifier,port])))continue;
    const group=byId.get(n.parent),owner=group?.parent&&byId.get(group.parent);
    if(!owner||group?.model!=='patches_model'||owner.model!=='patch_model')continue;
    const address=JSON.stringify([n.document,p.dataModelIdentifier]);
    let options=result.get(address);
    if(!options)result.set(address,options=new Map());
    options.set(field,{document:n.document,node:n,graph:owner.id,wired:true});
  }
  legacyCache.set(project,result);
  return result;
}

export function transformOptions(project:Project,node:SceneNode){
  const options=new Map<TransformKey,Option>();
  if(!node.identifier||project.preview.compiled_document)return options;
  const legacy=legacyWires(project).get(JSON.stringify([node.document,node.identifier]));
  if(legacy)return legacy;
  if(!eligible.has(node.model))return options;
  const root=mainSourceScene(project);
  if(!root||root.scene.document!==node.document||!JSON.parse(node.properties_json).transform)return options;
  const scope=patchProgramOwner(project,root.owner);
  if(!scope||!Array.isArray(scope.program.graphs)||scope.program.graphs.length>1)return options;
  if(project.nodes.filter(n=>scope.objectDocuments.has(n.document)&&n.identifier===node.identifier).length!==1)return options;
  const {document,program}=scope;
  const owner=rows(program.graphs)[0];
  const graph=String(owner?.identifier??'');
  if(scope.program.graphs.length&&(!graph||owner?.modelName!=='patch_graph'))return options;
  const members=new Set(Array.isArray(owner?.subpatches)?owner.subpatches:[]);
  const patches=rows(program.patches),connections=rows(program.connections);
  if(!graph&&(patches.length||connections.length))return options;
  for(const field of transformKeys){
    const sinks=patches.filter(p=>p.modelName==='consumer_patch_model'&&p.object===node.identifier&&
      (p.objectProperty===field||p.objectProperty===transformKeys.indexOf(field)+1));
    if(!sinks.length){
      if([171,181].includes(root.version))options.set(field,{document,graph,wired:false});
      continue;
    }
    const sink=sinks[0];
    if(sinks.length!==1||!members.has(sink.identifier)||transformPort(sink)!==field)continue;
    const found=project.nodes.filter(n=>n.document===document&&n.identifier===sink.identifier);
    if(found.length!==1)continue;
    options.set(field,{document,graph,node:found[0],wired:connections.some(w=>w.toPatch===sink.identifier)});
  }
  return options;
}

export function openTransformPatch(core:CompatibilityCore,project:Project,node:SceneNode,field:TransformKey){
  const option=transformOptions(project,node).get(field);
  if(!option)throw Error('Cannot find one editable scene and graph for this property.');
  if(option.node?.model==='patch_model')return {project,select:option.node.id,key:option.graph};
  const {document}=option,graph=option.graph||'patch_graph:1-'+crypto.randomUUID();
  const key=document+'#/visual_programming@'+graph;
  if(option.node)return {project,select:option.node.id,key};
  const {vp,owner,save}=editableGraph(project,document,graph,!option.graph);
  const members=owner.subpatches??[];
  if(!Array.isArray(members))throw Error('Cannot read the saved graph membership.');
  const patches=rows(vp.patches);
  if(vp.patches!==undefined&&(!Array.isArray(vp.patches)||patches.length!==vp.patches.length))throw Error('Malformed patch collection.');
  const index=transformKeys.indexOf(field),identifier='consumer_patch_model:1-'+crypto.randomUUID();
  const values=vec(field,JSON.parse(node.properties_json).transform);
  if(values.some(v=>!Number.isFinite(Math.fround(v))))throw Error('Invalid object transform.');
  let right=-280,top=Infinity;
  const ids=new Set(members);
  for(const p of patches)if(ids.has(p.identifier)&&Array.isArray(p.position)&&p.position.length===2&&p.position.every(Number.isFinite)){
    right=Math.max(right,p.position[0]);top=Math.min(top,p.position[1]);
  }
  // Use the representation seen on this project's other transform consumers.
  const named=patches.some(p=>transformPort(p)&&p.variantInfo==='local_transform')||
    (!patches.some(p=>transformPort(p))&&typeof JSON.parse(node.properties_json).cameraVisibility==='string');
  const patch={identifier,modelName:'consumer_patch_model',object:node.identifier,name:transformLabels[index],
    objectProperty:named?field:index+1,variantInfo:named?'local_transform':10,
    values:[{port:'101',value:{t:'vec3',v:values}}],position:[right+280,Number.isFinite(top)?top:0]};
  vp.patches=[...patches,patch];owner.subpatches=[...members,identifier];
  const next=save(core),added=next.nodes.find(n=>n.document===document&&n.identifier===identifier);
  if(!added)throw Error('The created patch could not be read back.');
  return {project:next,select:added.id,key};
}

// Update the scene and the default of an unconnected property together.
// A connected signal owns its property. Never replace a saved wire with a literal.
export function editLocalTransform(core:CompatibilityCore,project:Project,id:string,change:Row){
  const node=project.nodes.find(n=>n.id===id);
  if(!node||!change.transform)return core.edit(project,id,JSON.stringify(change));
  const options=transformOptions(project,node);
  const old=JSON.parse(node.properties_json).transform;
  let next=project;
  for(const [field,option] of options){
    if(!option.node)continue;
    const value=vec(field,change.transform as Row),previous=vec(field,old);
    if(value.every((x,i)=>equal(x,previous[i])))continue;
    if(option.wired)throw Error('Disconnect the '+field+' patch before editing its value.');
    if(!value.every(n=>Number.isFinite(Math.fround(n))))throw Error('Invalid transform value.');
    const {vp,save}=editableGraph(next,option.document,option.graph);
    const record=rows(vp.patches).find(p=>p.identifier===option.node!.identifier);
    if(!record)throw Error('Could not resolve this transform patch.');
    const values=rows(record.values);
    if(values.length>1||values.some(p=>String(p.port)!=='101'||(p.value as Row)?.t!=='vec3')||
      (record.values!==undefined&&(!Array.isArray(record.values)||record.values.length!==values.length)))
      throw Error('Unexpected saved transform patch inputs.');
    record.values=[{...values[0],port:'101',value:{...(values[0]?.value as Row),t:'vec3',v:value}}];
    next=save(core);
  }
  return core.edit(next,id,JSON.stringify(change));
}

export function editTransformPort(core:CompatibilityCore,project:Project,patch:SceneNode,value:unknown){
  const p=JSON.parse(patch.properties_json),field=transformPort(p);
  if(!field)return;
  if(!Array.isArray(value)||value.length!==3||!value.every(n=>typeof n==='number'&&Number.isFinite(Math.fround(n))))throw Error('Expected three finite numbers.');
  const doc=mainSourceScene(project)?.scene.document;
  const target=project.nodes.find(n=>n.document===doc&&n.identifier===p.object);
  if(!target||transformOptions(project,target).get(field)?.node?.id!==patch.id)return;
  const t=JSON.parse(target.properties_json).transform;
  axes(field).forEach((key,i)=>{t[key]=value[i]/factor(field);});
  return editLocalTransform(core,project,target.id,{transform:t});
}
