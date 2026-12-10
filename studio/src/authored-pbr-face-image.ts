import type {Project} from './core';
import {sourceSectionOwner,sourceTextureChoices} from './material-textures';

/** Project the current source PBR base-color input onto the same camera UV bake
 * used by the device export. A saved file texture uses a different loader. */
export function projectAuthoredPbrFaceImages(project:Project):Project {
  if(project.preview.compiled_document)return project;
  const nodes=new Map(project.nodes.map(n=>[n.id,n]));
  for(const material of Object.values(project.preview.materials)){
    if(material.kind!=='pbr')continue;
    const node=nodes.get(material.source_node_id);
    if(!node)continue;
    const p=JSON.parse(node.properties_json);
    if(p.clearcoatEnabled===true&&Number.isFinite(p.clearcoatFactor)&&Number.isFinite(p.clearcoatRoughnessFactor)&&
       !['clearcoatTextureName','clearcoatNormalTextureName','clearcoatRoughnessTextureName'].some(k=>p[k])){
      material.clearcoat={strength:p.clearcoatFactor,roughness:p.clearcoatRoughnessFactor};
    }
  }
  const textures=project.nodes.filter(n=>n.model==='image_sourced_texture_model');
  if(!textures.length)return project;
  const materials=Object.values(project.preview.materials).filter(m=>m.kind==='pbr'&&!m.diffuse_texture_id);
  if(!materials.length)return project;
  const sources=project.preview.nodes.filter(n=>n.face?.extracted_texture_ids.length);
  for(const material of materials){
    const node=nodes.get(material.source_node_id);
    if(node?.model!=='metallicRoughnessPbrMaterial')continue;
    const fields=JSON.parse(node.properties_json);
    if(fields.isBaseColorTextureIdentifierEnabled!==true||typeof fields.baseColorTextureName!=='string')continue;
    const choice=sourceTextureChoices(project,node).filter(choice=>choice.reference===fields.baseColorTextureName);
    if(choice.length!==1||choice[0].node.model!=='image_sourced_texture_model')continue;
    const texture=choice[0].node,textureId=texture.identifier;
    if(!textureId||textures.filter(t=>t.identifier===textureId).length!==1)continue;
    const sourceId=JSON.parse(texture.properties_json).sourceSceneObjectIdentifier;
    if(typeof sourceId!=='string'||!sourceId)continue;
    const faces=sources.filter(n=>nodes.get(n.id)?.identifier===sourceId&&n.face?.extracted_texture_ids.includes(textureId));
    if(faces.length!==1)continue;
    const face=faces[0],sourceNode=nodes.get(face.id)!;
    const owner=sourceSectionOwner(project,node,'materials');
    if(!owner||sourceSectionOwner(project,sourceNode,'scene')?.document!==owner.document)continue;
    if(face.face!.resolution!=='high'||face.face!.draw_halo||face.face!.face_id!==0)continue;
    const transform=fields.baseColorTextureTransform;
    if(transform!=null){
      const defaults:Record<string,number>={offsetU:0,offsetV:0,rotation:0,scaleU:1,scaleV:1};
      if(typeof transform!=='object'||Array.isArray(transform)||
        !Object.entries(transform).every(([key,value])=>Object.hasOwn(defaults,key)&&value===defaults[key]))continue;
    }
    material.diffuse_texture_id=textureId;
    material.diffuse_texture_transform=transform??null;
    material.omitted_features=material.omitted_features.filter(k=>k!=='isBaseColorTextureIdentifierEnabled');
  }
  return project;
}
