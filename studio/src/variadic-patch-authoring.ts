import type {CompatibilityCore,Project,SceneNode} from './core';
import {isVariadicMathTemplate,modernPatchPorts,modernVariadicInputCount,type PatchWire} from './patch-graph-view';
import {currentPatchProgram} from './current-patch-program';
import {isBodyNode} from './body-ports';

type JsonObject=Record<string,unknown>;
const object=(value:unknown):JsonObject=>value&&typeof value==='object'&&!Array.isArray(value)?value as JsonObject:{};
const rows=(value:unknown):JsonObject[]=>Array.isArray(value)?value.map(object):[];
const text=(value:unknown)=>typeof value==='string'?value:'';
const normalized=(value:unknown)=>value==='double'?'float':value==='int'?'number':value==='vec4'?'color':String(value??'');

function editableGraph(project:Project,document:string,graph:string,first=false){
  const roots=project.nodes.filter(node=>node.document===document&&node.model==='document'&&node.pointer==='');
  const current=currentPatchProgram(project,document);
  if(!current||roots.length>1||(!roots.length&&!document.toLowerCase().endsWith('.patches')))throw new Error('The editable Spark patch document could not be resolved.');
  const vp=structuredClone(current);
  if(first){
    if(!Array.isArray(vp.graphs)||vp.graphs.length||
      [vp.patches,vp.connections].some(x=>x!==undefined&&(!Array.isArray(x)||x.length)))
      throw Error('The project already has patch data. Choose an existing graph.');
    vp.graphs.push({modelName:'patch_graph',identifier:graph});
  }
  const owner=[...rows(vp.graphs),...rows(vp.patches)].find(row=>row.identifier===graph&&
    (row.modelName==='patch_graph'||row.modelName==='patch_group_model'));
  if(!owner)throw new Error('The selected Patches V2 graph no longer exists.');
  const save=(core:CompatibilityCore)=>{
    const properties_json=JSON.stringify({visual_programming:vp});
    if(roots.length)return core.edit(project,roots[0].id,properties_json);
    const edit={document,pointer:'',properties_json};
    return core.import(new TextEncoder().encode(JSON.stringify({...project,edits:[...project.edits,edit]})));
  };
  return {save,vp,owner};
}

// Some split Studio projects contain an empty graphs list. Keep the file
// pristine until an actual insert succeeds. Both writes are one undo action.
export function insertPatch(core:CompatibilityCore,project:Project,document:string,graph:string,template:string,position:[number,number]){
  if(!graph){
    graph='patch_graph:1-'+crypto.randomUUID();
    project=editableGraph(project,document,graph,true).save(core);
  }
  return core.authorAsset(project,{action:'insert_builtin',template,document,graph,position});
}

function findPatch(vp:JsonObject,owner:JsonObject,identifier:string):JsonObject{
  const members=Array.isArray(owner.subpatches)?owner.subpatches:[];
  if(!members.includes(identifier))throw new Error('Patch is outside the selected Patches V2 graph.');
  const patch=rows(vp.patches).find(row=>row.identifier===identifier);
  if(!patch)throw new Error('Patch no longer exists.');
  return patch;
}

export function addVariadicMathInput(core:CompatibilityCore,project:Project,document:string,graph:string,patchId:string):Project{
  const {save,vp,owner}=editableGraph(project,document,graph),patch=findPatch(vp,owner,patchId);
  if(!isVariadicMathTemplate(patch.templateId))throw new Error('Select a Spark variadic math patch.');
  const count=modernVariadicInputCount(patch,vp);
  if(count>=64)throw new Error('Sparkle limits a single variadic patch to 64 inputs.');
  patch.variadicInfo={...object(patch.variadicInfo),input:count+1};
  return save(core);
}

function patchNode(project:Project,document:string,identifier:string):SceneNode{
  const matches=project.nodes.filter(node=>node.document===document&&node.category==='patch'&&node.identifier===identifier);
  if(matches.length!==1)throw new Error('Patch endpoint does not resolve to exactly one editable node.');
  return matches[0];
}

function compatible(output:{types:string[];enabled:boolean},input:{types:string[];enabled:boolean}):boolean{
  if([...output.types,...input.types].some(t=>t==='bodies'||t==='body'))
    return output.enabled&&input.enabled&&output.types.length===1&&input.types.length===1&&output.types[0]===input.types[0];
  return output.enabled&&input.enabled&&output.types.some(a=>a==='auto'||a==='any'||input.types.some(b=>b==='auto'||b==='any'||normalized(a)===normalized(b)));
}

export function connectVariadicMathInput(core:CompatibilityCore,project:Project,document:string,graph:string,wire:PatchWire):Project|undefined{
  const bodyWire=project.nodes.some(n=>n.document===document&&(n.identifier===wire.fromPatch||n.identifier===wire.toPatch)&&isBodyNode(n));
  if(!bodyWire&&(!/^\d+$/.test(wire.toPort)||Number(wire.toPort)<3))return;
  const sourceNode=patchNode(project,document,wire.fromPatch),targetNode=patchNode(project,document,wire.toPatch);
  const variadic=/^\d+$/.test(wire.toPort)&&Number(wire.toPort)>=3&&isVariadicMathTemplate(JSON.parse(targetNode.properties_json).templateId);
  if(!variadic&&!isBodyNode(sourceNode)&&!isBodyNode(targetNode))return;
  const {save,vp,owner}=editableGraph(project,document,graph),target=findPatch(vp,owner,wire.toPatch);
  if(variadic&&Number(wire.toPort)>modernVariadicInputCount(target,vp))throw new Error('Add this variadic input on the patch before connecting it.');
  const source=findPatch(vp,owner,wire.fromPatch);
  if(!source.identifier)throw new Error('The source patch has no saved identifier.');
  const output=modernPatchPorts(project,sourceNode).find(port=>!port.input&&port.id===wire.fromPort);
  const input=modernPatchPorts(project,targetNode).find(port=>port.input&&port.id===wire.toPort);
  if(!output?.enabled||!input?.enabled||!compatible(output,input))throw new Error('Sparkle cannot verify compatible Spark port types for this connection.');
  const connections=rows(vp.connections);
  const matches=connections.map((edge,index)=>({edge,index})).filter(({edge})=>edge.toPatch===wire.toPatch&&String(edge.toPort)===wire.toPort);
  if(matches.length>1)throw new Error('This input has multiple saved wires; repair it in Spark before editing.');
  if(matches.length===1){
    const current=matches[0].edge;
    if(current.fromPatch===wire.fromPatch&&String(current.fromPort)===wire.fromPort)return project;
    connections[matches[0].index]={...current,fromPatch:wire.fromPatch,fromPort:wire.fromPort};
  }else{
    const used=new Set([...project.nodes.map(node=>node.identifier).filter((id):id is string=>typeof id==='string'),...connections.map(edge=>text(edge.identifier))]);
    const namespace=globalThis.crypto?.randomUUID?.()??`${Date.now()}-${Math.random().toString(16).slice(2)}`;
    let sequence=1,identifier=`patch_connection_model:${sequence}-${namespace}`;
    while(used.has(identifier)){sequence++;identifier=`patch_connection_model:${sequence}-${namespace}`;}
    connections.push({modelName:'patch_connection_model',identifier,fromPatch:wire.fromPatch,fromPort:wire.fromPort,toPatch:wire.toPatch,toPort:wire.toPort});
  }
  vp.connections=connections;
  return save(core);
}

export function setVariadicMathValue(core:CompatibilityCore,project:Project,document:string,graph:string,patchId:string,port:string,value:{t:string;v:unknown}):Project|undefined{
  if(port!=='2'&&(!/^\d+$/.test(port)||Number(port)<3))return;
  const template=JSON.parse(patchNode(project,document,patchId).properties_json).templateId;
  const index=template==='builtin.bodySelect'&&port==='2';
  if(index&&(value.t!=='int'||typeof value.v!=='number'||!Number.isSafeInteger(value.v)||value.v<0))
    throw Error('Choose a nonnegative integer for Body Select.');
  if(!index&&(!/^\d+$/.test(port)||Number(port)<3||!isVariadicMathTemplate(template)))return;
  const {save,vp,owner}=editableGraph(project,document,graph),patch=findPatch(vp,owner,patchId);
  if(!index&&Number(port)>modernVariadicInputCount(patch,vp))throw new Error('Add this variadic input on the patch before editing its value.');
  const node=patchNode(project,document,patchId),contract=modernPatchPorts(project,node).find(item=>item.input&&item.id===port);
  if(!contract?.enabled||!contract.types.some(type=>type==='auto'||type==='any'||normalized(type)===normalized(value.t)))throw new Error('This value does not match the saved Spark input type.');
  const values=rows(patch.values),matches=values.map((item,index)=>({item,index})).filter(({item})=>String(item.port)===port);
  if(matches.length>1)throw new Error('This patch has duplicate saved values for the same input.');
  if(matches.length===1)values[matches[0].index]={...matches[0].item,value};
  else values.push({port,value});
  patch.values=values;
  return save(core);
}
