import type {CompatibilityCore,Project} from './core';
import {modernPatchPorts,scriptVariableTypes,type PatchWire} from './patch-graph-view';

type JsonObject=Record<string,unknown>;
const object=(value:unknown):JsonObject=>value&&typeof value==='object'&&!Array.isArray(value)?value as JsonObject:{};
const rows=(value:unknown):JsonObject[]=>Array.isArray(value)?value.map(object):[];
const text=(value:unknown)=>typeof value==='string'?value:'';

/**
 * Save a typed v181 script-variable cable without coercing its opaque port ID
 * into the numeric slots understood by older native schemas. Preserved v181
 * templates establish numeric types 5 as scalar and 4 as vec3; NESTracker
 * establishes the string forms scalar and boolean. Unknown types stay disabled.
 */
export function connectScriptVariablePort(core:CompatibilityCore,project:Project,document:string,graph:string,wire:PatchWire):Project{
  const roots=project.nodes.filter(node=>node.document===document&&node.model==='document'&&node.pointer==='');
  if(roots.length!==1)throw new Error('The editable project document root is not unique.');
  const root=roots[0],properties=object(JSON.parse(root.properties_json)),vp=object(properties.visual_programming);
  if(!Array.isArray(vp.patches)||!Array.isArray(vp.connections))throw new Error('This project has no editable Patches V2 graph.');
  const patches=rows(vp.patches),from=patches.find(item=>item.identifier===wire.fromPatch),to=patches.find(item=>item.identifier===wire.toPatch);
  if(from?.modelName!=='script_read_variable_patch_model'||!to)throw new Error('Only a saved script-variable output can use this wire adapter.');
  const owners=[...rows(vp.graphs),...patches].filter(owner=>Array.isArray(owner.subpatches));
  const owner=owners.find(item=>item.identifier===graph),members=Array.isArray(owner?.subpatches)?owner.subpatches:[];
  if(!owner||!members.includes(wire.fromPatch)||!members.includes(wire.toPatch))throw new Error('Both patches must belong to the selected graph.');
  const bridgeId=text(from.object);
  if(!bridgeId||text(from.variables)!==bridgeId)throw new Error('The saved script reader does not identify its variable bridge.');
  const bridge=project.nodes.filter(node=>node.document===document&&node.model==='script_bridging_variables_model'&&node.identifier===bridgeId);
  const variable=project.nodes.filter(node=>node.document===document&&node.model==='script_patch_read_variable_model'&&node.identifier===wire.fromPort);
  if(bridge.length!==1||variable.length!==1||variable[0].parent!==bridge[0].id)throw new Error('The script output port does not resolve to one saved variable.');
  let type:unknown;
  try{type=JSON.parse(variable[0].properties_json).type;}catch{throw new Error('The script variable type could not be read.');}
  if(!scriptVariableTypes(type).length)throw new Error('Sparkle has not verified this script-variable type yet.');
  const sourceNode=project.nodes.filter(node=>node.document===document&&node.identifier===wire.fromPatch);
  const targetNode=project.nodes.filter(node=>node.document===document&&node.identifier===wire.toPatch);
  if(sourceNode.length!==1||targetNode.length!==1)throw new Error('The saved patch endpoints are ambiguous.');
  const output=modernPatchPorts(project,sourceNode[0]).find(port=>!port.input&&port.id===wire.fromPort);
  const input=modernPatchPorts(project,targetNode[0]).find(port=>port.input&&port.id===wire.toPort);
  if(!output?.enabled||!input?.enabled||!output.types.some(kind=>input.types.includes(kind)))throw new Error('Sparkle cannot verify compatible types for these patch ports.');

  const connections=rows(vp.connections),matches=connections.map((edge,index)=>({edge,index})).filter(({edge})=>edge.toPatch===wire.toPatch&&edge.toPort===wire.toPort);
  if(matches.length>1)throw new Error('This input already has multiple native wires; remove them in Spark before editing it here.');
  if(matches.length===1){
    const current=matches[0].edge;
    if(current.fromPatch===wire.fromPatch&&current.fromPort===wire.fromPort)return project;
    connections[matches[0].index]={...current,fromPatch:wire.fromPatch,fromPort:wire.fromPort};
  }else{
    const used=new Set([...project.nodes.map(node=>node.identifier).filter((id):id is string=>typeof id==='string'),...connections.map(edge=>text(edge.identifier))]);
    const namespace=crypto.randomUUID();let sequence=1,identifier=`patch_connection_model:${sequence}-${namespace}`;
    while(used.has(identifier)){sequence++;identifier=`patch_connection_model:${sequence}-${namespace}`;}
    connections.push({modelName:'patch_connection_model',identifier,fromPatch:wire.fromPatch,fromPort:wire.fromPort,toPatch:wire.toPatch,toPort:wire.toPort});
  }
  return core.edit(project,root.id,JSON.stringify({visual_programming:{...vp,connections}}));
}
