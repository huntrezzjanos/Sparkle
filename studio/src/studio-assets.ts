import type {Project,SceneNode} from './core';

const orders=new WeakMap<Project,Map<string,number>>();
function authoredOrder(project:Project){
  const cached=orders.get(project);if(cached)return cached;
  const order=new Map<string,number>();
  type Entry={modelName?:string;sectionFileLocation?:string;children?:Entry[]};
  const visit=(entry:Entry)=>{
    const key=entry.sectionFileLocation?.replaceAll('\\','/');if(key&&!order.has(key))order.set(key,order.size);
    for(const child of entry.children??[])visit(child);
  };
  const doc=project.nodes.find(n=>n.model==='document'&&!n.pointer);
  if(doc){const root:Entry=JSON.parse(project.source_documents[doc.document].original_json);visit(root);}
  orders.set(project,order);return order;
}

/** Preserve imported collection ownership and keep internal records available to search. */
export function assetGroups(nodes:SceneNode[],project:Project){
  const groups=new Map<string,SceneNode[]>();
  const collections=new Map<string,string>();
  const collectionIds=new Map<string,string>();
  const environmentInputs=new Set<string>();
  for(const n of nodes){
    if(n.model==='asset_collection_model'){
      if(n.identifier)collectionIds.set(n.identifier,n.name);
      const locator=JSON.parse(n.properties_json).assetLocator;
      if(typeof locator==='string')collections.set(locator.replaceAll('\\','/').split('/').slice(0,-1).join('/'),n.name);
    }
    if(n.model==='environment_texture_model'){
      for(const [key,value] of Object.entries(JSON.parse(n.properties_json))){
        if(key.endsWith('TextureIdentifier')&&typeof value==='string')environmentInputs.add(value);
      }
    }
  }
  const put=(name:string,n:SceneNode)=>{if(!groups.has(name))groups.set(name,[]);groups.get(name)!.push(n);};
  for(const name of collections.values())groups.set(name,[]);
  for(const n of nodes){
    // Dimensions, hashes and import settings belong to a texture. Keep
    // these records searchable without offering them as independent images.
    if(n.model==='data_texture_metadata_model'){put('Source records',n);continue;}
    const owner=collections.get(n.document.split('/').slice(0,-1).join('/'));
    if(owner&&!n.pointer){put(owner,n);continue;}
    if(n.model==='master3_d_object_model'||n.model.startsWith('dependent_')){
      const collection=collectionIds.get(JSON.parse(n.properties_json).sourceIdentifier);
      if(collection){put(collection,n);continue;}
    }
    if(n.model==='block_model')put('Blocks',n);
    else if(n.model==='playback_controller_model'||n.model==='animation_playback_controller_model')put('Playback Controllers',n);
    else if(n.model==='shader_code_asset_model'||n.model==='shader_interface_model')put('Shaders',n);
    else if(n.model==='sequenceTexture')put('Animation Sequences',n);
    else if(n.model==='color_lut_model')put('Color LUTs',n);
    else if(n.category==='texture'&&n.model!=='textures'&&!environmentInputs.has(n.document)&&
       !(n.identifier&&environmentInputs.has(n.identifier))&&n.model!=='textureExportConfig')put('Textures',n);
    else if(n.category==='material'&&n.model!=='materials'&&!n.model.includes('parameter'))put('Materials',n);
    else if(n.model==='patch_data_base_model')put('Patches',n);
    else if(n.model==='script')put(JSON.parse(n.properties_json).referenceLocator?'Referenced Scripts':'Scripts',n);
    else put('Source records',n);
  }
  const order=authoredOrder(project),rank=(n:SceneNode)=>order.get(n.document)??Infinity;
  for(const name of collections.values())groups.get(name)?.sort((a,b)=>Number(b.model==='master3_d_object_model')-Number(a.model==='master3_d_object_model')||rank(a)-rank(b));
  groups.get('Materials')?.sort((a,b)=>rank(a)-rank(b));
  return [...groups].filter(([,rows])=>rows.length).sort(([a],[b])=>{
    const order=(s:string)=>[...collections.values(),'Textures','Materials','Patches','Blocks','Animation Sequences','Playback Controllers','Scripts','Referenced Scripts','Shaders','Color LUTs','Source records'].indexOf(s);
    return order(a)-order(b);
  });
}
