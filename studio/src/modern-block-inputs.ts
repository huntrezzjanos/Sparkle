import type {CompatibilityCore,Project,ProjectEdit,SceneNode} from './core';
import {packagedBlockDefinition} from './legacy-block-scale';
import {validBlockValue} from './legacy-block-inputs';
import {applyAssetPackage} from './native-asset-package';
import {mainSourceScene} from './source-scene';
import {patchProgramOwner} from './patch-program-owner';

type RecordValue={t:string;v:unknown};
type Metadata={type?:number;rawSubtype?:number;minimumValue?:{value?:unknown};maximumValue?:{value?:unknown}};
export interface ModernBinding {
  host:SceneNode;name:string;key:string;prototypeId:string;patchId:string;pinId:string;
  info:Metadata;slider:boolean;locked:boolean;sourceValue:unknown;
  current:{type:number;value:unknown};encoding:string;
}
export interface ModernInputEdit {binding:ModernBinding;next:unknown;edits:ProjectEdit[]}

const tags=['double','vec2','vec3','vec4','bool'];
const read=(node:SceneNode)=>JSON.parse(node.properties_json);
const only=<T>(rows:T[])=>rows.length===1?rows[0]:undefined;
const record=(row:unknown):row is Record<string,any>=>!!row&&typeof row==='object'&&!Array.isArray(row);
const equal=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const channel=(x:number)=>Number.isFinite(x)&&x>=0&&x<=1;
const color=(info:Metadata)=>info.type===3&&info.rawSubtype===1;

// The signed portTag in a legacy .arblock becomes unsigned in the device
// graph. Never parse these tags through a JS number.
function portTag(tag:unknown){
  if(typeof tag!=='string'||!/^[-]?\d{1,20}$/.test(tag))return;
  const i=BigInt(tag);
  if(i>=-(1n<<63n)&&i<(1n<<64n))return BigInt.asUintN(64,i).toString();
}

// A single block definition can have modern instances with packed AARRGGBB
// and others with an unquantized vec4. Keep the encoding of each instance.
function decode(r:RecordValue,info:Metadata){
  if(!record(r))return;
  if(color(info)&&r.t==='color'){
    const n=r.v;
    if(typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=0xffffffff)
      return [16,8,0,24].map(shift=>((n>>>shift)&255)/255);
  }else if(info.type!==undefined&&tags[info.type]===r.t&&validBlockValue(info.type,r.v))return r.v;
}
function encode(encoding:string,v:unknown):RecordValue{
  if(encoding!=='color')return {t:encoding,v};
  if(!Array.isArray(v)||!v.every(channel))throw Error('Choose color channels between 0 and 1.');
  const [r,g,b,a]=v.map(n=>Math.round(n*255));
  return {t:'color',v:((a<<24)|(r<<16)|(g<<8)|b)>>>0};
}
function deviceValue(v:unknown,info:Metadata){
  return color(info)&&Array.isArray(v)&&v.every(channel)?v.map(n=>Math.round(n*255)/255):v;
}

/** Resolve the outer project separately from the .scene and .patches it
 * declares. The scene owns the value, the block asset owns its definition,
 * and a patch with an exact object + port binding supersedes the constant. */
export function modernInputs(core:CompatibilityCore,project:Project,host:SceneNode):ModernBinding[]{
  if(host.model!=='block_scene_model'||!host.identifier||!project.nodes.includes(host))return [];
  const scene=mainSourceScene(project);
  if(!scene||scene.scene.document!==host.document||!host.pointer.startsWith(scene.scene.pointer+'/'))return [];
  const owner=scene.owner.document;
  const local=project.nodes.filter(n=>n.document===owner||n.document===host.document);
  if(local.filter(n=>n.identifier===host.identifier).length!==1)return [];
  const asset=only(local.filter(n=>n.document===owner&&n.model==='block_model'&&
    Array.isArray(read(n).instances)&&read(n).instances.includes(host.identifier)));
  if(!asset?.identifier||local.filter(n=>n.identifier===asset.identifier).length!==1)return [];
  const definition=packagedBlockDefinition(project,core,host,owner);
  if(!definition?.isBlockDocument)return [];
  let groups=[definition];
  for(const model of ['scene','block_root_object_model','block_inputs_model']){
    groups=groups.flatMap(g=>(g.children??[]).filter(n=>n.modelName===model));
    if(groups.length!==1)return [];
  }
  const overrides=read(host).customPortValues;
  if(overrides!==undefined&&!record(overrides))return [];
  const wired=new Set<string>();
  const graph=patchProgramOwner(project,scene.owner);
  let unresolved=!graph&&read(scene.owner).visual_programming!==undefined;
  if(graph){
    const patches=graph.program.patches??[];
    if(!Array.isArray(patches)||!graph.objectDocuments.has(host.document))unresolved=true;
    else for(const patch of patches){
      if(patch?.modelName!=='block_input_patch_model'||patch.object!==host.identifier)continue;
      if(typeof patch.blockPortDefinitionModelIdentifier!=='string')unresolved=true;
      else wired.add(patch.blockPortDefinitionModelIdentifier);
    }
  }
  const ports=groups[0].children??[],bindings:ModernBinding[]=[];
  const ids=new Map<string,number>(),numbers=new Map<string,number>();
  for(const p of ports){
    if(p.identifier)ids.set(p.identifier,(ids.get(p.identifier)??0)+1);
    const t=portTag(p.portTag);if(t)numbers.set(t,(numbers.get(t)??0)+1);
  }
  for(const port of ports){
    const {identifier,name,defaultValue}=port,tag=portTag(port.portTag);
    if(port.modelName!=='block_port_model'||!identifier?.startsWith('block_port_model:')||!name||
       ids.get(identifier)!==1||!tag||numbers.get(tag)!==1||defaultValue?.type===undefined)continue;
    const info=only((port.children??[]).filter(c=>c.modelName==='port_value_type_info_model'));
    const type=defaultValue.type;
    if(info?.type!==type||!validBlockValue(type,defaultValue.value))continue;
    const key=identifier.replace('block_port_model:','block_input_port_model:');
    const saved=overrides?.[key];
    const value=saved===undefined?defaultValue.value:decode(saved,info);
    if(value===undefined)continue;
    const widget=only((port.children??[]).filter(c=>c.modelName==='port_widget_style_info_model'));
    const patchId=host.identifier+'~'+tag;
    bindings.push({host,name,key,info,prototypeId:asset.identifier,patchId,pinId:patchId+'&'+tag,
      slider:widget?.widgetStyle===2,locked:unresolved||wired.has(key),sourceValue:value,
      current:{type,value:deviceValue(value,info)},encoding:saved?.t??tags[type]});
  }
  return bindings;
}

function changes(binding:ModernBinding,next:unknown,hasMap:boolean):ModernInputEdit{
  const {host,locked,current,encoding,info,key}=binding;
  if(locked||!validBlockValue(current.type,next))throw Error('This block input is connected or has an incompatible value.');
  const patch={[key]:encode(encoding,next)};
  const pointer=host.pointer+(hasMap?'/customPortValues':'');
  const properties_json=JSON.stringify(hasMap?patch:{customPortValues:patch});
  return {binding,next:deviceValue(next,info),edits:[{document:host.document,pointer,properties_json}]};
}
export function editModernInput(core:CompatibilityCore,project:Project,binding:ModernBinding,next:unknown){
  const {host,key}=binding;
  const current=modernInputs(core,project,host).find(row=>row.key===key);
  if(!current)throw Error('Select the current block before editing.');
  const change=changes(current,next,read(host).customPortValues!==undefined);
  return applyAssetPackage(core,project,change.edits,{},host.identifier!);
}

// Recreate exactly the native writes from the original asset. The recovery
// layer checks the replayed save byte-for-byte before touching device data.
export function replayModernInputs(core:CompatibilityCore,base:Project,current:Project):ModernInputEdit[]{
  const result:ModernInputEdit[]=[];
  const rows=new Map(current.nodes.map(n=>[n.id,n]));
  for(const host of base.nodes){
    if(host.model!=='block_scene_model')continue;
    const row=rows.get(host.id);
    if(!row||host.properties_json===row.properties_json)continue;
    const a=read(host).customPortValues,b=read(row).customPortValues;
    if(equal(a,b))continue;
    if(!record(b)||(a!==undefined&&!record(a)))throw Error('Invalid block inputs.');
    const ports=new Map(modernInputs(core,base,host).map(p=>[p.key,p]));
    let hasMap=a!==undefined;
    for(const key of new Set([...Object.keys(a??{}),...Object.keys(b)])){
      if(equal(a?.[key],b[key]))continue;
      const port=ports.get(key);
      if(!port||b[key]?.t!==port.encoding)throw Error('Block input type or identity changed.');
      const next=decode(b[key],port.info);
      result.push(changes(port,next,hasMap));
      hasMap=true;
    }
  }
  return result;
}
