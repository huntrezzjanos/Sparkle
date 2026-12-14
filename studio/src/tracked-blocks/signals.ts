import * as THREE from 'three';
import type {TrackedFaceGeometry} from '../tracked-face-surface';
import {eyeOpenness,eyeVertices} from '../face-ports';
import {transitionLabels,transitionProgress} from '../patch-signals';

type Row=Record<string,any>;
type Value=number|number[]|string;
type Sample=(state:State)=>Value;
type State={frame?:TrackedFaceGeometry;rotation:THREE.Euler};
const params=(c:Row):Row=>JSON.parse(c.parameters??'{}');
export function section(doc:Row,name:string):Row[]{return doc.children?.find((r:Row)=>r.modelName===name)?.children??[];}
function only<T>(items:T[]):T{
  if(items.length!==1)throw Error('Missing or ambiguous tracked block binding.');
  return items[0];
}
const axes=['x','y','z'] as const;
function arithmetic(a:Value,b:Value,add:boolean):Value{
  const op=(x:number,y:number)=>add?x+y:x*y;
  if(typeof a==='number'&&typeof b==='number')return op(a,b);
  if(typeof a==='string'||typeof b==='string')return NaN;
  if(Array.isArray(a))return a.map((v,i)=>op(v,Array.isArray(b)?b[i]:b));
  return (b as number[]).map(v=>op(a,v));
}

/** Trace the selected joint setters and diffuse slot through both graphs. The
 * legacy eyelash block follows the face from its parent while its color and
 * length may arrive through a sibling's public inputs. No name-based routing. */
export function trackedSignals(parent:Row,blocks:Map<string,Row>,instance:string,objects:Map<string,THREE.Object3D>){
  const graphs=new Map<string,Map<string,Row>>();
  for(const [id,doc]of [['',parent] as [string,Row],...blocks]){
    const list=section(doc,'components'),nodes=new Map(list.map(n=>[n.identifier as string,n]));
    if(nodes.size!==list.length||nodes.size>8192)throw Error('Invalid block components.');
    graphs.set(id,nodes);
  }
  const pending=new Set<string>(),ready=new Map<string,Sample>();
  function sample(scope:string,link:Row):Sample{
    const node=graphs.get(scope)?.get(link?.componentIdentifier);
    if(!node)throw Error('Missing tracked block source.');
    const port=link.portName,id=JSON.stringify([scope,node.identifier,port]),cached=ready.get(id);
    if(cached)return cached;
    if(pending.has(id)||pending.size>128)throw Error('Cyclic tracked block graph.');
    pending.add(id);
    const p=params(node);
    const input=(name:string)=>sample(scope,only<Row>(node.inputs.filter((n:Row)=>n.name===name)).connection);
    function read():Sample{
      switch(node!.type){
        case 'builtin.constantScalarSignal':
        case 'builtin.constantVec3Signal':
        case 'builtin.constantVec4Signal':
        case 'builtin.constantStringSignal':return ()=>p.value;
        case 'builtin.blockOutputOutside':
        case 'builtin.blockInputInside':{
          const inside=!!scope,target=inside?'':p.targetBlockInstanceIdentifier;
          const kind=inside?'builtin.blockInputOutside':'builtin.blockOutputInside';
          const candidates=[...graphs.get(target)?.values()??[]].filter(n=>{
            if(n.type!==kind)return false;
            const b=params(n);
            return b.type===p.type&&b.name===p.name&&(!inside||b.targetBlockInstanceIdentifier===scope);
          });
          const def=inside?only(section(blocks.get(scope)!,'blockInputs').filter(n=>n.name===p.name)):undefined;
          if(!candidates.length&&def){
            if(p.type==='Scalar')return ()=>def.defaultValue??0;
            if(p.type==='Vec4')return ()=>['x','y','z','w'].map(k=>def.defaultValue?.[k]??0);
          }
          const wire=only<Row>(only(candidates).inputs.filter((n:Row)=>n.name==='input'));
          const source=sample(target,wire.connection);
          if(def&&Number.isFinite(def.minValue)&&Number.isFinite(def.maxValue))
            return s=>Math.max(def.minValue,Math.min(def.maxValue,source(s) as number));
          return source;
        }
        case 'builtin.eye':{
          const match=/^(left|right)(OutsideCorner|InsideCorner|UpperEyelidCenter|LowerEyelidCenter|Openness)$/.exec(port);
          if(!match)break;
          const side=match[1] as 'left'|'right',channel=match[2];
          if(channel==='Openness')return s=>s.frame?eyeOpenness(side,s.frame.positions):NaN;
          const i=['OutsideCorner','InsideCorner','UpperEyelidCenter','LowerEyelidCenter'].indexOf(channel);
          const offset=3*eyeVertices[side][i];
          return s=>s.frame?Array.from(s.frame.positions.slice(offset,offset+3)):[NaN,NaN,NaN];
        }
        case 'builtin.transformSignal':{
          if(!/^rotation[XYZ]$/.test(port))break;
          const axis=port.at(-1).toLowerCase() as 'x'|'y'|'z';
          return s=>s.rotation[axis];
        }
        case 'builtin.pointSignal':{
          const v=input('point'),i='xyz'.indexOf(port);
          return s=>(v(s) as number[])[i];
        }
        case 'builtin.pointPack':
        case 'builtin.vec4Pack':{
          const parts=(node!.type==='builtin.pointPack'?axes:[...axes,'w']).map(input);
          return s=>parts.map(f=>f(s) as number);
        }
        case 'builtin.binaryScalarMulOperator':
        case 'builtin.variadicMathMul':
        case 'builtin.variadicMathAdd':{
          const old=node!.type==='builtin.binaryScalarMulOperator';
          if(!old&&p.inputsCount!==2)break;
          const left=input(old?'left':'value1'),right=input(old?'right':'value2'),add=node!.type==='builtin.variadicMathAdd';
          return s=>arithmetic(left(s),right(s),add);
        }
        case 'builtin.mathNormalize':{
          const v=input('left');
          return s=>{const row=v(s) as number[],len=Math.hypot(...row);return row.map(x=>len?x/len:0);};
        }
        case 'builtin.shaders.vectorSwizzler':{
          const v=input('in0'),pattern=input('in1');
          return s=>{
            const vector=v(s) as number[],mask=pattern(s) as string;
            const result=Array.from(mask,c=>c==='0'?0:vector['xyzw'.indexOf(c)]);
            return result.length===1?result[0]:result;
          };
        }
        case 'builtin.animation':{
          const progress=input('progress');
          const sampler=graphs.get(scope)?.get(only<Row>(node!.inputs.filter((a:Row)=>a.name==='sampler')).connection.componentIdentifier);
          if(sampler?.type!=='builtin.sampler')break;
          const curve=params(sampler).curve;
          if(!Number.isInteger(curve)||curve<0||curve>=transitionLabels.length)break;
          const end=(name:string)=>sample(scope,only<Row>(sampler.inputs.filter((n:Row)=>n.name===name)).connection);
          const a=end('start'),b=end('end');
          return s=>{
            const f=transitionProgress(progress(s) as number,curve),right=b(s) as number[];
            return (a(s) as number[]).map((v,i)=>v+(right[i]-v)*f);
          };
        }
      }
      throw Error('Unsupported tracked source '+node!.type);
    }
    const fn=read();pending.delete(id);ready.set(id,fn);
    return fn;
  }
  const writes:Array<{target:THREE.Object3D;field:'position'|'scale'|'rotation';axis:'x'|'y'|'z';fn:Sample}>=[];
  const colors=new Map<string,number[]>();
  const state:State={rotation:new THREE.Euler()},basis=new THREE.Matrix4().makeScale(1,-1,-1),pose=new THREE.Matrix4();
  for(const c of graphs.get(instance)!.values()){
    const match=/^builtin\.sceneObject(Position|Rotation|Scale)([XYZ])$/.exec(c.type);
    if(match){
      const target=objects.get(params(c).identifier);
      if(!target)throw Error('Unresolved tracked joint.');
      writes.push({target,field:match[1].toLowerCase() as 'position'|'rotation'|'scale',axis:match[2].toLowerCase() as 'x'|'y'|'z',
        fn:sample(instance,only<Row>(c.inputs.filter((p:Row)=>p.name==='signal')).connection)});
    }else if(c.type==='builtin.shaders.diffuseTextureSlot'){
      const {materialId,textureSlotName}=params(c);
      const color=sample(instance,only<Row>(c.inputs.filter((p:Row)=>p.name==='in0')).connection)(state);
      if(textureSlotName==='diffuseTexture'&&Array.isArray(color)&&color.length===4&&color.every(Number.isFinite))colors.set(materialId,color);
    }
  }
  return {colors,count:writes.length,update(frame:TrackedFaceGeometry){
    pose.fromArray(frame.matrix).premultiply(basis).extractRotation(pose);
    state.rotation.setFromRotationMatrix(pose,'ZYX');
    state.frame=frame;
    let wrote=0;
    for(const {target,field,axis,fn}of writes){
      const v=fn(state);
      if(typeof v==='number'&&Number.isFinite(v)){target[field][axis]=v;wrote++;}
    }
    return wrote;
  }};
}
