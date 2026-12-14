import {bytesToHex} from '@noble/hashes/utils';
import {applyEdits,modify} from 'jsonc-parser';
import type {CompatibilityCore,Project,ProjectEdit,NativeSparkExport} from './core';
import type {PatchProgram} from './patch-material';
import {mainSourceScene} from './source-scene';
import {patchProgramOwner} from './patch-program-owner';
import {transformPort} from './transform-ports';
import {connectedVectorProgram} from './modern-diffuse-program';
import {transitionLabels} from './patch-signals';
import {writeSparkExport} from './spark-export-zip.mjs';

type Row=Record<string,any>;
const list=(rows:unknown):rows is Row[]=>Array.isArray(rows)&&rows.every(x=>x&&typeof x==='object'&&!Array.isArray(x));
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(Math.fround(v));
function valid(condition:unknown):asserts condition{
  if(!condition)throw Error('Not a self-contained transform animation.');
}
function only<T>(rows:T[]):T{valid(rows.length===1);return rows[0];}
const supported=new Set(['builtin.group.loopAnimation','builtin.group.transition','builtin.group.pack',
  'builtin.IfThenElseOperator','builtin.variadicMathDiv','builtin.variadicMathMul','builtin.variadicMathAdd',
  'builtin.variadicMathSub','builtin.value']);

// Fold only constant inputs of the saved signal program. Never approximate
// motion by sampling a few frames. A live output must be exactly one
// Transition driven by a looping clock with two constant Vec3 endpoints.
function transformSignal({terms,output}:PatchProgram){
  const memo=new Map<number,number[]>();
  function constant(index:number):number[]{
    const cached=memo.get(index);if(cached)return cached;
    const t=terms[index],args=t.args??[];
    let values:number[];
    if(t.op==='constant')values=t.values!;
    else if(t.op==='ifElse')values=constant(args[scalar(args[0])?1:2]);
    else if(t.op==='pack')values=args.flatMap(constant);
    else{
      valid(['add','sub','mul','div'].includes(t.op));
      const a=constant(args[0]),b=constant(args[1]);
      values=Array.from({length:t.width},(_,i)=>{
        const x=a[i]??a[0],y=b[i]??b[0];
        return t.op==='add'?x+y:t.op==='sub'?x-y:t.op==='mul'?x*y:x/y;
      });
    }
    valid(values.length===t.width&&values.every(finite));
    memo.set(index,values);return values;
  }
  function scalar(i:number){return only(constant(i));}
  let t=terms[output];
  while(t.op==='ifElse')t=terms[t.args![scalar(t.args![0])?1:2]];
  if(t.op!=='mix')return {fixed:constant(output)};
  const [a,b,c]=t.args!,progress=terms[c],start=constant(a),end=constant(b);
  valid(t.width===3&&start.length===3&&end.length===3&&progress.op==='transitionProgress');
  const curve=only(progress.values!),driver=terms[only(progress.args!)];
  valid(Number.isInteger(curve)&&curve>=0&&curve<transitionLabels.length&&driver.op==='timeDriver'&&driver.args?.length===2);
  const [looped,mirror]=driver.values!,[period,enable]=driver.args;
  valid(looped===1&&(mirror===0||mirror===1));
  const enabled=scalar(enable);
  if(enabled===0)return {fixed:start};
  valid(enabled===1);
  const seconds=terms[period];
  if(seconds.op==='div'&&scalar(seconds.args![0])>0&&scalar(seconds.args![1])===0)return {fixed:start};
  const duration=scalar(period);
  valid(Math.fround(duration)>0);
  return {start,end,curve,duration,mirrored:!!mirror};
}

const val=(port:string,t:string,v:unknown)=>({port,value:{t,v}});
const link=(from:Row,to:Row)=>({modelName:'patch_connection_model',identifier:'patch_connection_model:1-'+crypto.randomUUID(),
  fromPatch:from.identifier,fromPort:'1001',toPatch:to.identifier,toPort:'101'});

function compact(core:CompatibilityCore,project:Project){
  const scene=mainSourceScene(project);
  valid(scene&&[171,178,181].includes(scene.version));
  const scope=patchProgramOwner(project,scene.owner);
  valid(scope);
  const {program,document}=scope,{graphs,patches,ports,connections}=program;
  valid(Object.keys(program).every(k=>['graphs','patches','ports','connections','comments'].includes(k)));
  valid(list(graphs)&&list(patches)&&list(ports)&&list(connections)&&patches.length<=1024&&connections.length<=4096);
  const graph=only(graphs);
  valid(graph.modelName==='patch_graph'&&Array.isArray(graph.subpatches));
  const byId=new Map(patches.map(p=>[p.identifier,p]));
  valid(byId.size===patches.length);
  const owners=new Map<string,string>(),sinks:Row[]=[];
  for(const id of graph.subpatches){
    const p=byId.get(id);valid(p&&!owners.has(id));
    owners.set(id,graph.identifier);
    if(transformPort(p)){sinks.push(p);continue;}
    valid(p.modelName==='patch_group_model'&&Array.isArray(p.subpatches));
    for(const member of p.subpatches){
      const sub=byId.get(member);
      valid(sub&&!owners.has(member)&&(sub.modelName==='port_forwarding_patch_model'||
        sub.modelName==='template_patch_model'&&supported.has(sub.templateId)));
      owners.set(member,id);
    }
  }
  valid(owners.size===patches.length&&sinks.length>0&&sinks.length<=128);
  const incoming=new Map<string,Row[]>();
  for(const edge of connections){
    const from=byId.get(edge.fromPatch),to=byId.get(edge.toPatch);
    valid(from&&to&&owners.get(from.identifier)===owners.get(to.identifier));
    if(owners.get(from.identifier)===graph.identifier)valid(from.modelName==='patch_group_model'&&transformPort(to)&&edge.toPort==='101');
    const group=incoming.get(to.identifier)??[];
    valid(!group.some(row=>row.toPort===edge.toPort));
    group.push(edge);incoming.set(to.identifier,group);
  }
  const changes:ProjectEdit[]=[],poses=new Map<string,Row>(),targets=new Set<string>();
  const curves=new Map<string,number>(),members:Row[]=[],wires:Row[]=[];
  for(const sink of sinks){
    const field=transformPort(sink)!,key=sink.object+'/'+field;
    valid(!targets.has(key));targets.add(key);
    const object=only(project.nodes.filter(n=>n.document===scene.scene.document&&n.identifier===sink.object));
    valid(['plane','sceneObject','3_d_object_instance_model'].includes(object.model));
    const edge=only(incoming.get(sink.identifier)??[]);
    const group=byId.get(edge.fromPatch)!;
    const port=only(ports.filter(p=>p.modelName==='patch_output_port_model'&&group.outputPorts?.includes(p.identifier)&&p.portTag===edge.fromPort));
    valid(port.portType==='vec3'&&owners.get(port.forwardingPatch)===group.identifier);
    const signal=transformSignal(connectedVectorProgram(project,core,scene.owner,edge.fromPatch,edge.fromPort));
    if(signal.fixed){
      const source=JSON.parse(object.properties_json).transform;
      valid(source&&signal.fixed.length===3);
      const transform=poses.get(object.id)??{...source};
      const prefix=field==='position'?'':field[0],factor=field==='rotation'?Math.PI/180:1;
      signal.fixed.forEach((v,i)=>{transform[prefix+'xyz'[i]]=v*factor;});
      poses.set(object.id,transform);continue;
    }
    // Retain the saved transition and loop identities. In this profile
    // there is one live chain per sink, with no external signal inputs.
    const reached=new Set<string>(),pending=[port.forwardingPatch];
    while(pending.length){
      const id=pending.pop()!;
      if(reached.has(id))continue;
      reached.add(id);
      for(const wire of incoming.get(id)??[])pending.push(wire.fromPatch);
    }
    const locate=(name:string)=>only([...reached].map(id=>byId.get(id)!).filter(p=>p.templateId===name));
    const driver=locate('builtin.group.loopAnimation'),transition=locate('builtin.group.transition');
    valid(!curves.has(transition.identifier+'_0'));
    curves.set(transition.identifier+'_0',signal.curve);
    const loop={...driver,values:[val('102','double',signal.duration),val('103','bool',signal.mirrored)]};
    const mix={...transition,variantInfo:'vec3',values:[val('102','vec3',signal.start),val('103','vec3',signal.end)]};
    const target={...sink,variantInfo:'local_transform',objectProperty:field,values:[]};
    members.push(loop,mix,target);wires.push(link(loop,mix),link(mix,target));
  }
  valid(new Set(members.map(p=>p.identifier)).size===members.length);
  for(const [id,transform] of poses){
    const n=project.nodes.find(n=>n.id===id)!;
    changes.push({document:n.document,pointer:n.pointer,properties_json:JSON.stringify({transform})});
  }
  const vp={graphs:[{...graph,subpatches:members.map(p=>p.identifier)}],patches:members,connections:wires,ports:[],comments:[]};
  changes.push({document,pointer:'',properties_json:JSON.stringify({visual_programming:vp})});
  const copy=core.import(new TextEncoder().encode(JSON.stringify({...project,edits:[...project.edits,...changes]})));
  valid(!copy.nodes.some(n=>n.model==='patch_group_model'));
  return {copy,curves};
}

// The native transform writer already creates the driver, sampler, animation,
// degree conversion and three axis consumers. Its linear-only sampler is the
// sole device record that needs the original curve restored.
export async function compileQuickAnimation(core:CompatibilityCore,project:Project):Promise<NativeSparkExport|undefined>{
  if(project.preview.compiled_document||project.source_extension==='arexport'||!project.nodes.some(n=>n.model==='patch_group_model'))return;
  let plan:ReturnType<typeof compact>;
  try{plan=compact(core,project);}catch{return;}
  const source=core.exportNative(project),compiled=await core.compileEffect(plan.copy);
  const now=new Date(),stamp=[now.getFullYear(),now.getMonth()+1,now.getDate(),now.getHours(),now.getMinutes(),now.getSeconds()];
  const bytes=writeSparkExport(compiled.bytes,{},stamp,stamp,undefined,false,{source,playback:raw=>{
    let text=new TextDecoder().decode(raw);
    const root=JSON.parse(text),table=only<Row>(root.children.filter((n:Row)=>n.modelName==='components'));
    const rows:Row[]=table.children??[],seen=new Set<string>();
    for(const [i,r]of rows.entries()){
      if(r.type!=='builtin.sampler')continue;
      const curve=plan.curves.get(r.identifier);
      if(seen.has(r.identifier)||curve===undefined||r.parameters!=='{"curve":0}')throw Error('Unexpected compiled animation sampler.');
      seen.add(r.identifier);
      if(curve)text=applyEdits(text,modify(text,['children',root.children.indexOf(table),'children',i,'parameters'],JSON.stringify({curve}),{}));
    }
    if(seen.size!==plan.curves.size)throw Error('A compiled animation sampler is missing.');
    return new TextEncoder().encode(text);
  }});
  if(bytes.length>64*1024*1024)throw Error('The generated effect exceeds 64 MiB.');
  return {bytes,extension:'arexport',sha256:bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))};
}
