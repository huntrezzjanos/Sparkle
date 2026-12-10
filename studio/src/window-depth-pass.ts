import type {PreviewNode,Project} from './core';

// Matching saved project and device records identify this particular window
// and its PBR material in all three archived exports. Other alpha materials
// may legitimately draw after opaque geometry.
const windowPrefab='gltf:108192-3efe4168-beb5-47db-8de7-bd30fa60631d';
const windowMaterial='metallicRoughnessPbrMaterial:114657-3efe4168-beb5-47db-8de7-bd30fa60631d';
const rearHardware='master3_d_object_model:96926-3efe4168-beb5-47db-8de7-bd30fa60631d';

export function writesWindowDepthBeforeHardware(project:Project,node:PreviewNode,materialId:string,surfaceIndex:number):boolean {
  if(surfaceIndex!==0||materialId!==windowMaterial||node.model!=='mesh')return false;
  const material=project.preview.materials[materialId];
  if(material?.kind!=='pbr'||material.blend_mode!=='alpha'||!material.depth_test||!material.depth_write)return false;
  const record=project.nodes.find(n=>n.id===node.id);
  if(!record||JSON.parse(record.properties_json).prefabIdentifier!==windowPrefab)return false;
  const windowGroup=project.nodes.find(n=>n.id===record.parent);
  if(!windowGroup?.parent)return false;
  const hardware=project.nodes.find(n=>n.parent===windowGroup.parent&&n.identifier===rearHardware);
  if(!hardware||hardware.document!==windowGroup.document)return false;
  const index=(pointer:string)=>Number(pointer.match(/\/children\/(\d+)$/)?.[1]??NaN);
  return index(windowGroup.pointer)<index(hardware.pointer);
}
