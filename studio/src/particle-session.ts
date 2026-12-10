import type {CompatibilityCore} from './core';
import type {ParticleConfigFields,ParticleEmitterState,ParticleRandomState,ParticleResolvedConfig,ParticleRecord,ParticleSpawnOverrides} from './particle-types';

export interface ParticleDefinition {id:string;name:string;source:ParticleConfigFields;billboarding:boolean}
export interface ParticleFrame {id:string;worldSpace:boolean;particles:ParticleRecord[];records:number[][];births:number;removals:number}
export interface ParticleEditResult {id:string;worldSpace:boolean;removed:number;deaths:ParticleRecord[]}
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
type Emitter={definition:ParticleDefinition;settings:ParticleResolvedConfig;state:ParticleEmitterState;
 activeRate:number;patch?:ParticleSpawnOverrides};

/** One effect clock and generator. The supplied emitter order is explicit:
 * original effect scheduling/entropy have not yet been recovered. */
export class ParticleSession {
 private entries:Emitter[]=[];
 private random!:ParticleRandomState;
 private clock=0;
 private definitions:ParticleDefinition[];
 private initialClock:number;
 private patchConfigs=new Map<string,{values:string;settings:ParticleResolvedConfig}>();
 constructor(private core:CompatibilityCore,definitions:ParticleDefinition[],private readonly seed:number,nowNs=0){
  if(!Number.isSafeInteger(nowNs)||nowNs<0)throw new Error('Invalid particle session clock.');
  if(new Set(definitions.map(d=>d.id)).size!==definitions.length)throw new Error('Duplicate emitter identifiers.');
  this.definitions=structuredClone(definitions);this.initialClock=nowNs;this.initialize(nowNs);
 }
 private initialize(nowNs:number){
  this.clock=nowNs;this.random=this.core.particleRandomSeed(this.seed);this.entries=[];
  this.patchConfigs.clear();
  for(const input of this.definitions){
   const definition=structuredClone(input),settings=this.core.particleConfig(definition.source);
   const initialized=this.core.particleInitialize({lifetime:settings.config.lifetime,warmup_ms:settings.warmup_ms,
    rate:settings.rate,now_ns:nowNs,random:this.random});
   this.entries.push({definition,settings,state:initialized.state,activeRate:settings.rate});this.random=initialized.random;
  }
 }
 reset(){this.initialize(this.initialClock);}
 /** Apply compiled emitter settings at the current simulation clock. Original
  * 146243a70 updates configuration before clearing on a world-space change.
  * Billboard changes require separate camera/orientation work and reject here. */
 applyDefinitions(definitions:readonly ParticleDefinition[],emitDeaths=false):ParticleEditResult[]{
  if(definitions.length!==this.entries.length||new Set(definitions.map(d=>d.id)).size!==definitions.length)
   throw new Error('Live particle edits must retain every emitter identifier.');
  const byId=new Map(definitions.map(d=>[d.id,d]));
  const results:ParticleEditResult[]=[];
  const next=this.entries.map(entry=>{
   const supplied=byId.get(entry.definition.id);
   if(!supplied)throw new Error('Live particle edits cannot replace emitters.');
   if(supplied.billboarding!==entry.definition.billboarding)throw new Error('Live billboard changes are not yet supported.');
   const definition=structuredClone(supplied);
   const source=entry.patch?{...definition.source,...entry.patch}:definition.source;
   const applied=this.core.particleConfigApply({source,previous_rate:entry.activeRate,
    state:entry.state,now_ns:this.clock});
   // Keep the session usable if an out-of-domain negative rate would be retained
   // by native apply before its finalizer clamps the resolved rate to zero.
   if(applied.state.current_rate<0)throw new Error('Live particle rate must be nonnegative.');
   const clear=applied.settings.world_space!==entry.settings.world_space
    ?this.core.particleClear({state:applied.state,emit_deaths:emitDeaths}):{state:applied.state,removed:0,deaths:[]};
   results.push({id:definition.id,worldSpace:applied.settings.world_space,removed:clear.removed,deaths:clear.deaths});
   const settings=entry.patch?this.core.particleConfig(definition.source):applied.settings;
   return {definition,settings,state:clear.state,activeRate:applied.settings.rate,patch:entry.patch};
  });
  // Validation and every operation finish before settings/state/events commit.
  this.patchConfigs.clear();
  this.entries=next;this.definitions=next.map(entry=>structuredClone(entry.definition));return results;
 }
 step(nowNs:number,worldMatrices:ReadonlyMap<string,readonly number[]>,patches?:ReadonlyMap<string,ParticleSpawnOverrides>):ParticleFrame[]{
  if(!Number.isSafeInteger(nowNs)||nowNs<this.clock)throw new Error('Particle clock must advance monotonically in exact nanoseconds.');
  let random=this.random;const states:Pick<Emitter,'state'|'activeRate'|'patch'>[]=[],frames:ParticleFrame[]=[];
  for(const {definition,settings,state,activeRate} of this.entries){
   const supplied=worldMatrices.get(definition.id);
   if(!supplied||supplied.length!==16||supplied.some(n=>!Number.isFinite(n)))throw new Error('Missing or invalid emitter world transform.');
   const matrix=settings.world_space?Array.from(supplied,Math.fround):identity;
   const override=patches?.get(definition.id);
   let spawn=settings;
   if(override){
    const values=JSON.stringify(override);
    const cached=this.patchConfigs.get(definition.id);
    if(cached?.values===values)spawn=cached.settings;
    else{
     spawn=this.core.particleConfig({...definition.source,...override});
     this.patchConfigs.set(definition.id,{values,settings:spawn});
    }
   }
   const {config,gravity,warmup_ms,rate,delta}=spawn;
   const current=rate===activeRate?state:this.core.particleConfigApply({
    source:{...definition.source,...override},previous_rate:activeRate,state,now_ns:nowNs,
   }).state;
   const result=this.core.particleSeededTick({config,gravity,warmup_ms,rate,delta,state:current,now_ns:nowNs,random,
    spawn_transforms:[{matrix,keep_basis:definition.billboarding}]});
   const particles=result.tick.state.particles;
   const records=this.core.particleRender(particles.map(p=>({position:p.particle.position,scale:p.scale,
    color_hsva:p.color_hsva,rotation:p.particle.rotation,basis:p.basis,billboarding:definition.billboarding})));
   frames.push({id:definition.id,worldSpace:settings.world_space,particles,records,births:result.tick.births,removals:result.tick.removals});
   states.push({state:result.tick.state,activeRate:rate,patch:override});random=result.random;
  }
  // Commit all emitters together. A rejected later emitter cannot advance RNG or clocks.
  this.entries.forEach((entry,i)=>{Object.assign(entry,states[i]);});this.random=random;this.clock=nowNs;
  return frames;
 }
 snapshot(){return structuredClone({clock:this.clock,random:this.random,emitters:this.entries.map(e=>({id:e.definition.id,state:e.state}))});}
}

/** Original346-byte block146247615..14624776f:2635 captured results bit exact.
 * Matrix service routing is supplied by the host camera; complete native draw
 * execution and original camera-mode selection remain separate work. */
export function particleProjectedDepth(position:readonly number[],view:readonly number[],projection:readonly number[]):number {
 const f=Math.fround,mul=(a:number,b:number)=>f(f(a)*f(b)),add=(a:number,b:number)=>f(a+b);
 const row=(r:number)=>{
  const v=[0,1,2,3].map(c=>add(add(add(mul(view[c*4],projection[r]),mul(view[c*4+1],projection[r+4])),
   mul(view[c*4+2],projection[r+8])),mul(view[c*4+3],projection[r+12])));
  return add(add(mul(position[2],v[2]),v[3]),add(mul(position[1],v[1]),mul(position[0],v[0])));
 };
 return f(row(2)/row(3));
}
