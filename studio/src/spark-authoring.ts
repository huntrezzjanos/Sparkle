import {renderTextureSampler} from './texture-sampler-inspector';
import {zipSync} from 'three/addons/libs/fflate.module.js';
import type {CompatibilityCore,Project,SceneNode} from './core';
import type {PatchWire} from './patch-graph-view';
import {validateLegacyWire} from './legacy-patch-wire';
import {sourceTextureChoices} from './material-textures';
import {mainSourceScene,supportsNativeObjectCreation} from './source-scene';
import {faceTrackerOverrides} from './face-ports';
import defaults from './spark-defaults.json';
import capturedInsertions from './captured-insert-defaults.json';
import textDefaults from './captured-text-defaults.json';
import {bundledDefaultFont,embedNativeFont} from './native-font-asset';
import {defaultFontIdentity,projectFonts,stockFonts,type StockFont} from './stock-fonts';
import trackerDefaults from './captured-tracker-defaults.json';
import {renderRectangleDimensions} from './rectangle-inspector';
import {renderNativeSceneFields} from './native-scene-fields';
import {beginInspectorDraw,inspectorSection} from './source-inspector-fields';
import {changeCameraExtraction,renderCameraExtractions,type CameraAction} from './camera-extractions';
import {renderTrackerExtractions,type TrackerTextureAction} from './tracker-extractions';
import {insertNativeSegmentationProcessor,supportsNativeSegmentationProcessor,type SegmentationKind} from './camera-segmentation-processor';

type Fields=Record<string,unknown>;
interface SparkObject extends Fields {modelName:string;identifier:string;name?:string;children?:SparkObject[]}
type ObjectKind=keyof typeof defaults.objects;
const savedInsertions=Object.keys(capturedInsertions) as (keyof typeof capturedInsertions)[];
export const sceneInsertions=['Canvas','Rectangle','Face Tracker','Plane Tracker','Target Tracker','Hand Tracker','Face Mesh','Plane','Null Object','2D Stack','2D Text','3D Text',...savedInsertions] as const;
export type SceneInsertion=typeof sceneInsertions[number];
export function isSceneInsertion(kind:string|undefined):kind is SceneInsertion {
  return sceneInsertions.some(name=>name===kind);
}
interface Change {document:string;pointer:string;properties_json:string;append_children?:SparkObject[]}
export interface AuthoredChange {project:Project;select:string}
const properties=(node:SceneNode):Fields=>JSON.parse(node.properties_json);

/** A new native ZIP project with independent IDs for every document. Group
 * and scene defaults come from v181's bundled v171 Face Tracker preset. */
export function newSparkDocument(core:CompatibilityCore):Project {
  const uuid=crypto.randomUUID();
  const namespaces=new Map<string,string>([['$DOCUMENT_UUID',uuid]]);
  const doc=JSON.parse(JSON.stringify(defaults.document).replace(/\$DOCUMENT_UUID|\$SOURCE_UUID_\d+/g,key=>{
    if(!namespaces.has(key))namespaces.set(key,crypto.randomUUID());
    return namespaces.get(key)!;
  }));
  doc.id=uuid.replaceAll('-','');
  doc.previousDocumentIds=[doc.id];
  doc.revision=crypto.randomUUID().replaceAll('-','');
  doc.creatorPlatform=/Win/i.test(navigator.platform)?'windows':/Mac/i.test(navigator.platform)?'macosx':'linux';
  const bytes=zipSync({'main.json':new TextEncoder().encode(JSON.stringify(doc))},{level:1});
  const project=core.import(bytes,'Untitled.arproj');
  project.name='Untitled';
  return project;
}

function authorable(project:Project){
  return !project.preview.compiled_document&&project.versions.length===1&&project.versions[0]===171&&
    project.nodes.some(n=>n.model==='document'&&n.pointer==='');
}
function newObject(project:Project,model:ObjectKind,stem:string,extra:Fields={},document?:string):SparkObject{
  const names=new Set(project.nodes.filter(n=>!document||n.document===document).map(n=>n.name));
  let index=0;while(names.has(stem+index))index++;
  return {...structuredClone(defaults.objects[model]),modelName:model,
    identifier:model+':1-'+crypto.randomUUID(),name:stem+index,...extra};
}
const patch=(node:SceneNode,values:Fields):Change=>({document:node.document,pointer:node.pointer,properties_json:JSON.stringify(values)});
const append=(parent:SceneNode,object:SparkObject):Change=>({...patch(parent,{}),append_children:[object]});
function apply(core:CompatibilityCore,project:Project,changes:Change[],id:string):AuthoredChange {
  // One Rust rebuild and one undo step for linked scene/asset changes. All
  // existing object pointers remain stable because children can only append.
  const next=core.import(new TextEncoder().encode(JSON.stringify({...project,edits:[...project.edits,...changes]})));
  const selected=next.nodes.find(n=>n.identifier===id);
  if(!selected)throw Error('The new Spark object could not be resolved.');
  return {project:next,select:selected.id};
}
function container(project:Project,model:string){
  const nodes=project.nodes.filter(n=>n.model===model);
  if(nodes.length!==1)throw Error('This operation requires one '+model+' container.');
  return nodes[0];
}
export function wirePatches(core:CompatibilityCore,project:Project,container:SceneNode,wire:PatchWire):Project{
  if(container.model!=='connections_model')throw Error('This graph uses a different connection format.');
  const edges=project.nodes.filter(n=>n.parent===container.id&&n.model==='connection_model');
  const existing=edges.filter(n=>properties(n).toPort===wire.toPort);
  if(existing.length>1)throw Error('This input already has multiple saved connections.');
  const old=existing[0];
  if(old&&properties(old).fromPort===wire.fromPort)return project;
  validateLegacyWire(project,container,wire);
  const key='connection_model:'+crypto.randomUUID().toUpperCase();
  const change=old?patch(old,{...wire}):append(container,{modelName:'connection_model',identifier:key,...wire});
  return apply(core,project,[change],wire.toPatch).project;
}
export function canEditFaceSettings(project:Project){return !!mainSourceScene(project)?.manifest&&project.versions.length===1&&nativeFaceCount(project)>0;}
export function canInsertSceneObject(project:Project,kind:SceneInsertion) {
  const scope=mainSourceScene(project);
  if(!supportsNativeObjectCreation(project))return false;
  if(kind==='Plane Tracker'||kind==='Target Tracker'){
    if(!scope?.manifest||!project.nodes.some(n=>n.id===scope.focus.parent&&n.model==='camera'))return false;
    const spatial=project.nodes.filter(n=>n.document===scope.scene.document&&n.pointer.startsWith(scope.scene.pointer+'/children/'));
    return !spatial.some(n=>n.model==='plane_tracker_model'||kind==='Plane Tracker'&&n.model==='moving_target_tracker_model');
  }
  if(kind==='2D Text'||kind==='3D Text'){
    return !!scope&&!!(scope.fonts||scope.canAddFontGroup)&&(kind!=='3D Text'||(!!scope.manifest&&canCreateMaterial(project)));
  }
  if(kind==='Face Mesh'||kind==='Face Tracker'||kind==='Hand Tracker')return !!scope?.manifest;
  return !!mainSourceScene(project);
}
function includeTextFont(project:Project,changes:Change[],face=stockFonts.get(defaultFontIdentity)!):string{
  const scope=mainSourceScene(project)!;
  const fontIdentity=face.identity;
  const existing=projectFonts(project).find(n=>n.model==='local_font_model'&&properties(n).fontIdentity===fontIdentity);
  if(existing?.identifier)return existing.identifier;
  if(!scope.fonts&&!scope.canAddFontGroup)throw Error('Attach the font files and collections for this project.');
  const font={modelName:'local_font_model',name:face.label,identifier:'local_font_model:1-'+crypto.randomUUID(),
    fontIdentity,assetLocator:'1-'+crypto.randomUUID(),excludeDuringExport:false,excludeFromPackage:false,isExternalAsset:false};
  changes.push(scope.fonts?append(scope.fonts,font):append(scope.owner,{modelName:'fonts',identifier:'fonts:1-'+crypto.randomUUID(),children:[font]}));
  return font.identifier;
}
export function setStockTextFont(core:CompatibilityCore,project:Project,node:SceneNode,face:StockFont,bytes:Uint8Array):Project{
  const scope=mainSourceScene(project);
  if(!scope||!supportsNativeObjectCreation(project)||!node.identifier||node.document!==scope.scene.document||
    !node.pointer.startsWith(scope.scene.pointer+'/children/')||!['2_d_text_model','text_extrusion_model'].includes(node.model)){
    throw Error('Choose a text object in the main scene.');
  }
  const changes:Change[]=[];
  const identifier=includeTextFont(project,changes,face);
  if(properties(node).fontIdentifier!==identifier)changes.push(patch(node,{fontIdentifier:identifier}));
  if(scope.manifest&&properties(scope.manifest).effectUsesFonts===false)changes.push(patch(scope.manifest,{effectUsesFonts:true}));
  const edited=changes.length?apply(core,project,changes,node.identifier).project:project;
  const record=projectFonts(edited).find(n=>n.identifier===identifier);
  const locator=record&&properties(record).assetLocator;
  if(typeof locator!=='string')throw Error('The selected font is missing its native asset location.');
  return embedNativeFont(core,edited,locator,bytes);
}
function capturedTextObject(project:Project,kind:keyof typeof textDefaults,parent:SceneNode,changes:Change[]):SparkObject{
  const data=structuredClone(textDefaults[kind]),scope=mainSourceScene(project)!;
  const names=new Set(project.nodes.filter(n=>n.document===scope.focus.document).map(n=>n.name));
  const stem=data.name.replace(/\d+$/,'');
  let i=0;while(names.has(stem+i))i++;
  const object:SparkObject={...data,name:stem+i,identifier:data.modelName+':1-'+crypto.randomUUID(),layerIdentifier:layer(project,parent)};
  if(kind!=='2D Stack')object.fontIdentifier=includeTextFont(project,changes);
  if(typeof properties(scope.focus).cameraVisibility==='string'){
    object.cameraVisibility='back|front';object.outputVisibility='preview|capture';
    if(kind==='3D Text')object.renderPass='main_scene';
    else{
      object.fillMode='none';object.horizontalAlignment='center';object.verticalAlignment='center';
      if(kind==='2D Text'){
        object.horizontalTextAlignment='center';object.verticalTextAlignment='center';
        if(typeof object.color==='number')object.color='0x'+object.color.toString(16).padStart(8,'0');
      }
    }
  }
  return object;
}
function applyText(core:CompatibilityCore,project:Project,changes:Change[],object:SparkObject):AuthoredChange{
  const authored=apply(core,project,changes,object.identifier);
  const font=authored.project.nodes.find(n=>n.identifier===object.fontIdentifier&&n.model==='local_font_model');
  if(!font)return authored;
  const {assetLocator,fontIdentity,isExternalAsset}=properties(font);
  if(typeof assetLocator!=='string'||fontIdentity!=='com.facebook.editor.fonts.facebooksans-bold'||isExternalAsset!==false)return authored;
  if(!/^\d+-[\da-f-]+$/i.test(assetLocator)||authored.project.asset_candidates.includes(assetLocator))return authored;
  const next=embedNativeFont(core,authored.project,assetLocator,bundledDefaultFont());
  const selected=next.nodes.find(n=>n.identifier===object.identifier);
  if(!selected)throw Error('Could not reopen the newly authored text.');
  return {project:next,select:selected.id};
}
export function canAddLayer(project:Project){
  return supportsNativeObjectCreation(project)&&!!mainSourceScene(project)?.layers;
}
// v181's layer factory indexes these twelve colors by generationIndex modulo 12.
const layerColors=[
  0xff8c72cb,0xffec7ebd,0xfff35369,0xfffb724b,0xfff7923b,0xfffcd872,
  0xffa3ce71,0xff6bcebb,0xff54c7ec,0xffa3cedf,0xffb9cad2,0xff5f6673,
];
export function addLayer(core:CompatibilityCore,project:Project):AuthoredChange {
  const scope=mainSourceScene(project),parent=scope?.layers;
  if(!parent||!supportsNativeObjectCreation(project))throw Error('Layer creation is only verified for v171 and native v181 projects.');
  const existing=project.nodes.filter(node=>node.parent===parent.id&&node.model==='layer');
  const taken=new Set(existing.map(node=>node.name));
  let suffix=0;while(taken.has('layer'+suffix))suffix++;
  const indices=new Set(existing.map(node=>properties(node).generationIndex??0));
  let generationIndex=0;
  while(indices.has(generationIndex))generationIndex++;
  const example=existing.map(node=>properties(node).color).find(value=>value!==undefined);
  const named=typeof example==='string'||(example===undefined&&scope.version===181);
  const index=generationIndex%layerColors.length;
  // Monolithic v181 saves its factory's quantized integer swatches.
  const numericSwatches=[0xff8c72ca,0xffeb7dbd,0xfff25269,0xfffa724a];
  const swatch=!named&&scope.version===181?(numericSwatches[index]??layerColors[index]):layerColors[index];
  const color=named?'0x'+swatch.toString(16).padStart(8,'0'):swatch;
  const identifier='layer:1-'+crypto.randomUUID();
  return apply(core,project,[append(parent,{modelName:'layer',identifier,name:'layer'+suffix,generationIndex,color,hidden:false})],identifier);
}
function layer(project:Project,parent:SceneNode) {
  const group=mainSourceScene(project)?.layers;
  return properties(parent).layerIdentifier??(group&&project.nodes.find(n=>n.parent===group.id&&n.model==='layer')?.name)??'layer0';
}
export function nativeFaceCount(project:Project){
  const manifest=mainSourceScene(project)?.manifest;
  const count=manifest&&properties(manifest).faceTrackerMaxFaces;
  return typeof count==='number'&&Number.isInteger(count)&&count>=1&&count<=5?count:0;
}
export function setNativeFaceCount(core:CompatibilityCore,project:Project,count:number):Project{
  const scope=mainSourceScene(project),manifest=scope?.manifest;
  if(!manifest||!scope||project.versions.length!==1||!nativeFaceCount(project)||!Number.isInteger(count)||count<1||count>5)
    throw Error('Choose between 1 and 5 tracked faces in an editable Spark project.');
  if(count===nativeFaceCount(project))return project;
  const higherSlot=project.nodes.find(node=>{
    if(node.document!==scope.scene.document||(node.model!=='facetracker'&&node.model!=='facehigh'))return false;
    const slot=properties(node).faceId;
    return typeof slot==='number'&&slot>=count;
  });
  if(higherSlot)throw Error('Assign '+higherSlot.name+' to an available face before reducing the limit.');
  if(!manifest.identifier)throw Error('The project manifest has no saved identifier.');
  return apply(core,project,[patch(manifest,{faceTrackerMaxFaces:count})],manifest.identifier).project;
}
export function setTrackedFace(core:CompatibilityCore,project:Project,tracker:SceneNode,faceId:number):AuthoredChange{
  if(mainSourceScene(project)?.scene.document!==tracker.document||tracker.model!=='facetracker'||!tracker.identifier
      ||project.versions.length!==1||!Number.isInteger(faceId)||faceId<0||faceId>=nativeFaceCount(project))throw Error('This face is unavailable in the project.');
  if(properties(tracker).faceId===faceId)return {project,select:tracker.id};
  const changes=[patch(tracker,{faceId})];
  for(const mesh of project.nodes){
    if(mesh.document!==tracker.document||mesh.model!=='facehigh')continue;
    const data=properties(mesh);
    const extraction=mesh.parent===tracker.id&&Array.isArray(data.extractedTextureIdentifiers)&&!data.drivingTrackerIdentifier;
    if((data.drivingTrackerIdentifier===tracker.identifier||extraction)&&data.faceId!==faceId)changes.push(patch(mesh,{faceId}));
  }
  return apply(core,project,changes,tracker.identifier);
}

export function renderFaceProperties(host:HTMLElement,project:Project,node:SceneNode,edit:(data:Fields)=>void,track:(slot:number)=>void){
  host.replaceChildren();
  if(mainSourceScene(project)?.scene.document!==node.document||!['facetracker','facehigh'].includes(node.model))return;
  const data=properties(node);
  function row(label:string,input:HTMLElement){
    const el=document.createElement('label');el.className='spark-field';el.append(label,input);
    input.setAttribute('aria-label',label);host.append(el);
  }
  if(node.model==='facetracker'){
    const count=nativeFaceCount(project),select=document.createElement('select');
    for(let slot=0;slot<count;slot++)select.add(new Option('Face '+(slot+1),String(slot)));
    if(typeof data.faceId!=='number'||!Number.isInteger(data.faceId)||data.faceId<0||data.faceId>=count){
      const current=new Option('-','');current.disabled=true;select.add(current);select.value='';
    }else select.value=String(data.faceId);
    const signal=faceTrackerOverrides(project).get(node.id);
    if(signal!==undefined){
      if(signal>=count)select.add(new Option('Face '+(signal+1),String(signal)));
      select.value=String(signal);select.title='Edit Index on the connected Face Select patch.';
    }
    select.disabled=!count||signal!==undefined;select.onchange=()=>track(Number(select.value));
    row('Tracked Face',select);
    return;
  }
  for(const [label,key] of [['Eyes','eyesMode'],['Mouth','mouthMode']]){
    const raw=data[key]===undefined?3:data[key];
    const open=raw===3||raw==='empty';
    const patched=raw===1||raw==='patched',filled=raw===2||raw==='filled';
    if(!open&&!patched&&!filled)continue;
    const check=document.createElement('input');check.type='checkbox';check.checked=open;
    check.onchange=()=>{
      if(check.checked){edit({[key]:typeof raw==='string'?'empty':3});return;}
      // Ordinary occlusion and retouch meshes shipped with v181 use patched (1)
      // to cover an opening. Preserve the alternate filled code in authored files.
      const original=project.source_documents[node.document];
      let saved:unknown=original&&JSON.parse(original.original_json.replace(/^\uFEFF/,''));
      for(const part of node.pointer.split('/').slice(1))saved=saved&&typeof saved==='object'?(saved as Fields)[part.replace(/~1/g,'/').replace(/~0/g,'~')]:undefined;
      const source=saved&&typeof saved==='object'?(saved as Fields)[key]:undefined;
      const closed=filled||source===2||source==='filled'?'filled':'patched';
      edit({[key]:typeof raw==='string'?closed:closed==='filled'?2:1});
    };
    row(label,check);
  }
}
function insertFaceObject(core:CompatibilityCore,project:Project,selected:string,kind:'Face Tracker'|'Face Mesh'):AuthoredChange {
  const scope=mainSourceScene(project);
  if(!scope?.manifest)throw Error('The project has no editable face-tracking scene.');
  const {focus,manifest}=scope;
  const manifestValues=properties(manifest), changes:Change[]=[];
  const capabilities:Fields={};
  for(const key of ['effectUsesFaceTracker','effectUsesFaceTracker3D']){
    if(manifestValues[key]!==true)capabilities[key]=true;
  }
  if(Object.keys(capabilities).length)changes.push(patch(manifest,capabilities));
  const named=typeof properties(focus).cameraVisibility==='string';
  const visibility=named?{cameraVisibility:'back|front',outputVisibility:'preview|capture'}:{};
  const makeTracker=()=>newObject(project,'facetracker','faceTracker',{...visibility,layerIdentifier:layer(project,focus)},focus.document);
  if(kind==='Face Tracker'){
    const tracker=makeTracker();
    return apply(core,project,[...changes,append(focus,tracker)],tracker.identifier);
  }
  const nodes=new Map(project.nodes.map(node=>[node.id,node]));
  const candidate=nodes.get(selected);
  const selection=candidate?.document===focus.document?candidate:undefined;
  let tracker=selection;
  while(tracker&&tracker.model!=='facetracker')tracker=tracker.parent?nodes.get(tracker.parent):undefined;
  const group=tracker&&selection?.model==='sceneObject'?selection:undefined;
  tracker??=project.nodes.find(node=>node.model==='facetracker'&&node.parent===focus.id);
  const newTracker=tracker?undefined:makeTracker();
  const parent=group??tracker??focus;
  const trackerId=tracker?.identifier??newTracker?.identifier;
  if(!trackerId)throw Error('The selected Face Tracker is missing its native identifier.');
  const mesh=newObject(project,'facehigh','faceMesh',{
    ...visibility,...(named?{eyesMode:'empty',mouthMode:'empty',faceDistortionMode:'vertex',faceMeshResolution:'high',renderPass:'main_scene'}:{}),
    drivingTrackerIdentifier:trackerId,
    faceId:tracker?properties(tracker).faceId??0:0,
    layerIdentifier:layer(project,parent),
    children:[{modelName:'blend_shapes_model',identifier:'blend_shapes_model:1-'+crypto.randomUUID()}],
  },focus.document);
  if(newTracker){
    newTracker.children=[mesh];changes.push(append(focus,newTracker));
  }else changes.push(append(parent,mesh));
  return apply(core,project,changes,mesh.identifier);
}
export function insertSceneObject(core:CompatibilityCore,project:Project,selected:string,kind:SceneInsertion):AuthoredChange{
  if(!canInsertSceneObject(project,kind))throw Error('This object requires an editable Spark scene.');
  if(kind==='Hand Tracker'){
    const scope=mainSourceScene(project)!;
    const parent=scope.focus;
    const preset=trackerDefaults[kind],stem=preset.name.replace(/\d+$/,'');
    const names=new Set(project.nodes.filter(n=>n.document===parent.document).map(n=>n.name));
    let index=0;while(names.has(stem+index))index++;
    const identifier='handtracker:1-'+crypto.randomUUID();
    const object:SparkObject={...structuredClone(preset),name:stem+index,identifier,layerIdentifier:layer(project,parent)};
    const camera=project.nodes.find(n=>n.id===parent.parent);
    if(camera&&typeof properties(camera).cameraVisibility==='string'){
      object.cameraVisibility='back|front';
      object.outputVisibility='preview|capture';
    }
    const changes:Change[]=[append(parent,object)];
    if(properties(scope.manifest!).effectUsesHandTracker!==true)
      changes.push(patch(scope.manifest!,{effectUsesHandTracker:true}));
    return apply(core,project,changes,identifier);
  }
  if(kind==='Plane Tracker'||kind==='Target Tracker'){
    const scope=mainSourceScene(project)!,camera=project.nodes.find(n=>n.id===scope.focus.parent)!;
    const selection=project.nodes.find(n=>n.id===selected),scene=scope.scene;
    const parent=selection?.document===scene.document&&selection.pointer.startsWith(scene.pointer+'/children/')&&'transform' in properties(selection)?selection:scene;
    const preset=trackerDefaults[kind],stem=preset.name.replace(/\d+$/,'');
    const names=new Set(project.nodes.filter(n=>n.document===scene.document).map(n=>n.name));
    let index=0;while(names.has(stem+index))index++;
    const identifier=preset.modelName+':1-'+crypto.randomUUID();
    const object:SparkObject={...structuredClone(preset),name:stem+index,identifier,layerIdentifier:layer(project,parent)};
    const named=typeof properties(camera).cameraVisibility==='string';
    if(named){
      object.cameraVisibility='back';object.outputVisibility='preview|capture';
      object[kind==='Plane Tracker'?'mode':'patternType']='plane';
    }
    const manifest=scope.manifest!,old=properties(manifest);
    const flags=kind==='Plane Tracker'?['effectUsesWorldTracker']:['effectUsesMovingTargetTracking','effectUsesUnifiedTargetTracking','effectUsesInstruction'];
    const changes:Change[]=[append(parent,object)];
    if(flags.some(k=>old[k]!==true))changes.push(patch(manifest,Object.fromEntries(flags.map(k=>[k,true]))));
    const updateSource=named?'world_tracker':1;
    if(properties(camera).updateSource!==updateSource)changes.push(patch(camera,{updateSource}));
    return apply(core,project,changes,identifier);
  }
  if(Object.hasOwn(capturedInsertions,kind)){
    const template=capturedInsertions[kind as keyof typeof capturedInsertions];
    const scope=mainSourceScene(project)!;
    const focus=scope.focus;
    const selection=project.nodes.find(node=>node.id===selected);
    const inScene=selection?.document===focus.document&&
      (selection.pointer===scope.scene.pointer||selection.pointer.startsWith(scope.scene.pointer+'/'));
    // The original session saved a selected emitter under a speaker, under a
    // spot light. Object parenting is independent of whether it draws a mesh.
    const parent=inScene&&selection?.identifier&&'transform' in properties(selection)?selection:focus;
    const names=new Set(project.nodes.filter(node=>node.document===focus.document).map(node=>node.name));
    const stem=template.name.replace(/\d+$/,'');
    let suffix=0;while(names.has(stem+suffix))suffix++;
    const identifier=template.modelName+':1-'+crypto.randomUUID();
    const object:SparkObject={...structuredClone(template),identifier,name:stem+suffix,layerIdentifier:layer(project,parent)};
    if(kind==='Speaker')object.children=[{modelName:'audioTransforms',identifier:'audioTransforms:1-'+crypto.randomUUID()}];
    if(typeof properties(focus).cameraVisibility==='string'){
      object.cameraVisibility='back|front';object.outputVisibility='preview|capture';
      if(typeof object.color==='number')object.color='0x'+object.color.toString(16).padStart(8,'0');
    }
    return apply(core,project,[append(parent,object)],identifier);
  }
  if(kind==='Plane'||kind==='Null Object'){
    const focus=mainSourceScene(project)!.focus;
    const selection=project.nodes.find(node=>node.id===selected);
    const parent=selection&&selection.document===focus.document&&
      ['focalDistance','facetracker','handtracker','sceneObject','plane','camera','mesh','master3dobject','3_d_object_instance'].includes(selection.model)
      ?selection:focus;
    // v181 stores named enums in split scene files and ordinals in its v171 presets.
    const named=typeof properties(focus).cameraVisibility==='string';
    const common={
      cameraVisibility:named?'back|front':3,outputVisibility:named?'preview|capture':3,
      layerIdentifier:layer(project,parent)
    };
    const object=kind==='Null Object'
      ?newObject(project,'sceneObject','nullObject',{...common,shapeColor:named?'0xff808080':0xff808080},focus.document)
      :newObject(project,'plane','plane',{...common,renderPass:named?'main_scene':2,
        horizontalAlignment:named?'center':1,verticalAlignment:named?'center':1},focus.document);
    return apply(core,project,[append(parent,object)],object.identifier);
  }
  if(kind==='Face Tracker'||kind==='Face Mesh')return insertFaceObject(core,project,selected,kind);
  const nodes=new Map(project.nodes.map(n=>[n.id,n]));
  const scope=mainSourceScene(project)!;
  const selectedObject=nodes.get(selected);
  const spatialSelection=selectedObject?.document===scope.scene.document&&selectedObject.pointer.startsWith(scope.scene.pointer+'/children/')
    &&'transform' in properties(selectedObject)?selectedObject:scope.focus;
  if(kind==='3D Text'){
    const changes:Change[]=[];
    if(scope.manifest){
      const flags=properties(scope.manifest);
      if(flags.effectUsesFonts!==true||flags.effectUsesTextExtrusion!==true)
        changes.push(patch(scope.manifest,{effectUsesFonts:true,effectUsesTextExtrusion:true}));
    }
    const object=capturedTextObject(project,kind,spatialSelection,changes);
    const material=makeDefaultMaterial(project);
    changes.push(insertMaterial(project,material));
    object.children=['front','back','side'].map(side=>{
      const modelName='text_extrusion_'+side+'_model';
      return {modelName,identifier:modelName+':1-'+crypto.randomUUID(),hidden:false,physicsEnabled:false,tags:[],
        animationMask:{position:false,rotation:false,scale:false},
        cameraVisibility:object.cameraVisibility,outputVisibility:object.outputVisibility,layerIdentifier:object.layerIdentifier,
        transform:{rx:0,ry:0,rz:0,sx:1,sy:1,sz:1,x:0,y:0,z:0},
        isMaterialIdentifierEnabled:true,materialIdentifier:material.identifier};
    });
    changes.push(append(spatialSelection,object));return applyText(core,project,changes,object);
  }
  let ancestor:SceneNode|undefined=spatialSelection;
  while(ancestor&&!['composition_model','rectangle_model','two_d_stack_model'].includes(ancestor.model))
    ancestor=ancestor.parent?nodes.get(ancestor.parent):undefined;
  const focus=scope.focus,named=typeof properties(focus).cameraVisibility==='string';
  const parent=kind!=='Canvas'?ancestor??project.nodes.find(n=>n.model==='composition_model'&&n.parent===focus.id):undefined;
  const visibility=named?{cameraVisibility:'back|front',outputVisibility:'preview|capture'}:{};
  const canvas=()=>{
    const fields:Fields={...visibility,layerIdentifier:layer(project,spatialSelection)};
    if(named){
      // Vegas2 and NESTracker both preserve the 390 × 844 v181 device profile.
      // If this project has a different full-screen canvas, use its design size.
      const reference=project.nodes.find(n=>n.parent===focus.id&&n.model==='composition_model'&&properties(n).sizingMode==='full_screen'
        &&properties(n).spaceMode==='camera_space');
      const values=reference?properties(reference):{},scale=(values.transform as Record<string,number>|undefined)?.sx;
      Object.assign(fields,{spaceMode:'camera_space',sizingMode:'full_screen',width:values.width??390,height:values.height??844});
      const metric=typeof scale==='number'&&scale>0?scale:0.0005924170836806297;
      fields.transform={...defaults.objects.composition_model.transform,sx:metric,sy:metric,sz:metric};
    }
    return newObject(project,'composition_model','canvas',fields,focus.document);
  };
  if(kind==='Canvas'){
    const object=canvas();return apply(core,project,[append(spatialSelection,object)],object.identifier);
  }
  if(kind==='2D Text'||kind==='2D Stack'){
    const changes:Change[]=[];
    if(kind==='2D Text'&&scope.manifest){
      const flags=properties(scope.manifest);
      if(flags.effectUsesFonts!==true||flags.effectUsesTwoDimensionalText!==true)
        changes.push(patch(scope.manifest,{effectUsesFonts:true,effectUsesTwoDimensionalText:true}));
    }
    const object=capturedTextObject(project,kind,parent??spatialSelection,changes);
    if(parent)changes.push(append(parent,object));
    else{
      const group=canvas();group.children=[object];changes.push(append(spatialSelection,group));
    }
    return kind==='2D Text'?applyText(core,project,changes,object):apply(core,project,changes,object.identifier);
  }
  const dim={unit:{multiplier:1,unitBase:10},value:100};
  const rectangle=newObject(project,'rectangle_model','rectangle',{...visibility,
    ...(named?{fillMode:'none',horizontalAlignment:'center',verticalAlignment:'center',pinnedLeft:true,pinnedTop:true,
      pinnedHorizontalCenterValue:{unit:{multiplier:1,unitBase:10},value:0},
      pinnedVerticalCenterValue:{unit:{multiplier:1,unitBase:10},value:0}}:{}),
    layerIdentifier:layer(project,parent??focus),width:dim,height:dim},focus.document);
  if(parent)return apply(core,project,[append(parent,rectangle)],rectangle.identifier);
  const group=canvas();group.children=[rectangle];
  return apply(core,project,[append(spatialSelection,group)],rectangle.identifier);
}
export function canCreateMaterial(project:Project):boolean{
  const scope=mainSourceScene(project);
  return supportsNativeObjectCreation(project)&&!!scope&&(!!scope.materials||scope.canAddMaterialGroup);
}
function makeDefaultMaterial(project:Project){
  const named=typeof properties(mainSourceScene(project)!.focus).cameraVisibility==='string';
  return newObject(project,'defaultMaterial','material',named?{
    colorEncoding:'linear',blendMode:'alpha',cullMode:'back',multiplyMode:'alpha_only',
    diffuseFactor:'0xffffffff',emissiveFactor:'0xff000000'
  }:{});
}
function insertMaterial(project:Project,object:SparkObject){
  const scope=mainSourceScene(project)!;
  return scope.materials?append(scope.materials,object):
    append(scope.owner,{modelName:'materials',identifier:'materials:1-'+crypto.randomUUID(),children:[object]});
}
export function createMaterial(core:CompatibilityCore,project:Project,node?:SceneNode):AuthoredChange {
  const scope=mainSourceScene(project);
  if(!scope||!canCreateMaterial(project))throw Error('Open a project with an editable materials library.');
  if(node&&node.document!==scope.scene.document)throw Error('Select a surface in the main scene.');
  const object=makeDefaultMaterial(project);
  const insertion=insertMaterial(project,object);
  const changes=node?[insertion,patch(node,{isMaterialIdentifierEnabled:true,materialIdentifier:object.identifier})]:[insertion];
  return apply(core,project,changes,node?.identifier??object.identifier);
}
export const createSurfaceMaterial=createMaterial;
/** Build a temporary copy for the device compiler. The saved source stays unbound. */
export function bindPreviewSurfaces(core:CompatibilityCore,project:Project){
  const scope=mainSourceScene(project);
  if(!scope||!canCreateMaterial(project))return;
  const surfaces=project.nodes.filter(node=>{
    if(node.document!==scope.scene.document||!node.pointer.startsWith(scope.scene.pointer+'/children/')||
      !node.identifier||!['plane','facehigh','rectangle_model'].includes(node.model))return false;
    const p=properties(node);
    if(p.materialIdentifier!==undefined&&p.materialIdentifier!=='')return false;
    if(node.model==='facehigh')return scope.version===171&&p.isMaterialIdentifierEnabled===true&&
      (p.extractedTextureIdentifiers===undefined||(Array.isArray(p.extractedTextureIdentifiers)&&p.extractedTextureIdentifiers.length===0))&&!p.drawHalo;
    return p.isMaterialIdentifierEnabled===false;
  });
  if(!surfaces.length)return;
  const material=makeDefaultMaterial(project);
  material.lightingEnabled=false;
  const changes=[insertMaterial(project,material),...surfaces.map(node=>patch(node,{
    isMaterialIdentifierEnabled:true,materialIdentifier:material.identifier
  }))];
  return {copy:apply(core,project,changes,material.identifier).project,identifier:material.identifier,
    surfaces:surfaces.map(n=>n.identifier!)};
}
export function extractCameraTexture(core:CompatibilityCore,project:Project,node:SceneNode,action:CameraAction='color'):AuthoredChange {
  return changeCameraExtraction(core,project,node,action);
}
export function createSegmentationPipeline(core:CompatibilityCore,project:Project,node:SceneNode,kind:SegmentationKind):AuthoredChange{
  const scope=mainSourceScene(project),camera=scope&&project.nodes.find(n=>n.document===scope.scene.document&&n.model==='camera'&&n.pointer.startsWith(scope.scene.pointer+'/children/'));
  if(!scope||!camera?.identifier||!node.identifier||!supportsNativeSegmentationProcessor(project))throw Error('Open the main native scene to create a segmentation pipeline.');
  const textured=changeCameraExtraction(core,project,camera,'color').project,added=addLayer(core,textured);
  const layer=added.project.nodes.find(n=>n.id===added.select),owner=added.project.nodes.find(n=>n.identifier===camera.identifier);
  if(!layer||!owner)throw Error('The segmentation scene layer or Camera could not be resolved.');
  return insertNativeSegmentationProcessor(core,added.project,owner,layer,kind,node.identifier);
}

type InspectorActions={hasMaterialSlots:boolean;hasMaterialSettings:boolean;edit:(values:Fields)=>void;pickFont?:(font:StockFont)=>void;bindTexture:(graph:string,port:string,texture:string)=>void;place:()=>void;material:()=>void;extract:(action:CameraAction)=>void;faceTexture?:(action:TrackerTextureAction)=>void;selectAsset?:(id:string)=>void;segmentationPipeline?:(kind:SegmentationKind)=>void};
export function renderSparkInspector(host:HTMLElement,project:Project,node:SceneNode,actions:InspectorActions){
  beginInspectorDraw(host,node.id);
  host.replaceChildren();
  const data=properties(node);
  const field=(title:string,control:HTMLElement)=>{
    const label=document.createElement('label');label.className='spark-field';label.append(title,control);
    control.setAttribute('aria-label',title);host.append(label);
  };
  const button=(title:string,label:string,action:()=>void)=>{
    const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',title);b.onclick=action;host.append(b);
  };
  const choose=(label:string,items:SceneNode[],current:unknown,change:(id:string)=>void)=>{
    const select=document.createElement('select');
    select.add(new Option('None',''));
    for(const item of items)if(item.identifier)select.add(new Option(item.name,item.identifier));
    if(typeof current==='string'&&current&&!Array.from(select.options).some(o=>o.value===current))select.add(new Option(current,current));
    select.value=typeof current==='string'?current:'';
    select.onchange=()=>change(select.value);field(label,select);
  };
  if(node.model==='patch_data_base_model'||node.model==='texture'){
    button('Add to Patch Editor','Add to Patch Editor',actions.place);
    if(node.model==='texture'&&!project.preview.compiled_document)renderTextureSampler(host,data,actions.edit);
  }
  for(const p of project.patch_playback?.port_inputs??[]){
    if(p.document!==node.document||p.owner!==node.identifier)continue;
    const graph=project.nodes.find(n=>n.document===p.document&&n.identifier===p.graph);
    if(!graph)continue;
    const select=document.createElement('select');
    const images=project.nodes.filter(n=>n.document===p.document&&n.model==='texture'&&n.identifier);
    const paths=new Set(project.asset_candidates);
    if(!images.some(n=>n.identifier===p.texture))select.add(new Option('Unassigned',p.texture));
    for(const image of images){
      const locator=JSON.parse(image.properties_json).assetLocator;
      const available=paths.has(locator)||paths.has('internal/'+locator);
      const option=new Option(available?image.name:image.name+' (missing file)',image.identifier!);
      option.disabled=!available;select.add(option);
    }
    select.value=p.texture;
    select.onchange=()=>actions.bindTexture(p.graph,p.port,select.value);
    field(p.name,select);
  }
  const scope=mainSourceScene(project);
  renderNativeSceneFields(host,project,node,data,actions.edit,actions.pickFont);
  if(node.model==='device'&&actions.segmentationPipeline&&scope&&supportsNativeObjectCreation(project)&&supportsNativeSegmentationProcessor(project)){
    const section=inspectorSection(host,'Render Output'),row=document.createElement('div'),caption=document.createElement('span'),create=document.createElement('button');
    const menu=document.createElement('div');menu.className='camera-extraction-options';menu.hidden=true;
    row.className='spark-field material-field';caption.textContent='Segmentation';create.type='button';create.textContent='Create';create.setAttribute('aria-label','Create segmentation pipeline');
    create.onclick=()=>{menu.hidden=!menu.hidden;create.setAttribute('aria-expanded',String(!menu.hidden));};
    for(const kind of ['person','hair','skin'] as const){
      const option=document.createElement('button');option.type='button';option.textContent=kind[0].toUpperCase()+kind.slice(1);
      option.onclick=()=>actions.segmentationPipeline!(kind);menu.append(option);
    }
    row.append(caption,create);section.append(row,menu);
  }
  const mainSurface=['plane','facehigh','rectangle_model'].includes(node.model)&&scope?.scene.document===node.document;
  if(node.model==='camera'&&scope&&supportsNativeObjectCreation(project)&&scope.scene.document===node.document&&node.pointer.startsWith(scope.scene.pointer+'/children/')){
    renderCameraExtractions(host,project,node,actions.extract,actions.selectAsset);
  }
  if(node.model==='facetracker'&&scope&&supportsNativeObjectCreation(project)&&scope.scene.document===node.document&&actions.faceTexture)
    renderTrackerExtractions(host,project,node,actions.faceTexture,actions.selectAsset);
  if(!authorable(project)&&!mainSurface)return;
  if(node.model==='rectangle_model'&&!scope){
    const canvas=project.nodes.find(n=>n.id===node.parent&&n.model==='composition_model');
    if(canvas)renderRectangleDimensions(host,data,properties(canvas),actions.edit);
  }
  if(node.model==='rectangle_model'||node.model==='facehigh'||node.model==='plane'){
    if(!actions.hasMaterialSlots)choose('Material',project.nodes.filter(n=>n.category==='material'&&n.model!=='materials'),
      data.isMaterialIdentifierEnabled?data.materialIdentifier:'',id=>actions.edit({isMaterialIdentifierEnabled:!!id,materialIdentifier:id}));
    if(mainSurface?canCreateMaterial(project):!project.preview.compiled_document&&project.nodes.filter(n=>n.model==='materials').length===1)
      button('Create material','Create Material  +',actions.material);
  }
  if(node.model==='defaultMaterial'){
    if(!actions.hasMaterialSettings&&typeof data.diffuseFactor==='number'){
      const original=data.diffuseFactor,input=document.createElement('input');input.type='color';
      input.value='#'+(original&0xffffff).toString(16).padStart(6,'0');
      input.onchange=()=>actions.edit({diffuseFactor:Math.floor(original/0x1000000)*0x1000000+parseInt(input.value.slice(1),16)});
      field('Diffuse color',input);
    }
    if(actions.hasMaterialSettings)return;
    choose('Diffuse texture',sourceTextureChoices(project,node).map(({node:texture,reference})=>({...texture,identifier:reference})),data.isDiffuseTextureIdentifierEnabled?data.diffuseTextureName:'',
      id=>actions.edit({isDiffuseTextureIdentifierEnabled:!!id,diffuseTextureName:id}));
    const opacity=document.createElement('input');opacity.type='number';opacity.min='0';opacity.max='1';opacity.step='any';
    opacity.value=String(data.transparency??1);opacity.onchange=()=>{if(opacity.value!==''&&opacity.validity.valid)actions.edit({transparency:opacity.valueAsNumber});};field('Opacity',opacity);
  }
}
