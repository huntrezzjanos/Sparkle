import type {Project,SceneNode} from './core';
import {patchProgramOwner} from './patch-program-owner';
import {trackedMouthOpenness} from './tracked-mouth';

// Spark's Faces collection and the selected Face are separate native object
// types (9/4 and 9/3). Face Finder uses the opposite tag order to Body Finder.
// Ordered rows follow the Patch Editor labels, not numeric property order.
type Port={tag:string;name:string;direction:string;types:string[]};
const input=(tag:number,name:string,type:string):Port=>({tag:String(tag),name,direction:'input',types:[type]});
const output=(tag:number,name:string,type:string):Port=>({tag:String(tag),name,direction:'output',types:[type]});
const vectors=(...names:string[])=>names.map((name,i)=>output(100+i,name,'vec3'));
const face=input(1,'Face','face');
const lids=(tag:number,side:string)=>[
  ...['Eye Center','Inside Corner','Outside Corner','Lower Eyelid Center','Upper Eyelid Center'].map(
    (name,i)=>output(tag+i,side+' '+name,'vec3')),
  output(tag+5,side+' Openness','float')
];
export const facePorts=new Map<string,Port[]>([
  ['builtin.faceTracker',[output(101,'Faces','faces'),output(100,'Count','number')]],
  ['builtin.facePicker',[input(2,'Faces','faces'),input(1,'Index','number'),output(100,'Face','face')]],
  ['builtin.nose',[face,...vectors('Bridge','Left Nostril','Right Nostril','Nose Tip')]],
  ['builtin.forehead',[face,...vectors('Center','Top')]],
  ['builtin.eye',[face,...lids(100,'Left'),...lids(106,'Right')]],
  ['builtin.group.mouthOpen',[input(101,'Face','face'),output(1001,'Open State','bool'),output(1002,'Openness','float')]],
  ['builtin.eyeball',[face,...vectors('Left Iris','Right Iris','Left Eyeball Center','Right Eyeball Center','Left Eyeball Rotation','Right Eyeball Rotation')]]
]);
export const faceProducerPorts=[input(100,'Face','face'),output(1001,'Face','face'),
  output(1002,'3D Position','vec3'),output(1003,'3D Scale','vec3'),output(1004,'3D Rotation','vec3')];
export function faceOp(node:SceneNode):string|undefined{
  if(node.model!=='template_patch_model')return;
  const id=JSON.parse(node.properties_json).templateId;
  if(facePorts.has(id))return id;
}

// Nose bridge, nostrils and tip use points 29, 32, 34 and 30 in both
// v181 v01_high_end map68 and map96. Point 33 (vertex 12) sits between
// the nostrils, below the tip. Forehead center is a surface approximation.
export const faceVertices:Record<string,Record<string,number>>={
  'builtin.nose':{'100':239,'101':106,'102':648,'103':527},
  'builtin.forehead':{'100':347,'101':7}
};

// Use the same high-face corners and eyelid contours as the compiled
// animation and material readers. Eye center is the surface midpoint,
// distinct from the internal pivot of the Eyeball patch.
export const eyeVertices={left:[74,119,156,160],right:[616,661,698,702]} as const;
type Side=keyof typeof eyeVertices;
const distance=(xyz:ArrayLike<number>,a:number,b:number)=>Math.hypot(
  xyz[3*a]-xyz[3*b],xyz[3*a+1]-xyz[3*b+1],xyz[3*a+2]-xyz[3*b+2]);
export function eyeOpenness(side:Side,xyz:ArrayLike<number>){
  const [outer,inner,upper,lower]=eyeVertices[side],width=distance(xyz,outer,inner);
  // Approximate the continuous signal from observed closed/open frames.
  return width>1e-6?Math.min(1,Math.max(0,(distance(xyz,upper,lower)/width-.06)/.30)):NaN;
}
export function landmarkSample(op:string,port:string):((xyz:ArrayLike<number>)=>[number,number,number])|undefined{
  let index=faceVertices[op]?.[port];
  if(op==='builtin.eye'){
    const tag=Number(port)-100;
    if(!Number.isInteger(tag)||tag<0||tag>11||tag%6===5)return;
    const [outer,inner,upper,lower]=eyeVertices[tag<6?'left':'right'];
    if(tag%6===0)return xyz=>[(xyz[outer*3]+xyz[inner*3])/2,(xyz[outer*3+1]+xyz[inner*3+1])/2,(xyz[outer*3+2]+xyz[inner*3+2])/2];
    index=[inner,outer,lower,upper][tag%6-1];
  }
  if(!Number.isInteger(index))return;
  const base=index*3;
  return xyz=>[xyz[base],xyz[base+1],xyz[base+2]];
}

type Patch={identifier:string;modelName:string;templateId?:string;object?:string;
  values?:{port:string;value:{t:string;v:unknown}}[]};
type Wire={fromPatch:string;fromPort:string;toPatch:string;toPort:string};
type Signals={
  finders:Set<string>;trackers:Map<string,number>;landmarks:Map<string,{slot:number;op:string}>;
};
const cache=new WeakMap<Project,Map<string,Signals>>();
const marker='#/visual_programming@';
export const graphKey=(document:string,id:string)=>document+marker+id;

function collect(project:Project){
  const result=new Map<string,Signals>();
  for(const root of project.nodes){
    if(root.model!=='document'||root.pointer!=='')continue;
    const scope=patchProgramOwner(project,root);
    if(!scope)continue;
    const {program:vp,document,objectDocuments}=scope;
    if(!Array.isArray(vp.graphs)||!Array.isArray(vp.patches)||!vp.patches.some(p=>p?.templateId==='builtin.faceTracker'))continue;
    const records=new Map<string,SceneNode|null>();
    for(const n of project.nodes)if(n.identifier&&n.model==='facetracker'&&objectDocuments.has(n.document)){
      records.set(n.identifier,records.has(n.identifier)?null:n);
    }
    const all=new Map<string,Patch|null>();
    for(const p of vp.patches as Patch[])if(p&&typeof p.identifier==='string')all.set(p.identifier,all.has(p.identifier)?null:p);
    const inputs=new Map<string,Wire|null>();
    const key=(id:string,port:string)=>JSON.stringify([id,String(port)]);
    for(const w of (Array.isArray(vp.connections)?vp.connections:[]) as Wire[])if(w){
      const id=key(w.toPatch,w.toPort);
      inputs.set(id,inputs.has(id)?null:w);
    }
    for(const g of [...vp.graphs,...vp.patches]){
      if(!g||!Array.isArray(g.subpatches)||!['patch_graph','patch_group_model'].includes(g.modelName))continue;
      const members=new Set<string>(g.subpatches);
      if(members.size!==g.subpatches.length)continue;
      const links=(p:Patch,tag:string,output:string)=>{
        const w=inputs.get(key(p.identifier,tag));
        if(w&&String(w.fromPort)===output&&members.has(w.fromPatch))return all.get(w.fromPatch)??undefined;
      };
      const patches=Array.from(members,id=>all.get(id)).filter((p):p is Patch=>!!p);
      const finders=new Set(patches.filter(p=>p.modelName==='template_patch_model'&&p.templateId==='builtin.faceTracker').map(p=>p.identifier));
      if(!finders.size)continue;
      const slots=new Map<string,number>();
      for(const p of patches){
        if(p.modelName!=='template_patch_model'||p.templateId!=='builtin.facePicker')continue;
        const from=links(p,'2','101');
        if(!from||!finders.has(from.identifier)||inputs.has(key(p.identifier,'1')))continue;
        if(p.values!==undefined&&!Array.isArray(p.values))continue;
        const saved=p.values?.filter(v=>String(v?.port)==='1')??[];
        if(saved.length>1||saved.length===1&&saved[0]?.value?.t!=='int')continue;
        const slot=saved.length?saved[0].value.v:0;
        if(typeof slot==='number'&&Number.isSafeInteger(slot)&&slot>=0&&slot<5)slots.set(p.identifier,slot);
      }
      const producers=new Map<string,number>(),trackers=new Map<string,number>();
      for(const p of patches){
        if(p.modelName!=='producer_patch_model'||!p.object)continue;
        const tracker=records.get(p.object),source=links(p,'100','100');
        if(!source||!tracker)continue;
        const slot=slots.get(source.identifier);if(slot===undefined)continue;
        producers.set(p.identifier,slot);
        trackers.set(tracker.id,trackers.has(tracker.id)?-1:slot);
      }
      const landmarks=new Map<string,{slot:number;op:string}>();
      for(const p of patches){
        const op=p.templateId;
        if(p.modelName!=='template_patch_model'||!op||!facePorts.has(op))continue;
        const port=op==='builtin.group.mouthOpen'?'101':'1';
        const producer=links(p,port,'1001'),picker=links(p,port,'100');
        const slot=producer?producers.get(producer.identifier):picker?slots.get(picker.identifier):undefined;
        if(slot!==undefined)landmarks.set(p.identifier,{op,slot});
      }
      result.set(graphKey(document,g.identifier),{finders,trackers,landmarks});
    }
  }
  return result;
}
export function faceGraphs(project:Project){
  let map=cache.get(project);
  if(!map){map=collect(project);cache.set(project,map);}
  return map;
}
export function faceTrackerOverrides(project:Project){
  const slots=new Map<string,number>();
  for(const {trackers} of faceGraphs(project).values())for(const [id,slot] of trackers)
    slots.set(id,slots.has(id)?-1:slot);
  for(const [id,slot] of slots)if(slot<0)slots.delete(id);
  return slots;
}
export function faceReadouts(project:Project,graph:string,xyz:ArrayLike<number>|null|undefined){
  const values=new Map<string,string>();
  const data=faceGraphs(project).get(graph);
  if(!data||xyz===undefined)return values;
  for(const id of data.finders)values.set(id+'/100',xyz?'1':'0');
  if(!xyz||xyz.length!==1293*3)return values;
  for(const [id,{slot,op}] of data.landmarks){
    if(slot!==0)continue;
    if(op==='builtin.group.mouthOpen'){
      const n=trackedMouthOpenness(xyz);
      if(Number.isFinite(n))values.set(id+'/1002',n.toFixed(3));
    }
    if(op==='builtin.eye')for(const [tag,side] of [['105','left'],['111','right']] as const){
      const n=eyeOpenness(side,xyz);
      if(Number.isFinite(n))values.set(id+'/'+tag,n.toFixed(3));
    }
    for(const {tag:port,direction} of facePorts.get(op)??[]){
      if(direction==='input')continue;
      const sample=landmarkSample(op,port);
      if(!sample)continue;
      const v=sample(xyz);
      if(v.every(Number.isFinite))values.set(id+'/'+port,v.map(n=>n.toFixed(3)).join(', '));
    }
  }
  return values;
}
