import {patchProgramOwner} from './patch-program-owner';
import type {Object3D} from 'three';
import type {CompatibilityCore,PreviewNode,Project} from './core';
import {applySourceLocalTransform} from './scene-transform';
import {packagedBlockScale,type BlockScaleSignal} from './legacy-block-scale';

type Field='scale'|'rotation';
type Triple=[number,number,number];
type Signal={factor:number;gesture:boolean};
type Patch={identifier:string;modelName:string;name?:string;templateId?:string;variantInfo?:unknown;
  variadicInfo?:{input?:number};object?:string;objectProperty?:unknown;values?:{port:string;value:{t:string;v:unknown}}[]};
type Wire={fromPatch:string;fromPort:string;toPatch:string;toPort:string};
interface Route {node:PreviewNode;field:Field;components:[Signal,Signal,Signal];blockScale?:BlockScaleSignal}
interface State {source:PreviewNode;object:Object3D;scale?:Route;rotation?:Route}
const number=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n);
const unit=(factor:number,gesture=false):Signal=>({factor,gesture});
const scalarValue=(p:Patch,port:string)=>{
  const hits=p.values?.filter(v=>v.port===port);
  const v=hits?.[0]?.value;
  return hits?.length===1&&v?.t==='double'&&number(v.v)?v.v:undefined;
};

/** The saved Screen Pinch and Screen Rotate templates drive 3D Scale and Rotation via
 * Pack(vec3). Rotation is admitted only for homogeneous expressions: a gesture
 * angle times dimensionless constants, with zero on unconnected axes. This makes
 * the route independent of the Patch Editor's degrees / native radians display. */
export function modernGestureTransformRoutes(project:Project,core?:CompatibilityCore):Route[]{
  if(project.preview.compiled_document)return [];
  const preview=new Map(project.preview.nodes.map(n=>[n.id,n]));
  const routes:Route[]=[];
  for(const owner of project.nodes){
    if(owner.pointer!==''||owner.model!=='document')continue;
    const root=JSON.parse(owner.properties_json);
    const scope=patchProgramOwner(project,owner);if(!scope)continue;
    const vp=scope.program;
    if(!root.usingPatchesV2||!Array.isArray(vp?.patches)||!Array.isArray(vp?.connections)||
       !Array.isArray(vp?.graphs)||vp.graphs.length!==1||vp.graphs[0]?.modelName!=='patch_graph'||
       !Array.isArray(vp.graphs[0].subpatches))continue;
    const members=new Set<string>(vp.graphs[0].subpatches);
    const patches=new Map<string,Patch>();
    const ambiguous=new Set<string>();
    for(const patch of vp.patches as Patch[]){
      if(!patch||!members.has(patch.identifier))continue;
      if(patches.has(patch.identifier))ambiguous.add(patch.identifier);
      patches.set(patch.identifier,patch);
    }
    const incoming=new Map<string,Map<string,Wire[]>>();
    for(const edge of vp.connections as Wire[]){
      if(!edge||!members.has(edge.toPatch))continue;
      let ports=incoming.get(edge.toPatch);if(!ports)incoming.set(edge.toPatch,ports=new Map());
      const tag=String(edge.toPort);
      let all=ports.get(tag);if(!all)ports.set(tag,all=[]);all.push(edge);
    }
    const objects=new Map<string,typeof project.nodes>();
    for(const row of project.nodes){
      if(!scope.objectDocuments.has(row.document)||!row.identifier||!preview.has(row.id))continue;
      let items=objects.get(row.identifier);if(!items)objects.set(row.identifier,items=[]);items.push(row);
    }
    // A second connected writer of the same property makes both ineligible.
    const sinks=new Map<string,Patch[]>();
    for(const row of patches.values()){
      if(row.modelName!=='consumer_patch_model'||!row.object||!incoming.has(row.identifier))continue;
      const key=row.object+'|'+row.objectProperty;
      let rows=sinks.get(key);if(!rows)sinks.set(key,rows=[]);rows.push(row);
    }
    const outputs=new Map<string,BlockScaleSignal|undefined>();
    function blockOutput(wire:Wire){
      const source=patches.get(wire.fromPatch);
      if(!core||!source?.object||source.modelName!=='producer_patch_model'||ambiguous.has(source.identifier)||incoming.has(source.identifier))return;
      const instances=objects.get(source.object);
      if(instances?.length!==1||instances[0].model!=='block_scene_model')return;
      // A connected setter on a block input can change stored instance defaults.
      if([...patches.values()].some(p=>p.object===source.object&&p.modelName==='consumer_patch_model'&&incoming.has(p.identifier)&&
          ![0,1,2,3].includes(p.objectProperty as number)))return;
      const tag=String(wire.fromPort),key=source.object+'|'+tag;
      if(!outputs.has(key))outputs.set(key,packagedBlockScale(project,core,instances[0],tag,owner.document));
      return outputs.get(key);
    }
    function calc(source:Wire,field:Field,seen:Set<string>):Signal|undefined{
      const p=patches.get(source.fromPatch),port=String(source.fromPort);
      if(!p||p.modelName!=='template_patch_model'||ambiguous.has(p.identifier)||seen.has(p.identifier)||seen.size>=24)return;
      const linked=incoming.get(p.identifier);
      const gesture=field==='scale'?'builtin.pinchGesture':'builtin.group.rotateGesture';
      if(p.templateId===gesture&&port==='101'&&!linked){
        // Explicit Enabled, with no reset pulse or other gate. The implicit
        // and stateful variants remain in the original document.
        const settings=p.values;
        if(settings?.length===1&&settings[0].port==='2'&&settings[0].value?.t==='bool'&&settings[0].value.v===true)return unit(1,true);
        return;
      }
      if(p.templateId!=='builtin.variadicMathMul'||port!=='100'||p.variantInfo!==0)return;
      const count=p.variadicInfo?.input;
      if(!Number.isInteger(count)||count===undefined||count<2||count>32)return;
      const active=new Set(seen);active.add(p.identifier);
      const valid=new Set(Array.from({length:count},(_,i)=>String(i+1)));
      if([...linked?.keys()??[]].some(n=>!valid.has(n))||(p.values??[]).some(v=>!valid.has(v.port)))return;
      let result=unit(1);
      for(const tag of valid){
        const edges=linked?.get(tag),literal=scalarValue(p,tag);
        const input=edges?.length===1?calc(edges[0],field,active):!edges&&literal!==undefined?unit(literal):undefined;
        if(!input||(result.gesture&&input.gesture))return;
        result=unit(result.factor*input.factor,result.gesture||input.gesture);
        if(!number(result.factor))return;
      }
      return result;
    }
    for(const group of sinks.values()){
      if(group.length!==1)continue;
      const sink=group[0],field=sink.objectProperty===2?'scale':sink.objectProperty===3?'rotation':undefined;
      if(!field||sink.variantInfo!==10||ambiguous.has(sink.identifier))continue;
      const targets=objects.get(sink.object!);
      if(targets?.length!==1||!['sceneObject','block_scene_model','3_d_object_instance_model','plane'].includes(targets[0].model))continue;
      const sinkInputs=incoming.get(sink.identifier)!,writers=sinkInputs.get('101');
      if(sinkInputs.size!==1||writers?.length!==1)continue;
      const target=preview.get(targets[0].id)!;
      let wire=writers[0],blockScale:BlockScaleSignal|undefined;
      if(field==='scale'){
        const direct=blockOutput(wire);
        if(direct){routes.push({node:target,field,components:[unit(1),unit(1),unit(1)],blockScale:direct});continue;}
        const mul=patches.get(wire.fromPatch);
        if(mul?.modelName==='template_patch_model'&&mul.templateId==='builtin.variadicMathMul'&&mul.variantInfo===5&&
            mul.variadicInfo?.input===2&&!ambiguous.has(mul.identifier)&&String(wire.fromPort)==='100'){
          const inputs=incoming.get(mul.identifier),left=inputs?.get('1'),right=inputs?.get('2');
          if(inputs?.size!==2||left?.length!==1||right?.length!==1)continue;
          const a=blockOutput(left[0]),b=blockOutput(right[0]);if(!!a===!!b)continue;
          blockScale=a??b;wire=a?right[0]:left[0];
        }
      }
      if(String(wire.fromPort)!=='100')continue;
      const pack=patches.get(wire.fromPatch);
      if(!pack||ambiguous.has(pack.identifier)||pack.modelName!=='template_patch_model'||pack.templateId!=='builtin.group.pack'||pack.variantInfo!==14)continue;
      const ins=incoming.get(pack.identifier),tags=['1','2','3'];
      if(!ins||[...ins.keys()].some(t=>!tags.includes(t))||(pack.values??[]).some(v=>!tags.includes(v.port)))continue;
      const result:Signal[]=[];
      for(const tag of tags){
        const edges=ins.get(tag);
        if(edges){
          const term=edges.length===1?calc(edges[0],field,new Set()):undefined;
          if(!term)break;
          result.push(term);
        }else{
          const has=(pack.values??[]).some(v=>v.port===tag),v=has?scalarValue(pack,tag):0;
          if(v===undefined||(field==='rotation'&&v!==0))break;
          result.push(unit(v));
        }
      }
      if(result.length!==3||!result.some(x=>x.gesture))continue;
      routes.push({node:target,field,components:[result[0],result[1],result[2]],...(blockScale?{blockScale}:{})});
    }
  }
  return routes;
}

/** Screen Y increases down. Signed angle of the two-contact line remains
 * continuous when atan2 crosses -pi/pi. Coincident contacts have no angle. */
export function contactDelta(previous:[number,number],current:[number,number]){
  const a=Math.hypot(...previous),b=Math.hypot(...current);
  if(!(a>0&&b>0))return;
  return {ratio:b/a,angle:Math.atan2(previous[0]*current[1]-previous[1]*current[0],
    previous[0]*current[0]+previous[1]*current[1])};
}
export class ModernGestureTransforms {
  private scale=1;
  private angle=0;
  private seconds=0;
  private states:State[]=[];
  constructor(routes:Route[],groups:ReadonlyMap<string,Object3D>,private core:CompatibilityCore){
    const states=new Map<string,State>();
    for(const route of routes){
      const object=groups.get(route.node.id);if(!object)continue;
      if(route.blockScale&&!route.blockScale.animated&&!route.components.some(v=>v.gesture)&&
         route.blockScale.sample(0).every((x,i)=>x*route.components[i].factor===route.node.transform.scale[i]))continue;
      let state=states.get(route.node.id);
      if(!state)states.set(route.node.id,state={source:route.node,object});
      state[route.field]=route;
    }
    this.states=[...states.values()];
  }
  get active(){return this.states.length>0;}
  get handlesGesture(){return this.states.some(s=>[s.scale,s.rotation].some(r=>r?.components.some(v=>v.gesture)));}
  get animated(){return this.states.some(s=>s.scale?.blockScale?.animated);}
  step(seconds:number){
    if(!Number.isFinite(seconds)||seconds<0||seconds===this.seconds)return;
    this.seconds=seconds;
    for(const state of this.states)if(state.scale?.blockScale?.animated)this.apply(state);
  }
  update(ratio:number,angle:number){
    const nextScale=this.scale*ratio,nextAngle=this.angle+angle;
    if(!number(nextScale)||nextScale<=0||!number(nextAngle)||
       !Number.isFinite(Math.fround(nextScale))||!Number.isFinite(Math.fround(nextAngle)))return;
    this.scale=nextScale;this.angle=nextAngle;
    for(const state of this.states)if([state.scale,state.rotation].some(r=>r?.components.some(v=>v.gesture)))this.apply(state);
  }
  restart(){this.scale=1;this.angle=0;this.seconds=0;for(const state of this.states)this.apply(state);}
  private apply(state:State){
      const t={...state.source.transform};
      for(const field of ['scale','rotation'] as const){
        const route=state[field];
        if(route){
          const animated=route.blockScale?.sample(this.seconds);
          t[field]=route.components.map((v,i)=>v.factor*(v.gesture?(field==='scale'?this.scale:this.angle):1)*(animated?.[i]??1)) as Triple;
        }
      }
      if(![...t.scale,...t.rotation].every(x=>Number.isFinite(Math.fround(x))))return;
      const matrix=this.core.sceneTransform(t);
      if(matrix.every(Number.isFinite))applySourceLocalTransform(state.object,matrix);
  }
}

