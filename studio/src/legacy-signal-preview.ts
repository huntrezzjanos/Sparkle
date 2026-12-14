import type {CompatibilityCore,Project,PreviewMaterial} from './core';
import type {Object3D} from 'three';
import type {EyeBinding} from './face-position-patches';
import {assetBytes} from './compiled-values';
import {compileLegacySignals,type LegacyComponent} from './legacy-typed-graph';
import {bakeEyeColorSdfDiffuse,type Json,type EyeColorSdfBake} from './eyecolor-sdf-graph';
import {eyeColorPassThroughBindings} from './eyecolor-block-bindings';

const textures=new WeakMap<PreviewMaterial,EyeColorSdfBake>();
export const authoredSignalTexture=(material:PreviewMaterial)=>textures.get(material);
const params=(c:LegacyComponent)=>JSON.parse(c.parameters);
const graphDoc=(components:LegacyComponent[],instances:Json[]=[]):Json=>({
  modelName:'document',children:[{modelName:'components',children:components},...instances]
});

/** Resolve the actual block prototype and its input/output graph from the package.
 * External controls only override outputs that are physically wired through. */
export function previewLegacySignals(core:CompatibilityCore,project:Project){
  const graphs=project.nodes.filter(n=>n.model==='patch_graph_model');
  if(graphs.length!==1||project.preview.compiled_document||!project.package)return;
  const graph=graphs[0];
  const scope=project.nodes.filter(n=>n.document===graph.document);
  if(!scope.some(n=>n.model==='patch_model'&&n.properties_json.includes('"builtin.eyeball"')))return;
  const components=compileLegacySignals(project,graph);
  const prototypes=new Map<string,Json>(),instances:Json[]=[];
  const records=new Map(scope.map(n=>[n.identifier,n]));
  for(const host of scope.filter(n=>n.model==='block_scene_object_model'&&n.identifier)){
    const {prototypeIdentifier}=JSON.parse(host.properties_json);
    const definition=records.get(prototypeIdentifier);
    if(!definition||definition.model!=='block_model')continue;
    const path=JSON.parse(definition.properties_json).assetLocator;
    if(typeof path!=='string'||!path.endsWith('.arblock'))continue;
    if(!prototypes.has(prototypeIdentifier)){
      const asset=core.packageAssets(project.package,[path])[path];
      if(!asset)continue;
      const block=core.import(assetBytes(asset.data_hex),'block.arprojpkg');
      const inner=block.nodes.filter(n=>n.model==='patch_graph_model');
      if(inner.length!==1)continue;
      prototypes.set(prototypeIdentifier,graphDoc(compileLegacySignals(block,inner[0])));
    }
    instances.push({modelName:'blockSceneRoot',identifier:host.identifier,prototypeIdentifier});
  }
  const main=graphDoc(components,instances),blockOutputs=eyeColorPassThroughBindings(main,prototypes);
  const materials={...project.preview.materials};
  for(const slot of components.filter(n=>n.type==='builtin.shaders.diffuseTextureSlot')){
    const {materialId,textureSlotName}=params(slot);
    if(textureSlotName!=='diffuseTexture'||!Object.hasOwn(materials,materialId))continue;
    const bake=bakeEyeColorSdfDiffuse(main,128,{materialId,blockOutputs});
    if(!bake||bake.unsupported.length)continue;
    const src=materials[materialId];
    // A new immutable material per edit lets the old bake be collected with the viewport.
    const next:PreviewMaterial={...src,diffuse_texture_id:null,
      omitted_features:[...src.omitted_features,'blockEyeColorSdfDiffuse','blockEyeDepthOrdering']};
    materials[materialId]=next;
    textures.set(next,bake);
  }
  return {project:{...project,preview:{...project.preview,materials}},components,document:graph.document,blockOutputs};
}

type Side='left'|'right';
type Mode='position'|'rotation';
type EyeDriver=Partial<Record<Mode,Side>>;
type Output={node:LegacyComponent;port:string};

export function compiledEyeDrivers(project:Project):Map<string,EyeDriver>{
  const doc=project.preview.compiled_document;
  if(!doc||project.compiled_scenes?.[doc]?.scripting_world_unit!=='m')return new Map();
  const raw=project.source_documents[doc]?.original_json;
  if(!raw?.includes('builtin.eyeball'))return new Map();
  try{
    const sections=JSON.parse(raw).children.filter((n:{modelName:string})=>n.modelName==='components');
    if(sections.length===1)return eyeDrivers(project,doc,sections[0].children);
  }catch{ /* Keep the authored pose if a compiled graph cannot be read. */ }
  return new Map();
}

function eyeDrivers(project:Project,document:string,components:LegacyComponent[]):Map<string,EyeDriver>{
  const byId=new Map(components.map(c=>[c.identifier,c]));
  const objects=new Map(project.nodes.filter(n=>n.document===document&&n.identifier).map(n=>[n.identifier,n.id]));
  function wire(n:LegacyComponent,name:string):Output|undefined{
    const edge=n.inputs.find(i=>i.name===name)?.connection;
    const node=edge&&byId.get(edge.componentIdentifier);
    if(edge&&node)return {node,port:edge.portName};
  }
  // Recognize an entire XYZ vector. A disconnected or rewired axis must never
  // turn a mesh into a tracked eye solely because of its display name.
  function side(out:Output|undefined,mode:Mode):Side|undefined{
    if(mode==='rotation'&&out?.node.type==='builtin.binaryScalarMulOperator'&&out.port==='result'){
      const factor=wire(out.node,'right');
      if(factor?.node.type!=='builtin.constantVec3Signal'||!params(factor.node).value.every((v:number)=>Math.abs(v-Math.PI/180)<1e-7))return;
      out=wire(out.node,'left');
    }
    if(!out||out.node.type!=='builtin.eyeball')return;
    const picker=wire(out.node,'face');
    if(picker?.node.type!=='builtin.facePicker'||picker.port!=='face')return;
    const tracker=wire(picker.node,'data'),index=wire(picker.node,'faceIndex');
    if(tracker?.node.type!=='builtin.faceTracker'||tracker.port!=='data'||index?.node.type!=='builtin.constantScalarSignal'||params(index.node).value!==0)return;
    const suffix=mode==='position'?'EyeballCenterPosition':'EyeballRotation';
    return out.port==='left'+suffix?'left':out.port==='right'+suffix?'right':undefined;
  }
  const drivers=new Map<string,EyeDriver>();
  const writers=new Map<string,Map<string,LegacyComponent[]>>();
  for(const c of components){
    if(!/^builtin\.sceneObject(Position|Rotation)[XYZ]$/.test(c.type))continue;
    const id=params(c).identifier;
    const table=writers.get(id)??new Map<string,LegacyComponent[]>();
    const entries=table.get(c.type)??[];entries.push(c);table.set(c.type,entries);writers.set(id,table);
  }
  for(const [id,table] of writers){
    const key=objects.get(id);
    if(!key)continue;
    for(const mode of ['position','rotation'] as const){
      const name=mode==='position'?'Position':'Rotation';
      const axes=['X','Y','Z'].map(axis=>{
        const row=table.get('builtin.sceneObject'+name+axis);
        const edge=row?.length===1&&wire(row[0],'signal');
        if(edge&&edge.node.type==='builtin.pointSignal'&&edge.port===axis.toLowerCase())return edge.node;
      });
      const split=axes[0];
      if(!split||!axes.every(n=>n===split))continue;
      const s=side(wire(split,'point'),mode);
      if(!s)continue;
      const entry=drivers.get(key)??{};
      entry[mode]=s;
      drivers.set(key,entry);
    }
  }
  return drivers;
}

export function bindEyeDrivers(drivers:Map<string,EyeDriver>,groups:Map<string,Object3D>):EyeBinding[]{
  const bindings:EyeBinding[]=[];
  for(const [id,driver] of drivers){
    const object=groups.get(id);
    if(object)bindings.push({object,base:object.matrix.clone(),...driver});
  }
  return bindings;
}

export function bindLegacyEyes(project:Project,document:string,components:LegacyComponent[],groups:Map<string,Object3D>):EyeBinding[]{
  return bindEyeDrivers(eyeDrivers(project,document,components),groups);
}
