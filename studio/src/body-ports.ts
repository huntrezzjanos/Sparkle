import type {Project,SceneNode} from './core';
import {currentPatchProgram} from './current-patch-program';

// Port numbers and types in the Lenslist workshop's saved builtin patches.
// The original port tags are stored as decimal strings in Patches V2.
// Keep the collection and a single selected body as distinct opaque types.
type BodyPort={name:string;types:string[];direction:'input'|'output'};
const input=(name:string,type:string):BodyPort=>({name,types:[type],direction:'input'});
const output=(name:string,type:string):BodyPort=>({name,types:[type],direction:'output'});
const arm=(side:string)=>({
  1:input('Body','body'),100:output(side+' Shoulder','vec2'),
  101:output(side+' Elbow','vec2'),102:output(side+' Wrist','vec2')
});
export const bodyPorts=new Map<string,Record<string,BodyPort>>([
  ['builtin.bodyFinder',{100:output('Bodies','bodies'),101:output('Count','number')}],
  ['builtin.bodySelect',{1:input('Bodies','bodies'),2:input('Index','number'),100:output('Body','body')}],
  ['builtin.bodyRightArm2D',arm('Right')],
  ['builtin.bodyLeftArm2D',arm('Left')]
]);

const limbs=new Map([['bodyRightArm2D',0],['bodyLeftArm2D',6],['bodyRightLeg2D',12],['bodyLeftLeg2D',18]]);
export function bodyPoint(points:readonly number[],index:number,op:string,tag:number,width:number,height:number){
  const offset=index*24+(limbs.get(op)??NaN)+(tag-100)*2;
  if(!Number.isInteger(index)||index<0||!Number.isInteger(offset)||![100,101,102].includes(tag)||offset+1>=points.length)return;
  const span=Math.max(width,height);
  return [width/2+span*(points[offset]/4096-.5),height/2+span*(points[offset+1]/4096-.5)];
}

type Wire={fromPatch:string;toPatch:string;fromPort:string;toPort:string};
type Patch={identifier:string;templateId?:string;modelName:string;values?:{port:string;value:{t:string;v:number}}[]};
type Readout={key:string;op:string;index:number;tag:number};
const cache=new WeakMap<Project,Map<string,Readout[]>>();

// Resolve only complete, unambiguous routes in the selected graph. A wired
// index cannot be replaced with the stored default if its driver is unknown.
function probes(project:Project,document:string,graph:string){
  const vp=currentPatchProgram(project,document);
  if(!Array.isArray(vp?.graphs)||!Array.isArray(vp.patches))return [];
  const owner=[...vp.graphs,...vp.patches].find(p=>p?.identifier===graph);
  if(!Array.isArray(owner?.subpatches))return [];
  const members=new Set<string>(owner.subpatches);
  const patches=new Map<string,Patch>();
  for(const p of vp.patches as Patch[])if(p&&members.has(p.identifier)){
    if(patches.has(p.identifier))return [];
    patches.set(p.identifier,p);
  }
  const inputs=new Map<string,Wire|null>();
  for(const w of (Array.isArray(vp.connections)?vp.connections:[]) as Wire[]){
    if(!w||!members.has(w.toPatch))continue;
    const key=w.toPatch+'/'+w.toPort;
    inputs.set(key,inputs.has(key)?null:w);
  }
  const source=(p:Patch,type:string)=>{
    const wire=inputs.get(p.identifier+'/1');
    const prev=wire&&patches.get(wire.fromPatch);
    if(prev?.modelName==='template_patch_model'&&prev.templateId===type&&String(wire?.fromPort)==='100')return prev;
  };
  const rows:Readout[]=[];
  for(const p of patches.values()){
    const op=p.templateId;
    if(!op||!bodyPorts.has(op)||p.modelName!=='template_patch_model')continue;
    if(op==='builtin.bodyFinder'){
      rows.push({key:p.identifier+'/101',op,index:0,tag:101});continue;
    }
    if(!limbs.has(op.slice(8)))continue;
    const select=source(p,'builtin.bodySelect');
    if(!select||!source(select,'builtin.bodyFinder')||inputs.has(select.identifier+'/2'))continue;
    const saved=Array.isArray(select.values)?select.values.filter(item=>String(item?.port)==='2'):[];
    if(saved.length>1||saved.length===1&&saved[0].value?.t!=='int')continue;
    const index=saved[0]?.value.v??0;
    if(!Number.isInteger(index)||index<0)continue;
    for(const tag of [100,101,102])rows.push({key:p.identifier+'/'+tag,op,index,tag});
  }
  return rows;
}

export function bodyReadouts(project:Project,graphKey:string,points:readonly number[],width:number,height:number){
  const values=new Map<string,number[]>();
  const marker='#/visual_programming@',i=graphKey.lastIndexOf(marker);
  if(i<0)return values;
  let byGraph=cache.get(project);
  if(!byGraph){byGraph=new Map();cache.set(project,byGraph);}
  let bindings=byGraph.get(graphKey);
  if(!bindings){
    bindings=probes(project,graphKey.slice(0,i),graphKey.slice(i+marker.length));
    byGraph.set(graphKey,bindings);
  }
  for(const {key,op,index,tag} of bindings){
    const v=op==='builtin.bodyFinder'?[points.length/24]:bodyPoint(points,index,op.slice(8),tag,width,height);
    if(v)values.set(key,v);
  }
  return values;
}
export const isBodyNode=(n:SceneNode)=>n.model==='template_patch_model'&&bodyPorts.has(JSON.parse(n.properties_json).templateId);
