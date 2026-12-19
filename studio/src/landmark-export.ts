import {bytesToHex} from '@noble/hashes/utils';
import type {CompatibilityCore,NativeSparkExport,Project} from './core';
import {mainSourceScene} from './source-scene';
import {patchProgramOwner} from './patch-program-owner';
import {transformPort} from './transform-ports';
import {landmarkPorts,landmarkRoutes,type Component,type Link} from './compiled-landmarks';
import {writeSparkExport} from './spark-export-zip.mjs';
import {compileDeclarationScene} from './declaration-scene';
import {bodyManifestUpdate,jointPorts} from './body-ports';

type Row=Record<string,any>;
const list=(v:unknown):v is Row[]=>Array.isArray(v)&&v.every(x=>x&&typeof x==='object'&&!Array.isArray(x));
const math=new Set(['builtin.variadicMathMul','builtin.variadicMathAdd','builtin.variadicMathSub']);
const scalar=(v:unknown)=>typeof v==='number'&&Number.isFinite(Math.fround(v));
const link=(componentIdentifier:string,portName:string):Link=>({modelName:'connection',componentIdentifier,portName});
const input=(id:string,port:number,name:string,connection:Link)=>({modelName:'inputPort',name,identifier:id+'&'+port,connection});
const text=new TextDecoder('utf8',{fatal:true});
const encode=(x:unknown)=>new TextEncoder().encode(JSON.stringify(x));
function valid(ok:unknown):asserts ok{if(!ok)throw Error('Unsupported landmark graph');}

// Only lower complete expressions whose visible behavior can also be decoded
// from the components alone. No project data is needed during playback.
function lower(project:Project,scene:string,program:Row){
  const {graphs,patches,connections}=program;
  valid(list(graphs)&&graphs.length===1&&graphs[0].modelName==='patch_graph'&&list(patches)&&list(connections));
  valid(Object.keys(program).every(k=>['graphs','patches','connections'].includes(k)||list(program[k])&&!program[k].length));
  const members=graphs[0].subpatches;
  valid(Array.isArray(members)&&members.length===patches.length&&patches.length<=1024&&connections.length<=4096);
  const byId=new Map(patches.map(p=>[p.identifier,p])),ids=new Set(members);
  valid(ids.size===members.length&&byId.size===ids.size&&patches.every(p=>typeof p.identifier==='string'&&p.identifier&&ids.has(p.identifier)));
  const incoming=new Map<string,Row>(),key=(id:string,port:string)=>JSON.stringify([id,port]);
  for(const e of connections){
    valid(ids.has(e.fromPatch)&&ids.has(e.toPatch)&&typeof e.toPort==='string'&&typeof e.fromPort==='string');
    const k=key(e.toPatch,e.toPort);valid(!incoming.has(k));incoming.set(k,e);
  }
  const rows:Component[]=[],written=new Set<string>(),targets=new Set<string>(),trackers=new Set<string>();
  const used=new Set<Row>(),usedEdges=new Set<Row>(),stack=new Set<Row>(),out=new Map<string,Link>();
  const capabilities=new Set(['componentEvaluation']);
  const body=patches.some(p=>p.templateId==='builtin.bodyFinder');
  const emit=(id:string,type:string,inputs:Component['inputs'],parameters:Row={})=>{
    valid(!written.has(id));written.add(id);
    rows.push({modelName:'component',name:id,identifier:id,type:'builtin.'+type,inputs,parameters:JSON.stringify(parameters)});
  };
  function read(p:Row,port:string){
    const e=incoming.get(key(p.identifier,port));valid(e);usedEdges.add(e);
    return output(byId.get(e.fromPatch)!,e.fromPort);
  }
  function literal(p:Row,tag:string){
    return p.values?.find((v:Row)=>String(v.port)===tag)?.value;
  }
  function arg(p:Row,tag:number,owner:string,name:string,width:number){
    const port=String(tag);
    if(incoming.has(key(p.identifier,port)))return input(owner,tag,name,read(p,port));
    const record=literal(p,port),stub='stub:'+owner+'&'+tag;
    // A new Pack has zero for an omitted scalar socket, notably Z for
    // camera-space 2D points converted to a 3D position.
    const v=record===undefined&&p.templateId==='builtin.group.pack'?0:record?.v;
    if(record===undefined&&v===0){
      emit(stub,'constantScalarSignal',[],{value:0});
      return input(owner,tag,name,link(stub,'signal'));
    }
    valid(width===1?record?.t==='double'&&scalar(v):record?.t==='vec3'&&Array.isArray(v)&&v.length===3&&v.every(scalar));
    emit(stub,width===1?'constantScalarSignal':'constantVec3Signal',[],{value:v});
    return input(owner,tag,name,link(stub,'signal'));
  }
  function output(p:Row,port:string):Link{
    const id=p.identifier,k=key(id,port);
    const hit=out.get(k);if(hit)return hit;
    valid(!stack.has(p)&&stack.size<32);
    stack.add(p);used.add(p);
    const op=p.templateId,values=p.values??[];
    valid(list(values)&&new Set(values.map(v=>String(v.port))).size===values.length);
    let result:Link;
    if(p.modelName==='producer_patch_model'){
      valid(port==='1001'&&!values.length&&typeof p.object==='string'&&!trackers.has(p.object));
      const objects=project.nodes.filter(n=>n.document===scene&&n.identifier===p.object);
      valid(objects.length===1&&objects[0].model==='facetracker'&&(JSON.parse(objects[0].properties_json).faceId??0)===0);
      const face=read(p,'100');valid(face.portName==='face');
      emit(id,'faceid',[input(id,1,'face',face)],{identifier:p.object});trackers.add(p.object);
      result=face;
    }else{
      valid(p.modelName==='template_patch_model');
      if(op==='builtin.bodyFinder'){
        valid(port==='100'&&!values.length&&p.variantInfo===undefined);
        emit(id,'bodyFinder',[]);result=link(id,'bodies');
        capabilities.add('bodyTracking');capabilities.add('bodyTracking2DKeyPoints');
      }else if(op==='builtin.bodySelect'){
        valid(port==='100'&&p.variantInfo===undefined&&values.every(v=>String(v.port)==='2'&&v.value?.t==='int'&&Number.isSafeInteger(v.value.v)&&v.value.v>=0));
        const bodies=read(p,'1');valid(bodies.portName==='bodies');
        const stub='stub:'+id+'&2';emit(stub,'constantScalarSignal',[],{value:values[0]?.value.v??0});
        emit(id,'bodySelect',[input(id,1,'bodies',bodies),input(id,2,'index',link(stub,'signal'))]);result=link(id,'body');
      }else if(jointPorts.has(op)){
        const name=jointPorts.get(op)![Number(port)-100];
        valid(name&&String(Number(port))===port&&!values.length);
        const person=read(p,'1');valid(person.portName==='body');
        if(!written.has(id))emit(id,op.slice(8),[input(id,1,'body',person)]);
        result=link(id,name);
      }else if(body&&op==='builtin.group.shaderVectorUnpack'){
        valid([13,'vec2'].includes(p.variantInfo)&&!values.length&&(port==='100'||port==='101'));
        const axis=port==='100'?'x':'y',component=id+'_'+axis,stub='stub:'+component+'&2';
        const point=read(p,'1');
        emit(stub,'constantStringSignal',[],{value:axis});
        emit(component,'shaders.vectorSwizzler',[input(component,1,'in0',point),input(component,2,'in1',link(stub,'signal'))]);
        capabilities.add('visualShaders');
        result=link(component,'out0');
      }else if(op==='builtin.faceTracker'){
        valid(port==='101'&&!values.length&&p.variantInfo===undefined);
        emit(id,'faceTracker',[]);result=link(id,'data');
      }else if(op==='builtin.facePicker'){
        valid(port==='100'&&p.variantInfo===undefined&&values.every(v=>String(v.port)==='1'&&v.value?.t==='int'&&v.value.v===0));
        const data=read(p,'2');valid(data.portName==='data');
        const stub='stub:'+id+'&1';emit(stub,'constantScalarSignal',[],{value:0});
        emit(id,'facePicker',[input(id,2,'data',data),input(id,1,'faceIndex',link(stub,'signal'))]);result=link(id,'face');
      }else if(landmarkPorts.has(op)){
        const name=landmarkPorts.get(op)![Number(port)-100];
        valid(name&&String(Number(port))===port&&!values.length);
        const face=read(p,'1');valid(face.portName==='face');
        if(!written.has(id))emit(id,op.slice(8),[input(id,1,'face',face)]);
        result=link(id,name);
      }else if(op==='builtin.group.mouthOpen'){
        // v181 group 0x14bca20. The numeric output reads a mouth object,
        // distinct from the boolean mouth-open event.
        valid(port==='1002'&&!values.length);
        const face=read(p,'101'),owner=id+'_face';valid(face.portName==='face');
        emit(owner,'face',[input(owner,1,'face',face)]);
        emit(id,'mouth',[input(id,1,'mouth',link(owner,'mouth'))]);
        result=link(id,'openness');capabilities.add('facialGestureRecognition');
      }else if(op==='builtin.group.pack'){
        valid(port==='100'&&[14,'vec3'].includes(p.variantInfo)&&values.every(v=>['1','2','3'].includes(String(v.port))));
        emit(id,'pointPack',['x','y','z'].map((n,i)=>arg(p,i+1,id,n,1)));result=link(id,'point');
      }else{
        valid(math.has(op)&&port==='100'&&p.variadicInfo?.input===2&&[0,'float',5,'vec3'].includes(p.variantInfo)&&values.every(v=>['1','2'].includes(String(v.port))));
        const width=p.variantInfo===0||p.variantInfo==='float'?1:3;
        emit(id,op.slice(8),[1,2].map(i=>arg(p,i,id,'value'+i,width)),{inputsCount:2});
        result=link(id,'output');capabilities.add('variadicMath');
      }
    }
    stack.delete(p);out.set(k,result);return result;
  }
  for(const p of patches){
    const field=transformPort(p);if(!field)continue;
    valid((body?field==='position':field!=='rotation')&&typeof p.object==='string'&&list(p.values??[])&&(p.values??[]).every((v:Row)=>String(v.port)==='101'));
    const pose=field==='position'?'Position':'Scale',target=key(p.object,pose);
    valid(!targets.has(target));
    const objects=project.nodes.filter(n=>n.document===scene&&n.identifier===p.object);
    valid(objects.length===1&&['plane','sceneObject','3_d_object_instance_model','block_scene_model','mesh'].includes(objects[0].model));
    const id=p.identifier,signal=read(p,'101');
    emit(id,'pointSignal',[input(id,1,'point',signal)]);
    for(const [j,axis] of ['x','y','z'].entries()){
      const sink=id+'_'+(j+1);
      emit(sink,'sceneObject'+pose+axis.toUpperCase(),[input(sink,2,'signal',link(id,axis))],{identifier:p.object});
    }
    targets.add(target);used.add(p);
  }
  // Every wire must be accounted for. Isolated arithmetic cards have no
  // side effects and remain editable in the embedded source.
  valid(targets.size&&usedEdges.size===connections.length);
  valid(patches.every(p=>used.has(p)||p.modelName==='template_patch_model'&&math.has(p.templateId)));
  const routes=landmarkRoutes(rows,body?{width:0,height:0}:undefined);
  valid(routes.length===targets.size&&routes.every(r=>targets.has(key(r.id,r.field))));
  return {rows,body,capabilities,objects:new Set([...trackers,...routes.map(r=>r.id)])};
}

export async function compileLandmarks(core:CompatibilityCore,project:Project):Promise<NativeSparkExport|undefined>{
  const root=mainSourceScene(project);
  if(!root||![171,178,181].includes(root.version)||!JSON.parse(root.owner.properties_json).usingPatchesV2)return;
  const scope=patchProgramOwner(project,root.owner);
  if(!scope)return;
  const {program,document}=scope;
  let graph:ReturnType<typeof lower>;
  try{graph=lower(project,root.scene.document,program);}catch{return;}
  if(root.version===178&&!graph.body)return;
  const update=graph.body&&bodyManifestUpdate(project,true);
  const source=core.exportNative(update?core.edit(project,update.manifest.id,JSON.stringify(update.fields)):project);
  const settings=update?update.fields:root.manifest&&JSON.parse(root.manifest.properties_json);
  if(graph.body&&settings?.bodyTrackingMinVersion!=null&&(!Number.isSafeInteger(settings.bodyTrackingMinVersion)||settings.bodyTrackingMinVersion<0))return;
  let compiled:NativeSparkExport|undefined;
  if(project.nodes.some(n=>n.model==='script_patch_read_variable_model')){
    if(graph.body)return;
    compiled=await compileDeclarationScene(core,project);
    if(!compiled)return;
  }else{
    if(!list(program.graphs))return;
    const node={...program.graphs[0]};delete node.subpatches;
    const vp={...program,graphs:[node],patches:[],connections:[]};
    const change={document,pointer:'',properties_json:JSON.stringify({visual_programming:vp})};
    // Only the temporary static geometry pass is stripped. The outer source
    // is unchanged and every device manifest gets the compiled capabilities.
    const edits=[...project.edits,change];
    if(graph.body&&root.manifest)edits.push({document:root.manifest.document,pointer:root.manifest.pointer,
      properties_json:JSON.stringify({effectUsesBodyTracking:false,effectUsesBodyTracking2DKeyPoints:false})});
    const copy=core.import(encode({...project,edits}));
    const opened=mainSourceScene(copy);
    const remaining=opened&&patchProgramOwner(copy,opened.owner)?.program.patches;
    if(!Array.isArray(remaining)||remaining.length)return;
    compiled=await core.compileEffect(copy);
  }
  const now=new Date(),stamp=[now.getFullYear(),now.getMonth()+1,now.getDate(),now.getHours(),now.getMinutes(),now.getSeconds()];
  const bytes=writeSparkExport(compiled.bytes,{},stamp,stamp,undefined,false,{
    source,
    capabilities:names=>[...new Set([...names,...graph.capabilities])].sort(),
    manifest:raw=>{
      const m=JSON.parse(text.decode(raw));
      valid(Array.isArray(m.capabilities)&&(graph.body||m.capabilities.some((r:Row)=>r.name==='faceTracker')));
      for(const name of graph.capabilities)if(!m.capabilities.some((r:Row)=>r.name===name))m.capabilities.push({name});
      if(graph.body&&settings?.bodyTrackingMinVersion!=null){
        const entry=m.capabilities.find((r:Row)=>r.name==='bodyTracking');
        entry.config={...entry.config,minVersion:settings.bodyTrackingMinVersion};
      }
      return encode(m);
    },
    playback:raw=>{
      const doc=JSON.parse(text.decode(raw));
      const groups=doc.children.filter((g:Row)=>g.modelName==='components');
      valid(groups.length===1&&!groups[0].children?.length);
      const pending=doc.children.filter((g:Row)=>g.modelName==='scene'),found=new Set<string>();
      while(pending.length){
        const item=pending.pop()!;
        if(graph.objects.has(item.identifier)){valid(!found.has(item.identifier));found.add(item.identifier);}
        if(item.children)pending.push(...item.children);
      }
      valid(found.size===graph.objects.size);
      groups[0].children=graph.rows;
      return encode(doc);
    }
  });
  if(bytes.length>64*1024*1024)throw Error('The generated effect exceeds 64 MiB.');
  return {bytes,extension:'arexport',sha256:bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))};
}
