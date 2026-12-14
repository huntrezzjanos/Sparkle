import type {Project,SceneNode} from './core';
import {readLegacyBlock} from './legacy-block-scale';
import {compileLegacySignals,type LegacyComponent} from './legacy-typed-graph';

type Component=LegacyComponent;
type Input=Component['inputs'][number];
const props=(n:SceneNode)=>JSON.parse(n.properties_json);
const params=(c:Component)=>JSON.parse(c.parameters);
function patchId(n:SceneNode,kind:string){
  if(!n.identifier?.startsWith('patch_model:'))throw Error('Missing source patch identifier.');
  return kind+'_patch_model:'+n.identifier.slice('patch_model:'.length);
}
function tagOf(port:SceneNode){
  // Legacy definitions store signed 64-bit JSON numbers. The same bits
  // become unsigned decimal strings when Studio migrates the patch graph.
  const tag=readLegacyBlock(port.properties_json).portTag;
  if(port.model!=='block_port_model'||!tag||!/^[-]?\d{1,20}$/.test(tag))throw Error('Invalid block port tag.');
  const n=BigInt(tag);
  if(n<-(1n<<63n)||n>=(1n<<64n))throw Error('Oversized block port tag.');
  return BigInt.asUintN(64,n).toString();
}
function only<T>(rows:T[],what:string):T{
  if(rows.length!==1)throw Error('Missing or ambiguous '+what+'.');
  return rows[0];
}
function input(name:string,componentIdentifier:string,portName:string):Input{
  return {identifier:'',name,modelName:'inputPort',connection:{componentIdentifier,modelName:'connection',portName}};
}

// Native v102 imports replace the three hidden per-axis rotation multipliers
// with one vector multiplier before unpacking. Carry the actual three factors
// rather than baking an assumed degree conversion into a changing signal.
function vectorizeRotation(rows:Map<string,Component>,group:Component[],id:string,variadic:boolean){
  const unpack=only(group.filter(c=>c.type==='builtin.pointSignal'),'rotation unpack');
  const factors:number[]=[];
  const usage=(c:Component)=>Array.from(rows.values()).flatMap(r=>r.inputs).filter(i=>i.connection.componentIdentifier===c.identifier).length;
  if(usage(unpack)!==3)throw Error('Shared rotation source requires independent scalar signals.');
  for(const axis of ['x','y','z']){
    const target=only(group.filter(c=>c.type==='builtin.sceneObjectRotation'+axis.toUpperCase()),'rotation target');
    const signal=target.inputs[0].connection;
    const mul=rows.get(signal.componentIdentifier);
    if(!mul||!group.includes(mul)||mul.type!=='builtin.binaryScalarMulOperator'||usage(mul)!==1||
       signal.portName!=='result'||mul.inputs[0].connection.componentIdentifier!==unpack.identifier||
       mul.inputs[0].connection.portName!==axis)throw Error('Unrecognized rotation path.');
    const factor=rows.get(mul.inputs[1].connection.componentIdentifier);
    if(!factor||factor.type!=='builtin.constantScalarSignal'||usage(factor)!==1||
       !Number.isFinite(params(factor).value))throw Error('Rotation scale must be an independent scalar.');
    factors.push(params(factor).value);
    target.inputs[0].connection={...mul.inputs[0].connection};
    rows.delete(mul.identifier);rows.delete(factor.identifier);
  }
  const source=unpack.inputs[0].connection;
  const stub='stub:'+id+'&2';
  rows.set(stub,{identifier:stub,name:stub,type:'builtin.constantVec3Signal',modelName:'component',
    parameters:JSON.stringify({value:factors}),inputs:[]});
  rows.set(id,{identifier:id,name:id,type:variadic?'builtin.variadicMathMul':'builtin.binaryScalarMulOperator',
    modelName:'component',parameters:JSON.stringify(variadic?{inputsCount:2}:{}),
    inputs:[input(variadic?'value1':'left',source.componentIdentifier,source.portName),input(variadic?'value2':'right',stub,'signal')]});
  unpack.inputs=[input('point',id,variadic?'output':'result')];
}

/** Compile a legacy block's own graph. Outer host overrides and declared port
 * defaults belong to the parent and the blockInputs table respectively. */
export function legacyMakeupComponents(block:Project):LegacyComponent[]{
  const version=block.versions[0];
  if(block.versions.length!==1||![72,82,102].includes(version))throw Error('Unsupported legacy block version.');
  const graph=only(block.nodes.filter(n=>n.model==='patch_graph_model'),'legacy block graph');
  const nodes=block.nodes.filter(n=>n.document===graph.document);
  const byId=new Map(nodes.map(n=>[n.id,n])),records=new Map(nodes.map(n=>[n.identifier,n]));
  const all=compileLegacySignals(block,graph);
  const rows=new Map(all.map(c=>[c.identifier,c]));
  const patches=nodes.filter(n=>n.model==='patch_model');
  const wrappers=patches.filter(n=>!props(n).prototype);
  const names=new Map<string,string>(),tags=new Map<string,string>();
  const rotations=new Map<SceneNode,Component[]>();
  for(const c of all){
    if(c.identifier.startsWith('stub:'))continue;
    const patch=records.get(c.identifier)!;
    const parent=byId.get(byId.get(patch.parent??'')?.parent??'');
    const op=c.type.slice('builtin.'.length);
    const model=props(patch).dataModelIdentifier;
    if(op==='blockInputInside'||op==='blockOutputInside'){
      const port=records.get(model);
      if(!port)throw Error('Missing block socket.');
      const tag=tagOf(port),isInput=op==='blockInputInside';
      const proxies=wrappers.filter(n=>isInput?props(n).propertyIdentifier==='blockInputInside':
        props(n).propertyIdentifier==='blockOutputInsideProxy'&&props(n).dataModelIdentifier===model);
      if(!isInput&&!proxies.length){
        const local=rows.get(c.inputs[0].connection.componentIdentifier);
        // A disconnected legacy declaration has no device setter. A wired
        // port with a similar display name can still have its own setter.
        if(local?.type==='builtin.constantScalarSignal'&&params(local).value===0&&
           local.identifier==='stub:'+c.inputs[0].identifier){
          rows.delete(local.identifier);rows.delete(c.identifier);continue;
        }
      }
      const proxy=!isInput&&!proxies.length&&version===72?patch:only(proxies,'port proxy');
      names.set(c.identifier,patchId(proxy,isInput?'producer':'consumer')+'~'+tag);
      tags.set(c.identifier,tag);
      const {name,type}=params(c);
      c.parameters=JSON.stringify({name,type});
    }else if(op==='shaders.diffuseTextureSlot'){
      names.set(c.identifier,patchId(patch,'consumer'));
    }else if(parent){
      const group=props(parent).prototype;
      if(group==='builtin.group.rotation'){
        const list=rotations.get(parent)??[];list.push(c);rotations.set(parent,list);
        if(op==='binaryScalarMulOperator')continue;
      }
      if(/^builtin\.group\.(position|rotation|scale)$/.test(group)){
        const axis=/^sceneObject(Position|Rotation|Scale)([XYZ])$/.exec(op);
        if(!axis&&op!=='pointSignal')throw Error('Unsupported transform component '+op);
        names.set(c.identifier,patchId(parent,'consumer')+'_'+(axis?'XYZ'.indexOf(axis[2])+1:0));
        if(axis)tags.set(c.identifier,'2');
      }else if(group==='builtin.group.pack'||group==='builtin.group.shaderVectorUnpack'){
        const siblings=patches.filter(p=>p.parent===patch.parent&&props(p).prototype===c.type);
        names.set(c.identifier,patchId(parent,'template')+'_'+siblings.indexOf(patch));
      }
    }
  }
  for(const [parent,group] of rotations)vectorizeRotation(rows,group,patchId(parent,'consumer')+'_4',version===102);
  for(const c of rows.values()){
    const id=names.get(c.identifier)??c.identifier;
    for(const [i,p] of c.inputs.entries()){
      p.identifier=id+'&'+(tags.get(c.identifier)??String(i+1));
      const from=p.connection.componentIdentifier;
      if(from.startsWith('stub:')&&!names.has(from))names.set(from,'stub:'+p.identifier);
    }
  }
  const used=new Set<string>(),active=new Set<string>(),ordered:LegacyComponent[]=[];
  function visit(c:Component){
    if(used.has(c.identifier))return;
    if(active.has(c.identifier))throw Error('Cyclic block component graph.');
    active.add(c.identifier);
    const id=names.get(c.identifier)??c.identifier;
    for(const p of c.inputs){
      const from=p.connection.componentIdentifier,dep=rows.get(from);
      if(!dep)throw Error('Unresolved block signal '+from);
      visit(dep);
      p.connection.componentIdentifier=names.get(from)??from;
    }
    active.delete(c.identifier);used.add(c.identifier);
    ordered.push({...c,identifier:id,name:id});
  }
  for(const c of rows.values())visit(c);
  if(new Set(ordered.map(c=>c.identifier)).size!==ordered.length)throw Error('Duplicate compiled component identity.');
  return ordered;
}
