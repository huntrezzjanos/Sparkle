import type {Project,CompatibilityCore} from './core';
import {mainSourceScene} from './source-scene';
import {patchProgramOwner} from './patch-program-owner';
import {shaderInterface} from './shader-interface';

type Row=Record<string,unknown>;
const rows=(value:unknown):Row[]=>Array.isArray(value)?value.filter(row=>row&&typeof row==='object'):[];
const only=<T>(items:T[])=>items.length===1?items[0]:undefined;
const programHash='8c1dfb534f0ae923089f921f28c8d77667d1a349f424bfb0050253dc72d07128';
const results=new WeakMap<Project,{sharpness:number;threshold:number}|undefined>();

/** Recognize the original final-output route only. A shader in a block,
 * an unconnected asset, or a different use of a Scene Render Pass must not
 * apply a whole-screen effect. Native module IDs vary across SDK versions. */
export function sourceAntialias(project:Project,core:CompatibilityCore){
  if(results.has(project))return results.get(project);
  const result=readRoute(project,core);
  results.set(project,result);
  return result;
}
function readRoute(project:Project,core:CompatibilityCore){
  if(!project.package||!project.nodes.some(n=>n.model==='shader_code_patch_model'))return;
  const owner=mainSourceScene(project)?.owner,scope=owner&&patchProgramOwner(project,owner);
  if(!scope)return;
  const vp=scope.program,graph=only(rows(vp.graphs));
  if(!graph||!Array.isArray(graph.subpatches))return;
  const members=new Set(graph.subpatches),patches=rows(vp.patches).filter(p=>members.has(p.identifier));
  const wires=rows(vp.connections);
  const matches=(p:Row,model:string)=>only(project.nodes.filter(n=>scope.objectDocuments.has(n.document)&&n.identifier===p.object&&n.model===model));
  const incoming=(patch:Row)=>wires.filter(w=>w.toPatch===patch.identifier);
  const predecessor=(patch:Row,port:string,sourcePort:string)=>{
    const wire=only(incoming(patch).filter(w=>String(w.toPort)===port));
    if(!wire||String(wire.fromPort)!==sourcePort)return;
    return only(patches.filter(p=>p.identifier===wire.fromPatch));
  };
  const final=only(patches.filter(p=>p.modelName==='consumer_patch_model'&&
    (p.objectProperty==='render_pass_final_output'||p.objectProperty===58)&&matches(p,'device')));
  if(!final||incoming(final).length!==1)return;
  const shader=predecessor(final,'20','16777216');
  if(!shader||incoming(shader).length!==1)return;
  const pass=predecessor(shader,'256','1');
  if(!pass||pass.modelName!=='template_patch_model'||pass.templateId!=='builtin.group.sceneRenderPass'||incoming(pass).length!==2)return;
  const camera=predecessor(pass,'150','0'),device=predecessor(pass,'160','110');
  if(!camera||camera.modelName!=='producer_patch_model'||!matches(camera,'cameraTexture')||
      !device||device.modelName!=='producer_patch_model'||device.object!==final.object)return;
  const variant=pass.variadicInfo as Row|undefined;
  const options=rows(pass.values);
  if(variant?.output!==1||!options.some(v=>String(v.port)==='1000')||options.some(v=>{
    const entry=v.value as Row|undefined;
    return entry?.t!=='int'||!(String(v.port)==='1000'&&entry.v===1||String(v.port)==='145'&&entry.v===0);
  }))return;
  const binding=shaderInterface(project,scope.objectDocuments,shader);
  if(!binding||binding.signature.functionName!=='user::main'||binding.metadata.excludeDuringExport===true)return;
  const {metadata,sockets}=binding;
  if(sockets.length!==4||sockets.map(s=>s.parameter).join('|')!=='Texture|EdgeSharpness|EdgeThreshold|return'||
    !sockets[0].types.includes('texture')||!sockets[3].types.includes('texture'))return;
  const values=rows(shader.values);
  if(values.some(v=>!['512','768'].includes(String(v.port))))return;
  const number=(i:number)=>{
    const socket=sockets[i],saved=values.filter(v=>String(v.port)===socket.tag);
    if(saved.length>1||socket.constant?.t!=='double')return;
    const value=(saved.length?saved[0].value:socket.constant) as Row|undefined;
    if(value?.t==='double'&&typeof value.v==='number'&&value.v>=0&&value.v<=1)return value.v;
  };
  const sharpness=number(1),threshold=number(2),path=metadata.assetLocator;
  if(sharpness===undefined||threshold===undefined||typeof path!=='string'||!path)return;
  // Do not run arbitrary shader source. This file is the exact built-in
  // SparkSL program from the v181 Color Filter template.
  try{
    if(core.packageAssets(project.package,[path])[path]?.sha256!==programHash)return;
  }catch{return;}
  return {sharpness,threshold};
}
