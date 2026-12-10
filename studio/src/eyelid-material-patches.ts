import type {MeshStandardMaterial,Object3D} from 'three';
import type {Project,SceneNode} from './core';
import {indexLegacyPorts} from './legacy-ports';

type Side='left'|'right';
type Rgba=[number,number,number,number];
type Signal={from:Rgba;to:Rgba;side:Side};
const eyeVertices={left:[74,119,156,160],right:[616,661,698,702]} as const;
const prefix='builtin.';
const slot='shaders.baseColorTextureSlot';
const vector=(value:unknown):value is Rgba=>Array.isArray(value)&&value.length===4&&value.every(Number.isFinite);

function editable(project:Project,sink:SceneNode,g:SceneNode){
  const index=indexLegacyPorts(project,g);
  const input=(node:SceneNode,tag:number)=>index.terminal(index.input(node,tag));
  const type=(node:SceneNode)=>JSON.parse(node.properties_json).prototype;
  const mix=input(sink,1),target=input(sink,2);
  if(mix.input||mix.tag!==100||type(mix.owner)!==prefix+'mathMix'||
     !target.input||target.value?.value!=='baseColorTexture')return;
  const a=input(mix.owner,1),b=input(mix.owner,2),amount=input(mix.owner,3);
  if(!a.input||!b.input||!vector(a.value?.value)||!vector(b.value?.value)||amount.input||
     type(amount.owner)!==prefix+'eye'||![105,111].includes(amount.tag))return;
  const face=input(amount.owner,1);
  if(face.input||face.tag!==100||type(face.owner)!==prefix+'facePicker')return;
  const tracker=input(face.owner,2),slotIndex=input(face.owner,1);
  if(tracker.input||tracker.tag!==101||type(tracker.owner)!==prefix+'faceTracker'||!slotIndex.input||slotIndex.value?.value!==0)return;
  return {from:a.value.value,to:b.value.value,side:amount.tag===105?'left':'right'} as Signal;
}

function compiled(sink:SceneNode,rows:Map<string,Record<string,any>>){
  const node=rows.get(sink.identifier!);
  if(!node||JSON.parse(node.parameters).textureSlotName!=='baseColorTexture')return;
  function input(n:Record<string,any>|undefined,name:string,type:string,port:string){
    const pins=n?.inputs?.filter((p:{name:string})=>p.name===name);
    if(pins?.length!==1)return;
    const edge=pins[0].connection,source=rows.get(edge?.componentIdentifier);
    return source?.type===prefix+type&&edge.portName===port?source:undefined;
  }
  const mix=input(node,'in0','mathMix','result');
  const a=input(mix,'left','constantVec4Signal','signal'),b=input(mix,'right','constantVec4Signal','signal');
  const left=input(mix,'third','eye','leftOpenness'),right=input(mix,'third','eye','rightOpenness');
  const face=input(left??right,'face','facePicker','face');
  const picker=input(face,'faceIndex','constantScalarSignal','signal');
  if(!a||!b||!picker||JSON.parse(picker.parameters).value!==0||!input(face,'data','faceTracker','data'))return;
  const from=JSON.parse(a.parameters).value,to=JSON.parse(b.parameters).value;
  if(vector(from)&&vector(to))return {from,to,side:left?'left':'right'} as Signal;
}

/** Replay an archived Eyelid → Mix → PBR base-color connection on its actual
 * material. Openness is an estimate from the preserved high-face contour:
 * the recorded closed and ordinarily open eye ratios are about .06 and .36.
 * Native openness calibration and backend material color transfer differ. */
export function eyelidMaterialPatches(project:Project,objects:Object3D){
  const doc=project.preview.compiled_document;
  const byId=new Map(project.nodes.map(node=>[node.id,node]));
  const rows=new Map(project.nodes.filter(n=>n.document===doc&&n.model==='component'&&n.identifier)
    .map(n=>[n.identifier!,JSON.parse(n.properties_json)]));
  const signals=new Map<string,Signal|null>();
  for(const sink of project.nodes){
    if((doc?sink.document!==doc||sink.model!=='component':sink.model!=='patch_model')||!sink.properties_json.includes(prefix+slot))continue;
    try{
      const fields=JSON.parse(sink.properties_json);
      if((doc?fields.type:fields.prototype)!==prefix+slot)continue;
      const id=doc?JSON.parse(fields.parameters).materialId:fields.dataModelIdentifier;
      const target=project.nodes.filter(n=>n.document===sink.document&&n.identifier===id&&n.model==='metallicRoughnessPbrMaterial');
      if(target.length!==1)continue;
      const key=target[0].id;
      if(signals.has(key)){signals.set(key,null);continue;}
      let graph:SceneNode|undefined=sink;
      while(graph&&graph.model!=='patch_graph_model')graph=byId.get(graph.parent??'');
      signals.set(key,(doc?compiled(sink,rows):graph&&editable(project,sink,graph))??null);
    }catch{/* Unknown ports leave the saved material in use. */}
  }
  const seen=new Set<MeshStandardMaterial>();
  const bindings:{material:MeshStandardMaterial;signal:Signal;rgb:number[];opacity:number}[]=[];
  objects.traverse(object=>{
    const material=(object as unknown as {material?:MeshStandardMaterial}).material;
    if(!material?.isMeshStandardMaterial||material.map||seen.has(material))return;
    const signal=signals.get(material.userData.sparkSourceMaterialId);
    if(!signal)return;
    seen.add(material);bindings.push({material,signal,rgb:material.color.toArray(),opacity:material.opacity});
  });
  if(!bindings.length)return;
  return {
    count:bindings.length,
    update(positions:ArrayLike<number>){
      if(positions.length!==1293*3)return;
      const distance=(a:number,b:number)=>Math.hypot(...[0,1,2].map(axis=>positions[a*3+axis]-positions[b*3+axis]));
      for(const {material,signal,rgb,opacity} of bindings){
        const [outer,inner,upper,lower]=eyeVertices[signal.side],width=distance(outer,inner);
        if(!Number.isFinite(width)||width<1e-6)continue;
        const amount=Math.min(1,Math.max(0,(distance(upper,lower)/width-.06)/.30));
        const rgba=signal.from.map((n,i)=>n+(signal.to[i]-n)*amount);
        material.color.setRGB(rgb[0]*rgba[0],rgb[1]*rgba[1],rgb[2]*rgba[2]);
        material.opacity=opacity*rgba[3];
      }
    },
    reset(){for(const {material,rgb,opacity} of bindings){material.color.fromArray(rgb);material.opacity=opacity;}},
  };
}
