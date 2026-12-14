import {particleControlValue,particleNumberControls} from './particle-authoring';
import type {ParticleConfigFields} from './particle-types';
type Row=Record<string,any>;

export function finite133(v:any):number{
  if(typeof v!=='number'||!Number.isFinite(Math.fround(v)))throw Error('Expected a finite v133 value.');
  return v;
}

/** Shared authoring and FBFX translation. Decimal angles in the Inspector
 * become float32 radians. Disabled forces and drag ignore retained values. */
export function particle133(n:Row){
  const val=(k:string)=>finite133(n['emitter.'+k]);
  if(val('emissionType')!==2||val('spaceType')!==0||typeof n['emitter.billboarding']!=='boolean'||
    n.isWarmupActive||val('opticalFlowSensitivity')!==0||val('innerRadius')||val('outerRadius')||
    ['min','max'].some(prefix=>['X','Y','Z','W'].some((a,i)=>val(prefix+'Color'+a)!==[1,0,1,1][i])))
    throw Error('Unverified particle volume, color or warmup on '+n.name+'.');
  const config:Row={modelName:'sceneParticleEmitterConfig',particleTypeDescriptions:[],
    colorModulationHSVA:{modelName:'Vector4'},colorModulationHSVADelta:{modelName:'Vector4'}};
  for(const control of particleNumberControls){
    const num=particleControlValue(control,n[control.source]);
    if(control.axis){
      const v=config[control.runtime]??={modelName:'Vector3'};
      if(num!==0)v[control.axis]=num;
    }else if(num!==0)config[control.runtime]=num;
  }
  if(n.isDragActive)for(const k of ['linearDamping','linearDampingDelta','rotationalDamping','rotationalDampingDelta']){
    const v=Math.fround(val(k));
    if(v!==0)config[k.replace(/Delta$/,'PercentageDelta')]=v;
  }
  const vector=(key:string,get:(a:string)=>number)=>{
    const vector:Row={modelName:'Vector3'};
    for(const a of ['X','Y','Z']){
      const value=Math.fround(get(a));
      if(value)vector[a.toLowerCase()]=value;
    }
    config[key]=vector;
  };
  vector('gravity',a=>n.isForceActive?val('gravity'+a):0);
  vector('position',a=>(val('maxPosition'+a)+val('minPosition'+a))/2);
  vector('positionDelta',a=>(val('maxPosition'+a)-val('minPosition'+a))/2);
  return {config:config as ParticleConfigFields,billboarding:n['emitter.billboarding'],materialIdentifier:n.materialIdentifier,
    ...(n.particlePrefabIdentifier?{particlePrefabIdentifier:n.particlePrefabIdentifier}:{})};
}
