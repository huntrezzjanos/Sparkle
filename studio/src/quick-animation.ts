import {strFromU8,unzipSync} from 'fflate';
import {md5} from '@noble/hashes/legacy';
import {bytesToHex} from '@noble/hashes/utils';
import type {CompatibilityCore,Project} from './core';
import {assetBytes} from './compiled-values';
import {readLegacyBlock} from './legacy-block-scale';
import {editableGraph} from './variadic-patch-authoring';
import {patchProgramOwner} from './patch-program-owner';
import {mainSourceScene} from './source-scene';
import {nativeId} from './native-asset-package';

type Row=Record<string,any>;
const children=(p:Row,model:string):Row[]=>(p.children??[]).filter((v:Row)=>v.modelName===model);
function check(ok:unknown):asserts ok{
  if(!ok)throw Error('Unrecognized Quick Animation wiring. The original patch asset is unchanged.');
}
function single(p:Row,model:string):Row{
  const found=children(p,model);check(found.length===1);return found[0];
}
const list=(p:Row,model:string):Row[]=>single(p,model).children??[];
const inputs=(p:Row)=>list(p,'patch_input_ports_model');
const outputs=(p:Row)=>list(p,'patch_output_ports_model');
const point=(v:unknown):v is number[]=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite);
function tag(port:Row){
  check(typeof port.portTag==='string'&&/^-?\d{1,20}$/.test(port.portTag));
  const n=BigInt(port.portTag);check(n>=-(1n<<63n)&&n<(1n<<64n));return BigInt.asUintN(64,n).toString();
}
function value(saved:Row){
  const v=saved.value;
  if(saved.type===4&&typeof v==='boolean')return {t:'bool',v};
  if(saved.type===2&&Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))return {t:'vec3',v};
  if(saved.type===0&&Number.isFinite(v))return {t:'double',v};
  if(saved.type===5&&Number.isSafeInteger(v))return {t:'int',v};
  throw Error('Unsupported Quick Animation value.');
}

// In legacy groups the input and output forwarding nodes have local tags
// 1/2. Only their boundary wires tell us which public 64-bit tag to expose.
function wiring(root:Row){
  const members=list(root,'patches_model'),ports=new Map<string,{patch:Row;port:Row;input:boolean}>();
  const ids=new Set<string>(),destinations=new Set<string>();
  for(const patch of [root,...members]){
    check(patch.modelName==='patch_model'&&patch.identifier&&!ids.has(patch.identifier));
    ids.add(patch.identifier);
    for(const input of [true,false]){
      const seen=new Set<string>();
      for(const port of input?inputs(patch):outputs(patch)){
        check(port.modelName==='port_model'&&port.identifier&&!ports.has(port.identifier)&&!seen.has(tag(port)));
        ports.set(port.identifier,{patch,port,input});seen.add(tag(port));
      }
    }
  }
  const links=list(root,'connections_model').map(w=>{
    const from=ports.get(w.fromPort),to=ports.get(w.toPort);
    check(w.modelName==='connection_model'&&from&&to&&from.patch.identifier===w.fromPatch&&to.patch.identifier===w.toPatch&&
      from.input===(from.patch===root)&&to.input!==(to.patch===root)&&!destinations.has(w.toPort));
    destinations.add(w.toPort);
    return {from,to};
  });
  const boundary=new Map<Row,Row>();
  for(const {from,to} of links){
    if(from.patch!==root&&to.patch!==root)continue;
    const input=from.patch===root,p=input?to:from,outer=input?from:to;
    check(!boundary.has(p.patch)&&p.patch.prototype===(input?'builtin.group.input':'builtin.group.output')&&
      tag(p.port)===(input?'1':'2')&&inputs(p.patch).length===1&&outputs(p.patch).length===1);
    boundary.set(p.patch,outer.port);
  }
  check(new Set(boundary.values()).size===inputs(root).length+outputs(root).length);
  const edges=links.filter(r=>r.from.patch!==root&&r.to.patch!==root);
  return {members,edges,boundary};
}

// Fold an expanded built-in only when its original internal wires match.
// These are the three saved groups in the v95 AR Library master.
const builtin:Record<string,string[]>={
  'builtin.group.pack':['1>pointPack:1','2>pointPack:2','3>pointPack:3','pointPack:100>100'],
  'builtin.group.loopAnimation':['101>timeDriverWithEnabled:4','102>timeDriverWithEnabled:1',
    '103>timeDriverWithEnabled:3','104>timeDriverWithEnabled:5','timeDriverWithEnabled:100>1001','timeDriverWithEnabled:102>1002'],
  'builtin.group.transition':['101>animation:1','102>sampler:1','103>sampler:2','104>sampler:3',
    'sampler:100>animation:2','animation:100>1001']
};
function verifyGroup(patch:Row,read:(p:Row)=>Row){
  const {members,boundary,edges}=wiring(patch);
  const label=(p:{patch:Row;port:Row})=>boundary.has(p.patch)?tag(boundary.get(p.patch)!):p.patch.prototype.slice(8)+':'+tag(p.port);
  const wires=edges.map(e=>label(e.from)+'>'+label(e.to)),expected=builtin[patch.prototype];
  check(wires.length===expected.length&&expected.every(edge=>wires.includes(edge)));
  const inner=members.filter(p=>!boundary.has(p));
  check(inner.length===(patch.prototype==='builtin.group.transition'?2:1)&&inner.every(p=>p.prototype.startsWith('builtin.')&&!list(p,'patches_model').length));
  if(patch.prototype==='builtin.group.loopAnimation'){
    const standby=(n:string)=>read(inputs(inner[0]).find(r=>tag(r)===n)!);
    check(standby('2').value===true&&standby('6').value===false);
  }
}

function translate(graph:Row,position:[number,number]){
  const root=single(graph,'patch_model');
  check(graph.modelName==='patch_graph_model'&&graph.version?.prod===95&&point(position));
  const {members,boundary,edges}=wiring(root);
  check(inputs(root).length===9&&outputs(root).length===3&&edges.length===30);
  const read=(p:Row)=>graph.valuesMap?.[p.identifier]??p.defaultValue;
  const id=nativeId('patch_group_model'),patches:Row[]=[],ports:Row[]=[],comments:Row[]=[];
  const newId=new Map<Row,string>(),portRows=new Map<Row,Row>();
  for(const patch of members){
    const kind=patch.prototype,meta=single(patch,'patch_metadata_model'),name=patch.name;
    check(typeof name==='string'&&point(meta.position));
    const fields={name,position:meta.position};
    if(boundary.has(patch)){
      const port=boundary.get(patch)!,input=kind==='builtin.group.input';
      const modelName=input?'patch_input_port_model':'patch_output_port_model';
      const identifier=nativeId('port_forwarding_patch_model');
      const type=single(port,'port_value_type_info_model').type;
      check(input?(type===0||type===4):type===2);
      const row={identifier:nativeId(modelName),modelName,portName:port.name,portDescription:'',
        portTag:tag(port),forwardingPatch:identifier,portType:input?(type===4?'bool':'float'):'vec3',
        widgetStyle:'default',defaultValue:value(port.defaultValue)};
      portRows.set(port,row);
      patches.push({...fields,identifier,modelName:'port_forwarding_patch_model',values:[]});
      newId.set(patch,identifier);
      continue;
    }
    if(kind==='builtin.comment'){
      const [size,tint]=inputs(patch),extent=read(size).value;
      const color=single(tint,'port_metadata_model').enumOptions?.[read(tint).value];
      check(point(extent)&&typeof color==='string');
      comments.push({modelName:'patch_comment_block_model',identifier:nativeId('patch_comment_block_model'),
        name,comment:name,color,container:id,frame:[...meta.position,...extent]});
      continue;
    }
    // These private host endpoints are disconnected on the standalone
    // master. An edge to one will fail below instead of losing a binding.
    if(kind==='builtin.blockInputInside'||kind==='builtin.blockOutputInside')continue;
    const group=Object.hasOwn(builtin,kind);
    if(group)verifyGroup(patch,read);
    else check(!list(patch,'patches_model').length&&!list(patch,'connections_model').length);
    const math=kind==='builtin.binaryScalarDivOperator'?'builtin.variadicMathDiv':
      kind==='builtin.binaryScalarMulOperator'?'builtin.variadicMathMul':undefined;
    check(math||group||kind==='builtin.IfThenElseOperator');
    const pack=kind==='builtin.group.pack',identifier=nativeId('template_patch_model');
    const values=inputs(patch).filter(r=>!pack||tag(r)!=='4').map(r=>({port:tag(r),value:value(read(r))}));
    const variant=math?{variadicInfo:{input:2},variantInfo:0}:kind==='builtin.group.loopAnimation'?{}:{variantInfo:pack?14:5};
    patches.push({...fields,...variant,identifier,modelName:'template_patch_model',templateId:math??kind,values});
    newId.set(patch,identifier);
  }
  const connections=edges.map(({from,to})=>{
    const fromPatch=newId.get(from.patch),toPatch=newId.get(to.patch);
    check(fromPatch&&toPatch&&!(to.patch.prototype==='builtin.group.pack'&&tag(to.port)==='4'));
    return {modelName:'patch_connection_model',identifier:nativeId('patch_connection_model'),fromPatch,toPatch,
      fromPort:tag(boundary.get(from.patch)??from.port),toPort:tag(boundary.get(to.patch)??to.port)};
  });
  const ordered=(items:Row[])=>items.map(p=>{const row=portRows.get(p);check(row);ports.push(row);return row.identifier;});
  const group={modelName:'patch_group_model',identifier:id,name:root.name,groupName:root.name,groupDescription:'',
    position,inputPorts:ordered(inputs(root)),outputPorts:ordered(outputs(root)),subpatches:patches.map(p=>p.identifier),
    values:inputs(root).filter(p=>graph.valuesMap?.[p.identifier]).map(p=>({port:tag(p),value:value(read(p))}))};
  return {group,patches:[group,...patches],connections,ports,comments};
}

/** Keep native placement first. A new project has no V2 copy to clone.
 * In that case reconstruct the editable group from the actual .arp master. */
export function placeStudioAsset(core:CompatibilityCore,project:Project,asset:string,graph:string,position:[number,number]){
  try{return core.authorAsset(project,{action:'place',asset,graph,position});}
  catch(error){
    if(!(error instanceof Error)||!error.message.includes('no native Patches V2 group matching this .arp'))throw error;
    const node=project.nodes.find(n=>n.id===asset&&n.model==='patch_data_base_model');
    const scene=mainSourceScene(project),scope=scene&&patchProgramOwner(project,scene.owner);
    if(!project.package||!node||!scene||!scope||node.document!==scene.owner.document)throw error;
    const {assetLocator,assetDataHash}=JSON.parse(node.properties_json);
    if(typeof assetLocator!=='string'||!assetLocator.endsWith('.arp'))throw error;
    const data=core.packageAssets(project.package,[assetLocator])[assetLocator];
    if(!data||data.bytes>1024*1024)throw error;
    const bytes=assetBytes(data.data_hex);
    if(bytesToHex(md5(bytes))!==assetDataHash)throw Error('The saved patch differs from its asset hash.');
    let count=0;
    const files=unzipSync(bytes,{filter:e=>{
      if(!/^[^/\\]+\.arp$/i.test(e.name))return false;
      count++;return e.originalSize<=4*1024*1024;
    }});
    const raw=Object.values(files)[0];
    if(count!==1||!raw)throw error;
    const doc=readLegacyBlock(strFromU8(raw)) as Row;
    if(doc.version?.prod!==95||doc.children?.[0]?.name!=='Quick Animation')throw error;
    const marker=scope.document+'#/visual_programming@';
    if(graph&&!graph.startsWith(marker))throw Error('Choose a patch graph in this project.');
    const selected=graph.slice(marker.length);
    const first=Array.isArray(scope.program.graphs)&&scope.program.graphs.length===0;
    const target=selected||(!first&&Array.isArray(scope.program.graphs)&&scope.program.graphs.length===1?
      scope.program.graphs[0].identifier:first?nativeId('patch_graph'):undefined);
    check(target);
    const {vp,owner,save}=editableGraph(project,scope.document,target,first);
    const next=translate(doc,position);
    for(const key of ['patches','ports','connections','comments'] as const){
      const list=vp[key]??[];check(Array.isArray(list));vp[key]=[...list,...next[key]];
    }
    const previous=owner.subpatches??[];
    check(Array.isArray(previous));
    owner.subpatches=[...previous,next.group.identifier];
    const updated=save(core),placed=updated.nodes.find(n=>n.document===scope.document&&n.identifier===next.group.identifier);
    check(placed);
    return {project:updated,select:placed.id};
  }
}
