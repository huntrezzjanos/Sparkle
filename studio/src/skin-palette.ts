import type {Project} from './core';

// The device stores a sparse zero-based mat4 with identity defaults, while
// the authoring document stores all sixteen entries with one-based names.
export function skinPalette(row:Record<string,any>,device:boolean){
  const ids=device?row.joints:row.jointIdentifiers,source=row.inverseBindMatrices;
  if(!Array.isArray(ids)||!ids.length||ids.length>65536||new Set(ids).size!==ids.length||
    ids.some(id=>typeof id!=='string'||!id)||!source||typeof source!=='object'||Object.keys(source).length!==ids.length)
    throw Error('Invalid scene joint palette.');
  const matrices=ids.map((_,index)=>{
    const m=source[index];
    if(!m||typeof m!=='object'||(device&&m.modelName!=='mat4'))throw Error('Missing inverse bind matrix.');
    const shift=device?0:1;
    return Array.from({length:16},(_,i)=>{
      const r=i>>2,c=i%4,k='m'+(r+shift)+(c+shift);
      const v=device&&!Object.hasOwn(m,k)?Number(r===c):m[k];
      if(typeof v!=='number'||!Number.isFinite(Math.fround(v)))throw Error('Invalid inverse bind matrix.');
      return v;
    });
  });
  return {ids:ids as string[],matrices};
}

// The static compiled preview intentionally leaves deformed meshes empty.
// Bind only fully resolved skin records, retaining the original GLB bytes.
export function resolveCompiledSkins(project:Project){
  const doc=project.preview.compiled_document,scene=doc&&project.compiled_scenes?.[doc];
  if(!doc||!scene||!project.preview.nodes.some(n=>n.model==='skeleton'))return;
  const entries=project.nodes.filter(n=>n.document===doc);
  const nodes=new Map(entries.map(n=>[n.id,n]));
  const byId=new Map<string,string>();
  for(const n of project.preview.nodes){
    const id=nodes.get(n.id)?.identifier;
    if(id)byId.set(id,byId.has(id)?'':n.id);
  }
  for(const n of project.preview.nodes){
    if(n.model!=='mesh'||n.asset_locator)continue;
    try{
      const obj=JSON.parse(nodes.get(n.id)!.properties_json);
      const rig=nodes.get(byId.get(obj.skeletonIdentifier)??'');
      if(rig?.model!=='skeleton'||obj.deformationPrefabIdentifier||obj.blendShapes?.length||obj.useEmbeddedBlendshapes)continue;
      const prefabs=scene.prefabs.filter(p=>p.identifier===obj.prefabIdentifier&&p.model==='gltf');
      const file=prefabs[0]?.file_name;
      if(prefabs.length!==1||!file||!/^[-\w.]+\.glb$/i.test(file))continue;
      const {ids}=skinPalette(JSON.parse(rig.properties_json),true);
      if(ids.some(id=>nodes.get(byId.get(id)??'')?.model!=='joint'))continue;
      const surfaces=obj.surfaces;
      if(!Array.isArray(surfaces)||!surfaces.length||surfaces.some(s=>s.modelName!=='surface'||
        !Object.hasOwn(project.preview.materials,s.materialIdentifier)||!Array.isArray(s.joints)||s.joints.length!==ids.length||
        s.joints.some((j:string,i:number)=>j!==ids[i])))continue;
      n.asset_locator=file;
      n.material_ids=surfaces.map(s=>s.materialIdentifier);
      project.preview.mesh_instances++;
      project.preview.notes=project.preview.notes.filter(note=>note!==n.name+': compiled skinning, deformation or missing surfaces are not rendered');
    }catch{/* An incomplete palette must not produce a rigid substitute. */}
  }
}
