import type {CompatibilityCore,Project,SceneNode} from './core';
import {packagedBlockDefinition} from './legacy-block-scale';
import {patchProgramOwner} from './patch-program-owner';

type PortRow={tag:string;name:string;direction:string;types:string[]};
const only=<T>(rows:T[])=>rows.length===1?rows[0]:undefined;
const known=new Map([
  ['0/0','float'],['1/0','vec2'],['2/0','vec3'],['3/1','color'],['4/0','bool'],['7/5','texture'],
]);
const metadata=new WeakMap<Project,Map<string,ReturnType<typeof patchProgramOwner>>>();
function sourceFor(project:Project,document:string){
  let cached=metadata.get(project);if(!cached)metadata.set(project,cached=new Map());
  if(!cached.has(document)){
    const owners=project.nodes.filter(node=>node.model==='document'&&!node.pointer)
      .map(node=>({node,scope:patchProgramOwner(project,node)})).filter(row=>row.scope?.document===document);
    cached.set(document,only(owners)?.scope);
  }
  return cached.get(document);
}

// Public block outputs are ordinary producer_patch_model sockets. Unlike a
// material producer their numeric tags are specific to a packaged definition.
// Input patches address one definition port via its UUID and serialize that
// port's unsigned tag on the wire. Preserve the full tag on both ends.
export function blockPatchPorts(core:CompatibilityCore,project:Project,node:SceneNode,patch:Record<string,unknown>):PortRow[]|undefined{
  const input=patch.modelName==='block_input_patch_model';
  if(!input&&patch.modelName!=='producer_patch_model')return;
  if(typeof patch.object!=='string')return input?[]:undefined;
  const scope=sourceFor(project,node.document);
  if(!scope)return input?[]:undefined;
  const host=only(project.nodes.filter(n=>scope.objectDocuments.has(n.document)&&n.identifier===patch.object));
  if(host?.model!=='block_scene_model')return input?[]:undefined;
  const owner=only(project.nodes.filter(n=>scope.objectDocuments.has(n.document)&&n.model==='document'&&!n.pointer));
  if(!owner)return [];
  if(input&&patch.objectProperty!==49&&patch.objectProperty!=='block_input_outside')return [];
  const definition=packagedBlockDefinition(project,core,host,owner.document);
  if(!definition?.isBlockDocument)return [];
  let group=definition;
  for(const model of ['scene','block_root_object_model',input?'block_inputs_model':'block_outputs_model']){
    const next=only((group.children??[]).filter(n=>n.modelName===model));
    if(!next)return [];
    group=next;
  }
  const result:PortRow[]=[],ids=new Set<string>(),tags=new Set<string>();
  for(const p of group.children??[]){
    if(p.modelName!=='block_port_model')continue;
    if(!p.identifier?.startsWith('block_port_model:')||!p.portTag||!/^[-]?\d{1,20}$/.test(p.portTag))return [];
    const raw=BigInt(p.portTag);if(raw<-(1n<<63n)||raw>=(1n<<64n))return [];
    const tag=BigInt.asUintN(64,raw).toString();
    if(tags.has(tag)||ids.has(p.identifier))return [];
    tags.add(tag);ids.add(p.identifier);
    if(input&&p.identifier.replace('block_port_model:','block_input_port_model:')!==patch.blockPortDefinitionModelIdentifier)continue;
    const info=only((p.children??[]).filter(n=>n.modelName==='port_value_type_info_model'));
    if(!p.name||!info||info.type!==p.defaultValue?.type)continue;
    const type=known.get(info.type+'/'+info.rawSubtype);
    result.push({tag,name:p.name,direction:input?'input':'output',types:type?[type]:[]});
  }
  return result;
}
