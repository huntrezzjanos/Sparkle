import type {Project} from './core';
import {compiledBlockTextureRoutes} from './compiled-block-texture-routes';
import {compiledSceneSignalRoutes} from './compiled-scene-signal-routes';

type JsonObject=Record<string,unknown>;
export type CompiledSignalValue=boolean|number|readonly number[];
export type CompiledExternalSignal=(request:{mount_instance_id:string;source_document:string;
  component_id:string;component_type:string;port:string})=>CompiledSignalValue|undefined;
export interface CompiledEffectSnapshot {
  scene_properties:{object_key:string;property:string;value:boolean|number}[];
  sequence_frames:{material_key:string;port_name:string;frame:number}[];
}

const externalTypes=new Set([
  'builtin.counter','builtin.toggle','builtin.tapGesture','builtin.faceTracker',
  'builtin.facePicker','builtin.leanedLeft','builtin.leanedRight','builtin.delay',
  'builtin.pulse','builtin.triggerStub','builtin.variadicPulseMerge',
  // Index base and out-of-range behavior require stock runtime confirmation.
  'builtin.variadicOptionPicker',
]);
function object(value:unknown,label:string):JsonObject {
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Error(label+' must be an object');
  return value as JsonObject;
}
function string(value:unknown,label:string):string {
  if(typeof value!=='string'||!value)throw new Error(label+' must be a nonempty string');
  return value;
}
function parameters(component:JsonObject):JsonObject {
  return object(JSON.parse(string(component.parameters,'component parameters')),'component parameters');
}
function number(value:CompiledSignalValue,label:string):number {
  if(typeof value!=='number'||!Number.isFinite(value))throw new Error(label+' must be a finite scalar');
  return value;
}
function boolean(value:CompiledSignalValue,label:string):boolean {
  if(typeof value!=='boolean')throw new Error(label+' must be Boolean');
  return value;
}
function vector(value:CompiledSignalValue,label:string):readonly number[] {
  if(!Array.isArray(value)||value.length!==3||!value.every(x=>typeof x==='number'&&Number.isFinite(x)))
    throw new Error(label+' must be a finite 3D point');
  return value;
}

/** A deterministic snapshot of saved pure patch connections. The caller must
 * supply native stateful/event results; no event order or defaults are made up. */
export class CompiledEffectSignals {
  private readonly layout:NonNullable<Project['compiled_instance_layout']>;
  private readonly documents=new Map<string,Map<string,JsonObject>>();
  private readonly mounts=new Map<string,NonNullable<Project['compiled_instance_layout']>['mounts'][number]>();
  private readonly sceneRoutes:ReturnType<typeof compiledSceneSignalRoutes>['routes'];
  private readonly textureRoutes:ReturnType<typeof compiledBlockTextureRoutes>['routes'];
  constructor(private readonly project:Project){
    if(!project.compiled_instance_layout)throw new Error('Compiled instance layout is unavailable');
    this.layout=project.compiled_instance_layout;
    for(const mount of this.layout.mounts){
      if(this.mounts.has(mount.instance_id))throw new Error('Duplicate compiled mount: '+mount.instance_id);
      this.mounts.set(mount.instance_id,mount);
      if(this.documents.has(mount.source_document))continue;
      const source=project.source_documents[mount.source_document];
      if(!source)throw new Error('Mounted source document is missing: '+mount.source_document);
      const root=object(JSON.parse(source.original_json),'mounted document');
      if(!Array.isArray(root.children))throw new Error('Mounted document children are missing');
      const groups=root.children.map(x=>object(x,'document group')).filter(x=>x.modelName==='components');
      if(groups.length!==1||!Array.isArray(groups[0].children))
        throw new Error('Mounted document has no unique components group: '+mount.source_document);
      const components=new Map<string,JsonObject>();
      for(const raw of groups[0].children){
        const component=object(raw,'component'),id=string(component.identifier,'component identifier');
        if(components.has(id))throw new Error('Duplicate component: '+mount.source_document+'#'+id);
        components.set(id,component);
      }
      this.documents.set(mount.source_document,components);
    }
    const scene=compiledSceneSignalRoutes(project),texture=compiledBlockTextureRoutes(project);
    if(scene.issues.length||texture.issues.length)
      throw new Error('Compiled signal routes are unresolved: '+[...scene.issues,...texture.issues].join(' | '));
    this.sceneRoutes=scene.routes;
    this.textureRoutes=texture.routes;
  }
  private component(instance:string,id:string):{mount:NonNullable<Project['compiled_instance_layout']>['mounts'][number];value:JsonObject} {
    const mount=this.mounts.get(instance);
    if(!mount)throw new Error('Compiled mount is missing: '+instance);
    const value=this.documents.get(mount.source_document)?.get(id);
    if(!value)throw new Error('Compiled component is missing: '+mount.source_document+'#'+id);
    return {mount,value};
  }
  private connection(component:JsonObject,inputName:string):{id:string;port:string} {
    if(!Array.isArray(component.inputs))throw new Error('Component inputs are missing');
    const inputs=component.inputs.map(x=>object(x,'component input')).filter(x=>x.name===inputName);
    if(inputs.length!==1)throw new Error(`Expected one ${inputName} input on ${component.identifier}`);
    const link=object(inputs[0].connection,'component connection');
    return {id:string(link.componentIdentifier,'connected component ID'),
      port:string(link.portName,'connected output port')};
  }
  private portMatch(instance:string,kind:'input'|'output',name:string,type:string,hostId:string):JsonObject {
    const mount=this.mounts.get(instance)!;
    const targetType=kind==='input'?'builtin.blockInputOutside':'builtin.blockOutputInside';
    const matches=[...this.documents.get(mount.source_document)!.values()].filter(component=>{
      if(component.type!==targetType)return false;
      const p=parameters(component);
      return p.name===name&&p.type===type&&(kind==='output'||p.targetBlockInstanceIdentifier===hostId);
    });
    if(matches.length!==1)throw new Error(`No unique ${kind} port ${name} in ${mount.source_document}`);
    return matches[0];
  }
  snapshot(external:CompiledExternalSignal):CompiledEffectSnapshot {
    const memo=new Map<string,CompiledSignalValue>(),active=new Set<string>();
    const evaluate=(instance:string,id:string,port:string):CompiledSignalValue=>{
      const key=instance+'\0'+id+'\0'+port;
      if(memo.has(key))return memo.get(key)!;
      if(active.has(key))throw new Error('Compiled signal cycle: '+instance+'#'+id+'@'+port);
      active.add(key);
      try{
        const {mount,value:component}=this.component(instance,id),type=string(component.type,'component type');
        const p=parameters(component);
        const input=(name:string):CompiledSignalValue=>{
          const link=this.connection(component,name);
          return evaluate(instance,link.id,link.port);
        };
        let result:CompiledSignalValue;
        if(type==='builtin.constantScalarSignal'){
          if(typeof p.value!=='number'||!Number.isFinite(p.value))throw new Error('Invalid saved scalar');
          result=p.value;
        }else if(type==='builtin.constantBoolSignal'){
          if(p.value!==true&&p.value!==false&&p.value!=='true'&&p.value!=='false')
            throw new Error('Invalid saved Boolean');
          result=p.value===true||p.value==='true';
        }else if(type==='builtin.pointPack'){
          result=[number(input('x'),'point x'),number(input('y'),'point y'),number(input('z'),'point z')];
        }else if(type==='builtin.pointSignal'){
          const point=vector(input('point'),'pointSignal input');
          const axis={x:0,y:1,z:2}[port as 'x'|'y'|'z'];
          if(axis===undefined)throw new Error('Unsupported pointSignal port: '+port);
          result=point[axis];
        }else if(type==='builtin.negation')result=!boolean(input('signal'),'negation input');
        else if(type==='builtin.binaryBoolAndOperator'){
          const left=boolean(input('left'),'AND left'),right=boolean(input('right'),'AND right');
          result=left&&right;
        }else if(type==='builtin.binaryBoolOrOperator'){
          const left=boolean(input('left'),'OR left'),right=boolean(input('right'),'OR right');
          result=left||right;
        }else if(type==='builtin.IfThenElseOperator'){
          const condition=boolean(input('condition'),'If condition');
          result=input(condition?'then':'else');
        }else if(type==='builtin.mathNeg')result=-number(input('left'),'negated scalar');
        else if(type==='builtin.binaryScalarGeOperator')
          result=number(input('left'),'comparison left')>=number(input('right'),'comparison right');
        else if(type==='builtin.blockInputOutside'||type==='builtin.blockOutputInside')result=input('input');
        else if(type==='builtin.blockInputInside'){
          if(!mount.host_object_key)throw new Error('Block input has no host object');
          const host=this.layout.objects.find(x=>x.key===mount.host_object_key);
          if(!host)throw new Error('Block host object is missing');
          const outside=this.portMatch(host.instance_id,'input',string(p.name,'block input name'),
            string(p.type,'block input type'),host.source_identifier);
          const link=this.connection(outside,'input');
          result=evaluate(host.instance_id,link.id,link.port);
        }else if(type==='builtin.blockOutputOutside'){
          const hostId=string(p.targetBlockInstanceIdentifier,'block output host ID');
          const hosts=this.layout.objects.filter(x=>x.instance_id===instance&&x.source_identifier===hostId);
          const children=this.layout.mounts.filter(x=>x.host_object_key===hosts[0]?.key);
          if(hosts.length!==1||children.length!==1)throw new Error('Block output has no unique mounted child');
          const inside=this.portMatch(children[0].instance_id,'output',string(p.name,'block output name'),
            string(p.type,'block output type'),hostId);
          const link=this.connection(inside,'input');
          result=evaluate(children[0].instance_id,link.id,link.port);
        }else if(externalTypes.has(type)){
          const supplied=external({mount_instance_id:instance,source_document:mount.source_document,
            component_id:id,component_type:type,port});
          if(supplied===undefined)throw new Error('External signal is required: '+mount.source_document+'#'+id+'@'+port+' '+type);
          result=supplied;
        }else throw new Error('Unsupported compiled component: '+mount.source_document+'#'+id+' '+type);
        memo.set(key,result);
        return result;
      }finally{active.delete(key);}
    };
    const scene_properties=this.sceneRoutes.map(route=>{
      const value=evaluate(route.mount_instance_id,route.source_component_id,route.source_port);
      return {object_key:route.object_key,property:route.property,
        value:route.property==='Hidden'?boolean(value,'hidden property'):number(value,'scene property')};
    });
    const sequence_frames=this.textureRoutes.filter(route=>route.frame_control).map(route=>{
      const control=route.frame_control!;
      const value=evaluate(route.block_instance_id,control.block_component_id,'output');
      const frame=number(value,'sequence frame');
      if(!Number.isSafeInteger(frame)||frame<0||frame>=route.frame_files.length)
        throw new Error('Compiled sequence frame is outside saved frames: '+route.port_name);
      return {material_key:route.material_key,port_name:route.port_name,frame};
    });
    return {scene_properties,sequence_frames};
  }
}
