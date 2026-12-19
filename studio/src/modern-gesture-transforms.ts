import {patchProgramOwner} from './patch-program-owner';
import type {Object3D} from 'three';
import type {CompatibilityCore,PreviewNode,Project} from './core';
import {applySourceLocalTransform} from './scene-transform';
import {packagedBlockVector,type BlockVectorSignal} from './legacy-block-scale';
import {connectedVectorProgram} from './modern-diffuse-program';
import type {PatchProgram} from './patch-material';
import {PatchSignals} from './patch-signals';
import {transformPort} from './transform-ports';

type Field='scale'|'rotation'|'position';
type Triple=[number,number,number];
type Signal={factor:number;gesture:boolean;axis?:0|1;tapReset?:boolean};
type Patch={identifier:string;modelName:string;name?:string;templateId?:string;variantInfo?:unknown;
  variadicInfo?:{input?:number};object?:string;objectProperty?:unknown;values?:{port:string;value:{t:string;v:unknown}}[]};
type Wire={fromPatch:string;fromPort:string;toPatch:string;toPort:string};
interface Route {node:PreviewNode;field:Field;components:[Signal,Signal,Signal];block?:BlockVectorSignal;signals?:PatchSignals}
interface State {source:PreviewNode;object:Object3D;scale?:Route;rotation?:Route;position?:Route}
const number=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n);
const unit=(factor:number,gesture=false):Signal=>({factor,gesture});

/** Numeric scene outputs share the material graph clock and event rules.
 * Evaluate once per node in dependency order, including scalar broadcasts.
 * A texture, attribute or other GPU-only dependency invalidates this path. */
function numericSignal(program:PatchProgram,body?:ReadonlyMap<string,number[]>){
  const signals=new PatchSignals(program.terms,program.blockInputs);
  const slots:number[][]=[],steps:(()=>void)[]=[];
  for(const [id,t] of program.terms.entries()){
    const uniform=signals.uniforms.get(id);
    const out=Array<number>(t.width).fill(0);
    slots.push(out);
    if(t.op==='uv'&&id===0)continue;
    if(t.op==='recordedBody'&&body&&t.key){
      const key=t.key;
      steps.push(()=>{
        const v=body.get(key);
        if(v?.length===out.length)for(let i=0;i<out.length;i++)out[i]=v[i];
        else out.fill(NaN);
      });
      continue;
    }
    if(uniform){
      if(t.width!==1||t.op==='eventInput'&&t.key!=='longPress')return;
      steps.push(()=>{out[0]=uniform.value as number;});
      continue;
    }
    if(t.op==='constant'){slots[id]=t.values!;continue;}
    const args=t.args!.map(i=>slots[i]);
    if(t.args?.includes(0))return;
    const [a,b,c]=args;
    if(t.op==='ifElse'){
      if(a.length!==1||b.length!==out.length||c.length!==out.length)return;
      steps.push(()=>{const branch=a[0]?b:c;for(let i=0;i<out.length;i++)out[i]=branch[i];});
      continue;
    }
    if(t.op==='swizzle'&&t.width===1&&t.key?.length===1){
      const i='xyzw'.indexOf(t.key);
      if(i<0||i>=a.length)return;
      steps.push(()=>{out[0]=a[i];});continue;
    }
    if(t.op==='pack'){steps.push(()=>{let k=0;for(const v of args)for(const x of v)out[k++]=x;});continue;}
    const op:((x:number,y:number)=>number)|undefined=t.op==='mul'?(x,y)=>x*y:t.op==='add'?(x,y)=>x+y:
      t.op==='sub'?(x,y)=>x-y:t.op==='div'?(x,y)=>x/y:t.op==='less'?(x,y)=>Number(x<y):
      t.op==='mix'?(x,y)=>x+(y-x)*c[0]:undefined;
    if(!op)return;
    steps.push(()=>{for(let i=0;i<out.length;i++)out[i]=op(a[i]??a[0],b[i]??b[0]);});
  }
  const signal={animated:signals.uniforms.size>0,sample(seconds:number){
    signals.step(seconds);
    for(const step of steps)step();
    return slots[program.output].slice();
  }};
  return {signal,signals};
}
export function vectorSignal(program:PatchProgram,body?:ReadonlyMap<string,number[]>){
  if(program.terms[program.output].width!==3)return;
  const result=numericSignal(program,body);
  if(result)return {signals:result.signals,signal:result.signal as BlockVectorSignal};
}
export function scalarSignal(program:PatchProgram){
  if(program.terms[program.output].width!==1||program.terms.some(t=>
    ['eventInput','recordedBody','scriptScalar','faceRotation','blinkCount','panOffset'].includes(t.op)))return;
  const result=numericSignal(program);
  if(result)return (seconds:number)=>result.signal.sample(seconds)[0];
}
const scalarValue=(p:Patch,port:string)=>{
  const hits=p.values?.filter(v=>v.port===port);
  const v=hits?.[0]?.value;
  return hits?.length===1&&v?.t==='double'&&number(v.v)?v.v:undefined;
};

/** Combine the block's position and rotation offsets with the connected
 * Screen Pan and Screen Rotate. Only scale uses a multiplicative composition.
 * Block rotations are authored in degrees. Contact angles are already radians. */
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
      const key=row.object+'|'+(transformPort(row)??row.objectProperty);
      let rows=sinks.get(key);if(!rows)sinks.set(key,rows=[]);rows.push(row);
    }
    const outputs=new Map<string,BlockVectorSignal|undefined>();
    function blockOutput(wire:Wire){
      const source=patches.get(wire.fromPatch);
      if(!core||!source?.object||source.modelName!=='producer_patch_model'||ambiguous.has(source.identifier)||incoming.has(source.identifier))return;
      const instances=objects.get(source.object);
      if(instances?.length!==1||instances[0].model!=='block_scene_model')return;
      // A connected setter on a block input can change stored instance defaults.
      if([...patches.values()].some(p=>p.object===source.object&&p.modelName==='consumer_patch_model'&&incoming.has(p.identifier)&&
          ![0,1,2,3].includes(p.objectProperty as number)))return;
      const tag=String(wire.fromPort),key=source.object+'|'+tag;
      if(!outputs.has(key))outputs.set(key,packagedBlockVector(project,core,instances[0],tag,owner.document));
      return outputs.get(key);
    }
    const enabled=(patch:Patch,tag:string)=>!patch.values?.length||
      (patch.values.length===1&&patch.values[0].port===tag&&patch.values[0].value.t==='bool'&&patch.values[0].value.v===true);
    function panVector(wire:Wire,axis:0|1,depth=0):Signal|undefined{
      const p=patches.get(wire.fromPatch);
      if(!p||p.modelName!=='template_patch_model'||ambiguous.has(p.identifier)||depth>8)return;
      const inputs=incoming.get(p.identifier);
      if(p.templateId==='builtin.panGesture'&&wire.fromPort==='101'&&enabled(p,'2')){
        if(!inputs?.size)return {factor:1,gesture:true,axis};
        const reset=inputs.get('1');
        if(inputs.size!==1||reset?.length!==1||reset[0].fromPort!=='100')return;
        const tap=patches.get(reset[0].fromPatch);
        if(tap?.templateId==='builtin.tapGesture'&&enabled(tap,'1')&&!ambiguous.has(tap.identifier)&&!incoming.has(tap.identifier))
          return {factor:1,gesture:true,axis,tapReset:true};
      }
      if(p.templateId==='builtin.variadicMathMul'&&wire.fromPort==='100'&&p.variadicInfo?.input===2&&inputs?.size===1){
        const [port,edges]=[...inputs][0];
        if(!['1','2'].includes(port)||edges.length!==1)return;
        const factor=scalarValue(p,port==='1'?'2':'1'),upstream=panVector(edges[0],axis,depth+1);
        if(upstream&&factor!==undefined&&number(factor*upstream.factor))return {...upstream,factor:factor*upstream.factor};
      }
    }
    function calc(source:Wire,field:Field,seen:Set<string>):Signal|undefined{
      const p=patches.get(source.fromPatch),port=String(source.fromPort);
      if(!p||p.modelName!=='template_patch_model'||ambiguous.has(p.identifier)||seen.has(p.identifier)||seen.size>=24)return;
      const linked=incoming.get(p.identifier);
      const gesture=field==='scale'?'builtin.pinchGesture':'builtin.group.rotateGesture';
      if(field==='position'&&p.templateId==='builtin.group.shaderVectorUnpack'&&p.variantInfo===13&&
        (port==='100'||port==='101')&&linked?.size===1){
        const vector=linked.get('1');
        return vector?.length===1?panVector(vector[0],port==='100'?0:1):undefined;
      }
      if(field!=='position'&&p.templateId===gesture&&port==='101'&&!linked&&enabled(p,'2'))return unit(1,true);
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
        result={...(input.gesture?input:result),factor:result.factor*input.factor};
        if(!number(result.factor))return;
      }
      return result;
    }
    for(const group of sinks.values()){
      if(group.length!==1)continue;
      const sink=group[0],field=transformPort(sink);
      if(!field||ambiguous.has(sink.identifier))continue;
      const targets=objects.get(sink.object!);
      if(targets?.length!==1||!['sceneObject','block_scene_model','3_d_object_instance_model','plane'].includes(targets[0].model))continue;
      const sinkInputs=incoming.get(sink.identifier)!,writers=sinkInputs.get('101');
      if(sinkInputs.size!==1||writers?.length!==1)continue;
      const target=preview.get(targets[0].id)!;
      let wire=writers[0],block:BlockVectorSignal|undefined;
      const direct=blockOutput(wire),neutral=field==='scale'?1:0;
      if(direct){routes.push({node:target,field,components:[unit(neutral),unit(neutral),unit(neutral)],block:direct});continue;}
      const op=patches.get(wire.fromPatch);
      if(core&&op?.modelName==='patch_group_model'&&!ambiguous.has(op.identifier)){
        // Imported groups can drive each transform independently. Follow the
        // actual forwarded socket and the current edits, including rewires.
        try{
          const value=vectorSignal(connectedVectorProgram(project,core,owner,wire.fromPatch,wire.fromPort));
          if(value&&!value.signals.handlesGestures&&!value.signals.handlesPan&&!value.signals.handlesTap){
            routes.push({node:target,field,components:[unit(neutral),unit(neutral),unit(neutral)],block:value.signal});
            continue;
          }
        }catch{/* Keep the authored pose if a group contains unsupported inputs. */}
      }
      if(core&&op?.templateId==='builtin.group.pack'&&wire.fromPort==='100'){
        try{
          const value=vectorSignal(connectedVectorProgram(project,core,owner,wire.fromPatch,wire.fromPort));
          if(value&&!value.signals.uniforms.size){
            routes.push({node:target,field,components:[unit(neutral),unit(neutral),unit(neutral)],block:value.signal});continue;
          }
        }catch{/* A gesture or tracked joint needs its own input stream. */}
      }
      if(core&&field==='scale'&&op?.templateId==='builtin.variadicMathMul'&&op.variantInfo===5&&
          incoming.get(op.identifier)?.size===1&&op.values?.some(v=>v.value.t==='vec3')){
        // A static object parameter can size a vector without a gesture.
        try{
          const value=vectorSignal(connectedVectorProgram(project,core,owner,wire.fromPatch,wire.fromPort));
          if(value&&!value.signal.animated){
            routes.push({node:target,field,components:[unit(1),unit(1),unit(1)],block:value.signal});continue;
          }
        }catch{/* Leave unsupported vector sources at the authored pose. */}
      }
      if(op?.modelName==='template_patch_model'&&op.templateId===(field==='scale'?'builtin.variadicMathMul':'builtin.variadicMathAdd')&&op.variantInfo===5&&
          op.variadicInfo?.input===2&&!ambiguous.has(op.identifier)&&String(wire.fromPort)==='100'){
          const inputs=incoming.get(op.identifier),left=inputs?.get('1'),right=inputs?.get('2');
          if(inputs?.size!==2||left?.length!==1||right?.length!==1)continue;
          const a=blockOutput(left[0]),b=blockOutput(right[0]);if(!!a===!!b)continue;
          block=a??b;wire=a?right[0]:left[0];
      }
      if(core&&field==='position'&&wire.fromPort==='1001'&&patches.get(wire.fromPatch)?.templateId==='builtin.group.transition'){
        try{
          const value=vectorSignal(connectedVectorProgram(project,core,owner,wire.fromPatch,wire.fromPort));
          if(value?.signals.handlesGestures){
            const offset=block;
            const movement:BlockVectorSignal={animated:true,sample(t){
              const position=value.signal.sample(t),base=offset?.sample(t);
              return base?position.map((x,i)=>x+base[i]) as Triple:position;
            }};
            routes.push({node:target,field,components:[unit(0),unit(0),unit(0)],block:movement,signals:value.signals});
          }
        }catch{/* Other transitions can still use the regular animation path. */}
        continue;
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
      routes.push({node:target,field,components:[result[0],result[1],result[2]],block});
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
  private offset=[0,0];
  private resetOffset=[0,0];
  private seconds=0;
  private states:State[]=[];
  constructor(routes:Route[],groups:ReadonlyMap<string,Object3D>,private core:CompatibilityCore){
    const states=new Map<string,State>();
    for(const route of routes){
      const object=groups.get(route.node.id);if(!object)continue;
      if(route.block&&!route.block.animated&&!route.components.some(v=>v.gesture)&&
         route.block.sample(0).every((x,i)=>x*(route.field==='rotation'?Math.PI/180:1)===route.node.transform[route.field][i]))continue;
      let state=states.get(route.node.id);
      if(!state)states.set(route.node.id,state={source:route.node,object});
      state[route.field]=route;
    }
    this.states=[...states.values()];
  }
  get active(){return this.states.length>0;}
  get handlesGesture(){return this.states.some(s=>[s.scale,s.rotation].some(r=>r?.components.some(v=>v.gesture)));}
  get handlesPan(){return this.states.some(s=>s.position?.components.some(v=>v.axis!==undefined));}
  get handlesPress(){return this.states.some(s=>s.position?.signals?.handlesGestures);}
  event(name:string,on:boolean,seconds:number){
    this.step(seconds);
    for(const state of this.states)if(state.position?.signals){
      state.position.signals.event(name,on);this.apply(state);
    }
  }
  get animated(){return this.states.some(s=>s.scale?.block?.animated||s.position?.block?.animated||s.rotation?.block?.animated);}
  pan(dx:number,dy:number){
    const next=[this.offset[0]+dx,this.offset[1]+dy];
    if(!next.every(n=>number(n)&&Number.isFinite(Math.fround(n))))return;
    this.offset=next;
    for(const state of this.states)if(state.position)this.apply(state);
  }
  tap(){
    if(!this.states.some(s=>s.position?.components.some(v=>v.tapReset)))return false;
    this.resetOffset=this.offset.slice();
    for(const state of this.states)if(state.position)this.apply(state);
    return true;
  }
  step(seconds:number){
    if(!Number.isFinite(seconds)||seconds<0||seconds===this.seconds)return;
    this.seconds=seconds;
    for(const state of this.states)if(state.scale?.block?.animated||state.position?.block?.animated||state.rotation?.block?.animated)this.apply(state);
  }
  update(ratio:number,angle:number){
    const nextScale=this.scale*ratio,nextAngle=this.angle+angle;
    if(!number(nextScale)||nextScale<=0||!number(nextAngle)||
       !Number.isFinite(Math.fround(nextScale))||!Number.isFinite(Math.fround(nextAngle)))return;
    this.scale=nextScale;this.angle=nextAngle;
    for(const state of this.states)if([state.scale,state.rotation].some(r=>r?.components.some(v=>v.gesture)))this.apply(state);
  }
  restart(){
    this.scale=1;this.angle=0;this.offset=[0,0];this.resetOffset=[0,0];this.seconds=0;
    for(const state of this.states){state.position?.signals?.restart();this.apply(state);}
  }
  private apply(state:State){
      const t={...state.source.transform};
      for(const field of ['scale','rotation','position'] as const){
        const route=state[field];
        if(route){
          const block=route.block?.sample(this.seconds);
          t[field]=route.components.map((v,i)=>{
            if(field==='scale')return v.factor*(v.gesture?this.scale:1)*(block?.[i]??1);
            if(field==='rotation')return v.factor*(v.gesture?this.angle:1)+(block?.[i]??0)*Math.PI/180;
            const offset=v.axis===undefined?1:this.offset[v.axis]-(v.tapReset?this.resetOffset[v.axis]:0);
            return v.factor*offset+(block?.[i]??0);
          }) as Triple;
        }
      }
      if(![...t.scale,...t.rotation,...t.position].every(x=>Number.isFinite(Math.fround(x))))return;
      const matrix=this.core.sceneTransform(t);
      if(matrix.every(Number.isFinite))applySourceLocalTransform(state.object,matrix);
  }
}

