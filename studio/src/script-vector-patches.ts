import {patchProgramOwner} from './patch-program-owner';
import {parse} from 'acorn';
import {Matrix4,Object3D,Vector3} from 'three';
import type {CompatibilityCore,Project} from './core';
import {assetBytes} from './compiled-values';
import {deviceModuleSource} from './native-script-module';
import {transformPort} from './transform-ports';
import type {Component} from './compiled-landmarks';

// Interpret the declarative signal operations used by stock scene scripts.
// Expressions can refer only to the modules and scene objects resolved here.
interface Syntax {
  type:string;name?:string;value?:unknown;computed?:boolean;kind?:string;operator?:string;
  id?:Syntax;init?:Syntax;argument?:Syntax;object?:Syntax;property?:Syntax;callee?:Syntax;
  arguments?:Syntax[];elements?:Syntax[];body?:Syntax|Syntax[];declarations?:Syntax[];params?:Syntax[];expression?:Syntax;
}
type MatrixSignal={matrix:(face:Matrix4)=>Matrix4};
type PointSignal={point:(face:Matrix4)=>Vector3;smoothing?:number};
type Value=number|string|Object3D|Object3D[]|MatrixSignal|PointSignal|{module:string}|{face:true}|{method:string;receiver:Value};
type Output={name:string;signal:PointSignal};
const unsupported=():never=>{throw Error('Unsupported scene-script expression');};
const sceneObject=(v:Value):v is Object3D=>typeof v==='object'&&'isObject3D' in v&&v.isObject3D===true;

function compile(text:string,names:Map<string,Object3D[]>,device=false):Output[]{
  if(text.length>65536)return [];
  const statements=(parse(text,{ecmaVersion:2020}) as unknown as {body:Syntax[]}).body;
  const functions=new Map(statements.filter(s=>s.type==='FunctionDeclaration').map(s=>[s.id?.name,s]));
  const outputs:Output[]=[];
  const vars=new Map<string,Value>();let budget=4096;
  const modules=['Scene','Patches','Reactive','FaceTracking'];
  function read(n:Syntax,env:Map<string,Value>):Value{
    try{return expression(n,env);}
    catch(error){
      if(error instanceof Error&&error.message==='Unsupported scene-script expression'){
        throw Error('Unsupported scene-script expression ('+(n.callee?.property?.name??n.property?.name??n.name??n.type)+')');
      }
      throw error;
    }
  }
  function expression(n:Syntax,env:Map<string,Value>):Value{
    if(--budget<0)return unsupported();
    if(n.type==='Identifier'){
      if(n.name==='Promise')return {module:'Promise'};
      return env.get(n.name!)??unsupported();
    }
    if(n.type==='Literal'&&(typeof n.value==='string'||typeof n.value==='number'&&Number.isFinite(n.value)))return n.value;
    if(n.type==='UnaryExpression'&&n.operator==='-'&&n.argument){const v=read(n.argument,env);return typeof v==='number'?-v:unsupported();}
    if(n.type==='ArrayExpression'){const a=(n.elements??[]).map(e=>read(e,env));return a.every(sceneObject)?a:unsupported();}
    if(n.type==='MemberExpression'&&n.object&&n.property){
      const v=read(n.object,env),field=n.property.name;
      if(n.computed){const index=n.property.value;return Array.isArray(v)&&Number.isInteger(index)&&Number(index)>=0&&Number(index)<v.length?v[Number(index)]:unsupported();}
      if(!field||typeof v!=='object')return unsupported();
      if('module' in v&&((v.module==='Scene'&&field==='root')||(v.module==='Patches'&&field==='inputs')))return {module:v.module+'.'+field};
      if('face' in v&&field==='cameraTransform')return {matrix:face=>face};
      if(sceneObject(v)&&field==='transform')return {matrix:()=>v.matrix};
      if('matrix' in v&&!sceneObject(v)&&field==='position')return {point:face=>new Vector3().setFromMatrixPosition(v.matrix(face))};
      return {method:field,receiver:v};
    }
    if(n.type!=='CallExpression'||!n.callee)return unsupported();
    const args=n.arguments??[];
    if(n.callee.name==='require'&&args.length===1&&modules.includes(String(args[0].value)))return {module:String(args[0].value)};
    const call=read(n.callee,env);if(typeof call!=='object'||!('method' in call))return unsupported();
    const receiver=call.receiver;if(typeof receiver!=='object')return unsupported();
    if(call.method==='then'&&Array.isArray(receiver)&&args.length===1){
      const fn=functions.get(args[0].name),body=fn?.body;
      if(!body||Array.isArray(body)||!Array.isArray(body.body)||fn?.params?.length!==1)return unsupported();
      const scope=new Map(env);scope.set(fn.params[0].name!,receiver);
      execute(body.body,scope);return receiver;
    }
    const values=args.map(arg=>read(arg,env)),[a,b,c]=values;
    if('module' in receiver){
      const method=receiver.module+'.'+call.method;
      if(method==='Promise.all'&&values.length===1&&Array.isArray(a))return a;
      if(method==='Scene.root.findFirst'&&values.length===1&&typeof a==='string'){
        const matches=names.get(a);return matches?.length===1?matches[0]:unsupported();
      }
      if(method==='FaceTracking.face'&&values.length===1&&a===0)return {face:true};
      if(method==='Reactive.point'&&values.length===3&&typeof a==='number'&&typeof b==='number'&&typeof c==='number')return {point:()=>new Vector3(a,b,c)};
      if(method==='Patches.inputs.setVector'&&values.length===2&&typeof a==='string'&&typeof b==='object'&&'point' in b){
        outputs.push({name:a,signal:b});return b;
      }
    }
    if('matrix' in receiver&&!sceneObject(receiver)){
      if(call.method==='toSignal'&&!values.length)return receiver;
      if(call.method==='applyTo'&&values.length===1&&typeof a==='object'&&'matrix' in a&&!sceneObject(a))return {matrix:face=>new Matrix4().multiplyMatrices(receiver.matrix(face),a.matrix(face))};
    }
    if('point' in receiver){
      if(call.method==='add'&&values.length===1&&typeof a==='object'&&'point' in a&&!receiver.smoothing&&!a.smoothing)return {point:face=>receiver.point(face).add(a.point(face))};
      if(call.method==='expSmooth'&&values.length===1&&typeof a==='number'&&a>=0&&!receiver.smoothing)return {...receiver,smoothing:a};
    }
    return unsupported();
  }
  function execute(body:Syntax[],env:Map<string,Value>){
    for(const s of body){
      if(s.type==='FunctionDeclaration'||s.type==='EmptyStatement')continue;
      if(s.type==='VariableDeclaration'&&(s.kind==='const'||device&&s.kind==='var')){
        for(const v of s.declarations??[]){
          if(v.id?.type!=='Identifier'||!v.id.name||!v.init||env.has(v.id.name))return unsupported();
          env.set(v.id.name,read(v.init,env));
        }
      }else if(s.type==='ExpressionStatement'&&s.expression)read(s.expression,env);
      else return unsupported();
    }
  }
  execute(statements,vars);return outputs;
}

interface Binding {object:Object3D;signal:PointSignal;previous?:Vector3;time?:number}

// Native connections run from a named Vec3 output through a point splitter
// to three distinct setters. No implicit lookup by artwork or object name.
export function vectorTargets(rows:Component[]){
  const targets=new Map<string,string>(),seen=new Set<string>();
  const byId=new Map(rows.map(c=>[c.identifier,c]));
  if(byId.size!==rows.length||rows.length>32768)return targets;
  const splits=new Map<string,Map<string,string>>();
  for(const c of rows){
    const m=/^builtin\.sceneObjectPosition([XYZ])$/.exec(c.type);if(!m)continue;
    const id=JSON.parse(c.parameters).identifier,axis=m[1].toLowerCase(),k=JSON.stringify([id,axis]);
    if(seen.has(k))return new Map<string,string>();
    seen.add(k);
    const input=c.inputs?.length===1&&c.inputs[0].name==='signal'?c.inputs[0].connection:undefined;
    if(typeof id!=='string'||!id||input?.portName!==axis)continue;
    const axes=splits.get(id)??new Map<string,string>();
    axes.set(axis,input.componentIdentifier);splits.set(id,axes);
  }
  for(const [id,axes] of splits){
    if(axes.size!==3||new Set(axes.values()).size!==1)continue;
    const split=byId.get(axes.get('x')!);
    if(split?.type!=='builtin.pointSignal'||split.inputs.length!==1||split.inputs[0].name!=='point')continue;
    const wire=split.inputs[0].connection,from=byId.get(wire.componentIdentifier);
    if(wire.portName!=='output'||from?.type!=='builtin.fromScript'||from.inputs.length)continue;
    const p=JSON.parse(from.parameters);
    if(p.type==='Vec3'&&typeof p.name==='string'&&p.name)targets.set(id,p.name);
  }
  return targets;
}

function groupNames(project:Project,groups?:Map<string,Object3D>){
  const names=new Map<string,Object3D[]>();
  for(const node of project.preview.nodes){
    const group=groups?groups.get(node.id):new Object3D();
    if(group){const list=names.get(node.name)??[];list.push(group);names.set(node.name,list);}
  }
  return names;
}
export function vectorOutputNames(project:Project,source:string,program:Uint8Array){
  const names=groupNames(project),text=deviceModuleSource(new TextDecoder().decode(program));
  if(!text)return;
  const authored=compile(source,names),device=compile(text,names,true);
  const outputs=new Set(authored.map(o=>o.name));
  if(authored.length&&outputs.size===authored.length&&device.length===authored.length&&
    authored.every((o,i)=>o.name===device[i].name))return outputs;
}

function deviceVectors(project:Project,core:CompatibilityCore,groups:Map<string,Object3D>):Binding[]{
  const doc=project.preview.compiled_document!,rows=project.nodes.filter(n=>n.document===doc);
  const scripts=rows.filter(n=>n.model==='script');
  if(scripts.length!==1||!project.package)return [];
  const path=JSON.parse(scripts[0].properties_json).fileName;
  if(typeof path!=='string'||!/^[-\w.]+\.js$/i.test(path))return [];
  const scene=JSON.parse(project.source_documents[doc].original_json);
  const signals=scene.children.filter((n:Component)=>n.modelName==='components');
  if(signals.length!==1||!Array.isArray(signals[0].children))return [];
  const targets=vectorTargets(signals[0].children);
  if(!targets.size)return [];
  const asset=core.packageAssets(project.package,[path])[path];
  if(!asset||asset.bytes>65536)return [];
  const source=deviceModuleSource(new TextDecoder('utf-8',{fatal:true}).decode(assetBytes(asset.data_hex)));
  if(!source)return [];
  const outputs=compile(source,groupNames(project,groups),true),bindings:Binding[]=[];
  for(const [id,name] of targets){
    const nodes=rows.filter(r=>r.identifier===id&&groups.has(r.id)),outputsForName=outputs.filter(o=>o.name===name);
    if(nodes.length===1&&outputsForName.length===1)bindings.push({object:groups.get(nodes[0].id)!,signal:outputsForName[0].signal});
  }
  return bindings;
}
export function scriptVectorPatches(project:Project,core:CompatibilityCore,groups:Map<string,Object3D>,issues:string[]=[]):Binding[]{
  if(!project.package)return [];
  if(project.preview.compiled_document){
    try{return deviceVectors(project,core,groups);}
    catch{issues.push('The device script vector connection could not be read.');return [];}
  }
  const bindings:Binding[]=[];
  for(const document of project.nodes.filter(n=>n.model==='document'&&n.pointer==='')){
    const scope=patchProgramOwner(project,document);if(!scope)continue;
    const vp=scope.program;
    if(!Array.isArray(vp?.patches)||!Array.isArray(vp.connections)||!Array.isArray(vp.graphs)||vp.graphs.length!==1)continue;
    const connections=vp.connections;
    const rows=project.nodes.filter(n=>scope.objectDocuments.has(n.document));
    const scripts=rows.filter(n=>n.model==='script');
    if(scripts.length!==1)continue;
    // This interpreter only reads Vector3. Scalar picker scripts have their
    // own execution path and must not be interpreted again as scene vectors.
    const variables=rows.filter(n=>n.model==='script_patch_read_variable_model'&&JSON.parse(n.properties_json).type===4);
    if(!variables.length)continue;
    const names=new Map<string,Object3D[]>();
    for(const row of rows){const group=groups.get(row.id);if(group){const list=names.get(row.name)??[];list.push(group);names.set(row.name,list);}}
    let outputs:Output[];
    try{
      const path=JSON.parse(scripts[0].properties_json).assetLocator;
      const asset=core.packageAssets(project.package,[path])[path];
      if(!asset||asset.bytes>65536)continue;
      outputs=compile(new TextDecoder().decode(assetBytes(asset.data_hex)),names);
    }catch(error){issues.push(scripts[0].name+': '+(error instanceof Error?error.message:String(error)));continue;}
    const members=new Set(vp.graphs[0].subpatches);
    const patches=vp.patches.filter((p:{identifier:string})=>members.has(p.identifier));
    for(const output of outputs){
      if(outputs.filter(o=>o.name===output.name).length!==1)continue;
      const vars=variables.filter(v=>v.name===output.name);
      if(vars.length!==1)continue;
      const bridge=rows.find(r=>r.id===vars[0].parent);
      if(!bridge)continue;
      for(const reader of patches.filter((p:{modelName:string;object:string})=>p.modelName==='script_read_variable_patch_model'&&p.object===bridge.identifier)){
        for(const edge of vp.connections.filter((e:{fromPatch:string;fromPort:string})=>e.fromPatch===reader.identifier&&e.fromPort===vars[0].identifier)){
          const sink=patches.find((p:{identifier:string})=>p.identifier===edge.toPatch);
          if(!sink||transformPort(sink)!=='position'||edge.toPort!=='101')continue;
          const writers=patches.filter((p:{modelName:string;object:string;objectProperty:number;identifier:string})=>p.object===sink.object&&transformPort(p)==='position'&&connections.some((e:{toPatch:string;toPort:string})=>e.toPatch===p.identifier&&e.toPort==='101'));
          if(writers.length!==1||vp.connections.filter((e:{toPatch:string;toPort:string})=>e.toPatch===sink.identifier&&e.toPort==='101').length!==1)continue;
          const targets=rows.filter(r=>r.identifier===sink.object&&groups.has(r.id));
          if(targets.length===1)bindings.push({object:groups.get(targets[0].id)!,signal:output.signal});
        }
      }
    }
  }
  return bindings;
}

export function applyScriptVectors(bindings:Binding[],face:Matrix4|undefined,ms:number){
  for(const b of bindings){
    if(!face){b.previous=undefined;b.time=undefined;continue;}
    const point=b.signal.point(face),delta=ms-(b.time??ms);
    if(!point.toArray().every(Number.isFinite))continue;
    if(b.previous&&b.signal.smoothing&&delta>=0&&delta<250)point.lerp(b.previous,Math.exp(-delta/b.signal.smoothing));
    b.previous=point;b.time=ms;
    b.object.matrix.setPosition(point);b.object.matrixWorldNeedsUpdate=true;
  }
}
