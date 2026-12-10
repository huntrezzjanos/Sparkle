import type {SceneNode} from './core';
import type {ParticleConfigFields} from './particle-types';
import type {ParticleDefinition} from './particle-session';

/** Source getter -> exporter1411e8e00 -> compiled config. Original exporter
 * rounds these doubles to f32; this does not infer omitted source defaults. */
export const particleScalarControls=[
 {source:'emitter.spawnRate',runtime:'birthratePerSec',label:'Birthrate · particles/s',step:'1'},
 {source:'emitter.spawnRateDelta',runtime:'birthratePerSecDelta',label:'Birthrate variation · %',step:'1'},
 {source:'emitter.lifetime',runtime:'lifetimeInSeconds',label:'Lifetime · seconds',step:'0.1'},
 {source:'emitter.lifetimeDelta',runtime:'lifetimeInSecondsPercentageDelta',label:'Lifetime variation · %',step:'1'},
 {source:'emitter.scale',runtime:'scale',label:'Particle scale',step:'0.001'},
 {source:'emitter.scaleDelta',runtime:'scaleDelta',label:'Scale variation · %',step:'1'},
] as const;
export const particleMotionScalarControls=[
 {source:'emitter.innerRadius',runtime:'innerRadius',label:'Inner radius',step:'0.001'},
 {source:'emitter.outerRadius',runtime:'outerRadius',label:'Outer radius',step:'0.001'},
 {source:'emitter.velocity',runtime:'initialVelocityMagnitude',label:'Initial speed',step:'0.01'},
 {source:'emitter.velocityDelta',runtime:'initialVelocityMagnitudePercentageDelta',label:'Speed variation · %',step:'1'},
] as const;
export interface ParticleNumberControl {
 source:string;runtime:string;label:string;step:string;min?:number;
 axis?:'x'|'y'|'z';group?:string;conversion:'float'|'degrees';
}
const angleGroups=[
 ['initialRotation','initialRotation','Initial rotation · degrees'],
 ['initialRotationDelta','initialRotationDelta','Rotation variation · degrees'],
 ['rotationalVelocity','rotationalVelocity','Angular velocity · degrees/s'],
 ['rotationalVelocityDelta','rotationalVelocityDelta','Angular velocity variation · degrees/s'],
 ['velocityAngle','initialVelocityAngle','Velocity direction · degrees'],
 ['velocityAngleDelta','initialVelocityAngleDelta','Direction variation · degrees'],
] as const;
export const particleAngleControls:readonly ParticleNumberControl[]=angleGroups.flatMap(([source,runtime,group])=>
 (['x','y','z'] as const).map(axis=>({source:`emitter.${source}${axis.toUpperCase()}`,runtime,axis,group,
  label:`${group} ${axis.toUpperCase()}`,step:'1',conversion:'degrees' as const})));
export const particleNumberControls:readonly ParticleNumberControl[]=[
 ...[...particleScalarControls,...particleMotionScalarControls].map(c=>({...c,min:0,conversion:'float' as const})),
 ...particleAngleControls,
];
// Original v181 constant148b194b0 = little-endian35fa8e3c. Both operations round.
const radiansPerDegree=new Float32Array(new Uint32Array([0x3c8efa35]).buffer)[0];
export function particleControlValue(control:ParticleNumberControl,value:unknown):number{
 if(typeof value!=='number'||!Number.isFinite(value)||(control.min!==undefined&&value<control.min)||!Number.isFinite(Math.fround(value)))
  throw new Error(`${control.label} must be a finite ${control.min===0?'nonnegative ':''}number within the supported float range.`);
 return control.conversion==='degrees'?Math.fround(Math.fround(value)*radiansPerDegree):Math.fround(value);
}
export interface ParticleBinding {name:string;source:Record<string,unknown>;compiled:{config:ParticleConfigFields;billboarding:boolean}}
export function particleDefinition(node:SceneNode,entry:ParticleBinding):ParticleDefinition{
 const properties=JSON.parse(node.properties_json) as Record<string,unknown>;
 const config:Record<string,unknown>={...structuredClone(entry.compiled.config)};
 const controls=new Map(particleNumberControls.map(c=>[c.source,c]));
 for(const key of new Set([...Object.keys(properties),...Object.keys(entry.source)])){
  if(!key.startsWith('emitter.')&&!['isDragActive','isForceActive','isWarmupActive','particlePrefabIdentifier','particlePrefabHash'].includes(key))continue;
  if(typeof properties[key]==='number'&&typeof entry.source[key]==='number'
    ?Object.is(properties[key],entry.source[key]):JSON.stringify(properties[key])===JSON.stringify(entry.source[key]))continue;
  const control=controls.get(key);
  if(!control)throw new Error(`${node.name}: the edited ${key} is not yet supported by the preserved compiled adapter.`);
  const value=particleControlValue(control,properties[key]);
  if(control.axis){
   config[control.runtime]={modelName:'Vector3',...(config[control.runtime] as Record<string,unknown>|undefined),[control.axis]:value};
  }else config[control.runtime]=value;
 }
 return {id:node.id,name:node.name,source:config as ParticleConfigFields,billboarding:entry.compiled.billboarding};
}
