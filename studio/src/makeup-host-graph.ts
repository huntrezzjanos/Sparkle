import type {CompatibilityCore,Project} from './core';
import {packagedBlockDefinition} from './legacy-block-scale';
import {modernInputs} from './modern-block-inputs';
import {patchProgramOwner} from './patch-program-owner';
import {mainSourceScene} from './source-scene';
import {transitionLabels} from './patch-signals';

type Row=Record<string,any>;
type Literal=number|string|number[];
type Signal={componentIdentifier:string;portName:string}|{literal:Literal};
type Pin=Signal|{patch:string;tag:string;fallback?:Signal};
type Input=[name:string,pin:Pin,id?:number|string];
type BlockPort={id:string;tag:string;name:string;type:string;value:Literal};
const finite=(x:unknown):x is number=>typeof x==='number'&&Number.isFinite(Math.fround(x));
const ref=(componentIdentifier:string,portName:string)=>({componentIdentifier,portName});
const fixed=(literal:Literal)=>({literal});
const socket=(id:string,port:string|number)=>id+'&'+port;
const key=(identifier:string)=>typeof identifier==='string'&&identifier.length>0&&identifier.length<=256&&!/[&~]/.test(identifier);
function check(ok:unknown,detail:string):asserts ok{
  if(!ok)throw Error('Unsupported host patch graph. '+detail);
}
function rows(xs:unknown,limit=4096):Row[]{
  check(Array.isArray(xs)&&xs.length<=limit&&xs.every(x=>x&&typeof x==='object'&&!Array.isArray(x)),'Invalid records.');
  return xs;
}
function indexed(xs:Row[]){
  const map=new Map<string,Row>();
  for(const x of xs){
    check(key(x.identifier)&&!map.has(x.identifier),'Missing or duplicate identifier.');
    map.set(x.identifier,x);
  }
  return map;
}
function literalType(value:Literal){
  if(finite(value))return 'Scalar';
  if(typeof value==='string'&&value.length<256)return 'String';
  if(Array.isArray(value)&&[2,3,4].includes(value.length)&&value.every(finite))return 'Vec'+value.length;
  throw Error('Invalid constant in host patch graph.');
}
function literal(row:Row):Literal{
  const {t,v}=row;
  if(t==='color'){
    check(Number.isInteger(v)&&v>=0&&v<=0xffffffff,'Invalid ARGB value.');
    return [16,8,0,24].map(shift=>((v>>>shift)&255)/255);
  }
  const name=literalType(v);
  check(name==='Scalar'?t==='double'||(t==='int'&&Number.isInteger(v)):t===name.toLowerCase(),'Mismatched constant type.');
  return v;
}
function blockPorts(root:Row,input:boolean):BlockPort[]{
  let group=root;
  for(const type of ['scene','block_root_object_model',input?'block_inputs_model':'block_outputs_model']){
    const list=rows(group.children).filter(x=>x.modelName===type);
    if(!list.length&&!input&&type==='block_outputs_model')return [];
    check(list.length===1,'Missing block port group '+type);
    group=list[0];
  }
  const tags=new Set<string>();
  return [...indexed(rows(group.children??[],512)).values()].map(port=>{
    check(port.modelName==='block_port_model'&&port.identifier.startsWith('block_port_model:')&&typeof port.name==='string'&&
      typeof port.portTag==='string'&&/^-?\d{1,20}$/.test(port.portTag),'Unknown block port.');
    const n=BigInt(port.portTag),tag=BigInt.asUintN(64,n).toString();
    check(n>=-(1n<<63n)&&n<(1n<<64n)&&!tags.has(tag),'Invalid or duplicate block tag.');
    tags.add(tag);
    const info=rows(port.children).filter(i=>i.modelName==='port_value_type_info_model');
    const value=port.defaultValue?.value,type=literalType(value);
    check(info.length===1&&port.defaultValue.type===info[0].type&&['Scalar','Vec2','Vec3','Vec4'][info[0].type]===type,'Unsupported public input.');
    return {id:port.identifier.replace('block_port_model:','block_input_port_model:'),tag,name:port.name,type,value};
  });
}

const math=new Map([
  ['mathNormalize',1],['mathSqrt',1],['mathArcCos',1],['binaryScalarAtanOperatorV2',2],['mathPow',2],['mathDot',2],
  ['mathStep',2],['mathFromRange',3],['mathToRange',3],['mathMix',3],['mathClamp',3],['mathSmoothStep',3]
]);

/** Flatten a host's nested patch groups into native device components, preserving
 * every public block tag and object identity. The packaged blocks still own their
 * internal graphs. The main document supplies their outside signal endpoints. */
export function makeupHostComponents(core:CompatibilityCore,project:Project):Row[]{
  const scene=mainSourceScene(project);
  check(scene&&[171,178].includes(scene.version),'Expected a v171 or v178 source.');
  const legacyMultiply=scene.version===171;
  const scope=patchProgramOwner(project,scene.owner);
  check(scope,'Missing source graph.');
  const program=scope.program,graphs=rows(program.graphs,1);
  check(graphs.length===1&&graphs[0].modelName==='patch_graph','Expected one graph.');
  const patches=indexed(rows(program.patches,2048)),ports=indexed(rows(program.ports));
  const owners=new Map<string,string>(),forwarded=new Set<string>();
  const bindings=new Map<string,Pin>(),incoming=new Map<string,string>();
  const pending=new Map<string,{type:string;params:Row;inputs:Input[]}>();
  const used=new Set<string>();
  function bind(id:string,tag:string|number,pin:Pin){
    const k=socket(id,tag);check(!bindings.has(k),'Duplicate output on '+id);bindings.set(k,pin);
  }
  function add(id:string,type:string,inputs:Input[]=[],params:Row={}){
    check(!pending.has(id)&&pending.size<8192,'Duplicate or excessive component '+id);
    pending.set(id,{type:'builtin.'+type,inputs,params});
  }
  function value(p:Row,tag:string|number){
    const saved=rows(p.values??[],256).filter(v=>v.port===String(tag));
    check(saved.length<=1,'Duplicate value on '+p.identifier);
    return saved.length?literal(saved[0].value):undefined;
  }
  function input(p:Row,tag:string|number,defaultValue?:Literal):Pin{
    const v=value(p,tag)??defaultValue;
    return {patch:p.identifier,tag:String(tag),fallback:v===undefined?undefined:fixed(v)};
  }
  function group(parent:Row,depth:number){
    check(depth<64&&Array.isArray(parent.subpatches)&&parent.subpatches.length<=2048,'Invalid group nesting.');
    for(const id of parent.subpatches){
      const p=patches.get(id);
      check(p&&!owners.has(id),'Orphaned or duplicate subpatch.');
      owners.set(id,parent.identifier);
      if(p.modelName!=='patch_group_model')continue;
      group(p,depth+1);
      for(const isInput of [true,false]){
        const list=isInput?p.inputPorts:p.outputPorts;
        check(Array.isArray(list)&&list.length<=512,'Invalid group port list.');
        for(const key of list){
          const port=ports.get(key),f=patches.get(port?.forwardingPatch);
          check(port&&port.modelName===(isInput?'patch_input_port_model':'patch_output_port_model')&&
            f?.modelName==='port_forwarding_patch_model'&&owners.get(f.identifier)===id&&!forwarded.has(f.identifier),'Invalid forwarding port.');
          forwarded.add(f.identifier);
          const tag=port.portTag;
          if(isInput)bind(f.identifier,tag,input(p,tag,literal(port.defaultValue)));
          else bind(id,tag,input(f,tag,literal(port.defaultValue)));
        }
      }
    }
  }
  group(graphs[0],0);
  check(owners.size===patches.size&&forwarded.size===ports.size,'Unowned graph member.');
  for(const edge of rows(program.connections,8192)){
    const {fromPatch,fromPort,toPatch,toPort}=edge,dst=socket(toPatch,toPort);
    check(edge.modelName==='patch_connection_model'&&owners.has(fromPatch)&&owners.get(fromPatch)===owners.get(toPatch)&&
      typeof fromPort==='string'&&typeof toPort==='string'&&/^\d{1,20}$/.test(fromPort)&&/^\d{1,20}$/.test(toPort)&&
      !incoming.has(dst),'Invalid or duplicate wire.');
    incoming.set(dst,socket(fromPatch,fromPort));
  }

  const sceneObjects=project.nodes.filter(n=>scope.objectDocuments.has(n.document));
  const hosts=sceneObjects.filter(n=>n.model==='block_scene_model');
  check(hosts.length===2,'Expected the two block instances.');
  for(const host of hosts){
    const object=host.identifier;
    const definition=packagedBlockDefinition(project,core,host,scene.owner.document);
    check(definition?.isBlockDocument&&object,'Missing packaged block.');
    const inputs=blockPorts(definition,true),outputs=blockPorts(definition,false);
    const bindings=modernInputs(core,project,host);
    const custom=JSON.parse(host.properties_json).customPortValues??{};
    check(bindings.length===inputs.length&&Object.keys(custom).every(id=>inputs.some(x=>x.id===id)),'Unknown custom input.');
    const nodes=[...patches.values()].filter(p=>p.object===object);
    for(const p of nodes){
      if(p.modelName==='producer_patch_model'){
        add(p.identifier+'_0','sceneObject',[],{identifier:object});
        for(const port of outputs){
          const id=p.identifier+'~'+port.tag;
          add(id,'blockOutputOutside',[],{name:port.name,targetBlockInstanceIdentifier:object,type:port.type});
          bind(p.identifier,port.tag,ref(id,'output'));
        }
      }else check(p.modelName==='block_input_patch_model'&&[49,'block_input_outside'].includes(p.objectProperty)&&
        inputs.some(v=>v.id===p.blockPortDefinitionModelIdentifier),'Unrecognized block control.');
    }
    for(const port of inputs){
      const controls=nodes.filter(p=>p.blockPortDefinitionModelIdentifier===port.id);
      check(controls.length<=1,'Two consumers for '+port.name);
      const control=controls[0],id=(control?.identifier??object)+'~'+port.tag;
      // Unpatched defaults live on the inner blockInputs definition alone.
      if(!control&&!Object.hasOwn(custom,port.id))continue;
      // The inspector owns color encoding (v171 Vec4 vs v178 packed ARGB).
      // Only the device value is quantized. Leave the source data intact.
      const binding=bindings.find(b=>b.key===port.id&&b.patchId===object+'~'+port.tag);
      check(binding,'Missing block binding for '+port.name);
      const v=binding.current.value as Literal;
      check(literalType(v)===port.type,'Invalid override for '+port.name);
      const source=control?input(control,port.tag,v):fixed(v);
      add(id,'blockInputOutside',[['input',source,port.tag]],{name:port.name,targetBlockInstanceIdentifier:object,type:port.type});
    }
  }
  function swizzle(id:string,source:Pin,pattern:string){
    add(id,'shaders.vectorSwizzler',[['in0',source],['in1',fixed(pattern)]]);
    return ref(id,'out0');
  }
  function producer(p:Row){
    const {identifier:id,object}=p,node=sceneObjects.find(n=>n.identifier===object);
    if(node?.model==='block_scene_model')return;
    if(node?.model==='facetracker'){
      const face=input(p,100);
      add(id+'_0','face',[['face',face]]);
      add(id+'_1','faceid',[['face',face,100]],{identifier:object});
      add(id+'_2','transformSignal',[['transform',ref(id+'_0','transform')]]);
      for(const [i,part] of ['','scale','rotation'].entries()){
        add(id+'_'+(i+3),'pointPack',['x','y','z'].map(axis=>[axis,ref(id+'_2',part?part+axis.toUpperCase():axis)]));
      }
      if(legacyMultiply)add(id+'_6','binaryScalarMulOperator',[['left',ref(id+'_5','point')],['right',fixed(180/Math.PI)]]);
      else add(id+'_6','variadicMathMul',[['value1',ref(id+'_5','point')],['value2',fixed(180/Math.PI)]],{inputsCount:2});
      bind(id,1001,face);
      bind(id,1004,ref(id+'_6',legacyMultiply?'result':'output'));
      return;
    }
    // v178 can store the texture and material records in sibling files.
    check(project.nodes.filter(n=>n.identifier===object&&['texture','image_sourced_texture_model'].includes(n.model)).length===1,
      'Unknown texture producer '+object);
    add(id+'_0','shaders.texture',[],{textureId:object});
    const signal=ref(id+'_0','out0');
    bind(id,0,signal);
    for(const [i,pattern]of ['rgb','r','g','b','a'].entries())swizzle(id+'_'+(i+1),signal,pattern);
  }

  function template(p:Row){
    const {identifier:id,templateId,variantInfo:variant}=p;
    check(typeof templateId==='string'&&templateId.startsWith('builtin.'),'Missing template id.');
    const type=templateId.slice(8);
    const emit=(output:string,inputs:Input[],params:Row={})=>{
      add(id,type,inputs,params);bind(id,100,ref(id,output));
    };
    const integer=(tag:number)=>{
      const v=value(p,tag);
      check(typeof v==='number'&&Number.isInteger(v)&&v>=0,'Expected integer selector in '+type);
      return v;
    };
    if(math.has(type)){
      const args=['left','right','third'].slice(0,math.get(type));
      emit('result',args.map((name,i)=>[name,input(p,i+1,
        i&&['mathClamp','mathSmoothStep','mathFromRange','mathToRange'].includes(type)?i-1:undefined)]));
    }else if(/^variadicMath(?:Add|Sub|Mul|Div|Min|Max)$/.test(type)){
      const n=p.variadicInfo?.input;
      check(Number.isInteger(n)&&n>=2&&n<=32,'Unsupported variadic arity.');
      emit('output',Array.from({length:n},(_,i)=>['value'+(i+1),input(p,i+1)]),{inputsCount:n});
    }else if(type==='value'){
      bind(id,100,input(p,1,[8,'color'].includes(variant)?[0,0,0,1]:0));
    }else if(type==='shaderUniform'||type==='shaderAttribute'){
      emit('out0',[],{variableId:integer(1)});
    }else if(['shaders.vectorSwizzler','shaders.blend','shaders.textureSampler','shaders.fallback','shaders.fragmentStage'].includes(type)){
      const args:Input[]=[['in0',input(p,1)]];
      if(type!=='shaders.fragmentStage')args.push(['in1',input(p,2)]);
      emit('out0',args,type==='shaders.blend'?{mode:integer(3)}:{});
    }else if(type==='group.pack'||type==='group.matrixPack'){
      const matrix=type==='group.matrixPack',dim=[13,'shader_vec2'].includes(variant)?2:3;
      check((dim===2&&!matrix)||[14,'shader_vec3'].includes(variant),'Unsupported shader vector size.');
      const fields=matrix?['col0','col1','col2']:['x','y','z'].slice(0,dim);
      add(id+'_0',matrix?'matrixPack3':dim===2?'2DPointPack':'pointPack',fields.map((name,i)=>[name,input(p,i+1),dim===2?i:i+1]));
      bind(id,100,ref(id+'_0',matrix?'out':'point'));
    }else if(type==='group.shaderVectorUnpack'){
      check([14,'shader_vec3'].includes(variant),'Unsupported unpack format.');
      for(const [i,axis]of ['x','y','z'].entries())bind(id,100+i,swizzle(id+'_'+i,input(p,1),axis));
    }else if(type==='faceTracker'){
      add(id,type);bind(id,101,ref(id,'data'));
    }else if(type==='facePicker'){
      emit('face',[['data',input(p,2),2],['faceIndex',input(p,1,0),1]]);
    }else if(type==='eye'){
      add(id,type,[['face',input(p,1)]]);
      for(const [i,side]of ['left','right'].entries()){
        for(const [offset,suffix]of [[1,'InsideCorner'],[2,'OutsideCorner'],[4,'UpperEyelidCenter'],[5,'Openness']] as const)
          bind(id,100+6*i+offset,ref(id,side+suffix));
      }
    }else if(type==='group.transition'){
      check([5,'vec3'].includes(variant),'Unsupported eyelid transition.');
      const curve=value(p,104)??0;
      check(typeof curve==='number'&&Number.isInteger(curve)&&curve>=0&&curve<transitionLabels.length,'Unknown transition curve.');
      add(id+'_0','sampler',[['start',input(p,102)],['end',input(p,103)]],{curve});
      add(id+'_1','animation',[['progress',input(p,101)],['sampler',ref(id+'_0','sampler')]]);
      bind(id,1001,ref(id+'_1','value'));
    }else throw Error('Unsupported host template '+templateId);
  }
  for(const p of patches.values()){
    const {identifier:id,modelName:model}=p;
    if(model==='template_patch_model')template(p);
    else if(model==='producer_patch_model')producer(p);
    else if(model==='consumer_patch_model'){
      check([11,'diffuse_texture_slot'].includes(p.objectProperty)&&typeof p.object==='string'&&
        project.nodes.filter(n=>n.identifier===p.object&&n.model==='defaultMaterial').length===1,'Missing shader material.');
      add(id,'shaders.diffuseTextureSlot',[['in0',input(p,1)]],{materialId:p.object,textureSlotName:'diffuseTexture'});
    }else if(model==='block_input_patch_model')check(hosts.some(h=>h.identifier===p.object),'Missing block instance.');
    else check(model==='patch_group_model'||forwarded.has(id),'Unknown patch '+model);
  }

  // Value nodes and group boundaries do not survive in native playback.
  // A constant is a distinct consumer-specific stub, even on a shared wire.
  function resolve(pin:Pin):Signal{
    let current=pin;
    const seen=new Set<string>();
    while('patch'in current){
      const tag=socket(current.patch,current.tag),wire=incoming.get(tag);
      check(!seen.has(tag)&&seen.size<256,'Cyclic forwarding chain.');
      seen.add(tag);
      if(!wire){
        check(current.fallback,'Missing input '+tag);
        return current.fallback;
      }
      used.add(tag);
      const source=bindings.get(wire);
      check(source,'Unbound source '+wire);
      current=source;
    }
    return current;
  }
  const complete=new Set<string>(),active=new Set<string>(),result:Row[]=[];
  function emit(id:string,type:string,parameters:Row,inputs:Row[]){
    check(!complete.has(id)&&result.length<16384,'Invalid component count.');
    result.push({identifier:id,inputs,modelName:'component',name:id,parameters:JSON.stringify(parameters),type});
    complete.add(id);
  }
  function visit(id:string){
    if(complete.has(id))return;
    const node=pending.get(id);
    check(node&&!active.has(id)&&active.size<256,'Missing or cyclic component '+id);
    active.add(id);
    const inputs=node.inputs.map(([name,pin,index],i)=>{
      const identifier=socket(id,index??i+1),source=resolve(pin);
      let signal;
      if('literal'in source){
        const value=source.literal;
        signal=ref('stub:'+identifier,'signal');
        emit(signal.componentIdentifier,'builtin.constant'+literalType(value)+'Signal',{value},[]);
      }else{
        signal=source;
        visit(signal.componentIdentifier);
      }
      return {connection:{...signal,modelName:'connection'},identifier,modelName:'inputPort',name};
    });
    emit(id,node.type,node.params,inputs);
    active.delete(id);
  }
  for(const id of pending.keys())visit(id);
  for(const key of incoming.keys())check(used.has(key),'Unused connection to '+key);
  return result;
}
