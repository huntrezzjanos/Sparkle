import type {CompatibilityCore,FaceTopologyOptions} from './core';

function object(value:unknown):Record<string,unknown>{
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Expected a compiled face object.');
  return value as Record<string,unknown>;
}
/** Neutral geometry settings from preserved compiled facehigh snapshots.
 * Missing members use captured RUNTIME defaults, not authoring defaults.
 * Names/ordinals follow the descriptor table. Unsupported encodings fail
 * explicitly; this adapter does not claim full native JSON reader behavior.
 * Other snapshot fields remain with the caller and are never modified.
 */
export function compiledFaceTopology(core:CompatibilityCore,snapshot:unknown):FaceTopologyOptions{
  const face=object(snapshot);
  if(face.modelName!=='facehigh')throw new Error('Expected a compiled facehigh model.');
  const indices=Object.hasOwn(face,'indicesType')?object(face.indicesType):{};
  if(Object.hasOwn(indices,'modelName')&&indices.modelName!=='faceIndices')throw new Error('Unexpected compiled face indices model.');
  const fields=core.compiledFaceDefaults('facehigh').fields;
  const resolve=(key:string)=>{
    const field=fields['indicesType.'+key];
    const value=Object.hasOwn(indices,key)?indices[key]:field.value;
    const member=field.enum_values?.find(e=>typeof value==='string'?e.name===value:Number.isSafeInteger(value)&&e.value===value);
    if(!member)throw new Error('Unsupported compiled face indices '+key+'.');
    return member.name;
  };
  return {mouth_mode:resolve('mouth'),eyes_mode:resolve('eyes'),draw_halo:resolve('halo')==='on'};
}
