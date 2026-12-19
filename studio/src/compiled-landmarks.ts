import type {Project} from './core';
import {Euler,Matrix4,type Object3D} from 'three';
import {eyeOpenness,landmarkSample} from './face-ports';
import {trackedMouthOpenness} from './tracked-mouth';
import {bodyPoint,jointPorts} from './body-ports';

// v181 spark.exe uses numeric tags in .patches and named output ports in FBFX.
// Nose 0x14d3520, forehead 0x13b3250 and eye 0x1359af0 (image-relative).
export const landmarkPorts=new Map<string,string[]>([
  ['builtin.nose',['bridge','leftNostril','rightNostril','tip']],
  ['builtin.forehead',['center','top']],
  ['builtin.eye',['left','right'].flatMap(side=>['Center','InsideCorner','OutsideCorner','LowerEyelidCenter','UpperEyelidCenter','Openness'].map(key=>side+key))]
]);
export type Link={componentIdentifier:string;portName:string;modelName:string};
export type Component={modelName:string;identifier:string;name:string;type:string;parameters:string;
  inputs:{name:string;connection:Link;modelName:string;identifier:string}[]};
type Signal={width:number;live:boolean;sample:(points:ArrayLike<number>)=>number[]};
const finite=(x:unknown)=>typeof x==='number'&&Number.isFinite(Math.fround(x));
const axes=['x','y','z'];

// Resolve complete XYZ triples by connection ownership. A partial, ambiguous,
// cyclic or unsupported branch must not replace an authored pose.
type Pose={rotation?:Euler;time?:number;epoch:number};
export function landmarkRoutes(rows:Component[],display?:{width:number;height:number},pose?:Pose){
  const routes:{id:string;field:string;signal:Signal}[]=[];
  if(!Array.isArray(rows)||!rows.length||rows.length>32768)return routes;
  const map=new Map<string,Component>();
  for(const item of rows){
    if(!item||item.modelName!=='component'||typeof item.identifier!=='string'||map.has(item.identifier))return routes;
    map.set(item.identifier,item);
  }
  const params=(c:Component)=>{
    try{const value=JSON.parse(c.parameters);if(value&&typeof value==='object')return value;}catch{}
    return {};
  };
  function input(c:Component|undefined,name:string){
    if(!c||!Array.isArray(c.inputs))return;
    const ports=c.inputs.filter(x=>x?.name===name);
    if(ports.length===1)return ports[0]?.connection;
  }
  function source(w:Link|undefined,type:string,port:string){
    if(!w||w.portName!==port)return;
    const row=map.get(w.componentIdentifier);
    if(row?.type===type)return row;
  }
  function firstFace(link?:Link){
    const picker=source(link,'builtin.facePicker','face');
    if(!picker||!source(input(picker,'data'),'builtin.faceTracker','data'))return false;
    const index=source(input(picker,'faceIndex'),'builtin.constantScalarSignal','signal');
    return !!index&&params(index).value===0;
  }
  const visited=new Set<string>(),cache=new Map<string,Signal|undefined>();
  let budget=16384;
  function resolve(w?:Link):Signal|undefined{
    if(!w||typeof w.componentIdentifier!=='string'||typeof w.portName!=='string')return;
    const c=map.get(w.componentIdentifier),key=JSON.stringify([w.componentIdentifier,w.portName]);
    if(!c||visited.has(key)||visited.size>=48||--budget<0)return;
    if(cache.has(key))return cache.get(key);
    visited.add(key);
    const result=evaluate(c,w.portName);
    visited.delete(key);cache.set(key,result);
    if(!result)return;
    // Shared expressions are evaluated once per frame even when the graph
    // fans out and returns to the same node through many paths.
    let previous=-1,value:number[];
    const signal={...result,sample:(pts:ArrayLike<number>)=>{
      if(previous!==frame){value=result.sample(pts);previous=frame;}
      return value;
    }};
    cache.set(key,signal);return signal;
  }
  let frame=0;
  function evaluate(c:Component,port:string):Signal|undefined{
    const op=c.type;
    if((op==='builtin.constantScalarSignal'||op==='builtin.constantVec3Signal')&&port==='signal'){
      const v=params(c).value,width=op==='builtin.constantScalarSignal'?1:3;
      const a=width===1?[v]:v;
      if(Array.isArray(a)&&a.length===width&&a.every(finite))return {width,live:false,sample:()=>a};
      return;
    }
    if(display){
      const index=jointPorts.get(op)?.indexOf(port)??-1;
      if(index>=0){
        const person=source(input(c,'body'),'builtin.bodySelect','body');
        const finder=source(input(person,'bodies'),'builtin.bodyFinder','bodies');
        const slot=source(input(person,'index'),'builtin.constantScalarSignal','signal');
        const i=slot&&params(slot).value;
        if(!finder||!Number.isSafeInteger(i)||i<0)return;
        return {width:2,live:true,sample:p=>bodyPoint(p,i,op.slice(8),100+index,display.width,display.height)??[NaN,NaN]};
      }
      if(op==='builtin.shaders.vectorSwizzler'&&port==='out0'||op==='builtin.2DPointSignal'&&(port==='x'||port==='y')){
        const mask=source(input(c,'in1'),'builtin.constantStringSignal','signal');
        const axis=op==='builtin.2DPointSignal'?port:mask&&params(mask).value;
        if(axis!=='x'&&axis!=='y')return;
        const point=resolve(input(c,op==='builtin.2DPointSignal'?'point':'in0'));
        if(point?.width!==2)return;
        return {width:1,live:point.live,sample:p=>[point.sample(p)[axis==='x'?0:1]]};
      }
    }
    const tag=display?-1:landmarkPorts.get(op)?.indexOf(port)??-1;
    if(tag>=0&&firstFace(input(c,'face'))){
      if(op==='builtin.eye'&&tag%6===5)return {width:1,live:true,sample:p=>[eyeOpenness(tag<6?'left':'right',p)]};
      const sample=landmarkSample(op,String(tag+100));
      if(sample)return {width:3,live:true,sample};
    }
    if(!display&&op==='builtin.mouth'&&port==='openness'){
      const face=source(input(c,'mouth'),'builtin.face','mouth');
      if(firstFace(input(face,'face')))return {width:1,live:true,sample:p=>[trackedMouthOpenness(p)]};
    }
    if(!display&&op==='builtin.transformSignal'&&/^rotation[XYZ]$/.test(port)){
      const face=source(input(c,'transform'),'builtin.face','transform');
      const axis=port.at(-1)!.toLowerCase() as 'x'|'y'|'z';
      if(firstFace(input(face,'face')))return {width:1,live:true,sample:()=>[pose?.rotation?.[axis]??NaN]};
    }
    if(!display&&op==='builtin.pointSignal'&&axes.includes(port)){
      const vector=resolve(input(c,'point'));
      if(vector?.width===3)return {width:1,live:vector.live,sample:p=>[vector.sample(p)[axes.indexOf(port)]]};
    }
    if(!display&&op==='builtin.mathAbs'&&port==='result'){
      const arg=resolve(input(c,'left'));
      if(arg?.width===1)return {width:1,live:arg.live,sample:p=>[Math.abs(arg.sample(p)[0])]};
    }
    if(!display&&op==='builtin.expSmoothScalar'&&port==='output'){
      const arg=resolve(input(c,'input')),tau=params(c).damping;
      if(arg?.width!==1||!finite(tau)||tau<0)return;
      let previous=NaN,at=NaN,epoch=-1;
      return {width:1,live:arg.live,sample:p=>{
        const x=arg.sample(p)[0],now=pose?.time??NaN,dt=now-at;
        if(!Number.isFinite(x))return [NaN];
        // All consumers of this output share a single history. A seek,
        // loss of tracking or simulator restart begins a new history.
        previous=epoch===pose?.epoch&&tau>0&&dt>=0&&dt<250?previous+(x-previous)*-Math.expm1(-dt/tau):x;
        at=now;epoch=pose?.epoch??-1;return [previous];
      }};
    }
    if(op==='builtin.pointPack'&&port==='point'){
      const signals=axes.map(axis=>resolve(input(c,axis)));
      if(signals.every(s=>s?.width===1))return {width:3,live:signals.some(s=>s!.live),sample:p=>signals.map(s=>s!.sample(p)[0])};
    }
    if(['builtin.variadicMathMul','builtin.variadicMathAdd','builtin.variadicMathSub'].includes(op)&&port==='output'&&params(c).inputsCount===2){
      const a=resolve(input(c,'value1')),b=resolve(input(c,'value2'));
      if(!a||!b||a.width!==b.width)return;
      return {width:a.width,live:a.live||b.live,sample:p=>{
        const x=a.sample(p),y=b.sample(p);
        return x.map((n,i)=>op.endsWith('Mul')?n*y[i]:op.endsWith('Add')?n+y[i]:n-y[i]);
      }};
    }
  }
  const setters=new Map<string,{id:string;field:string;point?:Component;axes:Set<string>;invalid:boolean}>();
  for(const row of rows){
    const m=/^builtin\.sceneObject(Position|Scale|Rotation)([XYZ])$/.exec(row.type);
    if(!m)continue;
    const id=params(row).identifier;
    if(typeof id!=='string'||!id)continue;
    const field=m[1],key=JSON.stringify([id,field]),axis=m[2].toLowerCase();
    const point=source(input(row,'signal'),'builtin.pointSignal',axis);
    let group=setters.get(key);
    if(!group){group={id,field,point,axes:new Set(),invalid:false};setters.set(key,group);}
    if(!point||point!==group.point||group.axes.has(axis))group.invalid=true;
    group.axes.add(axis);
  }
  for(const {id,field,point,axes,invalid} of setters.values()){
    if(invalid||axes.size!==3)continue;
    const result=resolve(input(point,'point'));
    if(!result?.live||result.width!==3)continue;
    routes.push({id,field,signal:{...result,sample:p=>{frame++;return result.sample(p);}}});
  }
  return routes;
}

export function compiledLandmarks(project:Project,groups:Map<string,Object3D>,sourceRows?:Component[],sourceDocument?:string){
  const doc=sourceDocument??project.preview.compiled_document;
  if(!doc)return;
  let rows=sourceRows;
  if(!rows){
    const raw=project.source_documents[doc]?.original_json;
    if(!raw||!raw.includes('builtin.facePicker'))return;
    const root=JSON.parse(raw);
    const parts=root.children?.filter((g:Component)=>g.modelName==='components');
    if(parts?.length!==1)return;
    rows=parts[0].children;
  }
  if(!rows)return;
  const pose:Pose={epoch:0},rotation=new Euler(),matrix=new Matrix4(),axesMatrix=new Matrix4().makeScale(1,-1,-1);
  const usesPose=rows.some(c=>c.type==='builtin.transformSignal');
  const routes=landmarkRoutes(rows,undefined,pose);
  const apply:((p:ArrayLike<number>)=>void)[]=[];
  const transforms=new Map<Object3D,{rotation:Object3D['quaternion'];scale:Object3D['scale']}>();
  for(const {id,field,signal} of routes){
    const target=project.nodes.filter(n=>n.document===doc&&n.identifier===id&&groups.has(n.id));
    if(target.length!==1)continue;
    const item=groups.get(target[0].id)!;
    const pos=item.position.clone(),angles=new Euler();
    if(!transforms.has(item)){
      const rotation=item.quaternion.clone(),scale=item.scale.clone();
      item.matrix.decompose(pos,rotation,scale);
      transforms.set(item,{rotation,scale});
    }
    const {rotation:rot,scale:size}=transforms.get(item)!;
    if(field==='Scale'&&!rot.toArray().every(finite))continue;
    apply.push(p=>{
      const value=signal.sample(p);
      if(!value.every(finite))return;
      if(field==='Position')item.matrix.setPosition(value[0],value[1],value[2]);
      else{
        if(field==='Rotation')rot.setFromEuler(angles.set(value[0],value[1],value[2],'ZYX'));
        else size.fromArray(value);
        item.matrix.compose(pos.setFromMatrixPosition(item.matrix),rot,size);
      }
      item.matrixWorldNeedsUpdate=true;
    });
  }
  if(!apply.length)return;
  return {count:apply.length,reset(){pose.epoch++;pose.rotation=undefined;pose.time=undefined;},
    update(p:ArrayLike<number>,face?:ArrayLike<number>,ms?:number){
    pose.time=ms;
    if(usesPose){
      if(face?.length!==16||!Array.prototype.every.call(face,Number.isFinite)){pose.epoch++;pose.rotation=undefined;}
      else{
        matrix.fromArray(face as number[]).premultiply(axesMatrix).extractRotation(matrix);
        pose.rotation=rotation.setFromRotationMatrix(matrix,'ZYX');
      }
    }
    if(p?.length===1293*3)for(const run of apply)run(p);
  }};
}
