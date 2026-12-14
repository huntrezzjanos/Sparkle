import {applyEdits,modify,parseTree,type Edit,type Node,type ParseError} from 'jsonc-parser';
import {validBlockValue,type InputEdit} from './legacy-block-inputs';
import type {ModernInputEdit} from './modern-block-inputs';
export type DeviceBlockEdit=InputEdit|ModernInputEdit;

type Row=Record<string,any>;
export interface DeviceTransformEdit {identifier:string;before:Row;after:Row}

// Original fbfx v30 recordings use either an inline transform or an anonymous
// child. Older 3D instances compile to sceneObject, with mesh children still
// in their local frame. The Rust writer handles master3_d_object_model.
const models=new Map([
  ['3_d_object_instance_model','sceneObject'],['2_d_text_model','planarText'],
  ['audiosource','audioSource'],['plane_tracker_model','planeTracker'],['handtracker','handtracker']
]);
const axes=[
  ['x','x','PositionX'],['y','y','PositionY'],['z','z','PositionZ'],
  ['rx','rotationX','RotationX'],['ry','rotationY','RotationY'],['rz','rotationZ','RotationZ'],
  ['sx','scaleX','ScaleX'],['sy','scaleY','ScaleY'],['sz','scaleZ','ScaleZ']
] as const;
const read=new TextDecoder('utf-8',{fatal:true}),write=new TextEncoder();
function check(condition:unknown,message:string):asserts condition{
  if(!condition)throw new Error(message);
}
const object=(v:unknown)=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function field(n:Node,key:string){
  const props=n.children?.filter(p=>p.children?.[0].value===key);
  check(!props||props.length<=1,'Duplicate '+key+' in device scene.');
  return props?.[0]?.children?.[1];
}
const value=(n:Node,key:string)=>field(n,key)?.value;
const children=(n:Node)=>field(n,'children')?.children??[];
function single(nodes:Node[],description:string){
  check(nodes.length===1,'Expected one '+description+' in the device scene.');
  return nodes[0];
}

/** Only update the private constant feeding the exact Outside input. The
 * instance, patch, input socket, type and old value must all agree. No
 * reserialization of unrelated native values or 64-bit identifiers. */
export function writeDeviceBlockInputs(bytes:Uint8Array,edits:DeviceBlockEdit[]):Uint8Array{
  if(!edits.length)return bytes;
  const text=read.decode(bytes),errors:ParseError[]=[];
  const doc=parseTree(text,errors,{disallowComments:true,allowTrailingComma:false});
  check(doc&&!errors.length&&value(doc,'modelName')==='document'&&value(doc,'format')==='fbfx'&&value(doc,'version')===30,
    'Expected an fbfx v30 playback graph.');
  const group=(kind:string)=>single(children(doc).filter(n=>value(n,'modelName')===kind),kind);
  const components=children(group('components'));
  const instances:Node[]=[],queue=[group('scene')];
  for(let i=0;i<queue.length;i++){
    if(value(queue[i],'modelName')==='blockSceneRoot')instances.push(queue[i]);
    queue.push(...children(queue[i]));
  }
  const inputs=(n:Node)=>field(n,'inputs')?.children??[];
  const consumers=new Map<string,number>();
  for(const component of components)for(const input of inputs(component)){
    const link=field(input,'connection'),id=link&&value(link,'componentIdentifier');
    if(id)consumers.set(id,(consumers.get(id)??0)+1);
  }
  const changes:Edit[]=[],touched=new Set<string>();
  for(const {binding,next} of edits){
    const {host,current}=binding;
    const {prototypeId,patchId,pinId,name}='patchId' in binding?binding:{
      prototypeId:JSON.parse(host.properties_json).prototypeIdentifier,
      patchId:binding.patch.identifier,pinId:binding.pin.identifier,name:binding.port.name,
    };
    check(prototypeId&&patchId&&pinId&&name&&host.identifier,'Missing block input identifiers.');
    const type=['Scalar','Vec2','Vec3','Vec4','Boolean'][current.type];
    check(!binding.locked&&validBlockValue(current.type,next)&&validBlockValue(current.type,current.value),'Invalid block input edit.');
    const instance=single(instances.filter(n=>value(n,'identifier')===host.identifier),'block instance');
    check(value(instance,'prototypeIdentifier')===prototypeId,'The block definition changed.');
    const component=single(components.filter(n=>value(n,'identifier')===patchId),'block input patch');
    check(value(component,'type')==='builtin.blockInputOutside','Expected a block input.');
    const params=JSON.parse(value(component,'parameters'));
    check(params.name===name&&params.type===type&&params.targetBlockInstanceIdentifier===host.identifier,'The block input does not match the saved project.');
    const input=single(inputs(component).filter(n=>value(n,'name')==='input'),'socket');
    const link=field(input,'connection'),id='stub:'+pinId;
    check(value(input,'identifier')===pinId&&link&&value(link,'componentIdentifier')===id&&value(link,'portName')==='signal'&&
      consumers.get(id)===1&&!touched.has(id),'Cannot overwrite a patched or shared input.');
    touched.add(id);
    const stub=single(components.filter(n=>value(n,'identifier')===id),'block input constant');
    check(value(stub,'type')==='builtin.constant'+(type==='Boolean'?'Bool':type)+'Signal'&&!inputs(stub).length,'Expected a typed block constant.');
    const raw=field(stub,'parameters');
    check(raw?.type==='string','Missing block constant.');
    const args=JSON.parse(raw.value);
    const format=(v:unknown)=>type==='Boolean'&&typeof args.value==='string'?String(v):v;
    check(Object.keys(args).length===1&&JSON.stringify(args.value)===JSON.stringify(format(current.value)),'The original block value differs from the editable source.');
    changes.push({offset:raw.offset,length:raw.length,content:JSON.stringify(JSON.stringify({value:format(next)}))});
  }
  return write.encode((bytes[0]===0xef&&bytes[1]===0xbb&&bytes[2]===0xbf?'\ufeff':'')+applyEdits(text,changes));
}
function unchanged(a:Row,b:Row,allowed:Set<string>){
  for(const key of new Set([...Object.keys(a),...Object.keys(b)])){
    if(!allowed.has(key))check(JSON.stringify(a[key])===JSON.stringify(b[key]),'Unsupported edit to '+key+'.');
  }
}
function number(v:unknown,base:number){
  if(v===undefined)return base;
  check(typeof v==='number'&&Number.isFinite(Math.fround(v)),'Expected a finite native transform component.');
  return v;
}

// Type names represent component writes, not the producer that reads a scene
// object. v68/v73 address by hierarchy names, later exports use identifiers.
function staticFields(document:Node,identifier:string,path:string[],changed:Set<string>){
  for(const group of children(document)){
    if(value(group,'modelName')!=='components')continue;
    for(const component of children(group)){
      const type=value(component,'type');
      if(typeof type!=='string'||!type.startsWith('builtin.sceneObject')||!changed.has(type.slice(19)))continue;
      const params=JSON.parse(value(component,'parameters'));
      check(typeof params?.identifier==='string'||Array.isArray(params?.names),'Unknown device component address.');
      if(params.identifier===identifier||Array.isArray(params.names)&&params.names.length>0&&
          params.names.length<=path.length&&params.names.every((k:string,i:number)=>k===path[path.length-params.names.length+i])){
        throw Error('A patch controls '+type.slice(19)+' on '+identifier+'.');
      }
    }
  }
}
function visibility(node:Node,showHidden:boolean,edits:Edit[]){
  const present=field(node,'hidden');
  if(!present){
    edits.push({offset:node.offset+1,length:0,content:'"hidden":true,'});
  }else if(showHidden){
    edits.push({offset:present.offset,length:present.length,content:'true'});
  }else{
    // Match the native writer's omission of false, retaining unrelated tokens.
    const p=present.parent!,props=node.children!,i=props.indexOf(p);
    const start=i?props[i-1].offset+props[i-1].length:p.offset;
    const end=i?p.offset+p.length:props[1].offset;
    edits.push({offset:start,length:end-start,content:''});
  }
}

/** Only use after a verified source match and a missing model in the native
 * reference writer. Call independently on every profile, then commit together.
 * Keep full-width IDs, timestamps and unrelated component payloads verbatim. */
export function writeDeviceTransforms(bytes:Uint8Array,edits:DeviceTransformEdit[]):Uint8Array{
  if(!edits.length)return bytes;
  const text=read.decode(bytes),errors:ParseError[]=[];
  const root=parseTree(text,errors,{disallowComments:true,allowTrailingComma:false});
  check(root&&!errors.length&&value(root,'modelName')==='document'&&value(root,'format')==='fbfx'&&value(root,'version')===30,
    'Expected an fbfx v30 device document.');
  const scenes=children(root).filter(n=>value(n,'modelName')==='scene');
  check(scenes.length===1,'Expected a single device scene.');
  const pending=new Map(edits.map(edit=>[edit.identifier,edit])),found=new Set<string>();
  check(pending.size===edits.length,'Duplicate transform edit.');
  const changes:Edit[]=[];
  function walk(node:Node,parents:string[],moved:boolean,depth:number){
    check(depth<=128,'The device hierarchy is too deep.');
    const id=value(node,'identifier'),name=value(node,'name'),model=value(node,'modelName');
    const path=typeof name==='string'?[...parents,name]:parents;
    const edit=pending.get(id),kids=children(node);
    if(edit){
      const {before,after}=edit;
      check(typeof id==='string'&&id.length&&id===before.identifier&&id===after.identifier&&!found.has(id),
        'Ambiguous device transform target.');
      found.add(id);
      check(models.has(before.modelName)&&models.get(before.modelName)===model&&before.name===name,
        'Unexpected device transform target.');
      unchanged(before,after,new Set(['transform','hidden']));
      const direct=field(node,'transform'),legacy=kids.filter(n=>value(n,'modelName')==='transform');
      check((direct?1:0)+legacy.length===1&&!!direct===(model==='handtracker'),'Unsupported device transform layout.');
      const t=direct??legacy[0];
      check(value(t,'modelName')==='transform'&&!field(t,'identifier'),'Invalid local transform.');
      const a=before.transform,b=after.transform;
      check(object(a)&&object(b),'Missing local transform.');
      unchanged(a,b,new Set(axes.map(([key])=>key)));
      const changed=new Set<string>();
      let raw=text.slice(t.offset,t.offset+t.length);
      for(const [key,runtime,signal] of axes){
        const base=key.startsWith('s')?1:0;
        const old=number(a[key],base),next=number(b[key],base);
        const axis=direct||key.length>1?runtime:runtime.toUpperCase();
        if(key.length===1)check(!field(t,direct?axis.toUpperCase():runtime),'Ambiguous translation.');
        const stored=field(t,axis);
        check(!stored||stored.type==='number','Invalid device axis.');
        const actual=number(stored?.value,base);
        check(Math.fround(old)===Math.fround(actual)||!stored&&Math.abs(old-base)<=1e-10,
          'Device '+axis+' differs from its source.');
        if(old===next)continue;
        const v=Math.fround(next);
        if(v===Math.fround(actual))continue;
        const out=Math.abs(v-base)>1e-10?v:undefined;
        if(out===undefined&&!stored)continue;
        raw=applyEdits(raw,modify(raw,[axis],out,{}));
        changed.add(signal);
      }
      if(changed.size){
        moved=true;
        changes.push({offset:t.offset,length:t.length,content:raw});
      }
      const old=before.hidden===undefined?false:before.hidden;
      const next=after.hidden===undefined?false:after.hidden;
      const stored=field(node,'hidden');
      check(typeof old==='boolean'&&typeof next==='boolean'&&(stored?stored.value:false)===old,
        'Device visibility differs from its source.');
      if(next!==old){
        changed.add('Hidden');
        visibility(node,next,changes);
      }
      staticFields(root!,id,path,changed);
    }
    check(!moved||!field(node,'globalTransform')&&model!=='globalTransform','Baked global transform on edited branch.');
    for(const child of kids)if(child.type==='object')walk(child,path,moved,depth+1);
  }
  walk(scenes[0],[],false,0);
  check(found.size===edits.length,'Edited object is missing in the device scene.');
  if(!changes.length)return bytes;
  const bom=bytes[0]===0xef&&bytes[1]===0xbb&&bytes[2]===0xbf;
  return write.encode((bom?'\ufeff':'')+applyEdits(text,changes));
}
