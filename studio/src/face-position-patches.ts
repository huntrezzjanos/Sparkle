import {patchProgramOwner} from './patch-program-owner';
import {Matrix4,Quaternion,Vector3,type Object3D} from 'three';
import type {Project} from './core';
import type {TrackedFaceGeometry} from './tracked-face-surface';
import {eyeTrackingIndices,nativeEyeCenter} from './native-eye-tracking.mjs';
import rest from './native-eye-rest.json';
import {trackedMouthOpenness} from './tracked-mouth';

type Vector=[number,number,number];
type Patch={identifier:string;modelName:string;templateId?:string;object?:string;objectProperty?:number;
  variantInfo?:number;variadicInfo?:{input?:number};values?:{port:string;value:{t:string;v:unknown}}[]};
type Wire={fromPatch:string;fromPort:string;toPatch:string;toPort:string};
type Sample=(positions:ArrayLike<number>)=>Vector;
type Scalar=(positions:ArrayLike<number>)=>number;
interface Binding {object:Object3D;read:Sample;scale?:{orientation:Quaternion;position:Vector3;size:Vector3}}
type Side='left'|'right';
export interface EyeBinding {object:Object3D;base:Matrix4;position?:Side;rotation?:Side}
// Socket labels are archived in the original Nose and Forehead patches. The
// landmark rig's named joints identify the corresponding v181 mesh vertices.
// Forehead center is a surface approximation (1.6 mm from the rig at rest).
const vertices:Record<string,Record<string,number>>={
  'builtin.nose':{'100':239,'101':106,'102':648,'103':12},
  'builtin.forehead':{'100':347,'101':7}
};

export function facePositionPatches(project:Project,groups:Map<string,Object3D>,eyes:EyeBinding[]=[]):Binding[]{
  const bindings:Binding[]=[];
  if(project.preview.compiled_document)return bindings;
  for(const owner of project.nodes.filter(n=>n.model==='document'&&n.pointer==='')){
    const scope=patchProgramOwner(project,owner);if(!scope)continue;
    const vp=scope.program;
    if(!Array.isArray(vp?.patches)||!Array.isArray(vp.connections)||!Array.isArray(vp.graphs)||vp.graphs.length!==1)continue;
    const members=new Set(vp.graphs[0]?.subpatches??[]);
    const patches=new Map<string,Patch>();
    let ambiguous=false;
    for(const p of vp.patches as Patch[])if(members.has(p.identifier)){
      if(patches.has(p.identifier))ambiguous=true;
      patches.set(p.identifier,p);
    }
    if(ambiguous)continue;
    const inputs=new Map<string,Wire|null>();
    const key=(id:string,port:string)=>JSON.stringify([id,port]);
    for(const wire of vp.connections as Wire[]){
      if(!patches.has(wire.fromPatch)||!patches.has(wire.toPatch))continue;
      const target=key(wire.toPatch,String(wire.toPort));
      inputs.set(target,inputs.has(target)?null:wire);
    }
    const objects=new Map<string,typeof project.nodes>();
    for(const n of project.nodes)if(scope.objectDocuments.has(n.document)&&n.identifier&&groups.has(n.id)){
      const rows=objects.get(n.identifier)??[];rows.push(n);objects.set(n.identifier,rows);
    }
    const wire=(p:Patch,port:string)=>inputs.get(key(p.identifier,port));
    const value=(p:Patch,port:string)=>p.values?.find(v=>String(v.port)===port)?.value;
    function firstFace(p:Patch,port='1'){
      const producerWire=wire(p,port),producer=producerWire&&patches.get(producerWire.fromPatch);
      if(!producerWire||producerWire.fromPort!=='1001'||!producer||producer.modelName!=='producer_patch_model')return false;
      const tracker=objects.get(producer.object??'');
      if(tracker?.length!==1||tracker[0].model!=='facetracker'||(JSON.parse(tracker[0].properties_json).faceId??0)!==0)return false;
      const pickerWire=wire(producer,'100'),picker=pickerWire&&patches.get(pickerWire.fromPatch);
      if(!pickerWire||pickerWire.fromPort!=='100'||!picker||picker.templateId!=='builtin.facePicker'||wire(picker,'1')!==undefined)return false;
      if((value(picker,'1')?.v??0)!==0)return false;
      const finder=wire(picker,'2');
      return !!finder&&finder.fromPort==='101'&&patches.get(finder.fromPatch)?.templateId==='builtin.faceTracker';
    }
    // A wired socket supersedes its serialized default. Duplicate inputs,
    // unknown operators and cycles must leave the original transform alone.
    function scalar(p:Patch,port:string,active:Set<string>):Scalar|undefined{
      const edge=wire(p,port);
      if(edge===undefined){
        const saved=value(p,port);
        if(saved?.t==='double'&&typeof saved.v==='number'&&Number.isFinite(saved.v))return ()=>saved.v as number;
        return;
      }
      if(!edge)return;
      const from=patches.get(edge.fromPatch);
      if(!from||from.modelName!=='template_patch_model'||active.has(from.identifier)||active.size>=32||--budget<0)return;
      const op=from.templateId??'';
      if(op==='builtin.group.mouthOpen'&&edge.fromPort==='1002'&&firstFace(from,'101'))return trackedMouthOpenness;
      if(edge.fromPort!=='100'||from.variantInfo!==0||from.variadicInfo?.input!==2||
        !['builtin.variadicMathMul','builtin.variadicMathAdd','builtin.variadicMathSub'].includes(op))return;
      active.add(from.identifier);
      const a=scalar(from,'1',active),b=scalar(from,'2',active);
      active.delete(from.identifier);
      if(!a||!b)return;
      return xyz=>op==='builtin.variadicMathMul'?a(xyz)*b(xyz):op==='builtin.variadicMathAdd'?a(xyz)+b(xyz):a(xyz)-b(xyz);
    }
    let budget=0;
    function expression(edge:Wire,active:Set<string>):Sample|undefined{
      const p=patches.get(edge.fromPatch);
      if(!p||p.modelName!=='template_patch_model'||active.has(p.identifier)||active.size>=32||--budget<0)return;
      const op=p.templateId??'',index=vertices[op]?.[String(edge.fromPort)];
      if(op==='builtin.group.pack'&&p.variantInfo===14&&edge.fromPort==='100'){
        active.add(p.identifier);
        const x=scalar(p,'1',active),y=scalar(p,'2',active),z=scalar(p,'3',active);
        active.delete(p.identifier);
        if(x&&y&&z)return xyz=>[x(xyz),y(xyz),z(xyz)];
        return;
      }
      if(op==='builtin.value'&&edge.fromPort==='100'&&wire(p,'1')===undefined){
        const saved=value(p,'1');
        if(saved?.t==='vec3'&&Array.isArray(saved.v)&&saved.v.length===3&&saved.v.every(Number.isFinite))return ()=>saved.v as Vector;
      }
      if(index!==undefined){
        if(!firstFace(p))return;
        return xyz=>[xyz[index*3],xyz[index*3+1],xyz[index*3+2]];
      }
      if(String(edge.fromPort)!=='100'||p.variantInfo!==5||p.variadicInfo?.input!==2||
         !['builtin.variadicMathAdd','builtin.variadicMathSub','builtin.variadicMathMul'].includes(op))return;
      active.add(p.identifier);
      const terms:Sample[]=[];
      for(const port of ['1','2']){
        const input=wire(p,port),literal=value(p,port);
        if(input){const read=expression(input,active);if(read)terms.push(read);}
        else if(input===undefined&&literal?.t==='vec3'&&Array.isArray(literal.v)&&literal.v.length===3&&literal.v.every(Number.isFinite)){
          const point=literal.v as Vector;terms.push(()=>point);
        }
      }
      active.delete(p.identifier);
      if(terms.length!==2)return;
      return xyz=>{
        const a=terms[0](xyz),b=terms[1](xyz);
        return a.map((v,i)=>op==='builtin.variadicMathAdd'?v+b[i]:op==='builtin.variadicMathSub'?v-b[i]:v*b[i]) as Vector;
      };
    }
    const writers=new Map<string,Patch[]>();
    for(const p of patches.values())if(p.modelName==='consumer_patch_model'&&(p.objectProperty===1||p.objectProperty===2||p.objectProperty===3)&&p.object&&wire(p,'101')!==undefined){
      const k=key(p.object,String(p.objectProperty)),list=writers.get(k)??[];list.push(p);writers.set(k,list);
    }
    for(const sinks of writers.values()){
      const sink=sinks[0],rows=objects.get(sink.object!);
      if(sinks.length!==1||rows?.length!==1)continue;
      const input=wire(sink,'101'),upstream=input&&patches.get(input.fromPatch);
      if(sink.objectProperty!==2&&input&&upstream?.templateId==='builtin.eyeball'&&firstFace(upstream)){
        const mode=sink.objectProperty===1?'position':'rotation';
        const side=input.fromPort===(mode==='position'?'102':'104')?'left':input.fromPort===(mode==='position'?'103':'105')?'right':undefined;
        if(side){
          const object=groups.get(rows[0].id)!;
          let binding=eyes.find(row=>row.object===object);
          if(!binding){binding={object,base:object.matrix.clone()};eyes.push(binding);}
          binding[mode]=side;
        }
        continue;
      }
      if(sink.objectProperty!==1&&!(sink.objectProperty===2&&sink.variantInfo===10&&
        ['3_d_object_instance_model','block_scene_model','sceneObject'].includes(rows[0].model)))continue;
      budget=1024;
      const read=input&&expression(input,new Set());
      if(!read)continue;
      const object=groups.get(rows[0].id)!;
      if(sink.objectProperty===1){bindings.push({object,read});continue;}
      const position=new Vector3(),orientation=new Quaternion(),size=new Vector3();
      object.matrix.decompose(position,orientation,size);
      if(orientation.toArray().every(Number.isFinite))bindings.push({object,read,scale:{position,orientation,size}});
    }
  }
  return bindings;
}

export function applyEyeBindings(bindings:EyeBinding[],frame?:TrackedFaceGeometry){
  for(const {object,base,position,rotation} of bindings){
    const matrix=object.matrix.copy(base);
    const q=rotation&&frame?.eyes?.rotation?.[rotation];
    if(q){
      const p=new Vector3(),scale=new Vector3();
      matrix.decompose(p,new Quaternion(),scale);matrix.compose(p,new Quaternion().fromArray(q),scale);
    }
    if(position){
      let center:number[]=frame?.eyes?.[position]??rest.centers[position];
      if(frame&&!frame.eyes){
        // Saved motion provides the same registered vertices already in meters.
        const [a,b]=eyeTrackingIndices[position].map((i:number)=>frame.positions.slice(i*3,i*3+3).map(x=>x/Math.fround(1/960)));
        center=nativeEyeCenter(a,b);
      }
      matrix.setPosition(center[0],center[1],center[2]);
    }
    object.matrixWorldNeedsUpdate=true;
  }
}

export function applyFacePositions(bindings:Binding[],positions:ArrayLike<number>){
  if(positions.length!==1293*3)return;
  for(const {object,read,scale} of bindings){
    const value=read(positions);
    if(!value.every(n=>Number.isFinite(Math.fround(n))))continue;
    if(scale){
      // Read translation after other live position inputs. Always compose
      // absolute scale against the authored rotation, never last frame's size.
      scale.position.setFromMatrixPosition(object.matrix);
      object.matrix.compose(scale.position,scale.orientation,scale.size.fromArray(value));
    }else object.matrix.setPosition(value[0],value[1],value[2]);
    object.matrixWorldNeedsUpdate=true;
  }
}
