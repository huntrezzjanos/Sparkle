import type {Project,SceneNode} from './core';
import {indexLegacyPorts,type LegacyPin} from './legacy-ports';
import {transitionProgress} from './patch-signals';
import {bodyPoint} from './body-ports';
import type {BodyTrack} from './simulation-motion';

type Vec=number[];
type Read=()=>Vec;
const axes=['group.position','group.scale','group.rotation','group.sceneObjectVisible'];
const passThrough=new Set(['group.input','group.output','broadcast.emitter','broadcast.receiver','value']);
const math=new Map<string,(a:number,b:number)=>number>([
  ['variadicMathAdd',(a,b)=>a+b],['variadicMathSub',(a,b)=>a-b],
  ['variadicMathMul',(a,b)=>a*b],['variadicMathDiv',(a,b)=>a/b]
]);
function pair(a:Vec,b:Vec,op:(a:number,b:number)=>number){
  const n=Math.max(a.length,b.length);
  return Array.from({length:n},(_,i)=>op(a[a.length===1?0:i],b[b.length===1?0:i]));
}
function constant(value:unknown){
  const numbers=Array.isArray(value)?value:typeof value==='boolean'?[Number(value)]:[value];
  if(numbers.length<1||numbers.length>4||!numbers.every(Number.isFinite))throw Error('Expected a numerical patch input.');
  return numbers as Vec;
}
function single(v:Vec){return v.length===1?v[0]:NaN;}

// Recorded body positions are in the uncropped image. Body patches work in
// top-left device points, before any of the project's own screen offsets.
export class BodyGraph {
  readonly ports:ReturnType<typeof indexLegacyPorts>;
  readonly records=new Map<string,SceneNode>();
  readonly sinks=new Map<string,SceneNode>();
  private fields=new Map<string,{prototype?:string;dataModelIdentifier?:string}>();
  private cache=new Map<string,Read|null>();
  private tick=0;
  private frame=-1;
  private track?:BodyTrack;
  private points:Vec=[];
  private dt=0;
  private liveSeconds?:number;
  private readers=new Set<Read>();
  private seenBody=false;
  constructor(project:Project,graph:SceneNode,readonly width:number,readonly height:number){
    this.ports=indexLegacyPorts(project,graph);
    const duplicates=new Set<string>();
    for(const n of project.nodes)if(n.document===graph.document&&n.identifier){
      if(this.records.has(n.identifier))duplicates.add(n.identifier);
      else this.records.set(n.identifier,n);
    }
    for(const id of duplicates)this.records.delete(id);
    const ambiguous=new Set<string>();
    for(const p of this.ports.patches){
      this.fields.set(p.id,JSON.parse(p.properties_json));
      const kind=this.kind(p),target=this.target(p);
      if(!target||!(axes.includes(kind)||kind==='shaders.diffuseTextureSlot'))continue;
      const key=target.id+'/'+kind;
      if(this.sinks.has(key))ambiguous.add(key);
      this.sinks.set(key,p);
    }
    for(const k of ambiguous)this.sinks.delete(k);
  }
  kind(p:SceneNode){return this.fields.get(p.id)?.prototype?.replace(/^builtin\./,'')??'';}
  target(p:SceneNode){return this.records.get(this.fields.get(p.id)?.dataModelIdentifier??'');}
  sink(n:SceneNode,kind:string){return this.sinks.get(n.id+'/'+kind);}
  // Group interfaces are wired in both directions. Resolve them by port ID,
  // because their signed 64-bit tags can collide when read as JS numbers.
  resolve(pin:LegacyPin){
    for(let i=0;i<256;i++){
      const p=pin.owner,kind=this.kind(p);
      if(pin.input||!kind){
        const prev=this.ports.upstream(pin);
        if(!prev){
          if(pin.input)return pin;
          throw Error('Unconnected group output.');
        }
        pin=prev;
      }else if(passThrough.has(kind))pin=this.ports.input(p,1);
      else return pin;
    }
    throw Error('Cyclic body patch connection.');
  }
  input(n:SceneNode,tag:number){return this.resolve(this.ports.input(n,tag));}
  literal(pin:LegacyPin){
    if(!pin.input)throw Error('Expected a constant port.');
    return pin.value.value;
  }
  bind(pin:LegacyPin){
    const read=this.read(pin);
    this.readers.add(read);
    return read;
  }
  get usesBody(){return this.seenBody;}
  reset(){this.frame=-1;this.track=undefined;this.liveSeconds=undefined;this.dt=0;this.points=[];this.tick++;}
  // Live inference supplies a single observation, not an array of evenly
  // spaced frames. Use the sample clock for smoothers, animation and delays.
  // A backward seek, discontinuity or loss of the entire track starts a
  // new state sequence. Missing joints invalidate only that coordinate pair.
  present(points:Vec,seconds:number,reset=false){
    const validTime=Number.isFinite(seconds)&&seconds>=0;
    const next=validTime&&points.length%24===0?points.slice():[];
    let found=false;
    for(let i=0;i<next.length;i+=2){
      if(Number.isFinite(next[i])&&Number.isFinite(next[i+1]))found=true;
      else next[i]=next[i+1]=NaN;
    }
    if(!found)next.length=0;
    const last=this.liveSeconds;
    if(!validTime)seconds=0;
    const start=reset||last===undefined||seconds<last||next.length!==this.points.length;
    if(!start&&seconds===last&&next.every((v,i)=>Object.is(v,this.points[i])))return;
    this.track=undefined;
    this.frame=start?0:this.frame+1;
    this.dt=start?0:seconds-last;
    this.liveSeconds=seconds;
    this.points=next;
    this.tick++;
    for(const read of this.readers)read();
  }
  seek(track:BodyTrack,frame:number){
    if(frame<0||frame>=track.frames.length||!Number.isInteger(frame))return;
    if(this.track!==track||frame<this.frame)this.reset();
    this.track=track;
    this.dt=1/track.fps;
    // Replay skipped samples so a direct seek, a dropped frame, and a loop
    // produce the same smoothers, pulses, timers and transition values.
    while(this.frame<frame){
      this.points=track.frames[++this.frame];this.tick++;
      for(const read of this.readers)read();
    }
  }
  private read(pin:LegacyPin,depth=0):Read{
    if(depth>160)throw Error('Body graph is too deep.');
    const found=this.cache.get(pin.id);
    if(found===null)throw Error('Cyclic body patch.');
    if(found)return found;
    this.cache.set(pin.id,null);
    try{
      const compute=this.compile(pin,depth);
      let time=-1,result:Vec=[];
      const sample=()=>{
        if(time!==this.tick){result=compute();time=this.tick;}
        return result;
      };
      this.cache.set(pin.id,sample);
      return sample;
    }catch(e){this.cache.delete(pin.id);throw e;}
  }
  private compile(pin:LegacyPin,depth:number):Read{
    if(pin.input){const v=constant(pin.value.value);return ()=>v;}
    const p=pin.owner,op=this.kind(p),tag=pin.tag;
    const input=(i:number)=>this.input(p,i);
    const vec=(i:number)=>this.read(input(i),depth+1);
    const num=(i:number)=>{const v=vec(i);return ()=>single(v());};
    const fixed=(i:number)=>single(constant(this.literal(input(i))));
    if(op==='bodyFinder'&&tag===101){this.seenBody=true;return ()=>[this.points.length/24];}
    if(/^body(Left|Right)(Arm|Leg)2D$/.test(op)&&[100,101,102].includes(tag)){
      const body=input(1),finder=this.input(body.owner,1);
      if(body.input||body.tag!==100||this.kind(body.owner)!=='bodySelect'||
        finder.input||finder.tag!==100||this.kind(finder.owner)!=='bodyFinder')throw Error('Missing Body Finder or Body Select.');
      const index=this.read(this.input(body.owner,2),depth+1);
      this.seenBody=true;
      return ()=>bodyPoint(this.points,single(index()),op,tag,this.width,this.height)??[NaN,NaN];
    }
    if(op==='group.device'&&tag===100)return ()=>[this.width,this.height];
    if(op==='group.device'&&tag===101)return ()=>[1];
    if(op==='runtime'&&tag===100)return ()=>[this.liveSeconds??this.frame*this.dt];
    if(op==='group.shaderVectorUnpack'&&tag>=100&&tag<=103){
      const value=vec(1);return ()=>[value()[tag-100]];
    }
    if(op==='group.pack'&&tag===100){
      const count=pin.value.type+1;
      if(![2,3,4].includes(count)||this.ports.upstream(this.ports.input(p,count+1)))throw Error('Unsupported vector pack.');
      const channels=Array.from({length:count},(_,i)=>num(i+1));
      return ()=>channels.map(c=>c());
    }
    if(op==='shaders.vectorSwizzler'){
      const a=vec(1),mask=this.literal(input(2));
      if(typeof mask!=='string'||!/^[xyzw01]{1,4}$/.test(mask))throw Error('Unsupported swizzle.');
      return ()=>Array.from(mask,c=>c==='0'||c==='1'?Number(c):a()['xyzw'.indexOf(c)]);
    }
    const fn=math.get(op);
    if(fn){
      const count=fixed(0);
      if(!Number.isInteger(count)||count<1||count>8)throw Error('Invalid math input count.');
      const args=Array.from({length:count},(_,i)=>vec(i+1));
      return ()=>args.slice(1).reduce((v,r)=>pair(v,r(),fn),args[0]());
    }
    if(op==='mathAbs'||op==='mathNeg'){
      const x=vec(1);return ()=>x().map(v=>op==='mathAbs'?Math.abs(v):-v);
    }
    if(op==='mathDistance'){
      const a=vec(1),b=vec(2);return ()=>[Math.hypot(...pair(a(),b(),(x,y)=>x-y))];
    }
    if(op==='sceneObjectLocalTransformExtractionComponent'&&tag===100){
      const obj=input(1),target=this.target(obj.owner);
      if(obj.input||this.kind(obj.owner)!=='sceneObject'||!target)throw Error('Missing scene object.');
      const sink=this.sink(target,'group.position');
      if(sink)return this.read(this.input(sink,101),depth+1);
      const v=JSON.parse(target.properties_json).transform;
      const pos=constant([v?.x,v?.y,v?.z]);return ()=>pos;
    }
    if(op==='scalarEqToleranceOperator'){
      const a=num(1),b=num(2),tol=num(3);
      return ()=>[Number(Math.abs(a()-b())<=tol())];
    }
    if(['binaryScalarAtanOperatorV2','binaryScalarLtOperator','binaryScalarGtOperator','binaryBoolAndOperator'].includes(op)){
      const a=num(1),b=num(2);
      return ()=>{
        const x=a(),y=b();
        return [op==='binaryScalarAtanOperatorV2'?Math.atan2(x,y):Number(op==='binaryScalarLtOperator'?x<y:op==='binaryScalarGtOperator'?x>y:!!x&&!!y)];
      };
    }
    if(op==='IfThenElseOperator'){
      const flag=num(1),yes=vec(2),no=vec(3);
      return ()=>{const a=yes(),b=no();return flag()?a:b;};
    }
    if(op==='expSmoothScalar'){
      const x=num(1),damping=num(2);
      let last=NaN;
      return ()=>{
        const v=x(),ms=damping();
        last=!this.frame||!Number.isFinite(last)||ms<=0?v:last+(v-last)*-Math.expm1(-1000*this.dt/ms);
        return [last];
      };
    }
    if(op==='pulse'&&(tag===100||tag===101)){
      const flag=num(1);let previous=false;
      return ()=>{
        const active=!!flag(),changed=active!==(!!this.frame&&previous);
        previous=active;return [Number(changed&&active===(tag===100))];
      };
    }
    if(op==='delay'){
      const fire=num(1),duration=num(2);let due:number[]=[];
      return ()=>{
        if(!this.frame)due=[];
        const now=this.liveSeconds??this.frame;
        if(fire()){
          const delay=duration();
          if(Number.isFinite(delay))due.push(now+(this.liveSeconds===undefined?Math.ceil(delay/this.dt):delay));
        }
        const ready=due.some(v=>v<=now);
        if(ready)due=due.filter(v=>v>now);
        return [Number(ready)];
      };
    }
    if(op==='toggle'){
      const flip=num(1),on=num(2),off=num(3);let enabled=false;
      return ()=>{
        if(!this.frame)enabled=false;
        if(flip())enabled=!enabled;
        if(on())enabled=true;
        if(off())enabled=false;
        return [Number(enabled)];
      };
    }
    if(op==='group.animation'&&tag===1001){
      const play=num(101),reverse=num(103),reset=num(104),stop=num(105),duration=num(102);
      let phase=0,speed=0;
      return ()=>{
        if(!this.frame){phase=0;speed=0;}
        const dt=duration();
        phase=Math.min(1,Math.max(0,phase+speed*(dt>0?this.dt/dt:1)));
        if(play())speed=1;
        if(reverse())speed=-1;
        if(reset()){phase=0;speed=0;}
        if(stop())speed=0;
        return [phase];
      };
    }
    if(op==='group.transition'||op==='mathMix'){
      const blend=op==='mathMix';
      const a=vec(blend?1:102),b=vec(blend?2:103),t=num(blend?3:101),curve=blend?0:fixed(104);
      transitionProgress(.5,curve);
      return ()=>{
        const x=a(),y=b(),f=blend?t():transitionProgress(t(),curve);
        return f===0?x:f===1?y:pair(x,y,(l,r)=>l+f*(r-l));
      };
    }
    throw Error('Unsupported recorded motion patch '+op+'.');
  }
}
