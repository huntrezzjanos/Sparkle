import type {Project} from './core';
import {authoredPointRange} from './point-light-range';
import {
  MixedPointAttenuation,
  packSparkPointAttenuation,
  sharedPackedAttenuation,
  type SparkPointAttenuation,
} from './spark-point-attenuation';

/** Captured construction default for omitted compiled `pointLightSource.intensity`.
 * Point model constructor `0x141bdca60` (size `0x1e8`) writes the double pair
 * `(1.0, 1.0)` from `0x148ad7ac0` into model+0x1c0/+0x1c8 (intensity +
 * attenuationConstant). Receipt:
 * `evidence/compiled-point-light-intensity-default-2026-10-30.json`.
 * Static instruction evidence only; not a guarded native constructor execution. */
export const CAPTURED_POINT_LIGHT_INTENSITY_DEFAULT=1;

/** Constructor defaults for omitted attenuation.x/.y (constant/linear).
 * evidence/locate-prayer-attenuation-decay-2026-10-30.json. */
export const CAPTURED_POINT_ATTENUATION_CONSTANT_DEFAULT=1;
export const CAPTURED_POINT_ATTENUATION_LINEAR_DEFAULT=0;

export type PointLightBinding={
  name:string;
  identifier:string;
  previewNodeId:string;
  color:number[];
  intensity:number;
  intensitySource:'explicit'|'captured-constructor-default';
  attenuation:SparkPointAttenuation;
  packedAttenuation:[number,number,number];
};

function argb(value:unknown):number[]{
  // Source schema 181 writes point_light_source_model.color as an ARGB hex
  // string (for example "0xff002fff"); compiled fbfx stores packed integers.
  // Decode both observed wire representations without coercing arbitrary text.
  const packed=typeof value==='number'
    ?value
    :typeof value==='string'&&/^0x[0-9a-f]{8}$/i.test(value)
      ?Number.parseInt(value.slice(2),16)
      :NaN;
  if(!Number.isSafeInteger(packed)||packed<0||packed>0xffffffff){
    throw new Error('Explicit packed ARGB light color required');
  }
  return [((packed>>>16)&255)/255,((packed>>>8)&255)/255,(packed&255)/255,((packed>>>24)&255)/255];
}

function finiteIntensity(value:unknown):number{
  if(typeof value!=='number'||!Number.isFinite(value)||!Number.isFinite(Math.fround(value))){
    throw new Error('Explicit finite light intensity required');
  }
  return value;
}

function finiteComponent(value:unknown,label:string):number{
  if(typeof value!=='number'||!Number.isFinite(value)||!Number.isFinite(Math.fround(value))){
    throw new Error(`Explicit finite attenuation.${label} required`);
  }
  return value;
}

/** Parse authored Vector3 attenuation; omitted x/y → constructor defaults (1,0). */
export function authoredPointAttenuation(value:unknown):SparkPointAttenuation{
  if(!value||typeof value!=='object'||Array.isArray(value)){
    throw new Error('pointLightSource attenuation Vector3 required');
  }
  const entry=value as Record<string,unknown>;
  if(entry.modelName!=='Vector3')throw new Error('pointLightSource attenuation must be Vector3');
  return {
    constant:Object.hasOwn(entry,'x')
      ?finiteComponent(entry.x,'x')
      :CAPTURED_POINT_ATTENUATION_CONSTANT_DEFAULT,
    linear:Object.hasOwn(entry,'y')
      ?finiteComponent(entry.y,'y')
      :CAPTURED_POINT_ATTENUATION_LINEAR_DEFAULT,
    quadratic:Object.hasOwn(entry,'z')
      ?finiteComponent(entry.z,'z')
      :(()=>{throw new Error('pointLightSource attenuation.z (quadratic) required');})(),
  };
}

/** Host admission of compiled point lights using the captured omitted-intensity default.
 * Attenuation Vector3.z is quadratic; omitted x/y keep constructor defaults (1,0).
 * THREE.PointLight decay cannot express Spark 1/(c+l*d+q*d^2) — see
 * evidence/locate-prayer-attenuation-decay-2026-10-30.json. Viewport sets decay=0
 * and, for shared and per-light Spark point attenuation, patches
 * MeshStandard/MeshPhong getPointLightInfo to the recovered light-inputs formula. */
export class PointLightRuntime {
  readonly lights:PointLightBinding[]=[];
  readonly notes:string[]=[];
  readonly issues:string[]=[];
  sharedPackedAttenuation:[number,number,number]|null=null;
  private useRanges=false;

  materialBinding(){
    if(this.sharedPackedAttenuation||!this.useRanges||this.issues.length||this.lights.length<2)return;
    return new MixedPointAttenuation(this.lights);
  }

  static load(project:Project):PointLightRuntime{
    const runtime=new PointLightRuntime();
    const doc=project.preview.compiled_document;
    const graph=doc&&project.compiled_scenes?.[doc];
    const source=doc&&project.source_documents[doc]?.original_json;
    if(!doc){
      for(const node of project.preview.nodes){
        if(node.model!=='point_light_source_model'||!node.visible)continue;
        const original=project.nodes.find(n=>n.id===node.id);
        if(!original)continue;
        try{
          const light=JSON.parse(original.properties_json);
          const q=authoredPointRange(project,light);
          if(q!==undefined)runtime.useRanges=true;
          const attenuation={constant:finiteComponent(light.attenuationConstant,'constant'),
            linear:finiteComponent(light.attenuationLinear,'linear'),quadratic:q??finiteComponent(light.attenuationQuadratic,'quadratic')};
          const packed=packSparkPointAttenuation(attenuation);
          runtime.lights.push({name:node.name,identifier:original.identifier??node.id,previewNodeId:node.id,
            color:argb(light.color),intensity:finiteIntensity(light.intensity),intensitySource:'explicit',
            attenuation,packedAttenuation:[packed.x,packed.y,packed.z]});
        }catch(error){runtime.issues.push(node.name+': '+String(error));}
      }
      runtime.finish();return runtime;
    }
    if(!graph||!source)return runtime;
    let root:unknown;
    try{root=JSON.parse(source);}catch{return runtime;}
    if(!root||typeof root!=='object'||Array.isArray(root))return runtime;

    const records:Array<{
      name:string;identifier:string;color:unknown;intensity:unknown;
      hasIntensity:boolean;attenuation:unknown;
    }>=[];
    const visit=(node:unknown)=>{
      if(!node||typeof node!=='object')return;
      if(Array.isArray(node)){for(const child of node)visit(child);return;}
      const entry=node as Record<string,unknown>;
      if(entry.modelName==='pointLightSource'){
        if(typeof entry.identifier!=='string'||typeof entry.name!=='string'){
          runtime.issues.push('pointLightSource omitted name/identifier; light skipped');
        }else{
          records.push({
            name:entry.name,
            identifier:entry.identifier,
            color:entry.color,
            intensity:entry.intensity,
            hasIntensity:Object.hasOwn(entry,'intensity'),
            attenuation:entry.attenuation,
          });
        }
      }
      for(const child of Object.values(entry))visit(child);
    };
    visit(root);

    for(const record of records){
      try{
        const object=graph.objects.find(entry=>entry.base.identifier===record.identifier);
        if(!object){
          runtime.issues.push(`${record.name}: compiled scene object missing for point light`);
          continue;
        }
        const previewNodeId=`${doc}#${object.pointer}`;
        if(!project.preview.nodes.some(node=>node.id===previewNodeId)){
          runtime.issues.push(`${record.name}: preview node missing for point light`);
          continue;
        }
        const intensity=record.hasIntensity
          ?finiteIntensity(record.intensity)
          :CAPTURED_POINT_LIGHT_INTENSITY_DEFAULT;
        const attenuation=authoredPointAttenuation(record.attenuation);
        if(attenuation.constant===1&&attenuation.linear===0&&attenuation.quadratic>0)runtime.useRanges=true;
        const packed=packSparkPointAttenuation(attenuation);
        runtime.lights.push({
          name:record.name,
          identifier:record.identifier,
          previewNodeId,
          color:argb(record.color),
          intensity,
          intensitySource:record.hasIntensity?'explicit':'captured-constructor-default',
          attenuation,
          packedAttenuation:[packed.x,packed.y,packed.z],
        });
      }catch(error){
        runtime.issues.push(`${record.name}: ${error instanceof Error?error.message:String(error)}`);
      }
    }

    runtime.finish();return runtime;
  }
  private finish(){
    const runtime=this;
    if(runtime.lights.length){
      const captured=runtime.lights.filter(light=>light.intensitySource==='captured-constructor-default').length;
      const shared=sharedPackedAttenuation(
        runtime.lights.map(light=>packSparkPointAttenuation(light.attenuation)),
      );
      runtime.sharedPackedAttenuation=shared?[shared.x,shared.y,shared.z]:null;
      const attenNote=shared
        ?` shared Spark packed attenuation [${shared.x},${shared.y},${shared.z}] (light-inputs 1/(c+l*d+(sqrt(q)*d)^2)); THREE decay=0 retained only as disabled non-Spark falloff`
        :runtime.useRanges&&!runtime.issues.length?' mixed per-light Spark attenuation on Standard and Phong materials'
          :' mixed Spark point attenuation unresolved';
      runtime.notes.push(
        `Host point lights: ${runtime.lights.length} bound`+
        (captured?` (${captured} using captured constructor intensity default ${CAPTURED_POINT_LIGHT_INTENSITY_DEFAULT})`:'')+
        `.${attenNote}. Whole-effect lighting unresolved.`,
      );
    }
  }
}
