import type {Mesh,Object3D} from 'three';
import type {CompatibilityCore,PreviewMaterial,Project} from './core';
import {CompiledImageTextures} from './compiled-image-textures';

/** Early FBFX writes identifier references under *TextureName. Resolve those
 * records to the actual images in the chosen profile. */
export function legacyCompiledMaterialImages(
  project:Project,core:CompatibilityCore,groups:Map<string,Object3D>,issues:string[],
){
  const document=project.preview.compiled_document;
  if(!document||!project.package)return;
  const nodes=new Map(project.nodes.filter(node=>node.document===document).map(node=>[node.id,node]));
  const images=new Set(project.compiled_scenes?.[document]?.textures.filter(texture=>texture.model==='texture').map(texture=>texture.identifier));
  const bindings=new Map<string,PreviewMaterial>();
  const identity=(record:Record<string,unknown>|undefined)=>
    !record||((record.scaleU??1)===1&&(record.scaleV??1)===1&&(record.offsetU??0)===0&&(record.offsetV??0)===0&&(record.rotation??0)===0);
  for(const material of Object.values(project.preview.materials)){
    const owner=nodes.get(material.source_node_id);
    if(!owner)continue;
    const fields=JSON.parse(owner.properties_json),pbr=owner.model==='metallicRoughnessPbrMaterial';
    if(!pbr&&owner.model!=='defaultMaterial')continue;
    const diffuse=pbr?'baseColor':'diffuse';
    const slots:NonNullable<PreviewMaterial['image_textures']>={};
    const consider=(role:string,prefix:string)=>{
      const id=fields[prefix+'TextureName'];
      if(material.image_textures?.[role]||typeof id!=='string'||!images.has(id)||fields[prefix+'TextureIdentifier']||
        !identity(fields[prefix+'TextureTransform']))return;
      slots[role]={texture_id:id,scale:1};
    };
    consider('diffuse',diffuse);
    // Older alpha-only multiply maps are independent of a material's diffuse
    // input, including when that input is computed by a patch.
    if(!pbr&&fields.multiplyMode==='alphaOnly'&&!fields.invertMultiply)consider('multiply','multiply');
    if(Object.keys(slots).length)
      bindings.set(material.source_node_id,{...material,image_textures:slots});
  }
  if(!bindings.size)return;
  let disposed=false,resources:CompiledImageTextures|undefined;
  const ready=(async()=>{
    const ids=[...bindings.values()].flatMap(material=>Object.values(material.image_textures??{}).map(binding=>binding.texture_id));
    const loaded=await CompiledImageTextures.load(project,core,ids);
    if(disposed){loaded.dispose();return;}
    resources=loaded;
    const applied=new WeakSet<object>();
    for(const node of project.preview.nodes){
      if(node.model!=='plane')continue;
      const owner=nodes.get(node.id),group=groups.get(node.id);
      if(!owner||!group)continue;
      const fields=JSON.parse(owner.properties_json);
      const source=project.preview.materials[fields.materialIdentifier];
      const material=source&&bindings.get(source.source_node_id);
      if(!material)continue;
      for(const child of group.children){
        const mesh=child as Mesh;
        if(!mesh.isMesh||Array.isArray(mesh.material)||applied.has(mesh.material))continue;
        if(!('isMeshBasicMaterial' in mesh.material||'isMeshPhongMaterial' in mesh.material||'isMeshStandardMaterial' in mesh.material))continue;
        try{
          loaded.apply(material,mesh.geometry,mesh.material as Parameters<CompiledImageTextures['apply']>[2]);
          applied.add(mesh.material);
        }catch(error){issues.push(node.name+' legacy images: '+String(error));}
      }
    }
  })().catch(error=>{if(!disposed)issues.push('Legacy compiled images: '+String(error));});
  return {ready,dispose(){disposed=true;resources?.dispose();}};
}
