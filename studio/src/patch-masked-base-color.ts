import type {Project,SceneNode} from './core';
import {patchProgramOwner} from './patch-program-owner';

interface Patch {identifier:string;modelName:string;object?:string;objectProperty?:number;templateId?:string;variantInfo?:number;variadicInfo?:{input:number}}
interface Wire {fromPatch:string;fromPort:string;toPatch:string;toPort:string}
interface Binding {material:SceneNode;color:SceneNode;mask:SceneNode}
const cache=new WeakMap<Project,Binding[]>();
const only=<T>(rows:T[])=>rows.length===1?rows[0]:undefined;

/** Texture RGB and Texture A × Mask A wired into Pack, then the PBR base-color slot.
 * Resolve by sockets and owning project. Display names and image sizes can change. */
export function patchMaskedBaseColors(project:Project){
  const existing=cache.get(project);if(existing)return existing;
  const result:Binding[]=[];
  for(const root of project.nodes.filter(n=>n.model==='document'&&!n.pointer)){
    const scope=patchProgramOwner(project,root);
    if(!scope)continue;
    const {patches,connections,graphs}=scope.program;
    if(!Array.isArray(patches)||!Array.isArray(connections)||!Array.isArray(graphs)||
       patches.some(p=>!p||typeof p.identifier!=='string')||connections.some(w=>!w||typeof w.toPatch!=='string'))continue;
    const rows=patches as Patch[],wires=connections as Wire[];
    const patch=(id:string)=>only(rows.filter(p=>p.identifier===id));
    const object=(p:Patch|undefined,model:string)=>p?.object&&only(project.nodes.filter(n=>n.document===root.document&&n.model===model&&n.identifier===p.object));
    const producers=(id:string,port:string)=>only(wires.filter(w=>w.toPatch===id&&String(w.toPort)===port));
    for(const sink of rows.filter(p=>p.modelName==='consumer_patch_model'&&p.objectProperty===8)){
      const material=object(sink,'metallicRoughnessPbrMaterial');
      if(!material||rows.some(p=>p!==sink&&p.object===sink.object&&p.objectProperty===8))continue;
      const output=producers(sink.identifier,'1'),pack=output&&patch(output.fromPatch);
      if(output?.fromPort!=='100'||pack?.templateId!=='builtin.group.pack'||pack.variantInfo!==13)continue;
      const rgb=producers(pack.identifier,'1'),alpha=producers(pack.identifier,'2'),mul=alpha&&patch(alpha.fromPatch);
      if(rgb?.fromPort!=='1'||alpha?.fromPort!=='100'||mul?.templateId!=='builtin.variadicMathMul'||
         mul.variantInfo!==0||mul.variadicInfo?.input!==2)continue;
      const a=producers(mul.identifier,'1'),b=producers(mul.identifier,'2');
      if(a?.fromPort!=='5'||b?.fromPort!=='5')continue;
      const maskPatch=a.fromPatch===rgb.fromPatch?b.fromPatch:b.fromPatch===rgb.fromPatch?a.fromPatch:undefined;
      const source=patch(rgb.fromPatch),other=maskPatch&&patch(maskPatch);
      if(source?.modelName!=='producer_patch_model'||!other||other.modelName!=='producer_patch_model')continue;
      if(!graphs.some(g=>Array.isArray(g?.subpatches)&&[sink,pack,mul,source,other].every(p=>g.subpatches.includes(p.identifier))))continue;
      const color=object(source,'texture'),mask=object(other,'texture');
      if(color&&mask)result.push({material,color,mask});
    }
  }
  cache.set(project,result);return result;
}
