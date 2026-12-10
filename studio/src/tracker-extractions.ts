import type {CompatibilityCore,Project,ProjectEdit,SceneNode} from './core';
import {applyAssetPackage,appendAssetChildren,nativeId,nativeSection,textureCategoryEdit} from './native-asset-package';
import {editMember,removeNativeRecord} from './scene-edit';
import {mainSourceScene} from './source-scene';
import {inspectorSection} from './source-inspector-fields';
import defaults from './spark-defaults.json';

export type TrackerTextureAction='add'|{remove:string};
const fields=(node:SceneNode):Record<string,unknown>=>JSON.parse(node.properties_json);

/** A tracker's generated mesh and its texture refer to each other by identifier.
 * A tracker can also have regular artist-authored face meshes as children. */
export function trackerTextureRows(project:Project,tracker:SceneNode){
  const scope=mainSourceScene(project);
  if(!scope||tracker.model!=='facetracker'||tracker.document!==scope.scene.document||!tracker.identifier)return [];
  const library=project.nodes.find(n=>n.parent===scope.owner.id&&n.model==='textures');
  if(!library)return [];
  const sources=new Map<string,{node:SceneNode;ids:unknown[]}>();
  for(const node of project.nodes){
    if(node.parent!==tracker.id||node.model!=='facehigh'||!node.identifier)continue;
    const data=fields(node);
    if((data.drivingTrackerIdentifier===undefined||data.drivingTrackerIdentifier===tracker.identifier)
        &&Array.isArray(data.extractedTextureIdentifiers))
      sources.set(node.identifier,{node,ids:data.extractedTextureIdentifiers});
  }
  return project.nodes.flatMap(texture=>{
    if(texture.parent!==library.id||texture.model!=='image_sourced_texture_model'||!texture.identifier)return [];
    const owner=fields(texture).sourceSceneObjectIdentifier,source=typeof owner==='string'&&sources.get(owner);
    return source&&source.ids.includes(texture.identifier)?[{texture,source:source.node}]:[];
  });
}

function uniqueName(project:Project,stem:string,document:string){
  const names=new Set(project.nodes.filter(n=>n.document===document).map(n=>n.name));
  if(!names.has(stem))return stem;
  let i=0;while(names.has(stem+i))i++;
  return stem+i;
}
const update=(node:SceneNode,fields:Record<string,unknown>):ProjectEdit=>({
  document:node.document,pointer:node.pointer,properties_json:JSON.stringify(fields)
});
function references(value:unknown,id:string):boolean{
  if(typeof value==='string')return value===id;
  if(Array.isArray(value))return value.some(it=>references(it,id));
  return !!value&&typeof value==='object'&&Object.entries(value).some(([k,v])=>k===id||references(v,id));
}

export function changeTrackerTexture(core:CompatibilityCore,project:Project,tracker:SceneNode,action:TrackerTextureAction){
  const scope=mainSourceScene(project);
  if(!scope?.manifest||!tracker.identifier||tracker.model!=='facetracker'||tracker.document!==scope.scene.document)
    throw Error('Select a Face Tracker in the main scene.');
  const rows=trackerTextureRows(project,tracker);
  if(action==='add'){
    const base=fields(tracker),named=typeof base.cameraVisibility==='string',textureId=nativeId('image_sourced_texture_model');
    const previous=project.nodes.filter(n=>{
      if(n.parent!==tracker.id||n.model!=='facehigh'||!n.identifier)return false;
      const data=fields(n);
      return Array.isArray(data.extractedTextureIdentifiers)&&!data.layerIdentifier&&!data.materialIdentifier
        &&(!data.drivingTrackerIdentifier||data.drivingTrackerIdentifier===tracker.identifier);
    });
    if(previous.length>1)throw Error('This tracker contains more than one extraction source mesh.');
    const existing=previous[0],sourceId=existing?.identifier??nativeId('facehigh');
    const source={...structuredClone(defaults.objects.facehigh),identifier:sourceId,name:uniqueName(project,tracker.name+' Mesh',tracker.document),
      ...(scope.version===171?{drivingTrackerIdentifier:tracker.identifier}:{}),
      faceId:base.faceId??0,extractedTextureIdentifiers:[textureId],eyesMode:1,mouthMode:1,
      ...(named?{cameraVisibility:'back|front',outputVisibility:'preview|capture',faceMeshResolution:'high',
        eyesMode:'patched',mouthMode:'patched',faceDistortionMode:'vertex',renderPass:'main_scene'}:{}),
      children:[{modelName:'blend_shapes_model',identifier:nativeId('blend_shapes_model')}]};
    const texture={modelName:'image_sourced_texture_model',identifier:textureId,
      name:uniqueName(project,tracker.name+' Texture',scope.owner.document),sourceSceneObjectIdentifier:sourceId,...(named?{}:{copyMode:0})};
    const sourceEdit=existing?update(existing,{extractedTextureIdentifiers:[...(fields(existing).extractedTextureIdentifiers as unknown[]),textureId]}):appendAssetChildren(tracker,[source]);
    const edits=[sourceEdit,nativeSection(project,'textures',[texture]),...textureCategoryEdit(project,true),
      update(scope.manifest,{effectUsesFaceExtraction:true})];
    return applyAssetPackage(core,project,edits,{},tracker.identifier);
  }
  const row=rows.find(r=>r.texture.id===action.remove);
  if(!row?.texture.identifier||!row.source.identifier)throw Error('Select an existing Face Tracker texture.');
  const {texture,source}=row,textureId=texture.identifier!;
  for(const node of project.nodes){
    if(node.id===texture.id||node.id===source.id)continue;
    const data=fields(node);
    if(references(data,textureId))
      throw Error('Remove the link from '+node.name+' before removing '+texture.name+'.');
  }
  const library=project.nodes.find(n=>n.parent===scope.owner.id&&n.model==='textures');
  const otherTextures=project.nodes.filter(n=>n.parent===library?.id&&n.id!==texture.id);
  const edits=[update(scope.manifest,{effectUsesFaceExtraction:otherTextures.some(n=>n.model==='image_sourced_texture_model')}),
    ...textureCategoryEdit(project,otherTextures.length>0)];
  // Fresh v181 native saves retain the internal mesh, its blend-shapes child
  // and the original extraction IDs even after both texture assets are removed.
  const current=applyAssetPackage(core,project,edits,{},tracker.identifier).project;
  const saved=core.exportNative(current),record=current.nodes.find(n=>n.document===texture.document&&n.identifier===textureId);
  if(!record)throw Error('Could not find the selected face texture asset.');
  const bytes=editMember(saved,current,record.document,raw=>removeNativeRecord(raw,record));
  const next=core.import(bytes,project.name+'.'+saved.extension);next.name=project.name;
  const selected=next.nodes.find(n=>n.document===tracker.document&&n.identifier===tracker.identifier);
  if(!selected)throw Error('Could not reopen the Face Tracker after removing its texture.');
  return {project:next,select:selected.id};
}

export function renderTrackerExtractions(host:HTMLElement,project:Project,tracker:SceneNode,act:(action:TrackerTextureAction)=>void,select?:(id:string)=>void){
  const rows=trackerTextureRows(project,tracker);
  const section=inspectorSection(host,'Texture Extraction',!!rows.length);
  const add=document.createElement('button');add.type='button';add.textContent='+';add.className='camera-add';
  add.setAttribute('aria-label','Add face texture extraction');
  add.onclick=event=>{event.preventDefault();event.stopPropagation();section.open=true;act('add');};
  section.querySelector('summary')!.append(add);
  for(const {texture} of rows){
    const row=document.createElement('div'),label=document.createElement('span'),asset=document.createElement('button'),remove=document.createElement('button');
    row.className='camera-extraction-row';label.textContent='Texture';asset.type='button';asset.textContent=texture.name;
    asset.title=texture.name;asset.onclick=()=>select?.(texture.id);
    remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','Remove '+texture.name);remove.onclick=()=>act({remove:texture.id});
    row.append(label,asset,remove);section.append(row);
  }
}
