import type {Project} from './core';
import type {CameraSide} from './source-camera-visibility';
import {patchProgramOwner} from './patch-program-owner';
import {instructionLabel} from './compiled-instructions';

type Row=Record<string,any>;
type Clock={seconds:number;side:CameraSide;pulse:Record<CameraSide,number>};
type Read<T>=(clock:Clock)=>T;
function requireShape(condition:unknown):asserts condition{
  if(!condition)throw Error('Unsupported camera instruction wiring.');
}

/** Resolve the Instruction consumer on the main device. Saved input values
 * are used only for unconnected pins. Pulse(Front/Back Camera) resets the
 * corresponding Runtime Offset, including when an artist changes its limit. */
export function sourceCameraInstruction(project:Project){
  if(project.preview.compiled_document||!project.nodes.some(n=>n.model==='consumer_patch_model'))return;
  const document=project.package?.root_document??project.nodes.find(n=>n.model==='document'&&!n.pointer)?.document;
  const owner=project.nodes.find(n=>n.document===document&&n.model==='document'&&!n.pointer);
  if(!owner)return;
  try{
    const scope=patchProgramOwner(project,owner);
    if(!scope)return;
    const {graphs,patches,connections}=scope.program;
    requireShape(Array.isArray(graphs)&&graphs.length===1&&Array.isArray(graphs[0].subpatches));
    requireShape(Array.isArray(patches)&&Array.isArray(connections));
    const members=new Set<string>(graphs[0].subpatches);
    const nodes=new Map<string,Row>();
    for(const patch of patches)if(members.has(patch.identifier)){
      requireShape(!nodes.has(patch.identifier));
      nodes.set(patch.identifier,patch);
    }
    const mainModel=(id:unknown,model:string)=>project.nodes.filter(n=>scope.objectDocuments.has(n.document)&&
      n.model===model&&n.identifier===id).length===1;
    const sinks=[...nodes.values()].filter(p=>p.modelName==='consumer_patch_model'&&p.objectProperty===15);
    requireShape(sinks.length===1&&mainModel(sinks[0].object,'device'));
    const wires=new Map<string,Row[]>();
    for(const edge of connections){
      if(!members.has(edge.toPatch))continue;
      const list=wires.get(edge.toPatch)??[];
      list.push(edge);wires.set(edge.toPatch,list);
    }
    function ports(p:Row,...allowed:string[]){
      requireShape((wires.get(p.identifier)??[]).every(e=>allowed.includes(e.toPort)));
    }
    function wire(p:Row,pin:string){
      const entries=(wires.get(p.identifier)??[]).filter(e=>e.toPort===pin);
      requireShape(entries.length<=1);
      if(!entries.length)return;
      const edge=entries[0],source=nodes.get(edge.fromPatch);
      requireShape(edge.modelName==='patch_connection_model'&&source);
      return {source,port:edge.fromPort};
    }
    function literal(p:Row,pin:string,type:string){
      requireShape(!wire(p,pin)&&Array.isArray(p.values));
      const rows=p.values.filter((v:Row)=>v.port===pin);
      requireShape(rows.length===1&&rows[0].value?.t===type);
      return rows[0].value.v;
    }
    function op(p:Row,pin:string,type:string){
      const edge=wire(p,pin);
      requireShape(edge?.port==='100'&&edge.source.modelName==='template_patch_model'&&edge.source.templateId==='builtin.'+type);
      return edge.source;
    }
    function camera(p:Row,pin:string):CameraSide{
      const edge=wire(p,pin);
      requireShape(edge&&edge.source.modelName==='producer_patch_model'&&mainModel(edge.source.object,'camera'));
      requireShape(edge.port==='1000'||edge.port==='1001');
      return edge.port==='1000'?'front':'back';
    }
    function timer(p:Row,pin:string):Read<boolean>{
      const less=op(p,pin,'binaryScalarLtOperator');ports(less,'1','2');
      const offset=op(less,'1','offset');ports(offset,'1','2');
      ports(op(offset,'1','runtime'));
      const pulse=op(offset,'2','pulse');ports(pulse,'1');
      const side=camera(pulse,'1');
      const limit=literal(less,'2','double');
      requireShape(typeof limit==='number'&&Number.isFinite(limit));
      return clock=>clock.seconds-clock.pulse[side]<limit;
    }
    const sink=sinks[0];ports(sink,'1','2');
    let enabled:Read<boolean>;
    if(wire(sink,'1')){
      const either=op(sink,'1','binaryBoolOrOperator');ports(either,'1','2');
      const a=timer(either,'1'),b=timer(either,'2');
      enabled=clock=>a(clock)||b(clock);
    }else{
      const flag=literal(sink,'1','bool');requireShape(typeof flag==='boolean');
      enabled=()=>flag;
    }
    function token(p:Row,pin:string):string{
      const name=literal(p,pin,'string');
      requireShape(typeof name==='string'&&(name===''||instructionLabel(name)!==undefined));
      return name;
    }
    let select:Read<string>;
    if(wire(sink,'2')){
      const choose=op(sink,'2','IfThenElseOperator');ports(choose,'1','2','3');
      const side=camera(choose,'1'),yes=token(choose,'2'),no=token(choose,'3');
      select=clock=>clock.side===side?yes:no;
    }else{
      const fixed=token(sink,'2');select=()=>fixed;
    }
    let previous:CameraSide|undefined,seconds=0;
    const pulse:Record<CameraSide,number>={front:0,back:0};
    return {
      reset(){previous=undefined;seconds=0;pulse.front=0;pulse.back=0;},
      sample(time:number,side:CameraSide){
        requireShape(Number.isFinite(time)&&(side==='front'||side==='back'));
        time=Math.max(0,time);
        if(time<seconds){
          // A seek cannot retain a reset event from a future frame.
          for(const key of ['front','back'] as const)if(pulse[key]>time)pulse[key]=0;
        }
        if(previous!==undefined&&side!==previous)pulse[side]=time;
        previous=side;seconds=time;
        const clock={seconds,side,pulse},name=select(clock);
        return {token:name,label:instructionLabel(name)??'',visible:name!==''&&enabled(clock)};
      }
    };
  }catch{return;}
}
