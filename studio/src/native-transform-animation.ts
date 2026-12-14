import {currentPatchProgram} from './current-patch-program';
import {mirroredProgress} from './animation-progress';
import {transitionLabels,transitionProgress} from './patch-signals';
import type {Object3D} from 'three';
import type {CompatibilityCore,PreviewNode,Project} from './core';
import {applySourceLocalTransform} from './scene-transform';

type Triple=[number,number,number];
type Field='position'|'rotation'|'scale';
type Fields=Record<string,unknown>;
type Signal={durationSeconds:number;mirrored:boolean;start:Triple;end:Triple;multiplier:number;curve?:number};
type Route=Signal&{node:PreviewNode;targetIdentifier:string;field:Field};
type Sink={field:Field;target:string;signal?:Signal};
type Component={type:string;parameters:Fields;inputs:Map<string,{source:string;output:string}>};

const object=(v:unknown):v is Fields=>!!v&&typeof v==='object'&&!Array.isArray(v);
const text=(v:unknown):v is string=>typeof v==='string'&&v.length>0;
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(Math.fround(v));
const vector=(v:unknown):Triple|undefined=>Array.isArray(v)&&v.length===3&&v.every(finite)?v.map(Math.fround) as Triple:undefined;
const keys=(v:Fields,expected:string[])=>Object.keys(v).length===expected.length&&expected.every(k=>Object.hasOwn(v,k));
const allowed=(v:Fields,fields:string[])=>Object.keys(v).every(k=>fields.includes(k));
const flag=(v:unknown)=>v===true||v==='true'?true:v===false||v==='false'?false:undefined;
const radians=Math.fround(Math.PI/180);

function parse(raw:unknown):Fields|undefined{
  if(typeof raw!=='string')return;
  try{const value=JSON.parse(raw.replace(/^\uFEFF/,''));return object(value)?value:undefined;}catch{return;}
}

function compiledSinks(raw:unknown):Sink[]{
  if(!Array.isArray(raw))return [];
  const all=new Map<string,Component>();
  for(const row of raw){
    if(!object(row)||row.modelName!=='component'||!text(row.identifier)||!text(row.type)||all.has(row.identifier))return [];
    const parameters=parse(row.parameters),inputs:Component['inputs']=new Map();
    if(!parameters||!Array.isArray(row.inputs))return [];
    for(const port of row.inputs){
      if(!object(port)||port.modelName!=='inputPort'||!text(port.name)||inputs.has(port.name))return [];
      const wire=port.connection;
      if(!object(wire)||wire.modelName!=='connection'||!text(wire.componentIdentifier)||!text(wire.portName))return [];
      inputs.set(port.name,{source:wire.componentIdentifier,output:wire.portName});
    }
    all.set(row.identifier,{type:row.type,parameters,inputs});
  }
  const shape=(c:Component|undefined,type:string,params:string[],ports:string[])=>!!c&&c.type==='builtin.'+type&&
    keys(c.parameters,params)&&c.inputs.size===ports.length&&ports.every(k=>c.inputs.has(k));
  const source=(c:Component|undefined,port:string,output:string)=>{
    const wire=c?.inputs.get(port);return wire?.output===output?all.get(wire.source):undefined;
  };
  const literal=(c:Component|undefined,input:string,type:string)=>{
    const item=source(c,input,'signal');
    return shape(item,type,['value'],[])?item!.parameters.value:undefined;
  };
  const sinks=new Map<string,{target:string;field:Field;axes:Map<string,Component> }>();
  const blocked=new Set<string>();
  for(const c of all.values()){
    const match=/^builtin\.sceneObject(Position|Rotation|Scale)([XYZ]?)$/.exec(c.type);
    if(!match)continue;
    const id=c.parameters.identifier;
    if(!text(id))return [];
    if(!match[2]||!shape(c,'sceneObject'+match[1]+match[2],['identifier'],['signal'])){blocked.add(id);continue;}
    const field=match[1].toLowerCase() as Field,key=field+'|'+id,axis=match[2].toLowerCase();
    const group=sinks.get(key)??{target:id,field,axes:new Map<string,Component>()};
    if(group.axes.has(axis))blocked.add(id);
    group.axes.set(axis,c);sinks.set(key,group);
  }
  function trace(field:Field,axes:Map<string,Component>):Signal|undefined{
    const point=source(axes.get('x'),'signal','x');
    if(!shape(point,'pointSignal',[],['point'])||point!==source(axes.get('y'),'signal','y')||point!==source(axes.get('z'),'signal','z'))return;
    let animation=source(point,'point','value'),multiplier=1;
    if(field==='rotation'){
      const mul=source(point,'point','output');
      if(!shape(mul,'variadicMathMul',['inputsCount'],['value1','value2'])||mul!.parameters.inputsCount!==2)return;
      const factor=vector(literal(mul,'value2','constantVec3Signal'));
      if(!factor||factor.some(v=>v!==radians))return;
      animation=source(mul,'value1','value');multiplier=factor[0];
    }
    if(!shape(animation,'animation',[],['progress','sampler']))return;
    const driver=source(animation,'progress','driver'),sampler=source(animation,'sampler','sampler');
    if(!shape(driver,'timeDriverWithEnabled',['looped','mirrored'],['duration','enabled','reverse','reset'])||
       !shape(sampler,'sampler',['curve'],['start','end']))return;
    const curve=sampler!.parameters.curve;
    if(typeof curve!=='number'||!Number.isInteger(curve)||curve<0||curve>=transitionLabels.length)return;
    if(!['reverse','reset'].every(p=>shape(source(driver,p,'signal'),'triggerStub',[],[])))return;
    const duration=literal(driver,'duration','constantScalarSignal'),enabled=flag(literal(driver,'enabled','constantBoolSignal'));
    const mirrored=flag(driver!.parameters.mirrored),looped=flag(driver!.parameters.looped);
    const start=vector(literal(sampler,'start','constantVec3Signal')),end=vector(literal(sampler,'end','constantVec3Signal'));
    if(!enabled||!looped||mirrored===undefined||!finite(duration)||Math.fround(duration)<=0||!start||!end)return;
    return {durationSeconds:Math.fround(duration),mirrored,start,end,multiplier,curve};
  }
  const routes=Array.from(sinks.values(),({target,field,axes})=>({target,field,signal:trace(field,axes)}));
  for(const route of routes)if(!route.signal)blocked.add(route.target);
  return routes.filter(r=>!blocked.has(r.target));
}

function authoredSinks(program:Fields):Sink[]{
  if(!Array.isArray(program.patches)||!Array.isArray(program.connections)||!Array.isArray(program.graphs)||program.graphs.length!==1)return [];
  if(!allowed(program,['graphs','patches','connections','comments','ports'])||
     (program.ports!==undefined&&!Array.isArray(program.ports)))return [];
  const group=program.graphs[0];
  if(!object(group)||group.modelName!=='patch_graph'||!allowed(group,['modelName','identifier','name','subpatches'])||
     !Array.isArray(group.subpatches)||!group.subpatches.every(text))return [];
  const members=new Set<string>(group.subpatches),patches=new Map<string,Fields>();
  if(members.size!==group.subpatches.length)return [];
  for(const patch of program.patches){
    if(!object(patch)||!text(patch.identifier)||patches.has(patch.identifier))return [];
    patches.set(patch.identifier,patch);
  }
  // A stock graph can contain a separate material subgraph next to a
  // self-contained animation. Require one owner per patch and never follow
  // a group port as if it were an ordinary root-level animation wire.
  const owned=new Set(members);
  for(const id of owned){
    const patch=patches.get(id);
    if(!patch)return [];
    if(patch.modelName!=='patch_group_model')continue;
    if(!Array.isArray(patch.subpatches))return [];
    for(const child of patch.subpatches){
      if(!text(child)||owned.has(child))return [];
      owned.add(child);
    }
  }
  if(owned.size!==patches.size)return [];
  if(Array.isArray(program.ports)&&program.ports.some(p=>!object(p)||!text(p.forwardingPatch)||
    !owned.has(p.forwardingPatch)||members.has(p.forwardingPatch)))return [];
  const inputs=new Map<Fields,Map<string,Fields[]>>();
  for(const edge of program.connections){
    if(!object(edge)||edge.modelName!=='patch_connection_model'||!text(edge.fromPatch)||!text(edge.toPatch)||!text(edge.fromPort)||!text(edge.toPort))return [];
    const sink=patches.get(edge.toPatch);if(!sink||!patches.has(edge.fromPatch))return [];
    if(members.has(edge.fromPatch)!==members.has(edge.toPatch))return [];
    if(!members.has(edge.toPatch))continue;
    const ports=inputs.get(sink)??new Map<string,Fields[]>(),wires=ports.get(edge.toPort)??[];
    wires.push(edge);ports.set(edge.toPort,wires);inputs.set(sink,ports);
  }
  function upstream(row:Fields){
    const ports=inputs.get(row),edges=ports?.get('101');
    if(ports?.size!==1||edges?.length!==1||edges[0].fromPort!=='1001')return;
    return patches.get(edges[0].fromPatch as string);
  }
  function values(row:Fields,types:Record<string,string>){
    const result=new Map<string,unknown>();
    if(!Array.isArray(row.values))return;
    for(const entry of row.values){
      if(!object(entry)||!text(entry.port)||!object(entry.value)||entry.value.t!==types[entry.port]||
         !Object.hasOwn(types,entry.port)||result.has(entry.port))return;
      result.set(entry.port,entry.value.v);
    }
    return result;
  }
  function trace(sink:Fields,field:Field):Signal|undefined{
    const common=['modelName','identifier','name','position','values'];
    const numeric=sink.variantInfo===10;
    if(!allowed(sink,[...common,'object','objectProperty','variantInfo']))return;
    const transition=upstream(sink);
    if(!transition||transition.modelName!=='template_patch_model'||transition.templateId!=='builtin.group.transition'||
      transition.variantInfo!==(numeric?5:'vec3'))return;
    const loop=upstream(transition);
    if(!loop||loop.modelName!=='template_patch_model'||loop.templateId!=='builtin.group.loopAnimation'||inputs.has(loop)||
       !allowed(loop,[...common,'templateId'])||!allowed(transition,[...common,'templateId','variantInfo']))return;
    const t=values(transition,{'102':'vec3','103':'vec3','104':'int'}),l=values(loop,{'102':'double','103':'bool'});
    if(!t||!l)return;
    // v171's poster omits the zero start of its Vec3 Transition. Only
    // accept this omission with the matching zero Rotation input default.
    const rest=vector(values(sink,{'101':'vec3'})?.get('101'));
    const initial=numeric&&field==='rotation'&&rest?.every(n=>n===0)?rest:undefined;
    const start=t.has('102')?vector(t.get('102')):initial,end=vector(t.get('103')),duration=l.get('102'),mirrored=l.get('103')??false;
    if(!start||!end||!finite(duration)||Math.fround(duration)<=0||typeof mirrored!=='boolean')return;
    const curve=t.get('104')??0;
    if(typeof curve!=='number'||!Number.isInteger(curve)||curve<0||curve>=transitionLabels.length)return;
    return {durationSeconds:Math.fround(duration),mirrored,start,end,curve,multiplier:field==='rotation'?radians:1};
  }
  const found:Sink[]=[],blocked=new Set<string>(),seen=new Set<string>();
  for(const sink of patches.values()){
    if(sink.modelName!=='consumer_patch_model'||!text(sink.object)||!inputs.has(sink))continue;
    if(sink.variantInfo!=='local_transform'&&sink.variantInfo!==10)continue;
    const field=sink.variantInfo===10?
      (sink.objectProperty===1?'position':sink.objectProperty===2?'scale':sink.objectProperty===3?'rotation':undefined)
      :sink.objectProperty;
    if(field!=='position'&&field!=='rotation'&&field!=='scale'){blocked.add(sink.object);continue;}
    const key=sink.object+'|'+field;
    if(seen.has(key)){blocked.add(sink.object);continue;}
    seen.add(key);
    const signal=trace(sink,field);
    if(signal)found.push({target:sink.object,field,signal});
    else blocked.add(sink.object);
  }
  return found.filter(s=>!blocked.has(s.target));
}

function ownedSection(project:Project,document:string,location:unknown){
  if(!text(location))return;
  const path=location.replaceAll('\\','/'),prefix=document.slice(0,document.lastIndexOf('/')+1);
  const candidates=[...new Set([prefix+path,path])].filter(p=>Object.hasOwn(project.source_documents,p));
  if(candidates.length===1)return candidates[0];
}

function routes(project:Project,legacy?:ReadonlyMap<string,unknown[]>):Route[]{
  const byId=new Map(project.preview.nodes.map(n=>[n.id,n]));
  const result:Route[]=[];
  const add=(sink:Sink,id:string|undefined)=>{
    const node=id&&byId.get(id);
    if(node&&sink.signal&&['master3_d_object_model','3_d_object_instance_model','sceneObject','plane','mesh'].includes(node.model)){
      result.push({...sink.signal,node,targetIdentifier:sink.target,field:sink.field});
    }
  };
  const document=project.preview.compiled_document;
  if(document){
    const graph=project.compiled_scenes?.[document],root=parse(project.source_documents[document]?.original_json);
    if(!graph||!Array.isArray(root?.children))return result;
    const tables=root.children.filter(c=>object(c)&&c.modelName==='components');
    if(tables.length!==1)return result;
    const targets=new Map<string,string|undefined>();
    for(const o of graph.objects){const id=o.base.identifier;targets.set(id,targets.has(id)?undefined:document+'#'+o.pointer);}
    for(const sink of compiledSinks(tables[0].children))add(sink,targets.get(sink.target));
    return result;
  }
  for(const owner of project.nodes.filter(n=>!n.pointer&&n.model==='document')){
    let program=currentPatchProgram(project,owner.document);
    const components=legacy?.get(owner.document);
    if(!program&&!components)continue;
    if(program?.sectionFileLocation){
      const path=ownedSection(project,owner.document,program.sectionFileLocation);
      program=path?currentPatchProgram(project,path):undefined;
      if(!program)continue;
    }
    const allowed=new Set([owner.document]);
    // The editable node omits children. Section declarations are in the
    // retained document, and the current inline patch values are on the node.
    const saved=parse(project.source_documents[owner.document]?.original_json);
    for(const c of Array.isArray(saved?.children)?saved.children:[]){
      if(object(c)&&text(c.sectionFileLocation)&&c.sectionFileLocation.toLowerCase().endsWith('.scene')){
        const section=ownedSection(project,owner.document,c.sectionFileLocation);if(section)allowed.add(section);
      }
    }
    const targets=new Map<string,string|undefined>();
    for(const n of project.nodes){
      if(n.identifier&&allowed.has(n.document)&&byId.has(n.id))targets.set(n.identifier,targets.has(n.identifier)?undefined:n.id);
    }
    const sinks=program?authoredSinks(program):compiledSinks(components);
    for(const sink of sinks)add(sink,targets.get(sink.target));
  }
  const count=new Map<string,number>();
  for(const r of result){const k=r.node.id+'|'+r.field;count.set(k,(count.get(k)??0)+1);}
  return result.filter(r=>count.get(r.node.id+'|'+r.field)===1);
}

function sample(route:Route,elapsedMs:number){
  const curve=route.curve??0;
  const progress=Math.fround(transitionProgress(mirroredProgress(elapsedMs/1000,route.durationSeconds,true,route.mirrored),curve));
  const value=route.start.map((a,i)=>{
    const b=route.end[i],v=progress===0?a:progress===1?b:Math.fround(a+(b-a)*progress);
    return Math.fround(v*route.multiplier);
  }) as Triple;
  return {name:route.node.name,previewNodeId:route.node.id,targetIdentifier:route.targetIdentifier,field:route.field,
    durationSeconds:route.durationSeconds,looped:true,mirrored:route.mirrored,curve,start:route.start,end:route.end,progress,value};
}

/** Executes independent local-transform outputs from the saved graph.
 * Both renderers use the simulator's absolute time, including paused seeks. */
export class NativeTransformAnimation {
  private constructor(private readonly routes:Route[]){}
  static load(project:Project){
    const found=routes(project);return found.length?new NativeTransformAnimation(found):null;
  }
  static async loadEditableLegacy(project:Project,issues:string[],boundPositions?:ReadonlySet<string>){
    const owners=project.nodes.filter(n=>n.model==='document'&&!n.pointer);
    const transformDocs=new Set(project.nodes.filter(n=>n.model==='patch_model'&&!boundPositions?.has(n.id)&&
      n.properties_json.includes('"builtin.group.position"')).map(n=>n.document));
    const components=new Map<string,unknown[]>();
    for(const owner of owners){
      if(!transformDocs.has(owner.document)||currentPatchProgram(project,owner.document))continue;
      try{
        const {editableLegacyComponents}=await import('./legacy-transform-graph');
        components.set(owner.document,await editableLegacyComponents(project,owner));
      }catch(error){
        issues.push('Legacy position animation: '+(error instanceof Error?error.message:String(error)));
      }
    }
    const found=routes(project,components);
    return found.length?new NativeTransformAnimation(found):null;
  }
  sample(elapsedMs:number){
    if(!Number.isFinite(elapsedMs))throw Error('Animation time must be finite');
    return this.routes.map(route=>sample(route,elapsedMs));
  }
  apply(objects:ReadonlyMap<string,Object3D>,core:CompatibilityCore,elapsedMs:number){
    const samples=this.sample(elapsedMs),poses=new Map<string,PreviewNode['transform']>();
    this.routes.forEach((route,i)=>{
      const id=route.node.id,pose=poses.get(id)??{...route.node.transform};
      pose[route.field]=samples[i].value;poses.set(id,pose);
    });
    for(const [id,pose] of poses){
      const target=objects.get(id);
      if(target)applySourceLocalTransform(target,core.sceneTransform(pose));
    }
    return samples;
  }
}
