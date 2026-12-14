import type {CompiledInstanceLayout,PreviewMaterial,PreviewNode,Project} from './core';
import {CompiledInstanceIndex} from './compiled-instance-index';

type Mount=CompiledInstanceLayout['mounts'][number];
const staticModels=new Set(['scene','sceneObject','master3_d_object_model','mesh']);

// Compiled blocks can carry their own programs, nested blocks, tracking or
// ports. Only admit a static GLB tree here. Dynamic blocks have separate paths.
function passiveDocument(json:string):boolean{
  const doc=JSON.parse(json);
  if(doc?.modelName!=='document'||!Array.isArray(doc.children))return false;
  for(const section of doc.children){
    if(['scene','layers','materials','prefabs'].includes(section.modelName))continue;
    if(Object.keys(section).some(k=>k!=='modelName'&&k!=='children'))return false;
    if(section.children!==undefined&&(!Array.isArray(section.children)||section.children.length))return false;
  }
  return true;
}

function material(index:CompiledInstanceIndex,key:string):PreviewMaterial|undefined{
  const {source,value}=index.material(key);
  if(source.model!=='defaultMaterial'||value.diffuse_texture_id||
      Object.keys(value.image_textures??{}).length||Object.keys(value.texture_bindings??{}).length)return;
  const raw=JSON.parse(source.properties_json);
  const diffuse=raw.shadingParams?.diffuseFactor;
  // In the classic material writer diffuse is RGB and opacity is a separate
  // scalar. Older 0x00RRGGBB values otherwise make the entire mesh invisible.
  const out=structuredClone(value);
  if(Number.isInteger(diffuse)&&diffuse>=0&&diffuse<=0xffffff&&out.color[3]===0)out.color[3]=1;
  return out;
}

function prepare(project:Project,index:CompiledInstanceIndex,mount:Mount,hostId:string){
  const objects=index.layout.objects.filter(ref=>ref.instance_id===mount.instance_id);
  const graph=project.compiled_scenes![mount.source_document];
  if(graph.objects.length!==objects.length||!passiveDocument(project.source_documents[mount.source_document].original_json))return;
  const nodes:PreviewNode[]=[],materials=new Map<string,PreviewMaterial>();
  const seen=new Set<string>();
  let meshes=0;
  for(const ref of objects){
    const {model,preview}=index.object(ref.key);
    if(!staticModels.has(ref.model)||model.model!==ref.model||preview.model!==ref.model||preview.face||preview.light)return;
    // Layout objects are in tree order. Only the scene root may cross the
    // instance boundary. Retain every intermediate transform and pivot.
    if(ref.model==='scene'){
      if(nodes.length||ref.parent_key!==mount.host_object_key)return;
    }else if(!ref.parent_key||!seen.has(ref.parent_key))return;
    seen.add(ref.key);
    const node=structuredClone(preview);
    if(ref.model==='scene')node.parent=hostId;
    nodes.push(node);
    if(ref.model!=='mesh'){
      if(node.asset_locator||node.material_ids.length)return;
      continue;
    }
    const prefab=index.binding(ref.key,ref.source_pointer,'prefab').model;
    if(prefab.model!=='gltf'||!node.asset_locator||prefab.file_name!==node.asset_locator||
       prefab.identifier!==model.prefab_identifier||node.material_ids.length!==model.surfaces.length)return;
    for(const [i,surface] of model.surfaces.entries()){
      if(surface.joints.length)return;
      const binding=index.binding(ref.key,surface.pointer,'material');
      const key=node.material_ids[i];
      if(binding.ref.key!==key||binding.ref.identifier!==surface.material_identifier)return;
      if(!materials.has(key)){
        const value=material(index,key);
        if(!value)return;
        materials.set(key,value);
      }
    }
    meshes++;
  }
  if(meshes)return {nodes,materials,meshes};
}

/** Expand empty host roots in the render preview only. The source archive,
 * compiled instance index and authored transform/opacity values remain intact.
 * Returns the count of newly attached GLB meshes, including repeated mounts. */
export function admitPassiveBlockMeshes(project:Project):number{
  const preview=project.preview,doc=preview.compiled_document,layout=project.compiled_instance_layout;
  if(!doc||!layout||!project.compiled_instance_preview||!project.compiled_block_links?.length)return 0;
  let index:CompiledInstanceIndex;
  try{index=new CompiledInstanceIndex(project);}catch{return 0;}
  const ids=new Map(preview.nodes.map(n=>[n.id,n]));
  const parents=new Set(preview.nodes.map(n=>n.parent));
  let added=0;
  for(const mount of layout.mounts){
    if(!mount.host_object_key)continue;
    try{
      const host=index.object(mount.host_object_key);
      if(host.mount.host_object_key!==null||host.mount.source_document!==doc||host.model.model!=='blockSceneRoot')continue;
      const id=host.source.id;
      if(ids.get(id)?.model!=='blockSceneRoot'||parents.has(id))continue;
      const links=project.compiled_block_links.filter(link=>link.host_document===doc&&link.host_pointer===host.ref.source_pointer);
      if(links.length!==1||links[0].host_identifier!==host.ref.source_identifier||
          links[0].prototype_identifier!==host.model.prototype_identifier||links[0].target_document!==mount.source_document)continue;
      const tree=prepare(project,index,mount,id);
      if(!tree||tree.nodes.some(n=>ids.has(n.id))||[...tree.materials.keys()].some(key=>Object.hasOwn(preview.materials,key)))continue;
      for(const node of tree.nodes){preview.nodes.push(node);ids.set(node.id,node);parents.add(node.parent);}
      for(const [key,value] of tree.materials)preview.materials[key]=value;
      added+=tree.meshes;
    }catch{
      // Missing or ambiguous source bindings disqualify this mount alone.
      // Never borrow another instance's bindings or substitute a name match.
    }
  }
  preview.mesh_instances+=added;
  return added;
}
