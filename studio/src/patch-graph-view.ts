import {currentPatchProgram} from './current-patch-program';
import {shaderInterface} from './shader-interface';
import {bodyPorts,isBodyNode} from './body-ports';
import {facePorts,faceProducerPorts,faceOp,faceVertices} from './face-ports';
import type {CompatibilityCore,Project,SceneNode} from './core';
import {blockPatchPorts} from './block-patch-ports';
import {sameLegacySignal,legacySignalName} from './legacy-patch-wire';
import portSchema from './modern-port-schema.json';
import patchCatalog from './patch-catalog.json';
import {patchGridPosition,patchGridStep} from './patch-grid';
import {vectorPortRows,transformPort} from './transform-ports';

type Position={x:number;y:number};
export type PatchPort={id:string;label:string;kind:number|string;subtype:number;input:boolean;row:number;enabled:boolean;types:string[]};
type Port=PatchPort;
type Patch={node:SceneNode;position:Position;savedPosition:boolean;positionOwner?:SceneNode;ports?:Port[];style?:string;addVariadicInput?:boolean};
type Link={from:Patch;to:Patch;fromPort:string;toPort:string;sourcePort?:Port;targetPort?:Port};
type Graph={key:string;document:string;path:string;label:string;patches:Patch[];links:Link[];unresolved:number;connections?:SceneNode;modernOwner?:string};
export interface PatchWire {fromPatch:string;fromPort:string;toPatch:string;toPort:string}
export interface PatchGraphRef {document:string;connections?:SceneNode;modernOwner?:string}
export interface PatchValue {port:string;value:{t:string;v:unknown};min?:number;max?:number}
type JsonObject=Record<string,unknown>;
type PortRecord={direction:string;types:string[];name:string};
const PORT_SCHEMA=portSchema as unknown as {entries:Record<string,Record<string,Record<string,PortRecord>>>};
// The original Chandelirium patch connections and the compiled v181
// timeDriver/sampler identify these tags independently of menu list order.
const animationPortNames:Record<string,Record<string,string>>={
  'builtin.group.loopAnimation':{'101':'Enable','102':'Duration','103':'Mirrored','1001':'Progress'},
  'builtin.group.transition':{'101':'Progress','102':'Start','103':'End','1001':'Value'}
};
const patchDocumentation=new Map(patchCatalog.map(row=>[row.id,row]));
const SVG='http://www.w3.org/2000/svg';
const WIDTH=188;
const HEIGHT=58;
const portY=(p:Port)=>38+p.row*15;
const cardHeight=(p:Patch)=>Math.max(HEIGHT,...(p.ports??[]).map(port=>portY(port)+10))+(p.addVariadicInput?24:0);
function cardWidth(p:Patch){
  if(!p.ports?.length)return WIDTH;
  if(isBodyNode(p.node))return 224;
  if(faceOp(p.node)==='builtin.eye')return 314;
  if(faceVertices[faceOp(p.node)??''])return 232;
  const column=(input:boolean)=>Math.max(0,...p.ports!.filter(port=>port.input===input).map(port=>port.label.length));
  return Math.min(230,Math.max(112,p.node.name.length*7+28,(column(true)+column(false))*6+38));
}
const GRAPH_CACHE=new WeakMap<Project,Graph[]>();
const MODERN_CACHE=new WeakMap<Project,Map<string,{vp:JsonObject;patches:Map<string,JsonObject>;objectDocuments:Set<string>}>>();
const GRAPH_VIEW_STATE=new Map<string,{zoom:number;left:number;top:number}>();

function isObject(value:unknown):value is JsonObject{return !!value&&typeof value==='object'&&!Array.isArray(value)}
function parsePosition(value:unknown):Position|undefined{
  if(!Array.isArray(value)||value.length!==2||typeof value[0]!=='number'||typeof value[1]!=='number'||!Number.isFinite(value[0])||!Number.isFinite(value[1]))return;
  return {x:value[0],y:value[1]};
}
function escapePointer(value:string):string{return value.replace(/~/g,'~0').replace(/\//g,'~1')}
const rows=(value:unknown):JsonObject[]=>Array.isArray(value)?value.filter(isObject):[];
const normalized=(value:unknown)=>value==='double'?'float':value==='int'?'number':value==='vec4'?'color':String(value??'');
const VARIADIC_MATH_TEMPLATES=new Set(['builtin.variadicMathAdd','builtin.variadicMathDiv','builtin.variadicMathMax','builtin.variadicMathMin','builtin.variadicMathMul','builtin.variadicMathSub']);
export function isVariadicMathTemplate(value:unknown):value is string{return typeof value==='string'&&VARIADIC_MATH_TEMPLATES.has(value)}
export function modernVariadicInputCount(patch:JsonObject,vp?:JsonObject):number{
  if(!isVariadicMathTemplate(patch.templateId))return 0;
  const declared=isObject(patch.variadicInfo)?patch.variadicInfo.input:undefined;
  const count=typeof declared==='number'&&Number.isInteger(declared)?declared:typeof declared==='string'&&/^\d+$/.test(declared)?Number(declared):2;
  const identifier=typeof patch.identifier==='string'?patch.identifier:'';
  const values=rows(patch.values).map(item=>Number(item.port)).filter(value=>Number.isInteger(value)&&value>0);
  const wires=rows(vp?.connections).filter(edge=>edge.toPatch===identifier).map(edge=>Number(edge.toPort)).filter(value=>Number.isInteger(value)&&value>0);
  return Math.max(2,count,...values,...wires);
}
function modernDocument(project:Project,document:string){
  let cache=MODERN_CACHE.get(project);if(!cache){cache=new Map();MODERN_CACHE.set(project,cache);}
  const previous=cache.get(document);if(previous)return previous;
  try{
    const vp=currentPatchProgram(project,document);
    if(!vp)return;
    const objectDocuments=new Set([document]);
    for(const candidate of project.nodes){
      if(candidate.model!=='document'||candidate.pointer!=='')continue;
      const owner=JSON.parse(project.source_documents[candidate.document].original_json);
      const resolve=(key:unknown)=>{
        if(typeof key!=='string')return;
        const rel=key.replaceAll('\\','/'),prefix=candidate.document.slice(0,candidate.document.lastIndexOf('/')+1);
        return Object.hasOwn(project.source_documents,prefix+rel)?prefix+rel:rel;
      };
      if(candidate.document!==document&&resolve(owner.visual_programming?.sectionFileLocation)!==document)continue;
      objectDocuments.add(candidate.document);
      for(const child of rows(owner.children)){
        const member=resolve(child.sectionFileLocation);if(member)objectDocuments.add(member);
      }
    }
    const parsed={vp,objectDocuments,patches:new Map(rows(vp.patches).filter(row=>typeof row.identifier==='string').map(row=>[String(row.identifier),row]))};
    cache.set(document,parsed);return parsed;
  }catch{return;}
}
function dynamicPortRows(vp:JsonObject,patch:JsonObject):Array<{tag:string;name:string;direction:'input'|'output';types:string[]}>{
  const ports=rows(vp.ports),output:Array<{tag:string;name:string;direction:'input'|'output';types:string[]}>=[];
  const take=(row:JsonObject,direction:'input'|'output')=>{
    if(typeof row.portTag!=='string')return;
    output.push({tag:row.portTag,name:typeof row.portName==='string'?row.portName:'',direction,types:[normalized(row.portType)]});
  };
  if(patch.modelName==='patch_group_model'){
    for(const [field,direction] of [['inputPorts','input'],['outputPorts','output']] as const){
      for(const identifier of Array.isArray(patch[field])?patch[field] as unknown[]:[]){
        const row=ports.find(item=>item.identifier===identifier);if(row)take(row,direction);
      }
    }
  }else if(patch.modelName==='port_forwarding_patch_model'){
    for(const row of ports.filter(item=>item.forwardingPatch===patch.identifier)){
      if(row.modelName==='patch_input_port_model')take(row,'output');
      if(row.modelName==='patch_output_port_model')take(row,'input');
    }
  }
  return output;
}
export function scriptVariableTypes(value:unknown):string[]{
  // Preserved v181 templates encode these as numeric enums, while NESTracker
  // stores the same variable kinds with descriptive strings. Both forms are
  // present in shipped v181 files and describe the port's native signal type.
  if(value===5||value==='scalar')return ['float'];
  if(value===4)return ['vec3'];
  if(value==='boolean')return ['bool'];
  return [];
}
function modernPortRecords(project:Project,node:SceneNode,core?:CompatibilityCore):Array<{tag:string;name:string;direction:string;types:string[]}>{
  if(!node.identifier)return [];
  const modern=modernDocument(project,node.document);if(!modern)return [];
  const {vp}=modern,patch=modern.patches.get(node.identifier);if(!patch)return [];
  const block=core&&blockPatchPorts(core,project,node,patch);
  if(block)return block;
  const vector=vectorPortRows(patch);
  if(vector&&(!transformPort(patch)||project.nodes.some(n=>modern.objectDocuments.has(n.document)&&n.identifier===patch.object)))return vector;
  if(patch.modelName==='script_read_variable_patch_model'){
    const object=typeof patch.object==='string'?patch.object:'';
    const variables=typeof patch.variables==='string'?patch.variables:object;
    if(!object||variables!==object)return [];
    const bridges=project.nodes.filter(item=>modern.objectDocuments.has(item.document)&&
      item.model==='script_bridging_variables_model'&&item.identifier===object);
    if(bridges.length!==1)return [];
    const bridge=bridges[0];
    return project.nodes.filter(item=>item.document===bridge.document&&item.parent===bridge.id&&
      item.model==='script_patch_read_variable_model'&&typeof item.identifier==='string').map(item=>{
        let type:unknown;
        try{type=JSON.parse(item.properties_json).type;}catch{}
        return {tag:item.identifier!,name:item.name,direction:'output',types:scriptVariableTypes(type)};
      });
  }
  if(patch.modelName==='patch_group_model'||patch.modelName==='port_forwarding_patch_model')return dynamicPortRows(vp,patch);
  if(patch.modelName==='shader_code_patch_model'){
    const binding=shaderInterface(project,modern.objectDocuments,patch);
    if(binding)return binding.sockets;
  }
  let family:string|undefined,key='';
  if(patch.modelName==='template_patch_model'){family='template';key=String(patch.templateId??'');}
  else if(patch.modelName==='producer_patch_model'||patch.modelName==='consumer_patch_model'){
    const objects=project.nodes.filter(item=>modern.objectDocuments.has(item.document)&&item.identifier===patch.object);
    const object=objects.length===1?objects[0]:undefined;
    if(object){family=patch.modelName==='producer_patch_model'?'producer':'consumer';key=family==='consumer'?object.model+':'+String(patch.objectProperty??''):object.model;}
  }
  if(family==='producer'&&key==='facetracker')return faceProducerPorts;
  if(family==='consumer'&&(key==='device:58'||key==='device:render_pass_final_output'))
    return [{tag:'20',direction:'input',name:'Final Output',types:['texture','color']}];
  if(family==='template'&&facePorts.has(key))return facePorts.get(key)!;
  const records=family==='template'&&bodyPorts.has(key)?bodyPorts.get(key):family?PORT_SCHEMA.entries[family]?.[key]:undefined;
  const native=Object.entries(records??{}).map(([tag,record])=>{
    if(family==='template'&&key==='builtin.group.sceneRenderPass'&&tag==='1')
      return {tag,direction:'output',name:'Texture',types:['texture','color']};
    // The v171/v181 stock Sticker templates use Option Sender variant 2 as a
    // scalar selector. Its shipped port table omits this polymorphic input's
    // type, while the paired script bridge records it explicitly as scalar.
    const types=patch.templateId==='builtin.group.optionSender'&&patch.variantInfo===2&&tag==='1'
      ?['float']:record.types;
    return {tag,name:record.name||(family==='template'&&animationPortNames[key]?.[tag])||'',direction:record.direction,types};
  });
  // Some v181 consumer inputs omit their port registry entry but retain a
  // concrete typed default in the saved patch values. That serialized value
  // is authoritative for this particular input, so expose it only when the
  // native port table has no type (or no row) and the value carries one
  // unambiguous signal type. Do not infer from peers: these graphs include
  // polymorphic ports whose connected peers legitimately have different types.
  const allowedSavedTypes=new Set(['bool','color','float','number','string','texture','vec2','vec3','auto','any']);
  const savedTypes=new Map<string,Set<string>>();
  for(const saved of modernPatchValues(project,node)){
    const type=normalized(saved.value.t);
    if(!allowedSavedTypes.has(type))continue;
    const known=savedTypes.get(saved.port)??new Set<string>();known.add(type);savedTypes.set(saved.port,known);
  }
  for(const [tag,types] of savedTypes){
    if(types.size!==1)continue;
    const type=[...types][0],record=native.find(item=>item.tag===tag);
    if(record){if(!record.types.length)record.types=[type];continue;}
    native.push({tag,name:`Input ${tag}`,direction:'input',types:[type]});
  }
  // v181 projects persist both a variadicInfo.input count and ports above the
  // two built-in operands. NESTracker's preserved Multiply/Divide nodes use
  // port 3; the patch's second-input contract repeats for each added operand.
  if(family==='template'&&isVariadicMathTemplate(key)){
    const base=records?.['2'];
    if(base?.direction==='input')for(let index=3;index<=modernVariadicInputCount(patch,vp);index++){
      const tag=String(index);if(!native.some(record=>record.tag===tag))native.push({tag,name:'',direction:'input',types:base.types});
    }
  }
  const docs=family==='template'?patchDocumentation.get(key):undefined;
  if(!docs)return native;
  for(const direction of ['input','output'] as const){
    const documented=direction==='input'?docs.inputs:docs.outputs;
    const ports=native.filter(record=>record.direction===direction);
    if(ports.length===1&&documented.length===1&&!ports[0].name)ports[0].name=documented[0][0];
    if(ports.length)continue;
    // The docs supply names. Only a native storage tag can be written into a wire.
    for(const [name] of documented)native.push({tag:'documentation:'+direction+':'+name,name,direction,types:[]});
  }
  return native;
}
export function modernPatchPorts(project:Project,node:SceneNode,core?:CompatibilityCore):PatchPort[]{
  const rows=modernPortRecords(project,node,core),counts={input:0,output:0};
  return rows.map(record=>{
    const input=record.direction==='input';const side=input?'input':'output';
    return {id:record.tag,label:record.name||`${input?'Input':'Output'} ${record.tag}`,kind:record.types[0]??'unknown',subtype:0,input,
      row:counts[side]++,enabled:(record.direction==='input'||record.direction==='output')&&record.types.length>0,types:record.types};
  });
}
export function modernPatchValues(project:Project,node:SceneNode):PatchValue[]{
  if(!node.identifier)return [];
  const modern=modernDocument(project,node.document);if(!modern)return [];
  const patch=modern.patches.get(node.identifier);if(!patch)return [];
  if(patch.modelName==='shader_code_patch_model'){
    const binding=shaderInterface(project,modern.objectDocuments,patch);
    if(binding)return binding.sockets.flatMap(({tag,constant,min,max})=>{
      if(!constant)return [];
      const saved=rows(patch.values).filter(v=>String(v.port)===tag);
      const value=saved.length?saved[0].value:constant;
      if(saved.length>1||!isObject(value)||value.t!==constant.t||!('v' in value))return [];
      return [{port:tag,value:{t:constant.t,v:value.v},min,max}];
    });
  }
  if(patch.modelName==='patch_group_model'){
    const inputs=new Set((Array.isArray(patch.inputPorts)?patch.inputPorts:[]).filter((id):id is string=>typeof id==='string'));
    // The definition default is shared by all instances. Prefer a saved
    // per-instance constant, including when a connected input is unplugged.
    return rows(modern.vp.ports).flatMap(port=>{
      if(!inputs.has(String(port.identifier))||typeof port.portTag!=='string'||port.modelName!=='patch_input_port_model')return [];
      const overrides=rows(patch.values).filter(item=>String(item.port)===port.portTag);
      if(overrides.length>1)return [];
      const v=overrides.length?overrides[0].value:port.defaultValue;
      if(!isObject(v)||typeof v.t!=='string'||!('v' in v))return [];
      return [{port:port.portTag,value:{t:v.t,v:v.v}}];
    });
  }
  const properties=JSON.parse(node.properties_json) as JsonObject;
  const values=rows(properties.values).filter(item=>typeof item.port==='string'||typeof item.port==='number').filter(item=>isObject(item.value)&&
    typeof item.value.t==='string'&&'v' in item.value).map(item=>({port:String(item.port),value:item.value as {t:string;v:unknown}}));
  const index=patch.templateId==='builtin.bodySelect'?'2':patch.templateId==='builtin.facePicker'?'1':undefined;
  if(index&&!values.some(v=>v.port===index)&&
      !rows(modern.vp.connections).some(w=>w.toPatch===patch.identifier&&String(w.toPort)===index)){
    values.unshift({port:index,value:{t:'int',v:0}});
  }
  if(patch.templateId==='builtin.tapGesture'&&!values.some(v=>v.port==='1')&&
      !rows(modern.vp.connections).some(w=>w.toPatch===patch.identifier&&String(w.toPort)==='1')){
    values.unshift({port:'1',value:{t:'bool',v:true}});
  }
  return values;
}
function portFor(patch:Patch,id:string,input:boolean):Port|undefined{return patch.ports?.find(port=>port.id===id&&port.input===input)}
function socketKey(patch:Patch,port:Port):string{return (patch.node.identifier??patch.node.id)+'\0'+port.id}
const isGroupBoundary=(patch:Patch)=>patch.node.model==='patch_input_ports_model'||patch.node.model==='patch_output_ports_model';
export function collectGraphs(project:Project,core:CompatibilityCore):Graph[]{
  const cached=GRAPH_CACHE.get(project);if(cached)return cached;
  const candidates=new Set(project.nodes.filter(node=>node.category==='patch').map(node=>node.document));
  for(const root of project.nodes)if(root.model==='document'&&root.pointer==='')candidates.add(root.document);
  for(const file of Object.keys(project.source_documents))if(file.endsWith('.patches'))candidates.add(file);
  const byLocation=new Map(project.nodes.filter(node=>candidates.has(node.document)).map(node=>[node.document+'#'+node.pointer,node]));
  const output:Graph[]=[];
  const visit=(document:string,value:unknown,pointer:string):void=>{
    if(Array.isArray(value)){value.forEach((child,index)=>visit(document,child,pointer+'/'+index));return;}
    if(!isObject(value))return;
    const modernGraphs = pointer==='/visual_programming' && Array.isArray(value.graphs);
    if((Array.isArray(value.patches)||modernGraphs)&&(value.connections===undefined||Array.isArray(value.connections))){
      const isModern=pointer==='/visual_programming';
      const patches:Patch[]=[];const byIdentifier=new Map<string,Patch>();
      (Array.isArray(value.patches)?value.patches:[]).forEach((raw,index)=>{
        if(!isObject(raw))return;
        const node=byLocation.get(document+'#'+pointer+'/patches/'+index);if(!node)return;
        const position=parsePosition(JSON.parse(node.properties_json).position);
        const model=JSON.parse(node.properties_json).modelName;
        const style=model==='producer_patch_model'?'asset':model==='consumer_patch_model'||model==='block_input_patch_model'?'consumer':undefined;
        const templateId=JSON.parse(node.properties_json).templateId;
        const patch:Patch={node,position:position||{x:0,y:0},savedPosition:!!position,style,
          ...(isModern?{ports:modernPatchPorts(project,node,core),addVariadicInput:isVariadicMathTemplate(templateId)}:{})};patches.push(patch);
        if(node.identifier&&!byIdentifier.has(node.identifier))byIdentifier.set(node.identifier,patch);
      });
      const placed=patches.filter(patch=>patch.savedPosition);
      const maxX=placed.reduce((maximum,patch)=>Math.max(maximum,patch.position.x),0);
      const minY=placed.reduce((minimum,patch)=>Math.min(minimum,patch.position.y),0);
      patches.filter(patch=>!patch.savedPosition).forEach((patch,index)=>{patch.position={x:maxX+240,y:minY+index*(HEIGHT+24)};});
      const links:Link[]=[];let unresolved=0;
      (Array.isArray(value.connections)?value.connections:[]).forEach(raw=>{
        if(!isObject(raw)){unresolved++;return;}
        const from=typeof raw.fromPatch==='string'?byIdentifier.get(raw.fromPatch):undefined;
        const to=typeof raw.toPatch==='string'?byIdentifier.get(raw.toPatch):undefined;
        if(!from||!to){unresolved++;return;}
        links.push({from,to,fromPort:String(raw.fromPort??''),toPort:String(raw.toPort??'')});
      });
      if(isModern){
        const endpoint=(patch:Patch,id:string,input:boolean):Port=>{
          const known=portFor(patch,id,input);if(known)return known;
          patch.ports??=[];
          const port:Port={id,label:`${input?'Input':'Output'} ${id}`,kind:'unknown',subtype:0,input,
            row:patch.ports.filter(item=>item.input===input).length,enabled:false,types:[]};
          patch.ports.push(port);return port;
        };
        for(const link of links){link.sourcePort=endpoint(link.from,link.fromPort,false);link.targetPort=endpoint(link.to,link.toPort,true);}
      }
      if(patches.length||modernGraphs){
        const name=typeof value.name==='string'?value.name:'';
        const label=name||document.split('/').pop()||document;
        const owners=[...rows(value.graphs),...rows(value.patches)].filter(
          item=>typeof item.identifier==='string'&&(Array.isArray(item.subpatches)||item.modelName==='patch_graph'||item.modelName==='patch_group_model'));
        if(!owners.length){
          const empty=modernGraphs&&!(value.graphs as unknown[]).length&&
            (value.patches===undefined||Array.isArray(value.patches)&&value.patches.length===0)&&
            (!Array.isArray(value.connections)||value.connections.length===0);
          output.push({key:document+'#'+pointer+(empty?'@':''),document,path:pointer,label:empty?'Main':label,patches,links,unresolved});
        }
        else{
          const owned=new Set<Patch>();
        const addGroup=(key:string,label:string,members:Patch[],missing:number,modernOwner?:string)=>{
            if(!members.length&&!modernOwner)return;
            const set=new Set(members);
            output.push({key:document+'#'+pointer+'@'+key,document,path:pointer,label,patches:members,
            links:links.filter(link=>set.has(link.from)&&set.has(link.to)),unresolved:missing,...(modernOwner?{modernOwner}:{})});
          };
          for(const [index,owner] of owners.entries()){
            const ids=Array.isArray(owner.subpatches)?owner.subpatches:[];
            const members=ids.flatMap(id=>typeof id==='string'&&byIdentifier.has(id)?[byIdentifier.get(id)!]:[]);
            for(const member of members)owned.add(member);
            const title=typeof owner.name==='string'?owner.name:index===0?'Main':label+' '+(index+1);
            const ownerId=String(owner.identifier);
            addGroup(ownerId,title,members,ids.length-members.length,isModern?ownerId:undefined);
          }
          const remaining=patches.filter(p=>!owned.has(p));addGroup('remaining','Unassigned patches',remaining,unresolved);
        }
      }
    }
    for(const [key,child] of Object.entries(value)){
      if(Array.isArray(value.patches)&&(key==='patches'||key==='connections'))continue;
      visit(document,child,pointer+'/'+escapePointer(key));
    }
  };
  for(const document of candidates){
    const source=project.source_documents[document];if(!source)continue;
    try{
      const raw=JSON.parse(source.original_json);
      const modern=modernDocument(project,document);
      if(modern)raw.visual_programming=modern.vp;
      visit(document,raw,'');
    }catch{/* Import already retains invalid or unsupported source data. */}
  }
  // Early .arproj files store each group, port, connection and metadata row
  // as a separate authored object. Links point to port IDs, not display names.
  const children=new Map<string,SceneNode[]>();
  const byId=new Map(project.nodes.map(n=>[n.id,n]));
  for(const node of project.nodes)if(node.parent){
    const siblings=children.get(node.parent)??[];siblings.push(node);children.set(node.parent,siblings);
  }
  const nested=(node:SceneNode,model:string)=>children.get(node.id)?.find(n=>n.model===model);
  for(const owner of project.nodes){
    if(owner.model!=='patch_model')continue;
    const group=nested(owner,'patches_model'),edges=nested(owner,'connections_model');
    if(!group||!edges)continue;
    const patches:Patch[]=[],byIdentifier=new Map<string,Patch>(),allPorts=new Map<string,Port>(),hidden=new Set<string>();
    function addPorts(patch:Patch,ports:SceneNode,input:boolean){
      for(const port of children.get(ports.id)??[]){
        if(!port.identifier)continue;
        const info=nested(port,'port_value_type_info_model'),meta=nested(port,'port_metadata_model');
        if(!info||!meta)continue;
        const m=JSON.parse(meta.properties_json),t=JSON.parse(info.properties_json);
        if(m.hidden===true||m.hiddenConnection===true){hidden.add(port.identifier);continue;}
        const type=legacySignalName(t.type,t.rawSubtype);
        const entry:Port={id:port.identifier,input,row:patch.ports!.filter(p=>p.input===input).length,kind:t.type,subtype:t.rawSubtype,enabled:true,types:type?[type]:[],
          label:port.name!==port.model?port.name:String(m.portName??'')};
        patch.ports!.push(entry);allPorts.set(entry.id,entry);
      }
    }
    for(const node of children.get(group.id)??[]){
      if(node.model!=='patch_model'||!node.identifier)continue;
      const metadata=nested(node,'patch_metadata_model');
      const position=metadata&&parsePosition(JSON.parse(metadata.properties_json).position);
      const prototype=JSON.parse(node.properties_json).prototype??'';
      const style=prototype==='builtin.shaders.diffuseTextureSlot'?'consumer':prototype==='builtin.group.texture'?'asset':'operation';
      const patch:Patch={node,position:position??{x:0,y:patches.length*(HEIGHT+24)},savedPosition:!!position,positionOwner:metadata,ports:[],style};
      patches.push(patch);byIdentifier.set(node.identifier,patch);
      for(const kind of ['patch_input_ports_model','patch_output_ports_model']){
        const ports=nested(node,kind);if(!ports)continue;
        addPorts(patch,ports,kind==='patch_input_ports_model');
      }
    }
    if(!patches.length&&!(children.get(edges.id)?.length))continue;
    // These are the two sides of the enclosing patch. Their display positions
    // are local to this view. Wires retain the parent patch's actual UUID.
    const boundary=(input:boolean)=>{
      const ports=nested(owner,input?'patch_input_ports_model':'patch_output_ports_model');
      if(!ports||!owner.identifier)return;
      const node={...ports,identifier:owner.identifier,name:input?'Group Inputs':'Group Outputs'};
      const position={x:0,y:patches.length?Math.min(...patches.map(p=>p.position.y)):0};
      const patch:Patch={node,position,savedPosition:false,style:input?'producer':'consumer',ports:[]};
      addPorts(patch,ports,!input);
      if(!patch.ports!.length)return;
      position.x=input?Math.min(0,...patches.map(p=>p.position.x))-cardWidth(patch)-80:
        Math.max(0,...patches.map(p=>p.position.x+cardWidth(p)))+80;
      patches.push(patch);return patch;
    };
    const inputs=boundary(true),outputs=boundary(false);
    const links:Link[]=[];let unresolved=0;
    for(const node of children.get(edges.id)??[]){
      const data=JSON.parse(node.properties_json);
      if(hidden.has(data.fromPort)||hidden.has(data.toPort))continue;
      const from=data.fromPatch===owner.identifier?inputs:byIdentifier.get(data.fromPatch);
      const to=data.toPatch===owner.identifier?outputs:byIdentifier.get(data.toPatch);
      if(!from||!to){unresolved++;continue;}
      const sourcePort=allPorts.get(data.fromPort),targetPort=allPorts.get(data.toPort);
      links.push({from,to,fromPort:String(data.fromPort),toPort:String(data.toPort),sourcePort,targetPort});
    }
    const parent=owner.parent?byId.get(owner.parent):undefined;
    output.push({key:owner.id,document:owner.document,path:owner.pointer,label:parent?.model==='patch_graph_model'?parent.name:owner.name,patches,links,unresolved,connections:edges});
  }
  output.sort((a,b)=>a.document.localeCompare(b.document)||a.path.localeCompare(b.path));
  GRAPH_CACHE.set(project,output);return output;
}
function svgElement<K extends keyof SVGElementTagNameMap>(name:K):SVGElementTagNameMap[K]{return document.createElementNS(SVG,name)}
const patchScalarValues=new WeakMap<SVGSVGElement,ReadonlyMap<string,number>>();
function applyScalarPreview(port:SVGGElement,value:number|undefined){
  const label=port.dataset.portLabel;
  if(!label)return;
  const suffix=value===undefined?'':' · '+String(Number(value.toFixed(4)));
  const text=port.querySelector('text'),hint=port.querySelector('title');
  if(text)text.textContent=short(label+suffix,25);
  if(hint)hint.textContent=label+suffix;
  if(value===undefined)delete port.dataset.runtimeValue;else port.dataset.runtimeValue=String(value);
}
export function setPatchScalarPreview(canvas:SVGSVGElement,values:ReadonlyMap<string,number>){
  patchScalarValues.set(canvas,values);
  for(const port of canvas.querySelectorAll<SVGGElement>('.patch-port[data-port-label]'))
    applyScalarPreview(port,values.get(port.dataset.port!));
}
function short(value:string,limit:number):string{return value.length>limit?value.slice(0,limit-1)+'…':value}
function edgePath(link:Link):string{
  if(link.sourcePort&&link.targetPort){
    const sx=link.from.position.x+cardWidth(link.from),sy=link.from.position.y+portY(link.sourcePort);
    const ex=link.to.position.x,ey=link.to.position.y+portY(link.targetPort),bend=Math.max(36,Math.abs(ex-sx)*.42);
    return 'M '+sx+' '+sy+' C '+(sx+bend)+' '+sy+', '+(ex-bend)+' '+ey+', '+ex+' '+ey;
  }
  const forward=link.to.position.x>=link.from.position.x;
  const sx=forward?link.from.position.x+cardWidth(link.from):link.from.position.x;
  const ex=forward?link.to.position.x:link.to.position.x+cardWidth(link.to);
  const sy=link.from.position.y+HEIGHT/2,ey=link.to.position.y+HEIGHT/2;
  const direction=forward?1:-1,bend=Math.max(36,Math.abs(ex-sx)*0.42);
  return 'M '+sx+' '+sy+' C '+(sx+direction*bend)+' '+sy+', '+(ex-direction*bend)+' '+ey+', '+ex+' '+ey;
}
export function renderPatchGraph(project:Project,selector:HTMLSelectElement,canvas:SVGSVGElement,count:HTMLElement,note:HTMLElement,
  selectedId:string,onSelect:(id:string)=>void,onMove:(id:string,position:[number,number],positionOwner?:string)=>void,
  onWire:(graph:PatchGraphRef,wire:PatchWire)=>void,onDisconnect:(graph:PatchGraphRef,toPatch:string,toPort:string)=>void,
  onAddVariadicInput:(graph:PatchGraphRef,patch:string)=>void,core:CompatibilityCore):void{
  const all=collectGraphs(project,core);
  const nodeCount=all.reduce((total,graph)=>total+graph.patches.length,0),linkCount=all.reduce((total,graph)=>total+graph.links.length,0);
  count.textContent=all.length+' graphs · '+nodeCount.toLocaleString()+' nodes · '+linkCount.toLocaleString()+' links';
  const preferred=selector.value;selector.replaceChildren();
  for(const graph of all){
    const option=document.createElement('option');option.value=graph.key;
    option.textContent=graph.label+' · '+graph.patches.length+' nodes / '+graph.links.length+' links';
    option.title=graph.document+graph.path;selector.append(option);
  }
  selector.disabled=!all.length;
  const active=all.find(graph=>graph.key===preferred)||all[0];
  if(!active){canvas.replaceChildren();note.textContent='No saved patch graph was found in this project.';return;}
  selector.value=active.key;
  const draw=(graph:Graph)=>{
    canvas.replaceChildren();
    const minX=graph.patches.reduce((minimum,patch)=>Math.min(minimum,patch.position.x),graph.patches.length?Infinity:0);
    const minY=graph.patches.reduce((minimum,patch)=>Math.min(minimum,patch.position.y),graph.patches.length?Infinity:0);
    const maxX=graph.patches.reduce((maximum,patch)=>Math.max(maximum,patch.position.x+cardWidth(patch)),graph.patches.length?-Infinity:0);
    const maxY=graph.patches.reduce((maximum,patch)=>Math.max(maximum,patch.position.y+cardHeight(patch)),graph.patches.length?-Infinity:0);
    const boxX=minX-32,boxY=minY-32,boxWidth=Math.max(720,maxX-minX+64),boxHeight=Math.max(180,maxY-minY+64);
    canvas.setAttribute('viewBox',boxX+' '+boxY+' '+boxWidth+' '+boxHeight);
    canvas.setAttribute('width',String(boxWidth));canvas.setAttribute('height',String(boxHeight));canvas.setAttribute('preserveAspectRatio','xMinYMin meet');
    const viewport=canvas.parentElement as HTMLElement;
    const baseWidth=Math.max(720,boxWidth),baseHeight=Math.max(180,boxHeight);
    const savedView=GRAPH_VIEW_STATE.get(graph.key);
    let zoom=savedView?.zoom??1;
    const zoomLabel=document.querySelector<HTMLOutputElement>('#patch-zoom-level');
    const saveView=()=>GRAPH_VIEW_STATE.set(graph.key,{zoom,left:viewport.scrollLeft,top:viewport.scrollTop});
    const updateZoom=()=>{
      canvas.dataset.distant=String(zoom<=.25);
      canvas.style.width=baseWidth*zoom+'px';canvas.style.height=baseHeight*zoom+'px';
      viewport.style.setProperty('--patch-grid-size',patchGridStep*zoom+'px');
      viewport.style.backgroundPosition=(-boxX*zoom)+'px '+(-boxY*zoom)+'px';
      if(zoomLabel)zoomLabel.value=Math.round(zoom*100)+'%';
    };
    const setZoom=(next:number,anchor?:{clientX:number;clientY:number})=>{
      const before=zoom,rect=viewport.getBoundingClientRect();
      const x=anchor?anchor.clientX-rect.left:viewport.clientWidth/2;
      const y=anchor?anchor.clientY-rect.top:viewport.clientHeight/2;
      const left=viewport.scrollLeft+x,top=viewport.scrollTop+y;
      zoom=Math.max(.25,Math.min(2.5,next));updateZoom();
      requestAnimationFrame(()=>{
        const ratio=zoom/before;viewport.scrollLeft=Math.max(0,left*ratio-x);viewport.scrollTop=Math.max(0,top*ratio-y);saveView();
      });
    };
    const zoomOut=document.querySelector<HTMLButtonElement>('#patch-zoom-out');
    const zoomIn=document.querySelector<HTMLButtonElement>('#patch-zoom-in');
    const zoomFit=document.querySelector<HTMLButtonElement>('#patch-zoom-fit');
    if(zoomOut)zoomOut.onclick=()=>setZoom(zoom/1.2);
    if(zoomIn)zoomIn.onclick=()=>setZoom(zoom*1.2);
    const fitGraph=()=>{
      const bounds=viewport.getBoundingClientRect();
      setZoom(Math.min(1,(viewport.clientWidth-24)/baseWidth,(viewport.clientHeight-24)/baseHeight),{clientX:bounds.left,clientY:bounds.top});
      requestAnimationFrame(()=>requestAnimationFrame(()=>{viewport.scrollLeft=0;viewport.scrollTop=0;saveView();}));
    };
    if(zoomFit)zoomFit.onclick=fitGraph;
    viewport.onscroll=saveView;
    updateZoom();
    requestAnimationFrame(()=>{viewport.scrollLeft=savedView?.left??0;viewport.scrollTop=savedView?.top??0;saveView();});
    const defs=svgElement('defs'),marker=svgElement('marker'),arrow=svgElement('path');
    marker.setAttribute('id','patch-graph-arrow');marker.setAttribute('markerWidth','8');marker.setAttribute('markerHeight','7');
    marker.setAttribute('refX','7');marker.setAttribute('refY','3.5');marker.setAttribute('orient','auto');marker.setAttribute('markerUnits','strokeWidth');
    arrow.setAttribute('d','M0,0 L8,3.5 L0,7 Z');arrow.setAttribute('fill','#91a196');marker.append(arrow);defs.append(marker);canvas.append(defs);
    const edgeElements:{link:Link;element:SVGPathElement;hit:SVGPathElement}[]=[];
    for(const link of graph.links){
      const label=(link.sourcePort?.label??link.fromPort)+' → '+(link.targetPort?.label??link.toPort);
      const hit=svgElement('path');hit.classList.add('patch-edge-hit');hit.setAttribute('d',edgePath(link));hit.setAttribute('tabindex','0');
      hit.setAttribute('role','button');hit.setAttribute('aria-label','Wire '+link.from.node.name+' '+label+' to '+link.to.node.name+'. Press Delete to remove.');
      hit.dataset.toPatch=link.to.node.identifier??'';hit.dataset.toPort=link.toPort;
      const hitTitle=svgElement('title');hitTitle.textContent='Select wire · '+link.from.node.name+' ['+label+'] '+link.to.node.name+' · Delete to disconnect';hit.append(hitTitle);
      const path=svgElement('path');path.classList.add('patch-edge');path.setAttribute('d',edgePath(link));if(!link.sourcePort||!link.targetPort)path.setAttribute('marker-end','url(#patch-graph-arrow)');
      const title=svgElement('title');title.textContent=link.from.node.name+' ['+(link.sourcePort?.label??link.fromPort)+'] → '+link.to.node.name+' ['+(link.targetPort?.label??link.toPort)+']';path.append(title);
      canvas.append(hit,path);edgeElements.push({link,element:path,hit});
    }
    for(const patch of graph.patches){
      const group=svgElement('g');group.classList.add('patch-node');if(patch.node.id===selectedId)group.classList.add('selected');
      group.dataset.patchId=patch.node.id;group.setAttribute('transform','translate('+patch.position.x+' '+patch.position.y+')');
      group.setAttribute('role','button');group.setAttribute('tabindex','0');group.setAttribute('aria-label',patch.node.name+', '+patch.node.model);
      const width=cardWidth(patch),background=svgElement('rect');background.setAttribute('width',String(width));background.setAttribute('height',String(cardHeight(patch)));background.setAttribute('rx','5');group.append(background);
      const title=svgElement('title');title.textContent=patch.node.name+' · '+patch.node.model+(patch.savedPosition?'':' · temporary canvas position');group.append(title);
      const label=svgElement('text');label.classList.add('patch-card-title');label.setAttribute('x','10');label.setAttribute('y','24');label.textContent=short(patch.node.name,30);
      if(patch.ports?.length){
        group.dataset.role=patch.style;const header=svgElement('rect');header.classList.add('patch-header');header.setAttribute('width',String(width));header.setAttribute('height','24');header.setAttribute('rx','4');group.append(header);
        label.setAttribute('x',String(width/2));label.setAttribute('y','16');label.setAttribute('text-anchor','middle');
        for(const p of patch.ports){
          const x=p.input?0:width,y=portY(p),port=svgElement('g');port.classList.add('patch-port');port.dataset.port=p.id;
          if(!p.enabled)port.classList.add('unresolved');
          port.setAttribute('role','button');port.setAttribute('tabindex','0');port.setAttribute('aria-label',patch.node.name+' '+(p.input?'input ':'output ')+p.label);
          if(!p.enabled)port.setAttribute('aria-disabled','true');
          const hit=svgElement('circle');hit.setAttribute('cx',String(x));hit.setAttribute('cy',String(y));hit.setAttribute('r','8');hit.setAttribute('fill','transparent');port.append(hit);
          const socket=svgElement('circle');socket.classList.add('patch-socket');socket.setAttribute('cx',String(x));socket.setAttribute('cy',String(y));socket.setAttribute('r','3.5');port.append(socket);
          const text=svgElement('text');text.setAttribute('x',String(p.input?8:width-8));text.setAttribute('y',String(y+3));text.setAttribute('text-anchor',p.input?'start':'end');text.textContent=short(p.label,!isBodyNode(patch.node)&&patch.ports.some(v=>v.input!==p.input&&v.row===p.row)?13:25);port.append(text);
          if(p.id==='100'&&!p.input&&patch.node.model==='template_patch_model'&&JSON.parse(patch.node.properties_json).templateId==='builtin.runtime'){
            const clock=svgElement('text');clock.classList.add('patch-runtime-value');clock.setAttribute('x','8');clock.setAttribute('y',String(y+3));port.append(clock);
          }
          const hint=svgElement('title');
          const incoming=p.input?graph.links.find(edge=>edge.to===patch&&edge.toPort===p.id):undefined;
          hint.textContent=p.label+(p.types.length?' · '+p.types.join(' / '):'')+
            (incoming?' · From '+incoming.from.node.name+' / '+(incoming.sourcePort?.label??incoming.fromPort)+' · Delete to disconnect':'');
          port.append(hint);
          const op=faceOp(patch.node);
          if(!p.input&&op&&(faceVertices[op]||op==='builtin.eye'||op==='builtin.faceTracker'&&p.id==='100'||op==='builtin.group.mouthOpen'&&p.id==='1002')){
            const value=svgElement('text');value.classList.add('patch-runtime-value','face-readout');
            value.dataset.motionPort=patch.node.identifier+'/'+p.id;
            value.setAttribute('x',p.row===0?'40':'8');value.setAttribute('y',String(y+3));
            value.setAttribute('font-size','10');port.append(value);
          }
          if(!p.input&&isBodyNode(patch.node)&&['vec2','number'].includes(String(p.kind))){
            const value=svgElement('text');value.classList.add('patch-runtime-value','body-readout');
            value.dataset.motionPort=patch.node.identifier+'/'+p.id;
            value.setAttribute('x',p.row===0?'49':'9');value.setAttribute('y',String(y+3));
            value.setAttribute('font-size','10');port.append(value);
          }
          if(!p.input&&p.id!=='100'){
            const value=patchScalarValues.get(canvas)?.get(p.id);
            port.dataset.portLabel=p.label;
            if(value!==undefined)applyScalarPreview(port,value);
          }
          group.append(port);
        }
      }else{
        const kind=svgElement('text');kind.classList.add('patch-card-kind');kind.setAttribute('x','10');kind.setAttribute('y','43');kind.textContent=short(patch.node.model.replace(/_patch_model$/,'').replace(/_/g,' '),34);group.append(kind);
      }
      group.append(label);
      if(patch.addVariadicInput){
        const action=svgElement('g');action.classList.add('patch-add-input');action.dataset.patchId=patch.node.id;
        action.setAttribute('role','button');action.setAttribute('tabindex','0');action.setAttribute('aria-label','Add an input to '+patch.node.name);
        const y=cardHeight(patch)-20,background=svgElement('rect');background.setAttribute('x','8');background.setAttribute('y',String(y));background.setAttribute('width','70');background.setAttribute('height','16');background.setAttribute('rx','4');action.append(background);
        const text=svgElement('text');text.setAttribute('x','43');text.setAttribute('y',String(y+11));text.setAttribute('text-anchor','middle');text.textContent='+ Add input';action.append(text);
        const hint=svgElement('title');hint.textContent='Add one Spark variadic input';action.append(hint);group.append(action);
      }
      canvas.append(group);
    }
    const svgPoint=(event:PointerEvent):DOMPoint|undefined=>{
      const matrix=canvas.getScreenCTM();if(!matrix)return;
      const point=canvas.createSVGPoint();point.x=event.clientX;point.y=event.clientY;return point.matrixTransform(matrix.inverse());
    };
    let drag:{id:string;group:SVGGElement;start:DOMPoint;origin:Position;current:Position;moved:boolean}|undefined;
    let pan:{x:number;y:number;left:number;top:number}|undefined;
    const endpoints=new Map(graph.patches.flatMap(patch=>(patch.ports??[]).map(port=>[socketKey(patch,port),{patch,port}] as const)));
    const socket=(e:Element|null)=>{
      const portElement=e?.closest<SVGGElement>('g.patch-port'),group=portElement?.closest<SVGGElement>('g.patch-node');
      const patch=graph.patches.find(item=>item.node.id===group?.dataset.patchId),id=portElement?.dataset.port;
      return patch&&id?endpoints.get((patch.node.identifier??patch.node.id)+'\0'+id):undefined;
    };
    let output:string|undefined,rubber:SVGPathElement|undefined;
    const stopWire=()=>{output=undefined;rubber?.remove();rubber=undefined;};
    const pickPort=(dest:{patch:Patch;port:Port})=>{
      if(!dest||(!graph.connections&&!graph.modernOwner))return;
      if(!dest.port.enabled){note.textContent='This port is visible in the saved graph, but its type is not recovered yet.';return;}
      if(!dest.port.input){
        stopWire();output=socketKey(dest.patch,dest.port);rubber=svgElement('path');rubber.classList.add('patch-wire-drag');canvas.prepend(rubber);
        note.textContent='Connect '+dest.patch.node.name+' '+dest.port.label+' to an input.';return;
      }
      const src=output&&endpoints.get(output);if(!src)return;
      stopWire();
      const matches=typeof src.port.kind==='number'&&typeof dest.port.kind==='number'
        ?sameLegacySignal(src.port.kind,src.port.subtype,dest.port.kind,dest.port.subtype)
        :src.port.types.some(a=>a==='auto'||a==='any'||dest.port.types.some(b=>b==='auto'||b==='any'||normalized(a)===normalized(b)));
      if(!matches){
        note.textContent='These ports have different signal types.';return;
      }
      if(!src.port.enabled){note.textContent='This output port has no recovered Spark type yet.';return;}
      if(!src.patch.node.identifier||!dest.patch.node.identifier)return;
      onWire({document:graph.document,connections:graph.connections,modernOwner:graph.modernOwner},
        {fromPatch:src.patch.node.identifier,fromPort:src.port.id,toPatch:dest.patch.node.identifier,toPort:dest.port.id});
    };
    canvas.onpointerdown=(event:PointerEvent)=>{
      if(event.button!==0)return;const target=event.target;if(!(target instanceof Element))return;
      const variadicButton=target.closest<SVGGElement>('g.patch-add-input');
      if(variadicButton){
        event.preventDefault();event.stopPropagation();
        const patch=graph.patches.find(item=>item.node.id===variadicButton.dataset.patchId);
        if(graph.modernOwner&&patch?.node.identifier)onAddVariadicInput({document:graph.document,connections:graph.connections,modernOwner:graph.modernOwner},patch.node.identifier);
        return;
      }
      const idPort=socket(target);
      if(idPort){event.preventDefault();pickPort(idPort);if(output)canvas.setPointerCapture(event.pointerId);return;}
      stopWire();
      const group=target.closest<SVGGElement>('g.patch-node'),id=group?.dataset.patchId;
      if(!group||!id){
        if(target===canvas){event.preventDefault();try{canvas.setPointerCapture(event.pointerId);}catch{}
          pan={x:event.clientX,y:event.clientY,left:viewport.scrollLeft,top:viewport.scrollTop};viewport.classList.add('is-panning');}
        return;
      }
      const patch=graph.patches.find(item=>item.node.id===id),point=svgPoint(event);if(!patch||!point)return;
      if(isGroupBoundary(patch)){event.preventDefault();onSelect(id);return;}
      event.preventDefault();try{canvas.setPointerCapture(event.pointerId);}catch{}
      drag={id,group,start:point,origin:{...patch.position},current:{...patch.position},moved:false};
    };
    canvas.onpointermove=(event:PointerEvent)=>{
      if(output&&rubber){
        const origin=endpoints.get(output)!,point=svgPoint(event);if(!point)return;
        const x=origin.patch.position.x+cardWidth(origin.patch),y=origin.patch.position.y+portY(origin.port);
        rubber.setAttribute('d','M '+x+' '+y+' C '+(x+40)+' '+y+', '+(point.x-40)+' '+point.y+', '+point.x+' '+point.y);return;
      }
      if(pan){viewport.scrollLeft=pan.left-(event.clientX-pan.x);viewport.scrollTop=pan.top-(event.clientY-pan.y);return;}
      if(!drag)return;const point=svgPoint(event);if(!point)return;
      const dx=point.x-drag.start.x,dy=point.y-drag.start.y;
      const snapped=patchGridPosition(drag.origin.x+dx,drag.origin.y+dy);
      drag.current={x:snapped[0],y:snapped[1]};drag.moved=drag.moved||Math.hypot(dx,dy)>2;
      const patch=graph.patches.find(item=>item.node.id===drag!.id);if(patch)patch.position={...drag.current};
      drag.group.setAttribute('transform','translate('+drag.current.x+' '+drag.current.y+')');
      for(const edge of edgeElements)if(edge.link.from.node.id===drag.id||edge.link.to.node.id===drag.id){const path=edgePath(edge.link);edge.element.setAttribute('d',path);edge.hit.setAttribute('d',path);}
    };
    canvas.onpointerup=(event:PointerEvent)=>{
      if(output){
        if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);
        const target=socket(document.elementFromPoint(event.clientX,event.clientY));
        if(target?.port.input)pickPort(target);
        return;
      }
      if(pan){pan=undefined;viewport.classList.remove('is-panning');
        try{if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);}catch{}
        saveView();return;}
      if(!drag)return;const current=drag;drag=undefined;
      try{if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);}catch{}
      const patch=graph.patches.find(p=>p.node.id===current.id);
      if(current.moved)onMove(current.id,[Math.round(current.current.x),Math.round(current.current.y)],patch?.positionOwner?.id);else onSelect(current.id);
    };
    canvas.onpointercancel=()=>{pan=undefined;viewport.classList.remove('is-panning');drag=undefined;stopWire();draw(graph);};
    canvas.onwheel=(event:WheelEvent)=>{event.preventDefault();setZoom(zoom*Math.exp(-event.deltaY*.001),event);};
    canvas.onkeydown=(event:KeyboardEvent)=>{
      const target=event.target;if(!(target instanceof Element))return;
      const variadicButton=target.closest<SVGGElement>('g.patch-add-input');
      if(variadicButton&&(event.key==='Enter'||event.key===' ')){
        event.preventDefault();const patch=graph.patches.find(item=>item.node.id===variadicButton.dataset.patchId);
        if(graph.modernOwner&&patch?.node.identifier)onAddVariadicInput({document:graph.document,connections:graph.connections,modernOwner:graph.modernOwner},patch.node.identifier);
        return;
      }
      if(event.key==='+'||event.key==='='){event.preventDefault();setZoom(zoom*1.2);return;}
      if(event.key==='-'){event.preventDefault();setZoom(zoom/1.2);return;}
      if(event.key==='0'){event.preventDefault();fitGraph();return;}
      if(event.key==='Escape'&&output){event.preventDefault();stopWire();draw(graph);return;}
      const edge=target.closest<SVGPathElement>('.patch-edge-hit');
      if(edge&&(event.key==='Delete'||event.key==='Backspace')){
        const toPatch=edge.dataset.toPatch,toPort=edge.dataset.toPort;
        if(toPatch&&toPort){event.preventDefault();onDisconnect({document:graph.document,connections:graph.connections,modernOwner:graph.modernOwner},toPatch,toPort);}
        return;
      }
      const idPort=socket(target);if(idPort){
        if((event.key==='Delete'||event.key==='Backspace')&&(graph.modernOwner||graph.connections)&&idPort.port.input&&idPort.patch.node.identifier&&
           graph.links.some(edge=>edge.to===idPort.patch&&edge.toPort===idPort.port.id)){
          event.preventDefault();stopWire();
          onDisconnect({document:graph.document,modernOwner:graph.modernOwner,connections:graph.connections},idPort.patch.node.identifier,idPort.port.id);
          return;
        }
        if(event.key==='Enter'||event.key===' '){event.preventDefault();pickPort(idPort);}
        return;
      }
      const group=target.closest<SVGGElement>('g.patch-node'),id=group?.dataset.patchId;if(!group||!id)return;
      if(event.key==='Enter'||event.key===' '){event.preventDefault();onSelect(id);return;}
      const deltas:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
      const delta=deltas[event.key];if(!delta)return;event.preventDefault();
      const patch=graph.patches.find(item=>item.node.id===id);if(!patch)return;
      if(isGroupBoundary(patch))return;
      const snap=viewport.closest<HTMLElement>('#patch-editor')?.dataset.snap==='true';
      const step=snap?patchGridStep*(event.shiftKey?5:1):event.shiftKey?25:5;
      onMove(id,patchGridPosition(patch.position.x+delta[0]*step,patch.position.y+delta[1]*step),patch.positionOwner?.id);
    };
    const temporary=graph.patches.filter(patch=>!patch.savedPosition).length;
    const playback=project.patch_playback;
    const activeMaterials=Object.keys(playback?.materials??{}).length;
    const activeTaps=Object.keys(playback?.tap_visibility??{}).length;
    note.textContent=graph.links.length+' saved links. '+(temporary?temporary+' nodes use temporary positions. ':'');
      if(activeMaterials||activeTaps)note.textContent+='Project playback: '+activeMaterials+' patched material'+(activeMaterials===1?'':'s')+', '+activeTaps+' tap-controlled object'+(activeTaps===1?'':'s')+'.';
    if(graph.unresolved)note.textContent+=' '+graph.unresolved+' links have unresolved endpoints.';
  };
  selector.onchange=()=>{const graph=all.find(item=>item.key===selector.value);if(graph)draw(graph);};
  draw(active);
}
