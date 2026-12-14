import {strFromU8,unzipSync} from 'fflate';
import type {CompatibilityCore,Project,SceneNode} from './core';
import {assetBytes} from './compiled-values';
import {mirroredProgress} from './animation-progress';
import {transitionLabels,transitionProgress} from './patch-signals';

type Triple=[number,number,number];
type Quad=[number,number,number,number];
type Value=number|boolean|Triple|Quad;
interface Row {
  modelName?:string;identifier?:string;prototype?:string;children?:Row[];isBlockDocument?:boolean;
  name?:string;type?:number;rawSubtype?:number;widgetStyle?:number;
  minimumValue?:{value?:unknown};maximumValue?:{value?:unknown};
  portTag?:string;fromPort?:string;toPort?:string;fromPatch?:string;toPatch?:string;
  dataModelIdentifier?:string;defaultValue?:{type?:number;value?:unknown};enumOptions?:string[];
  valuesMap?:Record<string,{type?:number;value?:unknown}>;
}
interface Port {id:string;owner:Row;row:Row;input:boolean}
interface Expression {type:'float'|'bool'|'vec3'|'vec4';animated:boolean;sample:(seconds:number)=>Value}
export interface BlockScaleSignal {animated:boolean;sample:(seconds:number)=>Triple}
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&Number.isFinite(Math.fround(v));
function requireOne<T>(rows:T[],description:string):T{
  if(rows.length!==1)throw Error('Ambiguous or missing '+description);
  return rows[0];
}
const children=(row:Row,name:string)=>(row.children??[]).filter(n=>n.modelName===name);
function records(row:Row,group:string){return requireOne(children(row,group),group).children??[];}
function constant(type:number|undefined,v:unknown):Expression{
  if(type===0&&finite(v))return {type:'float',animated:false,sample:()=>v};
  if(type===4&&typeof v==='boolean')return {type:'bool',animated:false,sample:()=>v};
  if(type===2&&Array.isArray(v)&&v.length===3&&v.every(finite))return {type:'vec3',animated:false,sample:()=>v as Triple};
  if(type===3&&Array.isArray(v)&&v.length===4&&v.every(finite))return {type:'vec4',animated:false,sample:()=>v as Quad};
  throw Error('Unsupported legacy value type');
}
function fixed<T extends Value>(v:Expression,type:Expression['type']):T{
  if(v.animated||v.type!==type)throw Error('A static '+type+' input is required');
  return v.sample(0) as T;
}
function numOp(a:Expression,b:Expression,op:(a:number,b:number)=>number):Expression{
  if(a.type==='bool'||b.type==='bool')throw Error('Invalid arithmetic input');
  if(a.type!=='float'&&b.type!=='float'&&a.type!==b.type)throw Error('Incompatible arithmetic vectors');
  const type=a.type==='float'?b.type:a.type;
  const sample=(s:number)=>{
    const x=a.sample(s) as number|Triple|Quad,y=b.sample(s) as number|Triple|Quad;
    if(typeof x==='number'&&typeof y==='number')return op(x,y);
    return Array.from({length:type==='vec4'?4:3},(_,i)=>op(typeof x==='number'?x:x[i],typeof y==='number'?y:y[i])) as Triple|Quad;
  };
  if(!a.animated&&!b.animated)return constant(type==='vec4'?3:type==='vec3'?2:0,sample(0));
  return {type,animated:true,sample};
}
function unsignedTag(value:unknown){
  if(typeof value!=='string'||!/^[-]?\d{1,20}$/.test(value))throw Error('Invalid block tag');
  const i=BigInt(value);if(i<-(1n<<63n)||i>=(1n<<64n))throw Error('Oversized block tag');
  return BigInt.asUintN(64,i).toString();
}
/** Quote only numeric values belonging to a portTag property, skipping other
 * JSON strings as complete tokens. Legacy tags exceed IEEE-754 precision. */
export function readLegacyBlock(text:string):Row{
  const protectedTags=text.replace(/("portTag"\s*:\s*)(-?\d+)(?=\s*[,}])|"(?:\\[\s\S]|[^"\\])*"/g,
    (literal,key,tag)=>key?key+'"'+tag+'"':literal);
  return JSON.parse(protectedTags) as Row;
}
function legacyBlockOutput(root:Row,tag:string,overrides:Record<string,{t:string;v:unknown}>):Expression{
  if(root.isBlockDocument!==true)throw Error('Expected a legacy block document');
  const graph=requireOne(records(root,'patch_graphs_model').filter(n=>n.modelName==='patch_graph_model'),'legacy graph');
  const block=requireOne(children(requireOne(children(root,'scene'),'scene'),'block_root_object_model'),'block root');
  const definitions=records(block,'block_inputs_model');
  const output=requireOne(records(block,'block_outputs_model').filter(x=>x.modelName==='block_port_model'&&unsignedTag(x.portTag)===unsignedTag(tag)),'block output');
  const ports=new Map<string,Port>(),patches=new Map<string,Row>(),connections:Row[]=[];
  const collect=(parent:Row)=>{
    for(const container of children(parent,'connections_model'))connections.push(...(container.children??[]));
    const nested=parent===graph?(parent.children??[]):children(parent,'patches_model').flatMap(n=>n.children??[]);
    for(const node of nested.filter(n=>n.modelName==='patch_model')){
      if(!node.identifier||patches.has(node.identifier)||patches.size>4096)throw Error('Invalid graph member');
      patches.set(node.identifier,node);
      for(const [group,input] of [['patch_input_ports_model',true],['patch_output_ports_model',false]] as const){
        for(const port of records(node,group)){
          if(port.modelName!=='port_model'||!port.identifier||ports.has(port.identifier)||typeof port.portTag!=='string')throw Error('Invalid saved port');
          ports.set(port.identifier,{id:port.identifier,row:port,owner:node,input});
        }
      }
      collect(node);
    }
  };
  collect(graph);
  const wires=new Map<string,string>();
  for(const edge of connections){
    const from=ports.get(edge.fromPort??''),to=ports.get(edge.toPort??'');
    if(!from||!to||wires.has(to.id)||from.owner.identifier!==edge.fromPatch||to.owner.identifier!==edge.toPatch)throw Error('Ambiguous saved wire');
    wires.set(to.id,from.id);
  }
  const input=(p:Row,n:string)=>requireOne(records(p,'patch_input_ports_model').filter(port=>port.portTag===n),'input '+n).identifier!;
  const value=(port:Port)=>graph.valuesMap?.[port.id]??port.row.defaultValue;
  const active=new Set<string>(),memo=new Map<string,Expression>();
  function terminal(id:string):Port{
    const seen=new Set<string>();
    while(true){
      if(seen.has(id)||seen.size>192)throw Error('Cyclic or overly deep block connection');
      seen.add(id);const p=ports.get(id);if(!p)throw Error('Missing saved port');
      const from=wires.get(id);if(from){id=from;continue;}
      if(!p.input&&(p.owner.prototype==='builtin.group.input'||p.owner.prototype==='builtin.group.output')){
        id=requireOne(records(p.owner,'patch_input_ports_model'),'forwarded port').identifier!;continue;
      }
      return p;
    }
  }
  function read(id:string):Expression{
    const port=terminal(id),key=port.id,cached=memo.get(key);if(cached)return cached;
    if(active.has(key)||active.size>48)throw Error('Cyclic block computation');
    active.add(key);
    try{
      const n=port.owner, arg=(tag:string)=>read(input(n,tag));
      let result:Expression;
      if(port.input){const v=value(port);result=constant(v?.type,v?.value);}
      else{
        if(port.row.portTag!=='100')throw Error('Unsupported output socket');
        switch(n.prototype){
          case 'builtin.blockInputInside': {
            const d=requireOne(definitions.filter(x=>x.modelName==='block_port_model'&&x.identifier===n.dataModelIdentifier),'block input');
            if(!d.identifier?.startsWith('block_port_model:'))throw Error('Invalid block input identity');
            const tagPort=ports.get(input(n,'1'))!,valuePort=ports.get(input(n,'3'))!;
            const binding=value(tagPort);
            if(wires.has(tagPort.id)||wires.has(valuePort.id)||binding?.type!==6||binding.value!==d.identifier)throw Error('Unresolved block input binding');
            const saved=value(valuePort),definition=d.defaultValue;
            if(saved?.type!==definition?.type||JSON.stringify(saved?.value)!==JSON.stringify(definition?.value))throw Error('Inconsistent block input default');
            const k='block_input_port_model:'+d.identifier.slice('block_port_model:'.length),v=overrides[k];
            if(v&&v.t!==({0:'double',2:'vec3',3:'vec4',4:'bool'} as Record<number,string>)[definition!.type!])throw Error('Block input override type differs');
            result=constant(definition?.type,v?v.v:definition?.value);break;
          }
          case 'builtin.IfThenElseOperator':result=arg(fixed<boolean>(arg('1'),'bool')?'2':'3');break;
          case 'builtin.pointPack':{
            const channels=['1','2','3'].map(arg);
            if(channels.some(c=>c.type!=='float'))throw Error('Expected 3 scalar inputs for a point.');
            result={type:'vec3',animated:channels.some(c=>c.animated),sample:t=>channels.map(c=>c.sample(t)) as Triple};
            break;
          }
          case 'builtin.binaryScalarAddOperator':result=numOp(arg('1'),arg('2'),(a,b)=>a+b);break;
          case 'builtin.binaryScalarMulOperator':result=numOp(arg('1'),arg('2'),(a,b)=>a*b);break;
          case 'builtin.binaryScalarDivOperator': {
            const denom=fixed<number>(arg('2'),'float');if(denom===0)throw Error('Zero divisor');
            result=numOp(arg('1'),constant(0,denom),(a,b)=>a/b);break;
          }
          case 'builtin.timeDriverWithEnabled':{
            if(!fixed<boolean>(arg('2'),'bool')||!fixed<boolean>(arg('4'),'bool')||
               fixed<boolean>(arg('5'),'bool')||fixed<boolean>(arg('6'),'bool'))throw Error('Unsupported driver timing or reset');
            // Quick Animation stores the duration as 1 / Frequency or
            // 2 / Speed. The saved sliders include zero. Evaluate that
            // boundary as zero elapsed cycles, without admitting division
            // by zero as a value elsewhere in the graph. Keep the sampler
            // and subsequent offset/gesture wires connected.
            const durationPort=terminal(input(n,'1')),divide=durationPort.owner;
            if(!durationPort.input&&durationPort.row.portTag==='100'&&divide.prototype==='builtin.binaryScalarDivOperator'){
              const ratePort=terminal(input(divide,'2')),producer=ratePort.owner;
              if(!ratePort.input&&producer.prototype==='builtin.blockInputInside'&&fixed<number>(read(ratePort.id),'float')===0){
                const definition=requireOne(definitions.filter(d=>d.identifier===producer.dataModelIdentifier),'driver rate');
                const metadata=requireOne(children(definition,'port_value_type_info_model'),'driver range');
                const span=fixed<number>(read(input(divide,'1')),'float');
                if(metadata.type===0&&metadata.minimumValue?.value===0&&span>0){
                  result=constant(0,0);break;
                }
              }
            }
            const duration=fixed<number>(arg('1'),'float'),mirror=fixed<boolean>(arg('3'),'bool');
            if(!(duration>0))throw Error('Invalid loop duration');
            result={type:'float',animated:true,sample:s=>mirroredProgress(s,duration,true,mirror)};break;
          }
          case 'builtin.animation':{
            const progress=arg('1'),socket=terminal(input(n,'2')),s=socket.owner;
            if(progress.type!=='float'||socket.input||socket.row.portTag!=='100'||s.prototype!=='builtin.sampler')throw Error('Unsupported animation sampler');
            const start=fixed<Triple>(read(input(s,'1')),'vec3'),end=fixed<Triple>(read(input(s,'2')),'vec3');
            const selection=terminal(input(s,'3')),ordinal=value(selection);
            const definition=ports.get(input(s,'3'))!.row;
            const labels=requireOne(children(definition,'port_metadata_model'),'sampler metadata').enumOptions;
            const index=ordinal?.value;
            if(!selection.input||ordinal?.type!==5||typeof index!=='number'||!Number.isInteger(index)||
              !transitionLabels[index]||labels?.[index]!==transitionLabels[index])throw Error('Unknown animation curve');
            result={type:'vec3',animated:progress.animated,sample:seconds=>{
              const u=transitionProgress(progress.sample(seconds) as number,index);
              return start.map((x,i)=>x+(end[i]-x)*u) as Triple;
            }};break;
          }
          default:throw Error('Unsupported legacy operation');
        }
      }
      memo.set(key,result);return result;
    }finally{active.delete(key);}
  }
  const sink=requireOne([...patches.values()].filter(p=>p.prototype==='builtin.blockOutputInside'&&p.dataModelIdentifier===output.identifier),'block output setter');
  return read(input(sink,'100'));
}
export function scaleFromLegacyBlock(root:Row,tag:string,overrides:Record<string,{t:string;v:unknown}>):BlockScaleSignal{
  const expr=legacyBlockOutput(root,tag,overrides);
  if(expr.type!=='vec3')throw Error('The bound block output is not a vector');
  return {animated:expr.animated,sample:s=>expr.sample(s) as Triple};
}

export function staticBlockOutput(project:Project,core:CompatibilityCore,instance:SceneNode,tag:string,owner:string){
  const source=packagedBlockDefinition(project,core,instance,owner);
  if(!source)throw Error('Missing block definition for '+instance.name);
  const overrides=JSON.parse(instance.properties_json).customPortValues??{};
  const signal=legacyBlockOutput(source,tag,overrides);
  if(signal.animated)throw Error('Animated block output requires a time input.');
  return signal.sample(0);
}

const sources=new WeakMap<Project,Map<string,Row|undefined>>();
export function packagedBlockDefinition(project:Project,core:CompatibilityCore,instance:SceneNode,assetDocument=instance.document){
  if(!project.package)return;
  const assets=project.nodes.filter(n=>n.document===assetDocument&&n.model==='block_model').map(n=>JSON.parse(n.properties_json))
    .filter(a=>Array.isArray(a.instances)&&a.instances.filter((id:unknown)=>id===instance.identifier).length>0);
  if(assets.length!==1||assets[0].instances.filter((id:unknown)=>id===instance.identifier).length!==1)return;
    const location=assets[0].assetLocator??assets[0].referenceLocator?.path;
    if(typeof location!=='string'||!location.toLowerCase().endsWith('.arblock')||assets[0].excludeFromPackage===true)return;
  try{
    let documents=sources.get(project);if(!documents)sources.set(project,documents=new Map());
    if(!documents.has(location)){
      documents.set(location,undefined);
      const file=core.packageAssets(project.package,[location])[location];
      if(!file||file.bytes<=0||file.bytes>4*1024*1024)return;
      const bytes=assetBytes(file.data_hex);if(file.bytes!==bytes.length)return;
        if(bytes[0]!==80||bytes[1]!==75){
          const doc=readLegacyBlock(strFromU8(bytes).replace(/^\uFEFF/,''));
          documents.set(location,doc);return doc;
        }
        let matches=0;const archive=unzipSync(bytes,{filter:item=>{
        if(item.name!=='main.json')return false;
        matches++;return item.originalSize>0&&item.originalSize<=8*1024*1024;
      }});
      if(matches!==1||!archive['main.json'])return;
      const original=readLegacyBlock(strFromU8(archive['main.json']));
      documents.set(location,original);
    }
    return documents.get(location);
  }catch{return;}
}
export function packagedBlockScale(project:Project,core:CompatibilityCore,instance:SceneNode,tag:string,assetDocument=instance.document):BlockScaleSignal|undefined{
  try{
    const source=packagedBlockDefinition(project,core,instance,assetDocument);
    const values=JSON.parse(instance.properties_json).customPortValues??{};
    if(!source||!values||typeof values!=='object'||Array.isArray(values))return;
    return scaleFromLegacyBlock(source,tag,values);
  }catch{return;}
}
// The legacy Pack node carries a vector. Its destination determines the units.
export const packagedBlockVector=packagedBlockScale;
export type BlockVectorSignal=BlockScaleSignal;

