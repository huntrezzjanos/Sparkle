import type {Project,SceneNode} from './core';
import {CompiledScreenGraph} from './compiled-screen-program';
import type {PatchProgram} from './patch-material';

// Older editable graphs store wires between individually identified ports.
// The player names the same sockets. Translate only the connected expression
// and use the player's type checks, shader operations and gesture handling.
type Socket={componentIdentifier:string;portName:string};
import {indexLegacyPorts,type LegacyPin as Pin} from './legacy-ports';
type Inputs=[number,string][];
const binary:Inputs=[[1,'left'],[2,'right']];
const binaryKinds=new Set(['binaryScalarAddOperator','binaryScalarSubOperator','binaryScalarMulOperator','binaryScalarDivOperator',
  'binaryScalarModOperator','binaryScalarEqOperator','binaryScalarLeOperator','binaryBoolAndOperator',
  'binaryScalarAtanOperatorV2','mathDistance','mathMin','mathMax','mathPow']);
const sceneAxes=/^sceneObject(Position|Rotation|Scale)[XYZ]$/;
const particleSinks=new Set(['particleSystemBirthrate','particleSystemBirthrateDelta','particleSystemScale','particleSystemScaleDelta',
  'particleSystemInitialVelocityMagnitude','particleSystemInitialVelocityMagnitudeDelta']);
const consumers=new WeakMap<Project,Map<string,SceneNode[]>>();

type PortReader=(id:string)=>{type:number;value:unknown;sample?:(seconds:number)=>number};
type MaterialSink={sink:SceneNode;material:SceneNode;port?:PortReader};
export function legacyScreenProgram(project:Project,material:SceneNode,surfacePose=false,port?:PortReader):PatchProgram|undefined{
  let indexed=consumers.get(project);
  if(!indexed){
    indexed=new Map();
    for(const node of project.nodes){
      if(node.model!=='patch_model'||!node.properties_json.includes('builtin.shaders.diffuseTextureSlot'))continue;
      const fields=JSON.parse(node.properties_json);
      if(fields.prototype!=='builtin.shaders.diffuseTextureSlot'||typeof fields.dataModelIdentifier!=='string')continue;
      const list=indexed.get(fields.dataModelIdentifier)??[];
      list.push(node);indexed.set(fields.dataModelIdentifier,list);
    }
    consumers.set(project,indexed);
  }
  const sinks=(indexed.get(material.identifier??'')??[]).filter(n=>n.document===material.document);
  if(!sinks.length)return;
  if(sinks.length!==1)throw Error('Ambiguous editable diffuse socket.');
  const nodes=project.nodes.filter(n=>n.document===material.document);
  const byId=new Map(nodes.map(n=>[n.id,n]));
  let graph:SceneNode|undefined=sinks[0];
  while(graph&&graph.model!=='patch_graph_model')graph=byId.get(graph.parent??'');
  if(!graph)throw Error('Missing editable patch graph.');
  const blockInputs=new Map<string,(seconds:number)=>number>();
  const read=port&&(id=>{
    const source=port(id);
    if(source.sample)blockInputs.set(id,source.sample);
    return source;
  }) as PortReader;
  const {components}=translateLegacyGraph(project,graph,[{sink:sinks[0],material,port:read}],'material');
  const textures=nodes.filter(n=>n.model==='cameraTexture'||n.model==='texture').map(n=>JSON.parse(n.properties_json));
  const program=new CompiledScreenGraph({children:[...textures,...components]}).material(material.identifier!,false,surfacePose);
  if(blockInputs.size)program.blockInputs=blockInputs;
  return program;
}

export function legacyNativeComponents(project:Project,graph:SceneNode,scriptOutputs:ReadonlySet<string>=new Set(),
    scriptTriggers:ReadonlySet<string>=new Set(),scriptBooleans:ReadonlySet<string>=new Set(),
    scalarInputs:ReadonlySet<string>=new Set()){
  const nodes=project.nodes.filter(n=>n.document===graph.document);
  const materials=new Map(nodes.filter(n=>['defaultMaterial','metallicRoughnessPbrMaterial'].includes(n.model)).map(n=>[n.identifier,n]));
  const sinks=nodes.filter(n=>n.model==='patch_model'&&
      ['builtin.shaders.diffuseTextureSlot','builtin.shaders.baseColorTextureSlot'].includes(JSON.parse(n.properties_json).prototype))
    .map(sink=>{
      const fields=JSON.parse(sink.properties_json),material=materials.get(fields.dataModelIdentifier);
      const model=fields.prototype==='builtin.shaders.diffuseTextureSlot'?'defaultMaterial':'metallicRoughnessPbrMaterial';
      if(material?.model!==model)throw Error('A texture socket names a missing or incompatible material.');
      return {sink,material};
    });
  if(!sinks.length){
    const patches=nodes.filter(node=>node.model==='patch_model');
    const root=patches.length===1&&patches[0];
    if(root&&root.parent===graph.id&&root.name==='kRootPatchName'&&
      !nodes.some(node=>['patches_model','connections_model','patch_input_ports_model','patch_output_ports_model'].includes(node.model)&&
        nodes.some(child=>child.parent===node.id)))return [];
    if(!scriptOutputs.size&&!scriptTriggers.size&&!patches.some(node=>{
      const kind=JSON.parse(node.properties_json).prototype?.replace(/^builtin\./,'');
      return sceneAxes.test(kind)||kind==='sceneObjectHidden'||kind==='faceid'||particleSinks.has(kind);
    }))
      throw Error('Expected a supported texture or transform patch connection.');
  }
  return translateLegacyGraph(project,graph,sinks,'native',scriptOutputs,scriptTriggers,scriptBooleans,scalarInputs).components;
}

export function legacyInstructionComponents(project:Project,graph:SceneNode){
  return translateLegacyGraph(project,graph,[],'instructions').components;
}

function translateLegacyGraph(project:Project,graph:SceneNode,sinks:MaterialSink[],mode:'material'|'native'|'instructions',
    scriptOutputs:ReadonlySet<string>=new Set(),scriptTriggers:ReadonlySet<string>=new Set(),
    scriptBooleans:ReadonlySet<string>=new Set(),scalarInputs:ReadonlySet<string>=new Set()){
  const native=mode!=='material';
  const index=indexLegacyPorts(project,graph);
  const {pins,inputs,wires,input}=index;
  const components:object[]=[],emitted=new Set<string>();
  const names=new Map(project.nodes.filter(n=>n.document===graph.document&&n.identifier).map(n=>[n.identifier,n.name]));
  const scene=new Map(project.preview.nodes.map(node=>[node.id,node]));
  function scenePath(identifier:string){
    const targets=project.nodes.filter(n=>n.document===graph.document&&n.identifier===identifier&&scene.has(n.id));
    let node=targets.length===1?scene.get(targets[0].id):undefined;
    const names:string[]=[],seen=new Set<string>();
    while(node&&node.model!=='scene'){
      if(seen.has(node.id)||seen.size>=128)throw Error('Invalid scene object path.');
      seen.add(node.id);names.unshift(node.name);node=node.parent?scene.get(node.parent):undefined;
    }
    if(!names.length)throw Error('Unresolved scene object path.');
    return names;
  }
  const memo=new Map<string,Socket>(),active=new Set<string>();
  function emit(kind:string,portName:string,parameters:Record<string,unknown>,args:[string,Socket,Pin][]=[],
      origin?:{identifier:string;name:string}):Socket{
    const componentIdentifier=native&&origin?origin.identifier:'screen:'+components.length;
    if(components.length>8192)throw Error('Oversized editable screen graph.');
    if(!emitted.has(componentIdentifier)){
      emitted.add(componentIdentifier);
      components.push({modelName:'component',identifier:componentIdentifier,name:origin?.name??componentIdentifier,
        type:'builtin.'+kind,parameters:JSON.stringify(parameters),
        inputs:args.map(([name,connection,pin])=>({modelName:'inputPort',identifier:pin.id,name,
          connection:{modelName:'connection',...connection}}))});
    }
    return {componentIdentifier,portName};
  }
  const stub=(pin:Pin)=>({identifier:'stub:'+pin.id,name:pin.id});
  const origin=(node:SceneNode)=>({identifier:node.identifier!,name:node.identifier!});
  function literal(n:SceneNode,tag:number){
    const pin=input(n,tag);
    if(wires.has(pin.id))throw Error('Dynamic shader configuration on '+n.name+'.');
    return pin.value?.value;
  }
  function resolve(pin:Pin):Socket{
    const cached=memo.get(pin.id);if(cached)return cached;
    if(active.size>=512||active.has(pin.id))throw Error('Cyclic or oversized editable screen expression.');
    active.add(pin.id);
    let result:Socket;
    const wire=wires.get(pin.id);
    if(wire){
      const source=pins.get(wire.from);
      if(!source||source.owner.identifier!==wire.fromOwner||pin.owner.identifier!==wire.toOwner)throw Error('Unresolved editable wire.');
      result=resolve(source);
    }else if(pin.input){
      const value=pin.value?.value;
      const kind=['constantScalarSignal','constantVec2Signal','constantVec3Signal','constantVec4Signal',
        'constantBoolSignal','constantScalarSignal','constantStringSignal'][pin.value?.type];
      if(!kind)throw Error('Unsupported editable screen constant.');
      result=emit(kind,'signal',{value:native&&kind==='constantBoolSignal'?String(value):value},[],stub(pin));
    }else{
      const owner=pin.owner,f=JSON.parse(owner.properties_json),kind=String(f.prototype??'').replace(/^builtin\./,'');
      if(['group.input','group.output','value'].includes(kind)){
        const tags=inputs.get(owner.id);
        const upstream=input(owner,tags?.has(1)?1:pin.tag);
        result=resolve(upstream);
      }else{
        let args:Inputs=[],output='out0',tag=100;
        const params:Record<string,unknown>={};
        if(binaryKinds.has(kind)){args=binary;output='result';}
        else switch(kind){
          case 'mathFloor':case 'mathRound':case 'mathAbs':case 'mathSign':args=[[1,'left']];output='result';break;
          case 'IfThenElseOperator':args=[[1,'condition'],[2,'then'],[3,'else']];output='result';break;
          case 'mathToRange':case 'mathSmoothStep':
            if(native)throw Error('Unverified native range operation '+kind+'.');
            args=[[1,'left'],[2,'right'],[3,'third']];output='result';break;
          case 'mathMix':args=[[1,'left'],[2,'right'],[3,'third']];output='result';break;
          case 'expSmoothScalar':args=[[1,'input']];params.damping=literal(owner,2);output='output';break;
          case 'faceTracker':output='data';tag=101;break;
          case 'facePicker':args=[[2,'data'],[1,'faceIndex']];output='face';break;
          case 'face':
            args=[[1,'face']];tag=pin.tag;output=({100:'transform',101:'mouth'} as Record<number,string>)[tag];
            if(!output)throw Error('Unsupported face output.');
            break;
          case 'mouth':args=[[1,'mouth']];output='openness';break;
          case 'mouthOpen':args=[[1,'face']];output='open';break;
          case 'blink':args=[[1,'face']];output='event';break;
          case 'eye':
            args=[[1,'face']];tag=pin.tag;
            output=['leftCenter','leftInsideCorner','leftOutsideCorner','leftLowerCenter','leftUpperCenter','leftOpenness',
              'rightCenter','rightInsideCorner','rightOutsideCorner','rightLowerCenter','rightUpperCenter','rightOpenness'][tag-100];
            if(![100,101,102,105,106,107,108,111].includes(tag))throw Error('Unsupported archived eyelid output.');
            break;
          case 'transformSignal':
            args=[[1,'transform']];tag=pin.tag;
            output=['x','y','z','scaleX','scaleY','scaleZ','rotationX','rotationY','rotationZ'][tag-100];
            if(!output)throw Error('Unsupported transform output.');
            break;
          case 'pointSignal':
            args=[[1,'point']];tag=pin.tag;output=['x','y','z'][tag-100];
            if(!output)throw Error('Unsupported point output.');
            break;
          case 'pointPack':args=[[1,'x'],[2,'y'],[3,'z']];output='point';break;
          case 'shaders.fragmentStage':args=[[1,'in0']];break;
          case 'shaderDerivative':args=[[1,'in0']];params.derivativeType=literal(owner,2);break;
          case 'vec4Pack':args=[[1,'x'],[2,'y'],[3,'z'],[4,'w']];output='vec4';break;
          case 'shaders.colorSpaceConvert':
            args=[[1,'in0']];params.inColorSpace=literal(owner,2);params.outColorSpace=literal(owner,3);break;
          case 'shaderAttribute':params.variableId=literal(owner,1);break;
          case 'shaders.gradient':params.type=literal(owner,1);break;
          case 'shaders.fromRange':case 'shaders.clamp':case 'shaders.mix':
            args=[[1,'in0'],[2,'in1'],[3,'in2']];break;
          case 'shaders.texture':params.textureId=f.dataModelIdentifier;params.textureName=names.get(f.dataModelIdentifier);break;
          case 'shaders.vectorSwizzler':case 'shaders.textureSampler':case 'shaders.textureTransform':
            args=[[1,'in0'],[2,'in1']];break;
          case 'shaders.blend':args=[[1,'in0'],[2,'in1']];params.mode=literal(owner,3);break;
          case 'shaders.sdfCircle':
            if(native)throw Error('Unverified native circle operation.');
            args=[[1,'in0'],[2,'in1']];break;
          case 'shaders.sdfRectangle':case 'shaders.sdfEllipse':case 'shaders.sdfPolygon':
            args=[[1,'in0'],[2,'in1']];
            if(kind.endsWith('Polygon'))args.push([3,'in2']);
            if(!kind.endsWith('Ellipse'))params.sdfVariant=literal(owner,args.length+1);
            break;
          case '2DTransformPack':args=[[0,'translation'],[1,'scale'],[2,'rotation'],[3,'pivot']];output='transform';break;
          case '2DPointPack':args=[[0,'x'],[1,'y']];output='point';break;
          case 'deviceInfo':output='screenSize';break;
          case 'timeDriverWithEnabled':
            args=[[1,'duration'],[4,'enabled'],[5,'reset'],[6,'reverse']];
            // These settings can be exposed by an enclosing patch group.
            params.looped=setting(owner,2);params.mirrored=setting(owner,3);
            if(native){params.looped=String(params.looped);params.mirrored=String(params.mirrored);args=[[1,'duration'],[4,'enabled'],[6,'reverse'],[5,'reset']];}
            output='driver';break;
          case 'panGesture':args=[[1,'reset'],[2,'enabled']];output='offset';tag=101;break;
          case 'random':args=[[1,'randomize'],[2,'min'],[3,'max']];output='output';break;
          case 'pulse':args=[[1,'signal']];output=pin.tag===101?'offEvent':'onEvent';tag=pin.tag===101?101:100;break;
          case 'binaryScalarLtOperator':args=binary;output='result';break;
          case 'pinchGesture':args=[[1,'reset'],[2,'enabled']];output='scale';tag=101;break;
          case 'tapGesture':args=[[1,'enabled']];output='event';break;
          case 'runtime':output='time';break;
          case 'blockInputInside':{
            const reader=sinks[0]?.port,id=f.dataModelIdentifier;
            if(native||!reader||sinks.length!==1||typeof id!=='string'||literal(owner,1)!==id||pin.tag!==100)
              throw Error('Missing local block port on '+owner.name+'.');
            const source=reader(id);
            const op=['constantScalarSignal','constantVec2Signal','constantVec3Signal','constantVec4Signal','constantBoolSignal'][source.type];
            if(!op||source.type!==input(owner,3).value?.type||source.sample&&source.type!==0)throw Error('Incompatible block input.');
            result=source.sample?emit('sparkle.blockScalar','value',{name:id}):emit(op,'signal',{value:source.value});
            active.delete(pin.id);memo.set(pin.id,result);return result;
          }
          case 'fromScript':{
            const id=literal(owner,1);
            const variable=project.nodes.filter(node=>node.document===graph.document&&node.identifier===id&&
              node.model==='script_patch_read_variable_model');
            if(variable.length!==1)throw Error('Missing script output.');
            const name=variable[0].name;
            const type=JSON.parse(variable[0].properties_json).type;
            const bool=native&&type===0&&scriptBooleans.has(name);
            if((!bool&&(type!==5||native&&!scriptOutputs.has(name)))||literal(owner,2)!==(bool?false:0))throw Error('Script output compilation is unavailable.');
            result=native?emit('fromScript','output',{name,type:bool?'Boolean':'Scalar'},[],origin(owner)):
              emit('sparkle.scriptScalar','value',{name},[],origin(owner));
            active.delete(pin.id);memo.set(pin.id,result);return result;
          }
          case 'negation':args=[[1,'signal']];output='notSignal';break;
          case 'toggle':args=[[1,'trigger'],[2,'turnon'],[3,'turnoff']];output='state';break;
          case 'sceneObject':{
            if(!native||!names.has(f.dataModelIdentifier))throw Error('Unresolved scene object.');
            params.names=scenePath(f.dataModelIdentifier);output='object';break;
          }
          case 'counter':args=[[1,'increase'],[2,'decrease'],[3,'jump']];params.maxCount=literal(owner,5);params.jumpValue=literal(owner,4);output='count';break;
          case 'optionPicker':
            args=[[1,'option']];output='output';
            for(let i=2;inputs.get(owner.id)?.has(i);i++)args.push([i,'value'+(i-1)]);
            break;
          default:throw Error('Unsupported editable screen operation '+kind+'.');
        }
        if(pin.tag!==tag)throw Error('Unsupported editable output on '+kind+'.');
        result=emit(kind,output,params,args.map(([t,name])=>{
          const p=input(owner,t);
          const trigger=(kind==='counter'&&t<=3)||kind==='toggle'||((kind==='pinchGesture'||kind==='panGesture')&&t===1)||(kind==='timeDriverWithEnabled'&&t>=5);
          const fixed=trigger?unconnectedTrigger(p):undefined;
          return [name,fixed?emit('triggerStub','signal',{},[],stub(fixed)):resolve(p),p];
        }),origin(owner));
      }
    }
    active.delete(pin.id);memo.set(pin.id,result);return result;
  }
  function fixedPin(pin:Pin){
    const terminal=index.terminal(pin);
    if(!terminal.input)throw Error('Dynamic editable patch configuration.');
    return terminal;
  }
  function setting(owner:SceneNode,tag:number){return fixedPin(input(owner,tag)).value?.value;}
  function unconnectedTrigger(pin:Pin){
    try{const terminal=fixedPin(pin);if(terminal.value?.type===4&&terminal.value.value===false)return terminal;}
    catch{/* The trigger is driven by another component. */}
  }
  function emitInstruction(node:SceneNode){
    const enabled=input(node,1),token=input(node,2);
    emit('instruction','',{},[['enabled',resolve(enabled),enabled],['token',resolve(token),token]],origin(node));
  }
  // A simulator prompt only consumes its own connected wires. Compiling a
  // complete export still checks every other sink and independent operator.
  if(mode==='instructions'){
    for(const node of index.patches){
      if(JSON.parse(node.properties_json).prototype==='builtin.instruction')emitInstruction(node);
    }
    return {components};
  }
  for(const {sink,material} of sinks){
    const pin=input(sink,1);
    const textureSlotName=material.model==='metallicRoughnessPbrMaterial'?'baseColorTexture':'diffuseTexture';
    if(textureSlotName==='baseColorTexture'&&literal(sink,2)!==textureSlotName)throw Error('Unknown PBR texture slot.');
    emit('shaders.'+textureSlotName+'Slot','',{materialId:material.identifier,materialName:material.name,textureSlotName},
      [['in0',resolve(pin),pin]],origin(sink));
  }
  if(native){
    for(const node of index.patches){
      const fields=JSON.parse(node.properties_json);
      const kind=fields.prototype?.replace(/^builtin\./,'');
      if(kind==='instruction'){
        emitInstruction(node);
      }else if(sceneAxes.test(kind)||kind==='sceneObjectHidden'||particleSinks.has(kind)){
        if(particleSinks.has(kind)&&!project.nodes.some(target=>target.document===graph.document&&target.identifier===fields.dataModelIdentifier&&target.model==='emitter'))
          throw Error('Particle patch target is missing.');
        const target=input(node,kind==='sceneObjectHidden'?100:2);
        emit(kind,'',{names:scenePath(fields.dataModelIdentifier)},[['signal',resolve(target),target]],origin(node));
      }else if(kind==='faceid'){
        const face=input(node,100);
        emit(kind,'',{facetrackername:scenePath(fields.dataModelIdentifier)},[['face',resolve(face),face]],origin(node));
      }else if(kind==='toScript'){
        const variables=project.nodes.filter(item=>item.document===graph.document&&item.identifier===fields.dataModelIdentifier&&
          item.model==='script_patch_write_variable_model');
        if(variables.length!==1)throw Error('Unsupported script input.');
        const type=JSON.parse(variables[0].properties_json).type;
        const scalar=type===5&&scalarInputs.has(variables[0].name);
        if(!scalar&&(type!==1||!scriptTriggers.has(variables[0].name)))throw Error('Unsupported input binding to the script.');
        const signal=input(node,100);
        emit(kind,'',{name:variables[0].name,type:scalar?'Scalar':'Trigger'},[['input',resolve(signal),signal]],origin(node));
      }
    }
    // Native compiles unused shader nodes as well as the visible diffuse branch.
    // Reject other terminals until their output semantics have been verified.
    for(const pin of pins.values()){
      if(pin.input||emitted.has(pin.owner.identifier??''))continue;
      const kind=JSON.parse(pin.owner.properties_json).prototype;
      if(kind==='builtin.shaders.vectorSwizzler'||kind==='builtin.sceneObject'||
        (pin.tag===100&&['builtin.face','builtin.mouthOpen','builtin.transformSignal','builtin.pointPack','builtin.binaryScalarMulOperator','builtin.shaderDerivative'].includes(kind))||
        (pin.tag===100&&kind==='builtin.fromScript'&&scriptOutputs.size))resolve(pin);
    }
    const containers=new Set(['builtin.comment','builtin.group.input','builtin.group.output','builtin.value','builtin.group.texture',
      'builtin.group.pack','builtin.group.shaderVectorUnpack','builtin.group.loopAnimation','builtin.group.device','builtin.group.shaderGradientStep',
      'builtin.group.position','builtin.group.rotation','builtin.group.scale','builtin.group.faceTracker','builtin.group.mouthOpen',
      'builtin.group.particleSystemBirthrate','builtin.group.particleSystemScale','builtin.group.particleSystemInitialVelocityMagnitude',
      'builtin.group.sceneObjectVisible']);
    for(const node of index.patches){
      const kind=JSON.parse(node.properties_json).prototype;
      if(kind&&!containers.has(kind)&&!emitted.has(node.identifier??''))throw Error('Unsupported independent patch '+kind+'.');
    }
  }
  return {components};
}
