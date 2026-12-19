import type {CompatibilityCore,Project,SceneNode} from './core';
import {isVariadicMathTemplate,modernPatchPorts,modernPatchValues,modernVariadicInputCount,type PatchWire} from './patch-graph-view';
import {currentPatchProgram} from './current-patch-program';
import {isBodyNode} from './body-ports';
import {faceOp} from './face-ports';
import {vectorPortRows} from './transform-ports';

type JsonObject=Record<string,unknown>;
const object=(value:unknown):JsonObject=>value&&typeof value==='object'&&!Array.isArray(value)?value as JsonObject:{};
const rows=(value:unknown):JsonObject[]=>Array.isArray(value)?value.map(object):[];
const text=(value:unknown)=>typeof value==='string'?value:'';
const normalized=(value:unknown)=>value==='double'?'float':value==='int'?'number':value==='vec4'?'color':String(value??'');

export function editableGraph(project:Project,document:string,graph:string,first=false){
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
function ensureGraph(core:CompatibilityCore,project:Project,document:string,graph:string){
  if(!graph){
    graph='patch_graph:1-'+crypto.randomUUID();
    project=editableGraph(project,document,graph,true).save(core);
  }
  return {project,graph};
}

export function insertPatch(core:CompatibilityCore,project:Project,document:string,graph:string,template:string,position:[number,number]){
  ({project,graph}=ensureGraph(core,project,document,graph));
  const added=core.authorAsset(project,{action:'insert_builtin',template,document,graph,position});
  const pack=template==='builtin.group.pack';
  if(!pack&&template!=='builtin.group.shaderVectorUnpack')return added;
  const {save,vp,owner}=editableGraph(added.project,document,graph);
  const id=added.project.nodes.find(n=>n.id===added.select)?.identifier;
  if(!id)return added;
  const record=findPatch(vp,owner,id);
  if(record.variantInfo===undefined)record.variantInfo=pack?14:13;
  if(pack&&record.variantInfo===14&&!rows(record.values).length)
    record.values=['1','2','3'].map(port=>({port,value:{t:'double',v:0}}));
  return {...added,project:save(core)};
}

// v181 Face Decoration, Head Decoration, Makeup, Eye Color and Neck
// Decoration all route Face Finder -> Face Select -> scene producer.
// Build that chain as a single undoable edit. Never rewire a saved producer.
export function createProducerPatch(core:CompatibilityCore,project:Project,node:SceneNode,document:string,graph:string,position:[number,number]){
  ({project,graph}=ensureGraph(core,project,document,graph));
  const {vp,owner}=editableGraph(project,document,graph);
  const members=new Set(Array.isArray(owner.subpatches)?owner.subpatches:[]);
  const patches=rows(vp.patches).filter(p=>members.has(p.identifier));
  const face=node.model==='facetracker';
  const same=patches.filter(p=>p.modelName==='producer_patch_model'&&p.object===node.identifier);
  if(face&&same.length){
    if(same.length!==1)throw Error('Multiple producers refer to this tracker. Select the one to edit.');
    return {project,select:patchNode(project,document,String(same[0].identifier)).id};
  }
  let [x,y]=position;
  if(face){
    // Leave room below the current row when the requested area is occupied.
    const occupied=patches.map(p=>p.position).filter((p):p is number[]=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite));
    for(const [left,top] of occupied.sort((a,b)=>a[1]-b[1])){
      if(left>x-245&&left<x+566&&top>y-140&&top<y+140)y=top+152;
    }
  }
  const added=core.authorAsset(project,{action:'create_producer',object:node.id,document,graph,position:face?[x+344,y]:position});
  if(!face)return added;
  const producer=added.project.nodes.find(n=>n.id===added.select)?.identifier;
  if(!producer)throw Error('Cannot read back the tracker producer.');
  const finder=insertPatch(core,added.project,document,graph,'builtin.faceTracker',[x,y]);
  const picker=insertPatch(core,finder.project,document,graph,'builtin.facePicker',[x+154,y]);
  const from=finder.project.nodes.find(n=>n.id===finder.select)?.identifier;
  const via=picker.project.nodes.find(n=>n.id===picker.select)?.identifier;
  if(!from||!via)throw Error('Cannot read back the face patches.');
  project=picker.project;
  const slot=JSON.parse(node.properties_json).faceId??0;
  if(slot!==0)project=setVariadicMathValue(core,project,document,graph,via,'1',{t:'int',v:slot})!;
  project=connectVariadicMathInput(core,project,document,graph,{fromPatch:from,fromPort:'101',toPatch:via,toPort:'2'})!;
  project=connectVariadicMathInput(core,project,document,graph,{fromPatch:via,fromPort:'100',toPatch:producer,toPort:'100'})!;
  return {project,select:patchNode(project,document,producer).id};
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
  if([...output.types,...input.types].some(t=>['bodies','body','faces','face'].includes(t)))
    return output.enabled&&input.enabled&&output.types.length===1&&input.types.length===1&&output.types[0]===input.types[0];
  return output.enabled&&input.enabled&&output.types.some(a=>a==='auto'||a==='any'||input.types.some(b=>b==='auto'||b==='any'||normalized(a)===normalized(b)));
}

// V2 groups store value overrides on the patch and keep both the shared
// default and disconnected constants. Replacing the port definition itself
// would change other uses of this group.
export function setPatchGroupValue(core:CompatibilityCore,project:Project,document:string,graph:string,id:string,port:string,value:{t:string;v:unknown}):Project{
  const {save,vp,owner}=checkedGraph(project,document,graph);
  const node=patchNode(project,document,id),patch=findPatch(vp,owner,id);
  if(patch.modelName!=='patch_group_model'&&patch.modelName!=='block_input_patch_model'&&patch.modelName!=='shader_code_patch_model')
    throw Error('Select a patch group, shader or block input first.');
  if(patch.values!==undefined&&(!Array.isArray(patch.values)||patch.values.some(v=>!v||typeof v!=='object'||Array.isArray(v))))
    throw Error('Unrecognized saved patch values.');
  if(patch.modelName==='block_input_patch_model'){
    const contract=modernPatchPorts(project,node,core).filter(p=>p.id===port&&p.input&&p.enabled);
    if(contract.length!==1||!contract[0].types.includes(normalized(value.t)))throw Error('The input does not match the block definition.');
  }
  if(rows(vp.connections).some(w=>w.toPatch===id&&String(w.toPort)===port))throw Error('Disconnect this input before editing the value.');
  const slots=modernPatchValues(project,node).filter(r=>r.port===port);
  if(slots.length!==1||slots[0].value.t!==value.t)throw Error('This input has an unknown or inconsistent saved type.');
  if(patch.modelName==='shader_code_patch_model'){
    const {min,max}=slots[0];
    if(typeof value.v==='number'&&((min!==undefined&&value.v<min)||(max!==undefined&&value.v>max)))
      throw Error('The value is outside the shader input range.');
    if(rows(patch.values).filter(r=>String(r.port)===port).length>1)throw Error('Ambiguous shader input.');
  }
  const finite=(n:unknown)=>typeof n==='number'&&Number.isFinite(Math.fround(n));
  const ok=value.t==='double'?finite(value.v):value.t==='int'?Number.isSafeInteger(value.v):
    value.t==='bool'?typeof value.v==='boolean':value.t==='string'?typeof value.v==='string':
    /^vec[234]$/.test(value.t)&&Array.isArray(value.v)&&value.v.length===Number(value.t.slice(3))&&value.v.every(finite);
  if(!ok)throw Error('Enter a valid value for this input.');
  const values=rows(patch.values);
  const target=values.find(row=>String(row.port)===port);
  if(target)target.value={...object(target.value),...value};
  else values.push({port,value});
  patch.values=values;
  return save(core);
}

function checkedGraph(project:Project,document:string,graph:string){
  const vp=currentPatchProgram(project,document);
  const owners=[...rows(vp?.graphs),...rows(vp?.patches)].filter(p=>p.identifier===graph);
  if(owners.length!==1)throw Error('The selected graph is missing or ambiguous.');
  if(vp?.connections!==undefined&&(!Array.isArray(vp.connections)||vp.connections.some(c=>!c||typeof c!=='object'||Array.isArray(c))))
    throw Error('The graph contains unrecognized connections.');
  return editableGraph(project,document,graph);
}
function dynamic(n:SceneNode){
  return n.model==='block_input_patch_model'||n.model==='patch_group_model'||n.model==='port_forwarding_patch_model'||n.model==='shader_code_patch_model'||
    n.model==='producer_patch_model'&&String(JSON.parse(n.properties_json).object).startsWith('block_scene_model:');
}
export function disconnectDynamicWire(core:CompatibilityCore,project:Project,document:string,graph:string,id:string,port:string):Project|undefined{
  const program=currentPatchProgram(project,document);
  const matches=rows(program?.connections).filter(row=>row.toPatch===id&&String(row.toPort)===port);
  const first=matches[0];
  if(!first||typeof first.fromPatch!=='string')return;
  const source=project.nodes.find(n=>n.document===document&&n.identifier===first.fromPatch);
  const target=project.nodes.find(n=>n.document===document&&n.identifier===id);
  if(!(source&&dynamic(source))&&!(target&&dynamic(target)))return;
  if(matches.length!==1)throw Error('This input has multiple saved connections.');
  const {save,vp,owner}=checkedGraph(project,document,graph);
  for(const key of [id,first.fromPatch]){
    patchNode(project,document,key);
    findPatch(vp,owner,key);
  }
  vp.connections=rows(vp.connections).filter(row=>row.toPatch!==id||String(row.toPort)!==port);
  return save(core);
}

export function connectVariadicMathInput(core:CompatibilityCore,project:Project,document:string,graph:string,wire:PatchWire):Project|undefined{
  const extended=project.nodes.some(n=>n.document===document&&(n.identifier===wire.fromPatch||n.identifier===wire.toPatch)&&
    (dynamic(n)||isBodyNode(n)||faceOp(n)||vectorPortRows(JSON.parse(n.properties_json))||
     n.model==='producer_patch_model'&&modernPatchPorts(project,n).some(p=>p.kind==='face')));
  if(!extended&&(!/^\d+$/.test(wire.toPort)||Number(wire.toPort)<3))return;
  const sourceNode=patchNode(project,document,wire.fromPatch),targetNode=patchNode(project,document,wire.toPatch);
  const variadic=/^\d+$/.test(wire.toPort)&&Number(wire.toPort)>=3&&isVariadicMathTemplate(JSON.parse(targetNode.properties_json).templateId);
  if(!variadic&&!extended)return;
  const {save,vp,owner}=checkedGraph(project,document,graph),target=findPatch(vp,owner,wire.toPatch);
  if(variadic&&Number(wire.toPort)>modernVariadicInputCount(target,vp))throw new Error('Add this variadic input on the patch before connecting it.');
  const source=findPatch(vp,owner,wire.fromPatch);
  if(!source.identifier)throw new Error('The source patch has no saved identifier.');
  const output=modernPatchPorts(project,sourceNode,core).find(port=>!port.input&&port.id===wire.fromPort);
  const input=modernPatchPorts(project,targetNode,core).find(port=>port.input&&port.id===wire.toPort);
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
  if(!/^\d+$/.test(port)||Number(port)<1)return;
  const template=JSON.parse(patchNode(project,document,patchId).properties_json).templateId;
  const face=template==='builtin.facePicker'&&port==='1';
  const index=face||template==='builtin.bodySelect'&&port==='2';
  if(face&&(value.t!=='int'||typeof value.v!=='number'||!Number.isInteger(value.v)||value.v<0||value.v>4))
    throw Error('Choose a Face Select index from 0 to 4.');
  if(index&&(value.t!=='int'||typeof value.v!=='number'||!Number.isSafeInteger(value.v)||value.v<0))
    throw Error('Choose a nonnegative integer for Body Select.');
  if(!index&&(!/^\d+$/.test(port)||Number(port)<3||!isVariadicMathTemplate(template)))return;
  const {save,vp,owner}=editableGraph(project,document,graph),patch=findPatch(vp,owner,patchId);
  if(index&&rows(vp.connections).some(w=>w.toPatch===patchId&&String(w.toPort)===port))throw Error('Disconnect the Index input before editing it.');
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
