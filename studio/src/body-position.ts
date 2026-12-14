import type {Object3D} from 'three';
import type {CompatibilityCore,Project} from './core';
import {mainSourceScene} from './source-scene';
import {patchProgramOwner} from './patch-program-owner';
import {bodyReadouts,bodyWidths} from './body-ports';
import {connectedVectorProgram} from './modern-diffuse-program';
import {vectorSignal} from './modern-gesture-transforms';
import {transformPort} from './transform-ports';

type Patch={identifier:string;modelName:string;objectProperty?:number;object?:string;variantInfo?:number;templateId?:string};
type Wire={toPatch:string;toPort:string;fromPatch:string;fromPort:string};

// Only bind a complete, uniquely authored 3D Position route. Body points
// stay in design points until the author's saved math converts them.
export function bodyPositions(project:Project,core:CompatibilityCore,groups:ReadonlyMap<string,Object3D>){
  if(project.preview.compiled_document||!project.nodes.some(n=>n.model==='template_patch_model'&&n.properties_json.includes('builtin.bodyFinder')))return;
  const owner=mainSourceScene(project)?.owner,scope=owner&&patchProgramOwner(project,owner);
  if(!owner||!scope)return;
  const {program:vp,document,objectDocuments}=scope;
  if(!Array.isArray(vp.graphs)||!Array.isArray(vp.patches)||!Array.isArray(vp.connections))return;
  const patches=vp.patches as Patch[],wires=vp.connections as Wire[];
  if(patches.some(p=>!p?.identifier)||new Set(patches.map(p=>p.identifier)).size!==patches.length)return;
  const incoming=new Map<string,Wire[]>();
  for(const w of wires){
    if(!w?.toPatch||!w?.fromPatch)return;
    let list=incoming.get(w.toPatch);
    if(!list)incoming.set(w.toPatch,list=[]);
    list.push(w);
  }
  const consumers=patches.filter(p=>transformPort(p)==='position'&&p.object&&incoming.has(p.identifier));
  const samplers:(()=>void)[]=[],resets:(()=>void)[]=[];
  const values=new Map<string,number[]>();
  const keys=new Set<string>();
  for(const g of vp.graphs){
    if(!g?.identifier||!Array.isArray(g.subpatches))continue;
    const key=document+'#/visual_programming@'+g.identifier;
    const bindings=bodyWidths(project,key);
    if(!bindings.size)continue;
    const members=new Set<string>(g.subpatches);
    for(const sink of consumers){
      if(!members.has(sink.identifier)||consumers.some(other=>other!==sink&&other.object===sink.object))continue;
      const links=incoming.get(sink.identifier)!;
      if(links.length!==1||String(links[0].toPort)!=='101'||!members.has(links[0].fromPatch))continue;
      const nodes=project.nodes.filter(n=>objectDocuments.has(n.document)&&n.identifier===sink.object);
      if(nodes.length!==1||!['sceneObject','plane','3_d_object_instance_model','block_scene_model'].includes(nodes[0].model))continue;
      const group=groups.get(nodes[0].id);if(!group)continue;
      try{
        const edge=links[0];
        const program=connectedVectorProgram(project,core,owner,edge.fromPatch,edge.fromPort,bindings);
        if(!program.terms.some(t=>t.op==='recordedBody'))continue;
        const result=vectorSignal(program,values);
        if(!result||result.signals.uniforms.size)continue;
        const base=group.matrix.clone(),shown=group.visible;
        keys.add(key);
        samplers.push(()=>{
          const [x,y,z]=result.signal.sample(0);
          const tracked=[x,y,z].every(n=>Number.isFinite(Math.fround(n)));
          group.visible=shown&&tracked;
          if(tracked)group.matrix.setPosition(x,y,z);
          else group.matrix.copy(base);
          group.matrixWorldNeedsUpdate=true;
        });
        resets.push(()=>{group.visible=shown;group.matrix.copy(base);group.matrixWorldNeedsUpdate=true;});
      }catch{/* Preserve the author's transform if the graph cannot be evaluated. */}
    }
  }
  if(!samplers.length)return;
  return {
    seek(points:readonly number[],width:number,height:number){
      values.clear();
      for(const key of keys)for(const [k,v] of bodyReadouts(project,key,points,width,height))values.set(k,v);
      for(const update of samplers)update();
    },
    reset(){values.clear();for(const reset of resets)reset();}
  };
}
