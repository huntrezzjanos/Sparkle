import type {PatchTerm} from './patch-material';
import {mirroredProgress} from './animation-progress';

const signals=new Set(['panOffset','timeDriver','edgePulse','sampleRandom','runtimeSeconds','scriptScalar','blockScalar','blinkCount','faceRotation','expSmooth',
  'eventInput','booleanDelay','pulseDelay','toggle','triggeredDriver','transitionProgress']);
export const isPatchSignal=(op:string)=>signals.has(op);
type Uniform={value:number|number[]};

// The original Transition group stores these labels, in this order, on
// both its Curve input and the inner Sampler. The v181 sampler uses
// x * (x² - sin(pi*x)) for overshoot and four quadratic pieces for bounce.
export const transitionLabels=['Linear',...['Sinusoidal','Quadratic','Cubic','Quartic','Quintic',
  'Exponential','Circular','Overshoot','Elastic','Bounce'].flatMap(name=>['In','Out','In-Out'].map(mode=>name+' '+mode))];
function bounceOut(x:number){
  if(x<4/11)return 7.5625*x*x;
  if(x<8/11)return 9.075*x*x-9.9*x+3.4;
  if(x<.9)return 12.066481994459833*x*x-19.63545706371191*x+8.898060941828255;
  return 10.8*x*x-20.52*x+10.72;
}
export function transitionProgress(value:number,curve:number){
  const t=Math.min(1,Math.max(0,value));
  if(!Number.isInteger(curve)||curve<0||curve>=transitionLabels.length)throw Error('Unsupported transition curve.');
  if(curve===0||t===0||t===1)return t;
  const family=Math.floor((curve-1)/3),mode=(curve-1)%3;
  const easeIn=(x:number)=>family===0?1-Math.cos(x*Math.PI/2):
    family<=4?Math.pow(x,family+1):family===5?Math.pow(2,10*(x-1)):
    family===6?1-Math.sqrt(1-x*x):family===7?x*(x*x-Math.sin(Math.PI*x)):
    family===8?Math.sin(6.5*Math.PI*x)*Math.pow(2,10*(x-1)):1-bounceOut(1-x);
  if(mode===0)return easeIn(t);
  if(mode===1)return 1-easeIn(1-t);
  return t<.5?easeIn(2*t)/2:1-easeIn(2-2*t)/2;
}

// Time drivers and event-triggered random values belong to the effect, so they
// advance once per tick even when the shader samples them at several UVs.
export class PatchSignals {
  readonly uniforms=new Map<number,Uniform>();
  private ticks:((delta:number,reset:boolean,seconds:number)=>void)[]=[];
  private panInputs:{value:number[];tapReset:boolean}[]=[];
  private scriptInputs:{name:string;uniform:Uniform}[]=[];
  private blinkInputs:Uniform[]=[];
  private rotationInputs:{axis:'x'|'y'|'z';uniform:Uniform}[]=[];
  private eventInputs=new Map<string,Uniform[]>();
  private changedAt=new Map<number,number>();
  private scalarReaders=new Map<number,()=>number>();
  private last?:number;
  private dirty=true;
  get handlesPan(){return this.panInputs.length>0;}
  get handlesTap(){return this.eventInputs.has('tap')||this.panInputs.some(p=>p.tapReset);}
  get handlesGestures(){return ['pan','rotate','pinch','longPress'].some(k=>this.eventInputs.has(k));}
  get usesBlink(){return this.blinkInputs.length>0;}
  get usesFacePose(){return this.rotationInputs.length>0;}
  constructor(terms:PatchTerm[],blockInputs?:ReadonlyMap<string,(seconds:number)=>number>){
    const values=this.scalarReaders;
    const scalar=(id:number):(()=>number)=>{
      const existing=values.get(id);
      if(existing)return existing;
      const t=terms[id],args=t.args??[],uniform=this.uniforms.get(id);
      if(t.width!==1)throw Error('Expected a scalar patch signal.');
      let sample:()=>number;
      if(uniform)sample=()=>uniform.value as number;
      else if(t.op==='constant')sample=()=>t.values![0];
      else if(t.op==='ifElse'){
        const condition=scalar(args[0]),yes=scalar(args[1]),no=scalar(args[2]);
        sample=()=>condition()?yes():no();
      }
      else if(t.op==='swizzle'&&terms[args[0]].op==='panOffset'&&['x','y','r','g'].includes(t.key??'')){
        const value=this.uniforms.get(args[0])!.value as number[];
        const channel=t.key==='x'||t.key==='r'?0:1;sample=()=>value[channel];
      }else{
        const ops:Record<string,(x:number,y:number)=>number>={
          add:(x,y)=>x+y,sub:(x,y)=>x-y,mul:(x,y)=>x*y,div:(x,y)=>x/y,
          mod:(x,y)=>x-y*Math.floor(x/y),min:Math.min,max:Math.max,less:(x,y)=>Number(x<y)
        };
        const op=ops[t.op];
        if(!op)throw Error('Unsupported time or event input '+t.op+'.');
        const left=scalar(args[0]),right=scalar(args[1]);sample=()=>op(left(),right());
      }
      values.set(id,sample);return sample;
    };
    for(const [id,t] of terms.entries()){
      if(!isPatchSignal(t.op))continue;
      const args=t.args??[],config=t.values??[],uniform:Uniform={value:0};
      this.uniforms.set(id,uniform);
      if(t.op==='eventInput'){
        const list=this.eventInputs.get(t.key!)??[];
        list.push(uniform);this.eventInputs.set(t.key!,list);
      }else if(t.op==='transitionProgress'){
        const progress=scalar(args[0]);
        this.ticks.push(()=>{uniform.value=transitionProgress(progress(),config[0]);});
      }else if(t.op==='toggle'){
        const flip=scalar(args[0]),on=scalar(args[1]),off=scalar(args[2]);
        this.ticks.push((_delta,reset,seconds)=>{
          if(reset)uniform.value=0;
          const event=off()?2:on()?1:flip()?0:-1;
          if(event<0)return;
          const next=event===0?Number(!uniform.value):Number(event===1);
          if(next!==uniform.value)this.changedAt.set(id,this.changedAt.get(args[event])??(reset?0:seconds));
          uniform.value=next;
        });
      }else if(t.op==='pulseDelay'){
        const pulse=scalar(args[0]),delay=scalar(args[1]);
        let queue:number[]=[];
        this.ticks.push((_delta,reset,seconds)=>{
          if(reset)queue=[];
          uniform.value=0;
          if(pulse()){
            const wait=delay();
            if(Number.isFinite(wait)&&wait>=0)queue.push((this.changedAt.get(args[0])??(reset?0:seconds))+wait);
          }
          if(!queue.length)return;
          queue=queue.filter(time=>{
            if(time>seconds)return true;
            uniform.value=1;this.changedAt.set(id,time);return false;
          });
        });
      }else if(t.op==='booleanDelay'){
        const input=scalar(args[0]),delay=scalar(args[1]);
        let previous=false;
        const queue:{time:number;state:boolean}[]=[];
        this.ticks.push((_delta,reset,seconds)=>{
          if(reset){queue.length=0;previous=false;uniform.value=0;}
          const state=!!input();
          if(state!==previous){
            const wait=delay();
            if(Number.isFinite(wait)&&wait>=0)queue.push({time:(reset?0:seconds)+wait,state});
            previous=state;
          }
          while(queue.length&&queue[0].time<=seconds){
            const event=queue.shift()!;
            uniform.value=Number(event.state);this.changedAt.set(id,event.time);
          }
        });
      }else if(t.op==='triggeredDriver'){
        const play=scalar(args[0]),duration=scalar(args[1]),reverse=scalar(args[2]),clear=scalar(args[3]);
        let playing=false,backward=false,phase=0;
        this.ticks.push((delta,reset,seconds)=>{
          if(reset){playing=false;backward=false;phase=0;}
          const period=duration();
          if(!Number.isFinite(period)||period<=0)return;
          const start=!!play(),rewind=!!clear(),flip=!!reverse();
          // Reset and Play are often driven by the same pulse. Reset first
          // so a second tap starts a fresh animation rather than stopping it.
          if(rewind){phase=0;playing=false;backward=false;}
          if(start){playing=true;backward=false;}
          if(flip){backward=true;playing=true;}
          if(playing){
            const event=flip?args[2]:args[0];
            const elapsed=start||flip?seconds-(this.changedAt.get(event)??(reset?0:seconds)):delta;
            phase=Math.max(0,Math.min(1,phase+(backward?-1:1)*Math.max(0,elapsed)/period));
            if(backward?phase===0:phase===1)playing=false;
          }
          uniform.value=phase;
        });
      }else if(t.op==='blockScalar'){
        const source=blockInputs?.get(t.key!);
        if(!source||t.width!==1)throw Error('Missing block input signal.');
        this.ticks.push((_delta,_reset,seconds)=>{
          const value=source(seconds);
          if(Number.isFinite(Math.fround(value)))uniform.value=value;
        });
      }else if(t.op==='scriptScalar'){
        this.scriptInputs.push({name:t.key!,uniform});
      }else if(t.op==='runtimeSeconds'){
        this.ticks.push((_delta,_reset,seconds)=>{uniform.value=seconds;});
      }else if(t.op==='panOffset'){
        const value=[0,0];uniform.value=value;this.panInputs.push({value,tapReset:config[0]===1});
      }else if(t.op==='blinkCount'){
        this.blinkInputs.push(uniform);
      }else if(t.op==='faceRotation'){
        if(t.key!=='x'&&t.key!=='y'&&t.key!=='z')throw Error('Invalid face rotation axis.');
        this.rotationInputs.push({axis:t.key,uniform});
      }else if(t.op==='expSmooth'){
        const input=scalar(args[0]),dampingMs=config[0];
        this.ticks.push((delta,reset)=>{
          const target=input();
          if(!Number.isFinite(target))return;
          if(reset||dampingMs===0)uniform.value=target;
          else {
            const previous=uniform.value as number;
            uniform.value=previous+(target-previous)*-Math.expm1(-delta*1000/dampingMs);
          }
        });
      }else if(t.op==='timeDriver'){
        let phase=0,previousBlink=0;
        const duration=scalar(args[0]),enabled=scalar(args[1]);
        const pulseCount=args.length===3?scalar(args[2]):undefined;
        this.ticks.push((delta,reset)=>{
          const currentBlink=pulseCount?.()??0,blinked=currentBlink!==previousBlink;
          previousBlink=currentBlink;
          if(reset||blinked)phase=0;
          const period=duration();
          if(!blinked&&enabled()&&period>0&&Number.isFinite(period))phase+=delta/period;
          uniform.value=mirroredProgress(phase,1,config[0]===1,config[1]===1);
        });
      }else if(t.op==='edgePulse'){
        let previous=false;
        const input=scalar(args[0]),rising=!!config[0];
        this.ticks.push((_delta,reset,seconds)=>{
          if(reset)previous=false;
          const active=!!input();
          uniform.value=Number(active!==previous&&active===rising);previous=active;
          if(uniform.value){
            const source=terms[args[0]],pair=source.args;
            const fromStart=source.op==='less'&&pair&&terms[pair[1]].op==='runtimeSeconds'&&
              terms[pair[0]].op==='constant'&&terms[pair[0]].values?.[0]===0;
            this.changedAt.set(id,this.changedAt.get(args[0])??(reset||fromStart?0:seconds));
          }
        });
      }else{
        const pulse=scalar(args[0]),lower=scalar(args[1]),upper=scalar(args[2]);
        this.ticks.push((_delta,reset)=>{
          if(reset||pulse()){const lo=lower();uniform.value=lo+Math.random()*(upper()-lo);}
        });
      }
    }
    for(const term of terms)if(term.op==='tapCounter'&&term.args?.length)scalar(term.args[0]);
  }
  scalar(id:number){return this.scalarReaders.get(id)?.();}
  faceRotation(pose?:{x:number;y:number;z:number}){
    for(const {axis,uniform} of this.rotationInputs){
      const value=pose?.[axis]??0;
      uniform.value=Number.isFinite(value)?value:0;
    }
    if(this.rotationInputs.length)this.dirty=true;
  }
  event(name:string,on:boolean){
    for(const input of this.eventInputs.get(name)??[]){
      if(input.value!==Number(on)){input.value=Number(on);this.dirty=true;}
    }
  }
  trackedBlink(count:number){
    if(!Number.isSafeInteger(count)||count<0)return;
    for(const input of this.blinkInputs)if(input.value!==count){input.value=count;this.dirty=true;}
  }
  pan(x:number,y:number){
    if(!Number.isFinite(x)||!Number.isFinite(y))return;
    for(const {value} of this.panInputs){value[0]=x;value[1]=y;}
    this.dirty=true;
  }
  scriptScalars(values:ReadonlyMap<string,number>){
    for(const {name,uniform} of this.scriptInputs)uniform.value=values.get(name)??0;
    if(this.scriptInputs.length)this.dirty=true;
  }
  tap(){
    this.event('tap',true);
    for(const {value,tapReset} of this.panInputs)if(tapReset){value[0]=0;value[1]=0;}
    this.dirty=true;
  }
  restart(){
    this.last=undefined;
    for(const key of ['tap','pan','pinch','rotate','longPress'])this.event(key,false);
    this.pan(0,0);
  }
  step(seconds:number){
    if(!this.ticks.length||!Number.isFinite(seconds))return;
    seconds=Math.max(0,seconds);
    if(seconds===this.last&&!this.dirty)return;
    const reset=this.last===undefined||seconds<this.last;
    const delta=reset?seconds:seconds-this.last!;
    this.changedAt.clear();
    for(const tick of this.ticks)tick(delta,reset,seconds);
    for(const pulse of this.eventInputs.get('tap')??[])pulse.value=0;
    this.last=seconds;this.dirty=false;
  }
}
