import type {CompatibilityCore,Project,ProjectEdit,SceneNode} from './core';
import {applyAssetPackage,nativeId,nativeSection,textureCategoryEdit} from './native-asset-package';
import {editMember,removeNativeRecord} from './scene-edit';
import {mainSourceScene} from './source-scene';
import {inspectorSection} from './source-inspector-fields';

export type CameraSource='color'|'depth'|'person'|'hair'|'skin';
export type CameraAction=CameraSource|{remove:string};
const maskKinds=['person','hair','skin'] as const;
const label:Record<CameraSource,string>={color:'Texture',depth:'Texture',person:'Person',hair:'Hair',skin:'Skin'};
const models:Record<CameraSource,string>={color:'cameraTexture',depth:'sceneDepthTexture',person:'personSegmentationTexture',hair:'hairSegmentationTexture',skin:'personSegmentationTexture'};
const fields=(node:SceneNode):Record<string,unknown>=>JSON.parse(node.properties_json);
const edit=(node:SceneNode,data:Record<string,unknown>):ProjectEdit=>({document:node.document,pointer:node.pointer,properties_json:JSON.stringify(data)});
function extractionKind(node:SceneNode):CameraSource|undefined{
  if(node.model==='cameraTexture')return 'color';
  if(node.model==='sceneDepthTexture')return 'depth';
  if(node.model==='hairSegmentationTexture')return 'hair';
  if(node.model!=='personSegmentationTexture')return;
  const type=fields(node).modelType;
  if(type===2||type==='skin')return 'skin';
  if(type===0||type==='person'||type===undefined)return 'person';
}
function cameraRows(project:Project,camera:SceneNode){
  const scope=mainSourceScene(project);
  const textures=scope&&project.nodes.find(n=>n.parent===scope.owner.id&&n.model==='textures');
  if(!textures)return [];
  return project.nodes.flatMap(n=>{
    if(n.parent!==textures.id||!n.identifier)return [];
    const kind=extractionKind(n);
    if(!kind)return [];
    if((kind==='color'||kind==='depth')&&fields(n).sourceSceneObjectIdentifier!==camera.identifier)return [];
    return [{node:n,kind}];
  });
}
function firstName(project:Project,document:string,stem:string){
  const names=new Set(project.nodes.filter(n=>n.document===document).map(n=>n.name));
  let i=0;while(names.has(stem+i))i++;
  return stem+i;
}
function membership(value:unknown,identifier:string,add:boolean){
  if(!Array.isArray(value))return;
  return add?[...new Set([...value,identifier])]:value.filter(x=>x!==identifier);
}
function affectsCamera(data:unknown,identifier:string):boolean{
  if(data===identifier)return true;
  if(Array.isArray(data))return data.some(row=>affectsCamera(row,identifier));
  return !!data&&typeof data==='object'&&Object.entries(data).some(([k,v])=>k===identifier||affectsCamera(v,identifier));
}
function flags(kinds:CameraSource[]){
  const has=(kind:CameraSource)=>kinds.includes(kind);
  return {effectUsesSceneDepth:has('depth'),effectUsesSegmentation:has('person'),
    effectUsesSegmentationType:maskKinds.some(has),effectUsesHairSegmentation:has('hair'),effectUsesSkinSegmentation:has('skin')};
}
const flagByKind:Record<CameraSource,string[]>={color:[],depth:['effectUsesSceneDepth'],person:['effectUsesSegmentation','effectUsesSegmentationType'],
  hair:['effectUsesHairSegmentation','effectUsesSegmentationType'],skin:['effectUsesSkinSegmentation','effectUsesSegmentationType']};

export function changeCameraExtraction(core:CompatibilityCore,project:Project,camera:SceneNode,action:CameraAction){
  const scope=mainSourceScene(project);
  if(!scope||camera.model!=='camera'||!camera.identifier||camera.document!==scope.scene.document||
    !camera.pointer.startsWith(scope.scene.pointer+'/children/'))throw Error('Select the camera in this project’s Scene panel.');
  const rows=cameraRows(project,camera),removed=typeof action==='object'?rows.find(r=>r.node.id===action.remove):undefined;
  if(typeof action==='object'&&!removed)throw Error('Select an existing Camera extraction.');
  const kind=typeof action==='string'?action:removed!.kind;
  if(!removed&&['color','depth'].includes(kind)){
    const old=rows.find(r=>r.kind===kind);
    if(old)return {project,select:camera.id};
  }
  const manifest=scope.manifest;
  const kinds=rows.filter(r=>r!==removed).map(r=>r.kind);
  if(!removed)kinds.push(kind);
  const calculated:Record<string,boolean>=flags(kinds);
  const changes:ProjectEdit[]=[];
  if(manifest&&flagByKind[kind].length)changes.push(edit(manifest,Object.fromEntries(flagByKind[kind].map(k=>[k,calculated[k]]))));
  const identifier=removed?.node.identifier??nativeId(models[kind]);
  if(!identifier)throw Error('The extraction has no native identifier.');
  const cameraProps=fields(camera);
  if(kind==='color'){
    const refs=membership(cameraProps.extractedTextureIdentifiers,identifier,!removed);
    if(refs)changes.push(edit(camera,{extractedTextureIdentifiers:refs}));
  }
  if(!removed){
    const mask=kind!=='color'&&kind!=='depth';
    const stem=mask?'segmentationMaskTexture':kind==='depth'?'cameraDepthTexture':'cameraTexture';
    const name=firstName(project,scope.owner.document,stem);
    const extras=mask?{dilationKernelWidth:1.8,edgeSoftness:1,modelType:maskKinds.indexOf(kind as typeof maskKinds[number])}:
      {sourceSceneObjectIdentifier:camera.identifier};
    changes.push(nativeSection(project,'textures',[{identifier,modelName:models[kind],name,...extras}]),...textureCategoryEdit(project,true));
    return applyAssetPackage(core,project,changes,{},camera.identifier);
  }
  // Referenced extractions need their consumer or generated pipeline detached first.
  // This protects a user's material, patch graph, and split scene references during deletion.
  for(const other of project.nodes){
    if(other.id===removed.node.id||other.id===camera.id)continue;
    const data=fields(other);
    if(affectsCamera(data,identifier))throw Error('Remove the link from '+other.name+' before removing this Camera texture.');
  }
  changes.push(...textureCategoryEdit(project,project.nodes.some(n=>n.parent===removed.node.parent&&n.id!==removed.node.id)));
  const current=changes.length?applyAssetPackage(core,project,changes,{},camera.identifier).project:project;
  const save=core.exportNative(current),owner=current.nodes.find(n=>n.identifier===identifier&&n.model===removed.node.model);
  if(!owner)throw Error('The extraction is missing from its native textures library.');
  const bytes=editMember(save,current,owner.document,raw=>removeNativeRecord(raw,owner));
  const next=core.import(bytes,project.name+'.'+save.extension);next.name=project.name;
  const selected=next.nodes.find(n=>n.identifier===camera.identifier&&n.model==='camera');
  if(!selected)throw Error('Could not reopen the Camera after removing its extraction.');
  return {project:next,select:selected.id};
}

export function renderCameraExtractions(host:HTMLElement,project:Project,camera:SceneNode,action:(value:CameraAction)=>void,select?:(id:string)=>void){
  const rows=cameraRows(project,camera);
  const sections:[string,CameraSource[]][]=[['Texture Extraction',['color']],['Camera Depth Extraction',['depth']],['Segmentation',[...maskKinds]]];
  for(const [title,kinds] of sections){
    const present=rows.filter(r=>kinds.includes(r.kind));
    const section=inspectorSection(host,title,!!present.length),heading=section.querySelector('summary')!;
    if(kinds.length>1||!present.length){
      const add=document.createElement('button');add.type='button';add.className='camera-add';add.textContent='+';
      add.setAttribute('aria-label',title==='Texture Extraction'?'Add texture extraction':'Add '+title.toLowerCase());
      const menu=document.createElement('div');menu.className='camera-extraction-options';menu.hidden=true;
      add.onclick=event=>{
        event.preventDefault();event.stopPropagation();section.open=true;
        if(kinds.length===1)action(kinds[0]);else{menu.hidden=!menu.hidden;add.setAttribute('aria-expanded',String(!menu.hidden));}
      };
      heading.append(add);
      if(kinds.length>1){
        add.setAttribute('aria-expanded','false');
        for(const kind of kinds){
          const item=document.createElement('button');item.type='button';item.textContent=label[kind];item.onclick=()=>action(kind);menu.append(item);
        }
        section.append(menu);
      }
    }
    for(const {node,kind} of present){
      const row=document.createElement('div'),text=document.createElement('span'),asset=document.createElement('button'),remove=document.createElement('button');
      row.className='camera-extraction-row';text.textContent=label[kind];asset.type='button';asset.textContent=node.name;asset.title=node.name;
      asset.onclick=()=>select?.(node.id);remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','Remove '+node.name);
      remove.onclick=()=>action({remove:node.id});row.append(text,asset,remove);section.append(row);
    }
  }
}
