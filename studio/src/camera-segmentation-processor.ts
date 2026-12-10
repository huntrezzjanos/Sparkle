import {applyEdits,findNodeAtLocation,modify,parseTree,type JSONPath} from 'jsonc-parser';
import type {CompatibilityCore,Project,ProjectEdit,SceneNode} from './core';
import {appendAssetChildren,applyAssetPackage,availableAssetPath,nativeId,nativeSection} from './native-asset-package';
import {editMember} from './scene-edit';
import {mainSourceScene} from './source-scene';
import defaults from './camera-processor-defaults.json';

type RecordNode={identifier:string;modelName:string;name?:string;assetLocator?:string;assetDataHash?:string;children?:RecordNode[];[key:string]:unknown};
export type SegmentationKind='person'|'hair'|'skin';
const encode=new TextEncoder();
const props=(n:SceneNode):Record<string,unknown>=>JSON.parse(n.properties_json);

function availableName(taken:Set<string>,base:string,numbered=false){
  let name=base,counter=0;
  if(numbered||taken.has(name)){do{name=base+counter++;}while(taken.has(name));}
  taken.add(name);return name;
}
function copyShaderIds(project:Project,preset:RecordNode,existing:SceneNode,ids:Map<string,string>){
  ids.set(preset.identifier,existing.identifier!);
  const source=preset.children??[],children=project.nodes.filter(n=>n.parent===existing.id);
  if(source.length!==children.length)throw Error('The matching shader has a different interface.');
  source.forEach((child,i)=>{
    const row=children[i];
    if(!row.identifier||row.model!==child.modelName)throw Error('The matching shader interface is incomplete.');
    copyShaderIds(project,child,row,ids);
  });
}
function appendGraphRows(text:string,path:JSONPath,rows:unknown[]){
  const root=parseTree(text),list=root&&findNodeAtLocation(root,path);
  if(!list)return applyEdits(text,modify(text,path,rows,{}));
  if(list.type!=='array')throw Error('A segmentation graph table is not an array.');
  return applyEdits(text,[{offset:list.offset+list.length-1,length:0,content:(list.children?.length?',':'')+rows.map(row=>JSON.stringify(row)).join(',')}]);
}
export function supportsNativeSegmentationProcessor(project:Project){
  const scope=mainSourceScene(project);
  if(!scope||!scope.layers||!scope.manifest||scope.owner.document!==scope.scene.document)return false;
  const root=project.source_documents[scope.owner.document];
  if(!root||typeof props(scope.focus).cameraVisibility!=='number')return false;
  const doc=JSON.parse(root.original_json.replace(/^\uFEFF/,''));
  return doc.usingPatchesV2===true&&Array.isArray(doc.visual_programming?.graphs)&&doc.visual_programming.graphs.length===1;
}

/** A v181 Device segmentation recipe creates a raw mask and the connected scene and graph together. */
export function insertNativeSegmentationProcessor(core:CompatibilityCore,project:Project,camera:SceneNode,layer:SceneNode,kind:SegmentationKind,selected:string){
  const scope=mainSourceScene(project);
  if(!scope?.manifest||!supportsNativeSegmentationProcessor(project))throw Error('This segmentation pipeline needs a numeric project scene and its editable root patch graph.');
  const doc=scope.owner.document,all=project.nodes.filter(n=>n.document===doc),taken=new Set(all.map(n=>n.name));
  const texture=all.find(n=>n.model==='cameraTexture'&&props(n).sourceSceneObjectIdentifier===camera.identifier);
  if(!texture?.identifier||!layer.identifier)throw Error('The pipeline needs its source Camera texture and layer.');
  const ids=new Map(Object.entries(defaults.models).map(([key,model])=>[key,nativeId(model)]));
  ids.set('@cameraTexture@',texture.identifier);
  const layerTemplate=JSON.parse(defaults.layers[0]) as RecordNode;ids.set(layerTemplate.identifier,layer.identifier);
  for(let i=0;i<defaults.ports.length;i++)ids.set('@port'+i+'@',crypto.getRandomValues(new BigUint64Array(1))[0].toString());
  const maskToken=(JSON.parse(defaults.textures[0]) as RecordNode).identifier;
  if(kind==='hair')ids.set(maskToken,nativeId('hairSegmentationTexture'));
  const replace=(text:string)=>text.replace(/@(?:id\d+|port\d+|cameraTexture)@/g,key=>{
    const match=ids.get(key);if(!match)throw Error('The native segmentation recipe contains an unresolved reference.');return match;
  });
  const files:Record<string,Uint8Array>={},shaderRows:string[]=[];
  for(const shader of defaults.shaders){
    const native=JSON.parse(shader.row) as RecordNode;
    const existing=all.find(n=>n.model===native.modelName&&props(n).assetDataHash===native.assetDataHash);
    if(existing){copyShaderIds(project,native,existing,ids);continue;}
    const locator=availableAssetPath(project,native.assetLocator!),name=availableName(taken,native.name!);
    let raw=replace(shader.row);
    raw=raw.replace('"assetLocator":'+JSON.stringify(native.assetLocator),'"assetLocator":'+JSON.stringify(locator))
      .replace('"name":'+JSON.stringify(native.name),'"name":'+JSON.stringify(name));
    shaderRows.push(raw);files[locator]=encode.encode(shader.source);
  }
  const values=(raw:string[])=>raw.map(text=>JSON.parse(replace(text)) as RecordNode),textures=values(defaults.textures);
  const mask=textures[0];mask.name=availableName(taken,'segmentationMaskTexture',true);
  mask.modelName=kind==='hair'?'hairSegmentationTexture':'personSegmentationTexture';mask.modelType=kind==='person'?0:kind==='hair'?1:2;
  for(const target of textures.slice(1))target.name=availableName(taken,target.name!);
  const canvas=values(defaults.focus)[0],baseLayer=String(props(scope.focus).layerIdentifier??'layer0');
  canvas.name=availableName(taken,'canvas',true);canvas.layerIdentifier=baseLayer;
  for(const rect of canvas.children??[])rect.layerIdentifier=rect.name==='bg'?layer.name:baseLayer;
  const patches=values(defaults.patches);
  const producer=patches.find(n=>n.modelName==='producer_patch_model');if(producer)producer.name=mask.name;
  const changes=[nativeSection(project,'textures',textures),nativeSection(project,'materials',values(defaults.materials)),
    appendAssetChildren(scope.focus,[canvas])];
  if(shaderRows.length){
    const section=all.find(n=>n.parent===scope.owner.id&&n.model==='shaders'),parent=section??scope.owner;
    const records='['+shaderRows.join(',')+']';
    const append_children_json=section?records:'[{"modelName":"shaders","identifier":'+JSON.stringify(nativeId('shaders'))+',"children":'+records+'}]';
    changes.push({document:parent.document,pointer:parent.pointer,properties_json:'{}',append_children_json});
  }
  const capabilities:Record<string,boolean>={effectUsesSegmentationType:true,effectUsesVisualShaders:true,effectUsesShaderCode:true,
    effectUsesRenderPasses:true,effectUsesComposedMaterial:true,effectUsesComponentEvaluation:true};
  const selectedFlag={person:'effectUsesSegmentation',hair:'effectUsesHairSegmentation',skin:'effectUsesSkinSegmentation'}[kind];
  capabilities[selectedFlag]=true;changes.push({document:scope.manifest.document,pointer:scope.manifest.pointer,properties_json:JSON.stringify(capabilities)});
  const assets=applyAssetPackage(core,project,changes as ProjectEdit[],files,camera.identifier!).project,updated=mainSourceScene(assets)!;
  const save=core.exportNative(assets);
  const bytes=editMember(save,assets,updated.owner.document,raw=>{
    const bom=raw[0]===0xef&&raw[1]===0xbb&&raw[2]===0xbf?'\uFEFF':'';
    let text=new TextDecoder().decode(raw);
    for(const [table,rows] of [['patches',patches],['ports',values(defaults.ports)],['connections',values(defaults.connections)]] as const)
      text=appendGraphRows(text,['visual_programming',table],rows);
    text=appendGraphRows(text,['visual_programming','graphs',0,'subpatches'],defaults.rootPatches.map(id=>ids.get(id)!));
    return encode.encode(bom+text);
  });
  const next=core.import(bytes,project.name+'.'+save.extension);next.name=project.name;
  const owner=next.nodes.find(n=>n.identifier===selected);if(!owner)throw Error('The originating inspector could not be reopened.');
  return {project:next,select:owner.id};
}
