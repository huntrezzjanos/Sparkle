import type {CompatibilityCore,Project,SceneNode} from './core';
import type {PatchTerm,PatchProgram} from './patch-material';
import type {PatchWire,PatchValue} from './patch-graph-view';
import {patchProgramOwner} from './patch-program-owner';
import {packagedBlockVector,staticBlockOutput} from './legacy-block-scale';
import {sourceSectionOwner} from './material-textures';
import {transitionLabels} from './patch-signals';

interface Patch {
  identifier:string;modelName:string;object?:string;objectProperty?:number|string;templateId?:string;
  variantInfo?:number|string;variadicInfo?:{input:number};values?:PatchValue[];
  subpatches?:string[];inputPorts?:string[];outputPorts?:string[];
}
interface InterfacePort {identifier:string;modelName:string;portTag:string;forwardingPatch:string;defaultValue?:{t:string;v:unknown}}
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&Number.isFinite(Math.fround(v));
function one<T>(rows:T[],what:string){
  if(rows.length!==1)throw Error('Missing or ambiguous '+what+'.');
  return rows[0];
}
const numericDefaults:Record<string,number[]> = {
  'builtin.variadicMathAdd':[0,0], 'builtin.variadicMathSub':[0,0], 'builtin.variadicMathMul':[1,1],
  'builtin.binaryScalarModOperator':[0,1], 'builtin.mathFromRange':[0,0,1],
};

interface Binding {owner:SceneNode;scope:NonNullable<ReturnType<typeof patchProgramOwner>>;patches:Patch[];sink:Patch}
const bindingsByProject=new WeakMap<Project,Map<string,Binding[]>>();
function materialBindings(project:Project){
  const cached=bindingsByProject.get(project);if(cached)return cached;
  const byId=new Map<string,Binding[]>();
  for(const owner of project.nodes.filter(n=>n.model==='document'&&!n.pointer)){
    const scope=patchProgramOwner(project,owner);
    if(!scope||!Array.isArray(scope.program.patches))continue;
    const patches=scope.program.patches as Patch[];
    for(const sink of patches){
      if(sink?.modelName!=='consumer_patch_model'||![11,'diffuse_texture_slot'].includes(sink.objectProperty??'')||typeof sink.object!=='string')continue;
      const list=byId.get(sink.object)??[];
      list.push({owner,scope,patches,sink});byId.set(sink.object,list);
    }
  }
  bindingsByProject.set(project,byId);return byId;
}
/** Compile the connected diffuse expression. Tags remain strings through group
 * interfaces and packed block instances, including unsigned 64-bit tags. */
export function modernDiffuseProgram(project:Project,core:CompatibilityCore,material:SceneNode):PatchProgram|undefined {
  const matches=material.identifier&&materialBindings(project).get(material.identifier);
  if(!matches)return;
  const document=sourceSectionOwner(project,material,'materials')?.document;
  const bindings=matches.filter(b=>b.owner.document===document);
  if(!bindings.length)return;
  const {owner,scope,patches,sink}=one(bindings,'diffuse material connection');
  return connectedProgram(project,core,owner,scope,patches,{sink});
}
/** A vector feeding a scene property can use the same ports, nested
 * groups, block parameters and animation signals as a material. */
export function connectedVectorProgram(project:Project,core:CompatibilityCore,owner:SceneNode,patch:string,tag:string,body?:ReadonlyMap<string,number>){
  const scope=patchProgramOwner(project,owner);
  if(!scope||!Array.isArray(scope.program.patches))throw Error('Missing vector graph.');
  return connectedProgram(project,core,owner,scope,scope.program.patches as Patch[],{patch,tag,body});
}
/** A host expression feeding a block input may itself read another block.
 * Keep time-dependent outputs connected to the simulator clock on seek. */
export function connectedBlockScalar(project:Project,core:CompatibilityCore,owner:SceneNode,patch:string,tag:string){
  const scope=patchProgramOwner(project,owner);
  if(!scope||!Array.isArray(scope.program.patches))throw Error('Missing block input graph.');
  return connectedProgram(project,core,owner,scope,scope.program.patches as Patch[],{patch,tag,scalar:true});
}
function connectedProgram(project:Project,core:CompatibilityCore,owner:SceneNode,scope:Binding['scope'],
  patches:Patch[],target:{sink:Patch}|{patch:string;tag:string;body?:ReadonlyMap<string,number>;scalar?:boolean}):PatchProgram{
  if(!Array.isArray(scope.program.connections))throw Error('Missing patch connections.');
  const wires=scope.program.connections as PatchWire[];
  const ports=(scope.program.ports??[]) as InterfacePort[];
  if(!Array.isArray(ports))throw Error('Invalid patch group ports.');
  const members=new Map(patches.map(p=>[p.identifier,p]));
  if(members.size!==patches.length)throw Error('Duplicate saved patch identifier.');
  const groups=patches.filter(p=>p.modelName==='patch_group_model');
  const inputs=new Map<string,Map<string,PatchWire[]>>();
  for(const wire of wires){
    let sockets=inputs.get(wire.toPatch);
    if(!sockets)inputs.set(wire.toPatch,sockets=new Map());
    const list=sockets.get(wire.toPort);
    if(list)list.push(wire);else sockets.set(wire.toPort,[wire]);
  }
  const terms:PatchTerm[]=[],memo=new Map<string,number>(),active=new Set<string>();
  const blockInputs=new Map<string,(seconds:number)=>number>();
  function emit(op:string,width:number,args:number[]=[],values?:number[],key?:string){
    if(terms.length>=1536)throw Error('Diffuse patch expression exceeds the shader budget.');
    terms.push({op,width,args,values,key});return terms.length-1;
  }
  const scalar=(n:number)=>emit('constant',1,[],[n]);
  function saved(v:{t:string;v:unknown}){
    if(v.t==='bool'&&typeof v.v==='boolean')return scalar(Number(v.v));
    if(['double','int'].includes(v.t)&&finite(v.v))return scalar(v.v);
    if(Array.isArray(v.v)&&[2,3,4].includes(v.v.length)&&v.t==='vec'+v.v.length&&v.v.every(finite))return emit('constant',v.v.length,[],v.v);
    throw Error('Unsupported value at a connected diffuse patch.');
  }
  function input(p:Patch,tag:string,fallback?:{t:string;v:unknown}){
    const links=inputs.get(p.identifier)?.get(tag);
    if(links){const edge=one(links,'patch wire');return output(edge.fromPatch,edge.fromPort);}
    const values=(p.values??[]).filter(v=>v.port===tag);
    if(values.length)return saved(one(values,'patch value').value);
    if(fallback)return saved(fallback);
    throw Error('Missing patch input '+tag+'.');
  }
  let uv=emit('uv',2);
  function arithmetic(op:string,a:number,b:number){
    const left=terms[a].width,right=terms[b].width;
    if(left!==right&&left!==1&&right!==1)throw Error('Incompatible patch vector sizes.');
    return emit(op,Math.max(left,right),[a,b]);
  }
  function read(p:Patch,tag:string):number{
    if(p.modelName==='producer_patch_model'){
      const node=one(project.nodes.filter(n=>scope.objectDocuments.has(n.document)&&n.identifier===p.object),'patch source');
      if(node.model==='camera'&&(tag==='1000'||tag==='1001'))return emit('eventInput',1,[],undefined,tag==='1001'?'back':'front');
      if(node.model==='moving_target_tracker_model'&&tag==='1001')return emit('eventInput',1,[],undefined,'target:'+node.id);
      if(node.model==='cameraTexture'&&tag==='0'){
        const camera=JSON.parse(node.properties_json).sourceSceneObjectIdentifier;
        one(project.nodes.filter(n=>scope.objectDocuments.has(n.document)&&n.identifier===camera&&n.model==='camera'),'camera texture source');
        return emit('camera',4,[uv]);
      }
      if(node.model==='block_scene_model'){
        if('scalar' in target&&target.scalar){
          if(patches.some(q=>q.modelName==='block_input_patch_model'&&q.object===p.object))
            throw Error('Nested animated input needs its own block binding.');
          const signal=packagedBlockVector(project,core,node,tag,owner.document);
          if(signal?.animated){
            let last:number|undefined,values:number[];
            const args=[0,1,2].map(i=>{
              const key=JSON.stringify([node.id,tag,i]);
              blockInputs.set(key,seconds=>{
                if(seconds!==last){values=signal.sample(seconds);last=seconds;}
                return values[i];
              });
              return emit('blockScalar',1,[],undefined,key);
            });
            return emit('pack',3,args);
          }
        }
        const value=staticBlockOutput(project,core,node,tag,owner.document);
        return saved({t:typeof value==='boolean'?'bool':Array.isArray(value)?'vec'+value.length:'double',v:value});
      }
      throw Error('Unsupported diffuse producer socket.');
    }
    if(p.modelName==='patch_group_model'){
      const port=one(ports.filter(o=>p.outputPorts?.includes(o.identifier)&&o.modelName==='patch_output_port_model'&&o.portTag===tag),'group output');
      const forwarded=members.get(port.forwardingPatch);
      if(forwarded?.modelName!=='port_forwarding_patch_model'||!p.subpatches?.includes(forwarded.identifier))throw Error('Missing group output forwarder.');
      return input(forwarded,tag,port.defaultValue);
    }
    if(p.modelName==='port_forwarding_patch_model'){
      const port=one(ports.filter(o=>o.forwardingPatch===p.identifier&&o.modelName==='patch_input_port_model'&&o.portTag===tag),'group input');
      const group=one(groups.filter(g=>g.inputPorts?.includes(port.identifier)&&g.subpatches?.includes(p.identifier)),'group owner');
      return input(group,tag,port.defaultValue);
    }
    if(p.modelName!=='template_patch_model')throw Error('Unsupported diffuse patch '+p.modelName+'.');
    const kind=p.templateId??'';
    if('body' in target&&target.body){
      const key=p.identifier+'/'+tag;
      const width=target.body.get(key);
      if(width)return emit('recordedBody',width,[],undefined,key);
    }
    const arg=(i:number,def?:number)=>input(p,String(i),def===undefined?undefined:{t:'double',v:def});
    const number=(i:number,def?:number)=>{
      const id=arg(i,def);
      if(terms[id].width!==1)throw Error('Expected scalar at '+kind+' port '+i+'.');
      return id;
    };
    const setting=(i:number,def?:number)=>{
      const term=terms[number(i,def)];
      if(term.op!=='constant')throw Error('Expected a fixed setting at '+kind+' port '+i+'.');
      return term.values![0];
    };
    const connected=(port:string)=>inputs.get(p.identifier)?.has(port);
    if(kind==='builtin.pulse'&&(tag==='100'||tag==='101'))return emit('edgePulse',1,[number(1,0)],[Number(tag==='100')]);
    if(tag==='1001'){
      // The packed groups in the original templates expose the same tags
      // as their expanded input ports in the bundled .arp files.
      if(kind==='builtin.group.loopAnimation'){
        const mirrored=setting(103,0);
        if(![0,1].includes(mirrored)||setting(104,0)!==0)throw Error('Unsupported loop settings.');
        return emit('timeDriver',1,[number(102,1),number(101,1)],[1,mirrored]);
      }
      if(kind==='builtin.group.animation'){
        return emit('triggeredDriver',1,[number(101,0),number(102,1),number(103,0),number(104,0)]);
      }
      if(kind==='builtin.group.transition'){
        const curve=setting(104,0);
        if(!Number.isInteger(curve)||curve<0||curve>=transitionLabels.length)throw Error('Unsupported transition curve.');
        const t=emit('transitionProgress',1,[number(101,0)],[curve]);
        const start=arg(102,0),end=arg(103,1);
        if(terms[start].width!==terms[end].width)throw Error('Transition endpoints must have matching widths.');
        return emit('mix',terms[start].width,[start,end,t]);
      }
    }
    if(kind==='builtin.group.shaderVectorUnpack'){
      const source=arg(1),width=terms[source].width,channel=['100','101','102','103'].indexOf(tag);
      if(!((p.variantInfo===width+11||p.variantInfo==='vec'+width)&&width>=2&&width<=4)||channel<0||channel>=width)throw Error('Invalid Unpack socket.');
      return emit('swizzle',1,[source],undefined,'xyzw'[channel]);
    }
    if(tag!=='100')throw Error('Unsupported patch output '+tag+'.');
    if(kind==='builtin.value')return arg(1,0);
    if(kind==='builtin.runtime')return emit('runtimeSeconds',1);
    if(kind==='builtin.toggle')return emit('toggle',1,[number(1,0),number(2,0),number(3,0)]);
    if(kind==='builtin.binaryScalarGtOperator')return emit('less',1,[number(2,0),number(1,0)]);
    if(kind==='builtin.binaryScalarLtOperator')return emit('less',1,[number(1,0),number(2,0)]);
    if(kind==='builtin.delay'&&p.variantInfo===0){
      const id=number(1),input=terms[id],wait=number(2,1);
      if(input.op==='edgePulse')return emit('pulseDelay',1,[id,wait]);
      // Shifting a fixed-duration driver's three control pulses preserves
      // its complete ramp, including on a seek across the delay boundary.
      if(input.op==='triggeredDriver'&&terms[input.args![1]].op==='constant'&&terms[wait].op==='constant'){
        const delayed=input.args!.map((v,i)=>i===1?v:emit('pulseDelay',1,[v,wait]));
        return emit('triggeredDriver',1,delayed);
      }
      throw Error('Unsupported delay input.');
    }
    if(kind==='builtin.delay'&&p.variantInfo===2)return emit('booleanDelay',1,[number(1,0),number(2,1)]);
    if(kind==='builtin.binaryBoolOrOperator'||kind==='builtin.binaryBoolAndOperator'){
      return arithmetic(kind==='builtin.binaryBoolOrOperator'?'max':'min',number(1,0),number(2,0));
    }
    const gestures:Record<string,string>={'builtin.panGesture':'pan','builtin.group.rotateGesture':'rotate',
      'builtin.rotateGesture':'rotate','builtin.pinchGesture':'pinch','builtin.tapGesture':'tap','builtin.longPressGesture':'longPress'};
    if(Object.hasOwn(gestures,kind)){
      const key=gestures[kind];
      const port=key==='tap'||key==='longPress'?1:2;
      if(port===2&&setting(1,0)!==0)throw Error('Unresolved gesture reset.');
      return arithmetic('mul',emit('eventInput',1,[],undefined,key),number(port,1));
    }
    if(kind==='builtin.shaders.fallback'){
      const empty=p.values?.some(v=>v.port==='1'&&v.value.t==='object_ref'&&v.value.v==='');
      return connected('1')||(!empty&&p.values?.some(v=>v.port==='1'))?arg(1):arg(2);
    }
    if(kind==='builtin.shaderAttribute'&&setting(1,0)===3)return uv;
    // Vertex Transform x Fragment Stage(Position) is the projected vertex.
    // Preserve clip W for the saved perspective divide and UV swizzles.
    if(kind==='builtin.variadicMathMul'&&p.variadicInfo?.input===2){
      function linked(node:Patch,i:string){
        const wires=inputs.get(node.identifier)?.get(i);
        return wires?.length===1&&wires[0].fromPort==='100'?members.get(wires[0].fromPatch):undefined;
      }
      const uniform=linked(p,'1'),stage=linked(p,'2');
      if(uniform?.templateId==='builtin.shaderUniform'&&stage?.templateId==='builtin.shaders.fragmentStage'){
        const attr=linked(stage,'1');
        const first=(n:Patch)=>!inputs.has(n.identifier)&&(!n.values?.length||
          (n.values.length===1&&n.values[0].port==='1'&&n.values[0].value.v===0));
        if(attr?.templateId==='builtin.shaderAttribute'&&first(attr)&&first(uniform))
          return emit('clipPosition',4);
      }
    }
    if(kind==='builtin.shaders.vectorSwizzler'){
      const source=arg(1),mask=p.values?.find(v=>v.port==='2')?.value.v;
      if(connected('2')||typeof mask!=='string'||!/^([xyzw01]{1,4}|[rgba01]{1,4})$/.test(mask))
        throw Error('Invalid shader swizzle.');
      return emit('swizzle',mask.length,[source],undefined,mask);
    }
    if(kind==='builtin.shaders.textureSampler'){
      const texture=arg(1),at=arg(2);
      if(terms[texture].op!=='camera'||terms[at].width!==2||connected('3')||connected('4'))
        throw Error('Unsupported texture sampler inputs.');
      return emit('camera',4,[at],undefined,'topLeft');
    }
    if(kind==='builtin.shaders.fragmentStage'){
      const source=arg(1);
      if(terms[source].op!=='uv')throw Error('Unsupported interpolated attribute.');
      return source;
    }
    const typed=(i:number,width:number,fallback?:number[])=>{
      const term=input(p,String(i),fallback&&{t:width===1?'double':'vec'+width,v:width===1?fallback[0]:fallback});
      if(terms[term].width!==width)throw Error('Wrong input width for '+kind);
      return term;
    };
    // Circle and Rectangle defaults, Exact / Sharp ordering and radians
    // come from the corresponding port metadata in the archived subgraphs.
    if(kind==='builtin.shaders.sdfCircle'||kind==='builtin.shaders.sdfStar'){
      const center=typed(1,2,[0.5,0.5]),radius=typed(2,1,kind.endsWith('Circle')?[.5]:undefined);
      return kind.endsWith('Circle')?emit('sdfCircle',1,[uv,center,radius]):
        emit('sdfStar',1,[uv,center,radius,typed(3,1),typed(4,1)]);
    }
    if(kind==='builtin.shaders.sdfRectangle'){
      const variant=setting(3,0);
      if(variant!==0&&variant!==1)throw Error('Unknown SDF rectangle variant.');
      return emit(variant===1?'sdfRectangleSharp':'sdfRectangle',1,[uv,typed(1,2,[.5,.5]),typed(2,2,[.5,.5])]);
    }
    if(kind==='builtin.shaders.sdfTranslation'){
      const outer=uv;
      uv=arithmetic('sub',outer,typed(2,2,[0,0]));
      try{return typed(1,1);}finally{uv=outer;}
    }
    if(kind==='builtin.shaders.sdfComplement')return arithmetic('sub',scalar(0),number(1));
    if(kind==='builtin.shaders.sdfAnnular')return arithmetic('sub',emit('abs',1,[number(1)]),number(2,0));
    if(kind==='builtin.shaders.sdfDifference')return arithmetic('max',number(1),arithmetic('sub',scalar(0),number(2)));
    if(kind==='builtin.shaders.sdfUnion')return arithmetic('min',number(1),number(2));
    if(kind==='builtin.shaders.sdfIntersection')return arithmetic('max',number(1),number(2));
    if(kind==='builtin.shaders.sdfScale'||kind==='builtin.shaders.sdfRotation'){
      const scale=kind.endsWith('Scale'),origin=typed(2,2,[0.5,0.5]),param=scale?typed(3,2,[1,1]):typed(3,1,[0]);
      const outer=uv;
      uv=emit(scale?'sdfSampleScale':'sdfSampleRotate',2,[outer,origin,param]);
      try{const distance=typed(1,1);return scale?emit('sdfScaleDistance',1,[distance,param]):distance;}
      finally{uv=outer;}
    }
    if(kind==='builtin.mathToRange'){
      const t=arg(1),lo=arg(2,0),hi=arg(3,1);
      return arithmetic('add',lo,arithmetic('mul',t,arithmetic('sub',hi,lo)));
    }
    if(kind==='builtin.mathStep')return emit('step',1,[number(1,0),number(2,0)]);
    if(kind==='builtin.mathDistance'){
      const a=arg(1),b=arg(2);
      const diff=arithmetic('sub',a,b);
      return emit(terms[diff].width===1?'abs':'length',1,[diff]);
    }
    if(kind==='builtin.mathSmoothStep')return emit('smoothStep',1,[typed(1,1),typed(2,1,[0]),typed(3,1,[1])]);
    if(kind==='builtin.mathMix'){
      const a=arg(1),b=arg(2),t=typed(3,1);
      if(terms[a].width!==terms[b].width)throw Error('Incompatible Mix inputs.');
      return emit('mix',terms[a].width,[a,b,t]);
    }
    if(kind==='builtin.group.pack'){
      const widths=p.variantInfo===13||p.variantInfo==='vec2'?[terms[arg(1)].width,1]:p.variantInfo===14||p.variantInfo==='vec3'?[1,1,1]:undefined;
      if(widths&&widths[0]+widths.length-1>4)throw Error('Invalid Pack width.');
      if(!widths)throw Error('Unsupported Pack variant.');
      const args=widths.map((w,i)=>{const a=arg(i+1,w===1?0:undefined);if(terms[a].width!==w)throw Error('Invalid Pack input.');return a;});
      return emit('pack',widths.reduce((a,b)=>a+b,0),args);
    }
    if(kind==='builtin.shaders.colorSpaceConvert'){
      const rgb=arg(1),from=terms[arg(2,0)],to=terms[arg(3,0)];
      if(terms[rgb].width!==3||from.op!=='constant'||to.op!=='constant'||from.width!==1||to.width!==1)throw Error('Invalid Color Space input.');
      const modes=['rgb','hsv','hsl'],a=modes[from.values![0]],b=modes[to.values![0]];
      if(!a||!b)throw Error('Unknown color space.');
      if(a===b)return rgb;
      const base=a==='rgb'?rgb:emit(a+'ToRgb',3,[rgb]);
      return b==='rgb'?base:emit(b==='hsl'?'rgbToHsl':'rgbToHsv',3,[base]);
    }
    if(kind==='builtin.IfThenElseOperator'){
      const c=arg(1,1),yes=arg(2),no=arg(3);
      if(terms[c].width!==1||terms[yes].width!==terms[no].width)throw Error('Incompatible conditional inputs.');
      return emit('ifElse',terms[yes].width,[c,yes,no]);
    }
    if(kind==='builtin.variadicMathDiv'){
      const count=p.variadicInfo?.input;
      if(count===undefined||!Number.isInteger(count)||count<2||count>8)throw Error('Invalid Divide inputs.');
      let dividend=arg(1);for(let i=2;i<=count;i++)dividend=arithmetic('div',dividend,arg(i));
      return dividend;
    }
    if(!Object.hasOwn(numericDefaults,kind))throw Error('Unsupported diffuse operation '+kind+'.');
    const def=numericDefaults[kind],a=arg(1,def[0]),b=arg(2,def[1]);
    if(kind==='builtin.mathFromRange')return arithmetic('div',arithmetic('sub',a,b),arithmetic('sub',arg(3,def[2]),b));
    if(kind==='builtin.binaryScalarModOperator')return arithmetic('mod',a,b);
    const count=p.variadicInfo?.input;
    if(count===undefined||!Number.isInteger(count)||count<2||count>8)throw Error('Invalid variadic input count.');
    const op=kind.endsWith('Add')?'add':kind.endsWith('Sub')?'sub':'mul';
    let result=arithmetic(op,a,b);
    for(let i=3;i<=count;i++)result=arithmetic(op,result,arg(i,def[0]));
    return result;
  }
  function output(id:string,tag:string):number{
    const key=JSON.stringify([id,tag,uv]),prior=memo.get(key);
    if(prior!==undefined)return prior;
    if(active.has(key)||active.size>=192)throw Error('Cyclic or overly deep diffuse graph.');
    const p=members.get(id);if(!p)throw Error('Missing connected diffuse patch.');
    active.add(key);
    try{const result=read(p,tag);memo.set(key,result);return result;}finally{active.delete(key);}
  }
  if('patch' in target){
    const vector=output(target.patch,target.tag);
    if(target.scalar){
      if(terms[vector].width!==1)throw Error('Block input needs a scalar.');
      return {terms,output:vector,blockInputs};
    }
    if(terms[vector].width!==3)throw Error('Scene property needs a three-component vector.');
    return {terms,output:vector};
  }
  let result=input(target.sink,'1');
  // A scalar attached to the texture slot supplies coverage. Keep the
  // original material tint and opacity as the host's own multipliers.
  if(terms[result].width===1)result=emit('swizzle',4,[result],undefined,'111x');
  if(terms[result].width!==4)throw Error('Diffuse patch output needs RGBA.');
  return {terms,output:result};
}
