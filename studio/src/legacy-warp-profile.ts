// SDK 74 serializes the imported mesh collection alongside its generated
// GLBs. Only the warp material belongs to the render pass. The dependent
// material is used by the FBX master, which remains in the editable copy.
type Row=Record<string,any>;
const children=(node:Row):Row[]=>node.children??[];
function section(node:Row,kind:string){
  const match=children(node).filter(row=>row.modelName===kind);
  if(match.length!==1)throw Error('Expected one '+kind+' in the face warp.');
  return match[0];
}
function descendants(node:Row):Row[]{return [node,...children(node).flatMap(descendants)]}

export function warpMaterials(root:Row,outer:Record<string,Uint8Array>){
  const rows=(kind:string)=>children(section(root,kind));
  const materials=rows('materials'),masters=rows('3_d_objects_model'),collections=rows('asset_collections_model');
  const prefabs=rows('prefabs'),textures=rows('textures'),configs=rows('exportConfig');
  const scene=descendants(section(root,'scene'));
  const faces=scene.filter(node=>node.modelName==='facehigh');
  const manifest=section(root,'manifest');
  const block=root.version?.prod===135;
  if(root.version?.prod!==74&&!block||!faces.length||faces.some(face=>face.renderPass!==8&&!(block&&face.renderPass===5)||face.extractedTextureIdentifiers?.length)||
    scene.some(n=>!['scene','device','camera','focalDistance','microphone_model','ambient_light_source_model',
      'directional_light_source_model','facetracker','facehigh','blend_shapes_model','blendShape'].includes(n.modelName))||
    !manifest.effectUsesFaceDistortion||!manifest.effectUsesWarpPreProcessor||rows('patch_assets_model').length||
    !masters.length||masters.length!==collections.length||!prefabs.length)
    throw Error('Expected a standalone camera warp.');
  const warp=materials.filter(m=>m.modelName==='blend_shape_to_warp_map_material_model'||block&&m.modelName==='retouchingMaterial');
  const dependent=materials.filter(m=>m.modelName==='dependent_material_model');
  if(!warp.length||materials.length!==warp.length+dependent.length||
    faces.some(face=>warp.filter(m=>m.identifier===face.materialIdentifier).length!==1)||
    warp.some(m=>!faces.some(face=>face.materialIdentifier===m.identifier)))
    throw Error('Missing or unsupported warp material.');
  const used=new Set<string>();
  for(const face of faces){
    const shapes=children(section(face,'blend_shapes_model'));
    if(block&&face.renderPass===5&&!shapes.length)continue;
    if(!shapes.length||new Set(shapes.map(s=>s.identifier)).size!==shapes.length||
      shapes.some(s=>!s.identifier||typeof s.weight!=='number'||!Number.isFinite(s.weight)))
      throw Error('The warp needs finite blend shape weights.');
    for(const shape of shapes)used.add(shape.prefabIdentifier);
  }
  if(used.size!==prefabs.length||new Set(prefabs.map(p=>p.identifier)).size!==prefabs.length)
    throw Error('Incomplete or repeated warp geometry.');
  for(const master of masters){
    const collection=collections.find(c=>c.identifier===master.sourceIdentifier);
    if(master.modelName!=='master3_d_object_model'||!collection||collection.modelName!=='asset_collection_model'||
       !collection.excludeDuringExport||!collection.isExternalAsset||!outer[collection.assetLocator]||
       master.globalScaleFactor!==1||!children(master).length)
      throw Error('Missing or unsupported warp source collection.');
    for(const mesh of children(master)){
      const surfaces=children(section(mesh,'surfaces'));
      if(mesh.modelName!=='mesh'||!used.delete(mesh.prefabIdentifier)||
        !prefabs.some(p=>p.identifier===mesh.prefabIdentifier&&p.sourceIdentifier===master.identifier)||
        surfaces.length!==1||!dependent.some(m=>m.identifier===surfaces[0].materialIdentifier&&m.sourceIdentifier===collection.identifier))
        throw Error('Warp mesh, prefab and surface bindings disagree.');
    }
  }
  if(used.size)throw Error('Warp targets refer to missing geometry.');
  if(!textures.length||configs.length!==textures.length*2||textures.some(t=>{
    const config=configs.filter(c=>c.textureName===t.identifier);
    return t.modelName!=='texture'||t.width!==128||t.height!==128||t.filter!==1||
      t.uWrapMode!==0||t.vWrapMode!==0||!warp.some(m=>m.diffuseTextureName===t.identifier)||
      ![1,2].every(target=>config.filter(c=>c.targetFormat===target).length===1)||
      config.some(c=>c.modelName!=='textureExportConfig'||c.method!==2||c.active!==true||
        c.isTextureIdentifierEnabled!==true||c.maxResolution!==0||c.compressionFormat!==0||c.useDithering);
  }))throw Error('Unsupported warp mask export settings.');
  return warp;
}
