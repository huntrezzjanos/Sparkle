import type {PatchTerm} from './patch-material';
import {mirroredProgress} from './animation-progress';

const signals=new Set(['panOffset','timeDriver','edgePulse','sampleRandom','runtimeSeconds','scriptScalar','blinkCount','expSmooth']);
export const isPatchSignal=(op:string)=>signals.has(op);
type Uniform={value:number|number[]};

// Time drivers and event-triggered random values belong to the effect, so they
// advance once per tick even when the shader samples them at several UVs.
export class PatchSignals {
  readonly uniforms=new Map<number,Uniform>();
  private ticks:((delta:number,reset:boolean,seconds:number)=>void)[]=[];
  private panInputs:{value:number[];tapReset:boolean}[]=[];
  private scriptInputs:{name:string;uniform:Uniform}[]=[];
  private blinkInputs:Uniform[]=[];
  private scalarReaders=new Map<number,()=>number>();
  private last?:number;
  private dirty=true;
  get handlesPan(){return this.panInputs.length>0;}
  get handlesTap(){return this.panInputs.some(p=>p.tapReset);}
  get usesBlink(){return this.blinkInputs.length>0;}
  constructor(terms:PatchTerm[]){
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
      if(t.op==='scriptScalar'){
        this.scriptInputs.push({name:t.key!,uniform});
      }else if(t.op==='runtimeSeconds'){
        this.ticks.push((_delta,_reset,seconds)=>{uniform.value=seconds;});
      }else if(t.op==='panOffset'){
        const value=[0,0];uniform.value=value;this.panInputs.push({value,tapReset:config[0]===1});
      }else if(t.op==='blinkCount'){
        this.blinkInputs.push(uniform);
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
        this.ticks.push((_delta,reset)=>{
          if(reset)previous=false;
          const active=!!input();
          uniform.value=Number(active!==previous&&active===rising);previous=active;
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
    for(const {value,tapReset} of this.panInputs)if(tapReset){value[0]=0;value[1]=0;}
    this.dirty=true;
  }
  restart(){this.last=undefined;this.pan(0,0);}
  step(seconds:number){
    if(!this.ticks.length||!Number.isFinite(seconds))return;
    seconds=Math.max(0,seconds);
    if(seconds===this.last&&!this.dirty)return;
    const reset=this.last===undefined||seconds<this.last;
    const delta=reset?seconds:seconds-this.last!;
    for(const tick of this.ticks)tick(delta,reset,seconds);
    this.last=seconds;this.dirty=false;
  }
}
