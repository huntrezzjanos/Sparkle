import {Euler,Matrix4,Object3D,Quaternion,Vector3} from 'three';
import type {Project,SceneNode} from './core';
import {indexLegacyPorts,type LegacyPin} from './legacy-ports';
import {eyeTrackingIndices} from './native-eye-tracking.mjs';
import {TrackedBlink} from './tracked-blink';
import type {ParticleSpawnOverrides} from './particle-types';

type Value = boolean | number | Vector3;
type Reader = (positions:ArrayLike<number>)=>Value;
type Transform = 'position'|'rotation'|'scale';
type Axis = 'x'|'y'|'z';
type Edge = {id:string;port:string};
interface Op {type:string;value?:unknown;input:(name:string)=>Edge}
interface Route {object:Object3D;field:Transform;axis:Axis;edge:Edge}
const channels=['x','y','z'] as const;
const sinkPattern=/^builtin\.sceneObject(Position|Rotation|Scale)([XYZ])$/;
const hiddenSink='builtin.sceneObjectHidden';
const particleSinks:ReadonlyMap<string,keyof ParticleSpawnOverrides>=new Map([
  ['builtin.particleSystemBirthrate','birthratePerSec'],
  ['builtin.particleSystemBirthrateDelta','birthratePerSecDelta'],
  ['builtin.particleSystemScale','scale'],
  ['builtin.particleSystemScaleDelta','scaleDelta'],
  ['builtin.particleSystemInitialVelocityMagnitude','initialVelocityMagnitude'],
  ['builtin.particleSystemInitialVelocityMagnitudeDelta','initialVelocityMagnitudePercentageDelta'],
]);
const sockets:Record<string,[Record<string,number>,Record<number,string>]> = {
  eye:[{face:1},{100:'leftCenter',101:'leftInsideCorner',102:'leftOutsideCorner',106:'rightCenter',107:'rightInsideCorner',108:'rightOutsideCorner'}],
  face:[{face:1},{100:'transform',101:'mouth'}],mouth:[{mouth:1},{100:'openness'}],
  blink:[{face:1},{100:'event'}],toggle:[{trigger:1,turnon:2,turnoff:3},{100:'state'}],
  negation:[{signal:1},{100:'notSignal'}],
  IfThenElseOperator:[{condition:1,then:2,else:3},{100:'result'}],
  facePicker:[{data:2,faceIndex:1},{100:'face'}],faceTracker:[{},{101:'data'}],
  pointPack:[{x:1,y:2,z:3},{100:'point'}],pointSignal:[{point:1},{100:'x',101:'y',102:'z'}],
  '2DPointPack':[{x:0,y:1},{100:'point'}], 'shaders.vectorSwizzler':[{in0:1,in1:2},{100:'out0'}],
  transformSignal:[{transform:1},{106:'rotationX',107:'rotationY',108:'rotationZ'}],
};
const binary=new Set(['binaryScalarAddOperator','binaryScalarMulOperator','binaryScalarSubOperator','binaryScalarAtanOperatorV2','mathDistance']);
type FacePose={rotation:Euler;available:boolean};
type Binding={object:Object3D;base:Matrix4;orientation:Quaternion;rotation:Euler;hasRotation:boolean;position:Vector3;scale:Vector3;
  routes:{field:Transform;axis:Axis;read:Reader}[]};
type ParticleRead={read:Reader;tracked:boolean;requiresPose:boolean};
type VisibilityBinding=ParticleRead&{gate:Object3D};

function requireFirstFace(face:Edge,lookup:(id:string)=>Op){
  const picker=lookup(face.id);
  if(face.port!=='face'||picker.type!=='facePicker')throw Error('Unknown tracked face input.');
  const index=picker.input('faceIndex'),finder=picker.input('data');
  if(lookup(index.id).value!==0||index.port!=='signal'||lookup(finder.id).type!=='faceTracker'||finder.port!=='data')throw Error('Unsupported tracked face slot.');
}

function compile(edge:Edge,lookup:(id:string)=>Op,blink:TrackedBlink,pose:FacePose,seen=new Set<string>()):Reader{
  if(seen.has(edge.id)||seen.size>=128)throw Error('Cyclic eyelid transform expression.');
  const op=lookup(edge.id),kind=op.type,port=edge.port;
  const branch=new Set(seen).add(edge.id);
  const child=(name:string)=>compile(op.input(name),lookup,blink,pose,branch);
  if(kind==='constantScalarSignal'&&port==='signal'&&typeof op.value==='number'&&Number.isFinite(op.value)){
    const value=op.value;return ()=>value;
  }
  const vectorWidth=kind==='constantVec2Signal'?2:kind==='constantVec3Signal'?3:0;
  if(vectorWidth&&port==='signal'&&Array.isArray(op.value)&&op.value.length===vectorWidth&&op.value.every(Number.isFinite)){
    const value=new Vector3(op.value[0],op.value[1],op.value[2]??0);return ()=>value;
  }
  if(kind==='constantBoolSignal'&&port==='signal'&&[true,false,'true','false'].includes(op.value as boolean|string)){
    return ()=>op.value===true||op.value==='true';
  }
  if(kind==='IfThenElseOperator'&&port==='result'){
    const condition=child('condition'),yes=child('then'),no=child('else');
    return xyz=>{const value=condition(xyz);return typeof value==='boolean'?(value?yes(xyz):no(xyz)):NaN;};
  }
  if(kind==='negation'&&port==='notSignal'){
    const input=child('signal');
    return xyz=>{const value=input(xyz);return typeof value==='boolean'?!value:NaN;};
  }
  if(kind==='toggle'&&port==='state'){
    const trigger=op.input('trigger'),event=lookup(trigger.id);
    const idle=(name:string)=>{
      const edge=op.input(name),input=lookup(edge.id);
      return edge.port==='signal'&&(input.type==='triggerStub'||
        (input.type==='constantBoolSignal'&&(input.value===false||input.value==='false')));
    };
    if(event.type!=='blink'||trigger.port!=='event'||!idle('turnon')||!idle('turnoff'))throw Error('Unsupported tracked toggle.');
    requireFirstFace(event.input('face'),lookup);
    return ()=>blink.count%2!==0;
  }
  if(kind==='eye'&&/^(left|right)(Center|InsideCorner|OutsideCorner)$/.test(port)){
    requireFirstFace(op.input('face'),lookup);
    const pair=eyeTrackingIndices[port.startsWith('left')?'left':'right'];
    // Contour samples 0 and 6 map to the outside and inside corners of the
    // high face. Use their surface midpoint for the eyelid center. Eyeball
    // CenterPosition has a separate depth offset intended for a spherical eye.
    const p=new Vector3(),q=new Vector3(),outside=pair[0]*3,inside=pair[1]*3;
    if(port.endsWith('OutsideCorner'))return xyz=>p.fromArray(xyz,outside);
    if(port.endsWith('InsideCorner'))return xyz=>p.fromArray(xyz,inside);
    return xyz=>p.fromArray(xyz,outside).add(q.fromArray(xyz,inside)).multiplyScalar(.5);
  }
  if(kind==='mouth'&&port==='openness'){
    const face=op.input('mouth'),source=lookup(face.id);
    if(source.type!=='face'||face.port!=='mouth')throw Error('Unknown mouth input.');
    requireFirstFace(source.input('face'),lookup);
    // High-face map68 links inner lip centers 62/66 to vertices 3/2 and
    // outer mouth corners 48/54 to 1264/1284. The ratio is an estimate:
    // the original runtime's signal calibration has not been recovered.
    const distance=(xyz:ArrayLike<number>,a:number,b:number)=>Math.hypot(
      xyz[a*3]-xyz[b*3],xyz[a*3+1]-xyz[b*3+1],xyz[a*3+2]-xyz[b*3+2]);
    return xyz=>{
      const width=distance(xyz,1264,1284);
      return width>1e-6?Math.min(1,distance(xyz,3,2)/width):NaN;
    };
  }
  if(kind==='pointSignal'&&channels.includes(port as Axis)){
    const point=child('point');return xyz=>{const v=point(xyz);return v instanceof Vector3?v[port as Axis]:NaN;};
  }
  if((kind==='pointPack'||kind==='2DPointPack')&&port==='point'){
    const x=child('x'),y=child('y'),z=kind==='pointPack'?child('z'):()=>0,v=new Vector3();
    return xyz=>v.set(Number(x(xyz)),Number(y(xyz)),Number(z(xyz)));
  }
  if(kind==='shaders.vectorSwizzler'&&port==='out0'){
    const maskEdge=op.input('in1'),mask=lookup(maskEdge.id);
    if(maskEdge.port!=='signal'||mask.type!=='constantStringSignal'||typeof mask.value!=='string'||!/^[xyz]$/.test(mask.value))
      throw Error('Unsupported tracked vector channel.');
    const input=child('in0'),axis=mask.value as Axis;
    return xyz=>{const value=input(xyz);return value instanceof Vector3?value[axis]:NaN;};
  }
  if(kind==='transformSignal'&&/^rotation[XYZ]$/.test(port)){
    const transform=op.input('transform'),source=lookup(transform.id);
    if(transform.port!=='transform'||source.type!=='face')throw Error('Unsupported rotation source.');
    requireFirstFace(source.input('face'),lookup);
    const axis=port.at(-1)!.toLowerCase() as Axis;
    return ()=>pose.available?pose.rotation[axis]:NaN;
  }
  if(binary.has(kind)&&port==='result'){
    const left=child('left'),right=child('right'),out=new Vector3(),other=new Vector3();
    return xyz=>{
      const a=left(xyz),b=right(xyz);
      if(kind==='binaryScalarAtanOperatorV2')return typeof a==='number'&&typeof b==='number'?Math.atan2(a,b):NaN;
      if(!(typeof a==='number'||a instanceof Vector3)||!(typeof b==='number'||b instanceof Vector3))return NaN;
      if(typeof a==='number'&&typeof b==='number'){
        if(kind==='mathDistance')return Math.abs(a-b);
        return kind==='binaryScalarAddOperator'?a+b:kind==='binaryScalarSubOperator'?a-b:a*b;
      }
      if(typeof a==='number')out.setScalar(a);else out.copy(a);
      if(typeof b==='number')other.setScalar(b);else other.copy(b);
      if(kind==='mathDistance')return out.distanceTo(other);
      return kind==='binaryScalarAddOperator'?out.add(other):kind==='binaryScalarSubOperator'?out.sub(other):out.multiply(other);
    };
  }
  throw Error('Unsupported eyelid transform input '+kind+'.'+port);
}

/** Bind just the tracked transform axes whose complete expressions resolve. */
export class EyelidTransforms {
  private blink=new TrackedBlink();
  private pose:FacePose={rotation:new Euler(0,0,0,'ZYX'),available:false};
  private poseMatrix=new Matrix4();
  private readonly poseAxes=new Matrix4().makeScale(1,-1,-1);
  private requiresFaceTransform=false;
  private bindings:Binding[]=[];
  private emitterReaders=new Map<string,Map<keyof ParticleSpawnOverrides,ParticleRead|null>>();
  private visibilityBindings:VisibilityBinding[]=[];
  readonly particleOverrides=new Map<string,ParticleSpawnOverrides>();
  get axes(){return this.bindings.reduce((sum,b)=>sum+b.routes.length,0);}
  get particleFields(){return Array.from(this.emitterReaders.values()).reduce((sum,fields)=>sum+Array.from(fields.values()).filter(Boolean).length,0);}
  get trackedParticleFields(){return Array.from(this.emitterReaders.values()).some(fields=>Array.from(fields.values()).some(field=>field?.tracked));}
  get trackedVisibilityFields(){return this.visibilityBindings.some(field=>field.tracked);}
  get visibilityFields(){return this.visibilityBindings.length;}
  get blinkCount(){return this.blink.count;}
  constructor(project:Project,groups:Map<string,Object3D>){
    const doc=project.preview.compiled_document;
    const candidates=project.nodes.filter(n=>(doc?n.document===doc&&n.model==='component':n.model==='patch_model')&&
      (n.properties_json.includes('builtin.sceneObjectPosition')||n.properties_json.includes('builtin.sceneObjectRotation')||n.properties_json.includes('builtin.sceneObjectScale')||
      n.properties_json.includes('builtin.particleSystem')||n.properties_json.includes(hiddenSink)));
    if(!candidates.length)return;
    const preview=new Map(project.preview.nodes.map(n=>[n.id,n]));
    const byId=new Map(project.nodes.map(n=>[n.id,n]));
    const route=(type:string,id:string|undefined,edge:Edge):Route|undefined=>{
      const match=sinkPattern.exec(type),n=id&&preview.get(id);
      const emitter=doc&&n&&n.model==='particleSystem'&&byId.get(n.id)?.identifier;
      const object=(emitter&&groups.get(emitter))||(id&&groups.get(id));
      if(!match||!object||!n||!n.parent)return;
      let parent=preview.get(n.parent);
      const ancestors=new Set<string>();
      while(parent&&parent.model!=='facetracker'&&!ancestors.has(parent.id)){
        ancestors.add(parent.id);
        parent=parent.parent?preview.get(parent.parent):undefined;
      }
      const source=parent&&byId.get(parent.id);
      if(parent?.model!=='facetracker'||!source||Number(JSON.parse(source.properties_json).faceId??0)!==0)return;
      return {object,field:match[1].toLowerCase() as Transform,axis:match[2].toLowerCase() as Axis,edge};
    };
    const pending=new Map<Object3D,Map<string,{route:Route;read:Reader}|null>>();
    const visibility=new Map<Object3D,ParticleRead|null>();
    const readSignal=(edge:Edge,lookup:(id:string)=>Op)=>{
      let tracked=false,requiresPose=false;
      const read=compile(edge,id=>{
        const op=lookup(id);
        if(op.type==='eye'||op.type==='mouth'||op.type==='transformSignal')requiresPose=true;
        if(op.type==='transformSignal')this.requiresFaceTransform=true;
        if(op.type==='blink')tracked=true;
        return op;
      },this.blink,this.pose);
      return {read,tracked:tracked||requiresPose,requiresPose};
    };
    const collectSink=(type:string,id:string,edge:Edge,lookup:(id:string)=>Op)=>{
      if(type===hiddenSink){
        const node=preview.get(id);
        const identifier=doc&&node?.model==='particleSystem'?byId.get(id)?.identifier:undefined;
        const object=groups.get(identifier??id);
        if(!node||!object?.parent)return;
        if(visibility.has(object)){visibility.set(object,null);return;}
        visibility.set(object,null);
        try{visibility.set(object,readSignal(edge,lookup));}catch{/* Use saved visibility. */}
        return;
      }
      const field=particleSinks.get(type);
      if(!field){collect(route(type,id,edge),lookup);return;}
      const node=preview.get(id);
      if(node?.model!==(doc?'particleSystem':'emitter'))return;
      const emitter=doc?byId.get(id)?.identifier:id;
      if(!emitter||!groups.has(emitter))return;
      const fields=this.emitterReaders.get(emitter)??new Map();
      this.emitterReaders.set(emitter,fields);
      if(fields.has(field)){fields.set(field,null);return;}
      fields.set(field,null);
      try{fields.set(field,readSignal(edge,lookup));}catch{/* Keep the authored setting. */}
    };
    const collect=(r:Route|undefined,lookup:(id:string)=>Op)=>{
      if(!r)return;
      const axes=pending.get(r.object)??new Map(),key=r.field+r.axis;
      pending.set(r.object,axes);
      if(axes.has(key)){axes.set(key,null);return;}
      axes.set(key,null);
      try{
        let tracked=false;
        const read=compile(r.edge,id=>{
          const op=lookup(id);
          if(op.type==='eye'||op.type==='mouth'||op.type==='transformSignal')tracked=true;
          if(op.type==='transformSignal')this.requiresFaceTransform=true;
          return op;
        },this.blink,this.pose);
        if(tracked)axes.set(key,{route:r,read});
      }catch{/* Independent unsupported axes retain their authored transform. */}
    };
    if(doc){
      const ops=new Map<string,Op>();
      const records=project.nodes.filter(n=>n.document===doc&&n.model==='component'&&n.identifier);
      for(const n of records){
        const f=JSON.parse(n.properties_json),params=JSON.parse(f.parameters||'{}');
        ops.set(n.identifier!,{type:String(f.type).replace(/^builtin\./,''),value:params.value,input:name=>{
          const inputs=f.inputs.filter((p:{name:string})=>p.name===name);
          if(inputs.length!==1)throw Error('Ambiguous component input.');
          const input=inputs[0].connection;return {id:input.componentIdentifier,port:input.portName};
        }});
      }
      for(const n of candidates){
        const f=JSON.parse(n.properties_json),params=JSON.parse(f.parameters||'{}');
        if((!sinkPattern.test(f.type)&&!particleSinks.has(f.type)&&f.type!==hiddenSink)||!Array.isArray(params.names))continue;
        const targets=project.preview.nodes.filter(row=>{
          if(row.name!==params.names.at(-1))return false;
          let current:typeof row|undefined=row;
          for(let i=params.names.length-1;i>=0;i--){
            if(!current||current.name!==params.names[i])return false;
            current=current.parent?preview.get(current.parent):undefined;
          }
          return !current||current.model==='scene';
        });
        if(targets.length===1)try{collectSink(f.type,targets[0].id,ops.get(n.identifier!)!.input('signal'),id=>ops.get(id)!);}catch{/* unconnected sink */}
      }
    }else{
      const graphs=new Map<SceneNode,SceneNode[]>();
      for(const n of candidates){
        let g:SceneNode|undefined=n;
        while(g&&g.model!=='patch_graph_model')g=byId.get(g.parent??'');
        if(g){const list=graphs.get(g)??[];list.push(n);graphs.set(g,list);}
      }
      for(const [g,sinks] of graphs){
        const index=indexLegacyPorts(project,g),ops=new Map<string,Op>();
        const edge=(start:LegacyPin):Edge=>{
          let pin=start;
          const visited=new Set<string>();
          while(!visited.has(pin.id)&&visited.size<256){
            visited.add(pin.id);
            const source=index.upstream(pin);
            if(source){pin=source;continue;}
            if(pin.input){
              const type=pin.value?.type;
              const kind=['constantScalarSignal','constantVec2Signal','constantVec3Signal','unsupported',
                'constantBoolSignal','constantScalarSignal','constantStringSignal'][type]??'unsupported';
              ops.set(pin.id,{type:kind,value:pin.value?.value,input:()=>{throw Error('Literal has no inputs.');}});
              return {id:pin.id,port:'signal'};
            }
            const owner=pin.owner,type=String(JSON.parse(owner.properties_json).prototype??'').replace(/^builtin\./,'');
            if(['group.input','group.output','value'].includes(type)){
              pin=index.input(owner,index.inputs.get(owner.id)?.has(1)?1:pin.tag);continue;
            }
            const spec=binary.has(type)?[{left:1,right:2},{100:'result'}] as const:sockets[type];
            if(!spec)break;
            const output=(spec[1] as Record<number,string>)[pin.tag];
            if(!output)break;
            ops.set(owner.id,{type,input:name=>edge(index.input(owner,(spec[0] as Record<string,number>)[name]))});
            return {id:owner.id,port:output};
          }
          throw Error('Unresolved editable eyelid connection.');
        };
        for(const n of sinks){
          const f=JSON.parse(n.properties_json);
          const target=project.nodes.filter(t=>t.document===g.document&&t.identifier===f.dataModelIdentifier&&groups.has(t.id));
          const tag=f.prototype===hiddenSink?100:2;
          if(target.length===1)try{collectSink(f.prototype,target[0].id,edge(index.input(n,tag)),id=>ops.get(id)!);}catch{/* unconnected sink */}
        }
      }
    }
    for(const [object,axes] of pending){
      const routes=Array.from(axes.values()).flatMap(x=>x?[{field:x.route.field,axis:x.route.axis,read:x.read}]:[]);
      if(!routes.length)continue;
      const base=object.matrix.clone(),position=new Vector3(),scale=new Vector3(),orientation=new Quaternion();
      base.decompose(position,orientation,scale);
      const rotation=new Euler().setFromQuaternion(orientation,'ZYX');
      const hasRotation=routes.some(route=>route.field==='rotation');
      this.bindings.push({object,base,position,orientation,rotation,hasRotation,scale,routes});
    }
    for(const [target,field] of visibility){
      const parent=target.parent;
      if(!field||!parent)continue;
      // An identity Object3D gates every descendant without taking over the
      // target's authored visibility, camera mask or Three.js group sorting.
      const gate=new Object3D();
      gate.userData.sparkPatchVisibility=true;
      const at=parent.children.indexOf(target);
      gate.add(target);
      parent.add(gate);
      parent.children.splice(at,0,parent.children.pop()!);
      this.visibilityBindings.push({...field,gate});
    }
    this.sampleParticles();
  }
  update(positions:ArrayLike<number>,materialUsesBlink=false,faceMatrix?:ArrayLike<number>){
    if(positions.length!==1293*3)return;
    this.pose.available=false;
    if(this.requiresFaceTransform&&faceMatrix?.length===16){
      const values=Array.from(faceMatrix);
      if(values.every(Number.isFinite)){
        this.poseMatrix.fromArray(values).premultiply(this.poseAxes).extractRotation(this.poseMatrix);
        this.pose.rotation.setFromRotationMatrix(this.poseMatrix,'ZYX');
        this.pose.available=true;
      }
    }
    if(materialUsesBlink||this.trackedParticleFields||this.trackedVisibilityFields)this.blink.update(positions);
    for(const b of this.bindings){
      let valid=true;
      for(const r of b.routes){
        const v=r.read(positions);
        if(typeof v!=='number'||!Number.isFinite(v)){valid=false;break;}
        b[r.field][r.axis]=v;
      }
      if(valid){
        if(b.hasRotation)b.orientation.setFromEuler(b.rotation);
        b.object.matrix.compose(b.position,b.orientation,b.scale);b.object.matrixWorldNeedsUpdate=true;
      }
    }
    this.sampleParticles(positions);
  }
  sampleParticles(positions?:ArrayLike<number>){
    if(!positions){this.blink.faceLost();this.pose.available=false;}
    for(const binding of this.visibilityBindings){
      const hidden=positions||!binding.requiresPose?binding.read(positions??[]):undefined;
      binding.gate.visible=typeof hidden==='boolean'?!hidden:true;
    }
    this.particleOverrides.clear();
    for(const [id,fields] of this.emitterReaders){
      const values:ParticleSpawnOverrides={};
      for(const [field,binding] of fields){
        if(!binding||(!positions&&binding.requiresPose))continue;
        const value=binding.read(positions??[]);
        if(typeof value!=='number'||!Number.isFinite(value))continue;
        const fraction=field==='scaleDelta'||field==='initialVelocityMagnitudePercentageDelta'||field==='birthratePerSecDelta';
        const setting=fraction?value*.01:value;
        values[field]=Math.fround(field.startsWith('birthrate')?Math.max(0,setting):setting);
      }
      if(Object.keys(values).length)this.particleOverrides.set(id,values);
    }
  }
  reset(){
    for(const b of this.bindings){b.object.matrix.copy(b.base);b.object.matrixWorldNeedsUpdate=true;}
    this.blink.reset();
    this.sampleParticles();
  }
}
