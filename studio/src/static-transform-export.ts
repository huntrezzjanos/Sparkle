import {bytesToHex} from '@noble/hashes/utils';
import type {CompatibilityCore,NativeSparkExport,Project} from './core';
import {mainSourceScene} from './source-scene';
import {patchProgramOwner} from './patch-program-owner';
import {transformPort,type TransformKey} from './transform-ports';
import {modernGestureTransformRoutes} from './modern-gesture-transforms';
import {writeSparkExport} from './spark-export-zip.mjs';

type Row=Record<string,unknown>;
const list=(v:unknown):v is Row[]=>Array.isArray(v)&&v.every(item=>item&&typeof item==='object'&&!Array.isArray(item));
const math=new Set(['builtin.variadicMathAdd','builtin.variadicMathSub','builtin.variadicMathMul','builtin.variadicMathDiv']);
const axes=(field:TransformKey)=>['x','y','z'].map(k=>(field==='rotation'?'r':field==='scale'?'s':'')+k);
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(Math.fround(v));

// A scene tracker already follows its selected face in the Player. A saved
// Finder -> Select -> tracker with that exact slot and no other consumers
// is equivalent to this native tracker. Keep the live tracker on device.
// For all other patches only constant arithmetic leading to a complete
// transform may be evaluated once. Never freeze motion, events or scripts.
function identityTrackers(project:Project,scene:string,patches:Row[],edges:Row[]){
  const ids=new Set<unknown>(),objects=new Set<string>();
  const targets=patches.filter(p=>p.modelName==='producer_patch_model');
  if(!targets.length)return ids;
  const byId=new Map(patches.map(p=>[p.identifier,p]));
  const input=new Map<unknown,Row|null>();
  for(const e of edges)input.set(e.toPatch,input.has(e.toPatch)?null:e);
  const from=(p:Row,port:string,out:string,op:string)=>{
    const w=input.get(p.identifier);
    if(!w||w.fromPort!==out||w.toPort!==port)return;
    const src=byId.get(w.fromPatch);
    if(src?.modelName==='template_patch_model'&&src.templateId===op)return src;
  };
  for(const p of targets){
    if(typeof p.object!=='string'||objects.has(p.object)||!list(p.values??[])||(p.values as Row[]|undefined)?.length)return;
    const records=project.nodes.filter(n=>n.document===scene&&n.identifier===p.object);
    if(records.length!==1||records[0].model!=='facetracker')return;
    const slot=JSON.parse(records[0].properties_json).faceId??0;
    if(slot!==0)return;
    const picker=from(p,'100','100','builtin.facePicker');
    const finder=picker&&from(picker,'2','101','builtin.faceTracker');
    if(!picker||!finder||input.has(finder.identifier))return;
    if(!list(finder.values??[])||(finder.values as Row[]|undefined)?.length)return;
    const values=picker.values??[];
    if(!list(values)||values.length>1||values.some(v=>String(v.port)!=='1'||(v.value as Row)?.t!=='int'||(v.value as Row)?.v!==slot))return;
    if([picker,finder].some(n=>n.variantInfo!==undefined))return;
    objects.add(p.object);
    for(const part of [finder,picker,p])ids.add(part.identifier);
  }
  if(edges.some(e=>ids.has(e.fromPatch)!==ids.has(e.toPatch)))return;
  return ids;
}

function constantTransformCopy(core:CompatibilityCore,project:Project){
  const root=mainSourceScene(project);
  if(!root||![171,181].includes(root.version)||!JSON.parse(root.owner.properties_json).usingPatchesV2)return;
  const scope=patchProgramOwner(project,root.owner);
  if(!scope)return;
  const {program,document}=scope;
  const {graphs,patches:all,connections:edges=[]}=program;
  if(!list(graphs)||graphs.length!==1||graphs[0].modelName!=='patch_graph'||!list(all)||!all.length||!list(edges))return;
  if(Object.keys(program).some(k=>!['graphs','patches','connections'].includes(k)&&(!Array.isArray(program[k])||program[k].length)))return;
  const members=graphs[0].subpatches;
  if(!Array.isArray(members)||members.length!==all.length||new Set(members).size!==all.length)return;
  const ids=new Set(all.map(p=>p.identifier));
  if(ids.size!==members.length||members.some(id=>typeof id!=='string'||!ids.has(id)))return;
  const live=identityTrackers(project,root.scene.document,all,edges);
  if(!live)return;
  const patches=all.filter(p=>!live.has(p.identifier)),connections=edges.filter(e=>!live.has(e.fromPatch));
  const byId=new Map(patches.map(p=>[p.identifier,p]));
  const sinks=new Map<string,Row>();
  for(const p of patches){
    const values=p.values??[];
    if(!list(values)||new Set(values.map(v=>String(v.port))).size!==values.length)return;
    const field=transformPort(p);
    if(field){
      if(typeof p.object!=='string'||values.length>1||values.some(v=>String(v.port)!=='101'))return;
      const key=p.object+'/'+field;
      if(sinks.has(key))return;
      sinks.set(key,p);continue;
    }
    if(p.modelName!=='template_patch_model'||typeof p.templateId!=='string')return;
    if(p.templateId==='builtin.group.pack'){
      if(p.variantInfo!==14&&p.variantInfo!=='vec3')return;
    }else if(p.templateId==='builtin.value'){
      if(!values.length)return;
    }else if(!math.has(p.templateId)||!isScalarMath(p))return;
    for(const v of values){
      const value=v.value as Row;
      if(value?.t!=='double'||!finite(value.v))return;
    }
  }
  if(!sinks.size&&patches.length)return;
  const incoming=new Map<unknown,Map<string,Row>>();
  for(const edge of connections){
    const source=byId.get(edge.fromPatch),target=byId.get(edge.toPatch);
    if(!source||!target||transformPort(source)||edge.fromPort!=='100'||typeof edge.toPort!=='string')return;
    let inputs=incoming.get(edge.toPatch);
    if(!inputs)incoming.set(edge.toPatch,inputs=new Map());
    if(inputs.has(edge.toPort))return;
    const field=transformPort(target);
    if(field?(edge.toPort!=='101'||source.templateId!=='builtin.group.pack'):
        (source.templateId==='builtin.group.pack'||!allowedInput(target,edge.toPort)))return;
    inputs.set(edge.toPort,edge);
  }
  const used=new Set<unknown>(),pending=Array.from(sinks.values(),p=>p.identifier);
  while(pending.length){
    const id=pending.pop();
    if(used.has(id))continue;
    used.add(id);
    for(const edge of incoming.get(id)?.values()??[])pending.push(edge.fromPatch);
  }
  if(used.size!==patches.length)return;
  for(const p of patches)if(!transformPort(p)&&(p.values as Row[]|undefined)?.some(v=>!allowedInput(p,String(v.port))))return;
  const routes=sinks.size?modernGestureTransformRoutes(project,core):[];
  const edits=new Map<string,Row>();
  for(const p of sinks.values()){
    const field=transformPort(p)!;
    const objects=project.nodes.filter(n=>n.document===root.scene.document&&n.identifier===p.object);
    if(objects.length!==1||!['plane','sceneObject','block_scene_model','3_d_object_instance_model'].includes(objects[0].model))return;
    const n=objects[0],base=JSON.parse(n.properties_json).transform;
    if(!base)return;
    const t=edits.get(n.id)??{...base};
    const keys=axes(field),units=field==='rotation'?Math.PI/180:1;
    if(incoming.has(p.identifier)){
      const r=routes.filter(r=>r.node.id===n.id&&r.field===field);
      if(r.length!==1||!r[0].block||r[0].block.animated||r[0].components.some(c=>c.gesture))return;
      const v=r[0].block.sample(0);
      if(v.length!==3||!v.every(finite))return;
      keys.forEach((k,i)=>{t[k]=v[i]*units;});
    }else{
      const literal=(p.values as Row[]|undefined)?.[0]?.value as Row|undefined;
      if(literal){
        const vec=literal.v;
        if(literal.t!=='vec3'||!Array.isArray(vec)||vec.length!==3||!vec.every(finite)||
          keys.some((k,i)=>Math.fround(vec[i]*units)!==Math.fround(base[k]??(field==='scale'?1:0))))return;
      }
    }
    edits.set(n.id,t);
  }
  // Keep the original project, IDs and patch section for source recovery.
  // The temporary copy only supplies ordinary transforms to device writers.
  const changes=Array.from(edits,([id,transform])=>{
    const n=project.nodes.find(n=>n.id===id)!;
    return {document:n.document,pointer:n.pointer,properties_json:JSON.stringify({transform})};
  });
  const graph={...graphs[0]};delete graph.subpatches;
  const vp={...program,patches:[],connections:[],graphs:[graph]};
  changes.push({document,pointer:'',properties_json:JSON.stringify({visual_programming:vp})});
  const copy=core.import(new TextEncoder().encode(JSON.stringify({...project,edits:[...project.edits,...changes]})));
  const check=mainSourceScene(copy);
  const remaining=check&&patchProgramOwner(copy,check.owner)?.program.patches;
  if(!Array.isArray(remaining)||remaining.length)return;
  return copy;
}
function isScalarMath(p:Row){
  const count=(p.variadicInfo as Row)?.input;
  return (p.variantInfo===0||p.variantInfo==='float')&&typeof count==='number'&&Number.isInteger(count)&&count>=2&&count<=8;
}
function allowedInput(p:Row,port:string){
  const n=Number(port);
  return String(n)===port&&Number.isInteger(n)&&n>=1&&n<=(p.templateId==='builtin.group.pack'?3:p.templateId==='builtin.value'?1:Number((p.variadicInfo as Row)?.input));
}
export async function compileConstantTransforms(core:CompatibilityCore,project:Project):Promise<NativeSparkExport|undefined>{
  const copy=constantTransformCopy(core,project);
  if(!copy)return;
  const source=core.exportNative(project),compiled=await core.compileEffect(copy);
  const now=new Date(),stamp=[now.getFullYear(),now.getMonth()+1,now.getDate(),now.getHours(),now.getMinutes(),now.getSeconds()];
  const bytes=writeSparkExport(compiled.bytes,{},stamp,stamp,undefined,false,{source,playback:(b:Uint8Array)=>b});
  if(bytes.length>64*1024*1024)throw Error('The generated effect exceeds 64 MiB.');
  const sha256=bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)));
  return {extension:'arexport',bytes,sha256};
}
