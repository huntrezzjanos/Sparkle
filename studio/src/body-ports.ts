import type {Project,SceneNode} from './core';
import {currentPatchProgram} from './current-patch-program';
import {patchProgramOwner} from './patch-program-owner';
import {mainSourceScene} from './source-scene';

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
const leg=(side:string)=>({
  1:input('Body','body'),100:output(side+' Hip','vec2'),
  101:output(side+' Knee','vec2'),102:output(side+' Ankle','vec2')
});
// Native arm and leg component ports in v181 spark.exe, image offsets
// 0x164b5b0, 0x141fdc0, 0x164e580 and 0x1422da0. The saved tags start at 100.
export const jointPorts=new Map<string,string[]>([
  ['builtin.bodyRightArm2D',['rightShoulder2D','rightElbow2D','rightWrist2D']],
  ['builtin.bodyLeftArm2D',['leftShoulder2D','leftElbow2D','leftWrist2D']],
  ['builtin.bodyRightLeg2D',['rightHip2D','rightKnee2D','rightAnkle2D']],
  ['builtin.bodyLeftLeg2D',['leftHip2D','leftKnee2D','leftAnkle2D']]
]);
export const bodyPorts=new Map<string,Record<string,BodyPort>>([
  ['builtin.bodyFinder',{100:output('Bodies','bodies'),101:output('Count','number')}],
  ['builtin.bodySelect',{1:input('Bodies','bodies'),2:input('Index','number'),100:output('Body','body')}],
  ['builtin.bodyRightArm2D',arm('Right')],
  ['builtin.bodyLeftArm2D',arm('Left')],
  ['builtin.bodyRightLeg2D',leg('Right')],
  ['builtin.bodyLeftLeg2D',leg('Left')]
]);

const limbs=new Map([['bodyRightArm2D',0],['bodyLeftArm2D',6],['bodyRightLeg2D',12],['bodyLeftLeg2D',18]]);
// BodyTrack stores positions in square units. Imported video and camera
// images use their actual dimensions. Apply the same centered cover crop as
// cameraImageCrop, leaving off-screen positions unclamped for patch math.
export function cropBodyPoints(points:readonly number[],sourceWidth:number,sourceHeight:number,width:number,height:number):number[]{
  if(points.length%24||![sourceWidth,sourceHeight,width,height].every(n=>Number.isFinite(n)&&n>0))return [];
  const scale=Math.max(width/sourceWidth,height/sourceHeight)/Math.max(width,height);
  const all=points.map((v,i)=>2048+(v-2048)*(i%2?sourceHeight:sourceWidth)*scale);
  if(all.length<48)return all;
  // An off-screen bystander must not become Body 0 ahead of the subject.
  // Keep remaining people available to explicitly indexed patches.
  const groups=[[],[]] as number[][];
  const dx=2048*width/Math.max(width,height),dy=2048*height/Math.max(width,height);
  for(let i=0;i<all.length;i+=24){
    const row=all.slice(i,i+24);
    const visible=[0,6,12,18].some(j=>Math.abs(row[j]-2048)<=dx&&Math.abs(row[j+1]-2048)<=dy);
    groups[visible?0:1].push(...row);
  }
  return groups[0].concat(groups[1]);
}

// The simulator uses a focal-plane span of one design long edge for an
// uncalibrated body scene. The camera crop already scales that span. Using
// the average raw pixel dimension would magnify a 4:3 input by 7/6.
export function bodyFocalLength(w:number,h:number,width:number,height:number){
  return Math.max(width,height)/Math.max(width/w,height/h);
}

export function swapBodySides(points:readonly number[]){
  if(points.length%24)return [];
  return points.map((_,i)=>points[i%12<6?i+6:i-6]);
}
export function bodyPoint(points:ArrayLike<number>,index:number,op:string,tag:number,width:number,height:number){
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

function bindingsFor(project:Project,graphKey:string){
  const marker='#/visual_programming@',i=graphKey.lastIndexOf(marker);
  if(i<0)return [];
  let byGraph=cache.get(project);
  if(!byGraph){byGraph=new Map();cache.set(project,byGraph);}
  let bindings=byGraph.get(graphKey);
  if(!bindings){
    bindings=probes(project,graphKey.slice(0,i),graphKey.slice(i+marker.length));
    byGraph.set(graphKey,bindings);
  }
  return bindings;
}
export function bodyWidths(project:Project,graphKey:string){
  return new Map(bindingsFor(project,graphKey).map(({key,op})=>[key,op==='builtin.bodyFinder'?1:2]));
}

// v181 Studio's capability updater (0x3bedcf0) writes minimum 137 for
// body tracking with 2D keypoints, 101 for plain body tracking. The
// Lenslist v136/v137 projects both store 137. Preview clips never opt in.
const jointTrackingMinimum=137;
export function bodyManifestUpdate(project:Project,forCompilation=false){
  if(!forCompilation&&!project.edits.length)return;
  if(project.preview.compiled_document||!project.nodes.some(n=>
    n.model==='template_patch_model'&&n.properties_json.includes('builtin.bodyFinder')))return;
  const root=mainSourceScene(project);
  if(!root?.manifest)return;
  const fields=JSON.parse(root.manifest.properties_json);
  const minimum=fields.bodyTrackingMinVersion;
  if(minimum!=null&&(!Number.isSafeInteger(minimum)||minimum<0))return;
  if(fields.effectUsesBodyTracking===true&&fields.effectUsesBodyTracking2DKeyPoints===true&&minimum>=jointTrackingMinimum)return;
  const scope=patchProgramOwner(project,root.owner);
  if(!scope||!Array.isArray(scope.program.graphs))return;
  if(!forCompilation&&!project.edits.some(edit=>edit.document===scope.document&&edit.pointer===''&&
    typeof edit.properties_json==='string'&&edit.properties_json.includes('"visual_programming"')))return;
  for(const graph of scope.program.graphs){
    if(graph?.modelName!=='patch_graph'||typeof graph.identifier!=='string')continue;
    const key=scope.document+'#/visual_programming@'+graph.identifier;
    if(bindingsFor(project,key).some(binding=>jointPorts.has(binding.op))){
      return {manifest:root.manifest,fields:{effectUsesBodyTracking:true,effectUsesBodyTracking2DKeyPoints:true,
        bodyTrackingMinVersion:Math.max(minimum??0,jointTrackingMinimum)}};
    }
  }
}
export function bodyReadouts(project:Project,graphKey:string,points:readonly number[],width:number,height:number){
  const values=new Map<string,number[]>();
  for(const {key,op,index,tag} of bindingsFor(project,graphKey)){
    const v=op==='builtin.bodyFinder'?[points.length/24]:bodyPoint(points,index,op.slice(8),tag,width,height);
    if(v?.every(Number.isFinite))values.set(key,v);
  }
  return values;
}
export const isBodyNode=(n:SceneNode)=>n.model==='template_patch_model'&&bodyPorts.has(JSON.parse(n.properties_json).templateId);
