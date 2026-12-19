import * as THREE from 'three';
import {unzipSync,zipSync} from 'fflate';
import {md5} from '@noble/hashes/legacy';
import {bytesToHex} from '@noble/hashes/utils';
import type {CompatibilityCore,Project,ProjectEdit,SceneNode} from './core';
import {mainSourceScene} from './source-scene';
import {applyAssetPackage,appendAssetChildren,nativeId,nativeSection} from './native-asset-package';
import {readStaticMeshes,type StaticSurfaceMaterial} from './captured-model-geometry';
import {readBrowserFile} from './platform';
import {isModelFilename} from './captured-model-picker';
import defaults from './captured-model-defaults.json';

type ModelRecord={modelName:string;identifier:string;name?:string;children?:ModelRecord[];[key:string]:unknown};
const docProps=(n:SceneNode)=>JSON.parse(n.properties_json);
const editableScene=(project:Project)=>{const scene=mainSourceScene(project);if(!scene)throw Error('Open an editable Spark project to add a 3D model.');return scene;};
const unique=(name:string,set:Set<string>)=>{let n=name,i=0;while(set.has(n.toLowerCase()))n=name+(++i);set.add(n.toLowerCase());return n;};
function color(color:THREE.Color,encoding:number,alpha=1){const c=color.clone();if(encoding===1)c.convertLinearToSRGB();const byte=(n:number)=>Math.round(255*Math.max(0,Math.min(1,n)));return (byte(alpha)*0x1000000+byte(c.r)*0x10000+byte(c.g)*0x100+byte(c.b))>>>0;}
function materialRecord(mat:StaticSurfaceMaterial,collection:string,names:Set<string>):ModelRecord{
  const pbr=mat instanceof THREE.MeshStandardMaterial;
  const d=pbr?defaults.pbr:defaults.phong;
  const name=unique(mat.name||'material',names),encoding=d.colorEncoding;
  const emissive='emissive' in mat?mat.emissive:new THREE.Color(0);
  // Spark's Phong record has no disabled vertex-color field. Supplying the
  // PBR-only default here prevents an otherwise valid OBJ from exporting.
  return {...d,name,identifier:nativeId(d.modelName),sourceIdentifier:collection,
    ...(pbr||mat.vertexColors?{vertexColorEnabled:mat.vertexColors}:{}),
    blendMode:mat.transparent?5:4,alphaTestEnabled:mat.alphaTest>0,alphaTestThreshold:mat.alphaTest,doubleSided:mat.side===THREE.DoubleSide,
    emissiveEnabled:emissive.r+emissive.g+emissive.b>0,emissiveFactor:color(emissive,encoding),transparency:mat.opacity,
    ...(pbr?{baseColorFactor:color(mat.color,encoding),metallicFactor:mat.metalness,roughnessFactor:mat.roughness}:
      {diffuseFactor:color(mat.color,encoding),lightingEnabled:!(mat instanceof THREE.MeshBasicMaterial)})};
}
function instance(master:ModelRecord,name:string):ModelRecord{
  const copy=(n:ModelRecord,root:boolean):ModelRecord=>{
    const result:ModelRecord={...n,modelName:root?'3_d_object_instance_model':n.modelName,identifier:nativeId(n.modelName),sourceIdentifier:n.identifier};
    if(root){delete result.globalScaleFactor;result.name=name;}
    if(n.children)result.children=n.children.map(child=>copy(child,false));return result;
  };
  return copy(master,true);
}
function hierarchy(project:Project,root:SceneNode):ModelRecord{
  const record:ModelRecord={...docProps(root),modelName:root.model,identifier:root.identifier!,...(root.name?{name:root.name}:{})};
  const children=project.nodes.filter(n=>n.parent===root.id);if(children.length)record.children=children.map(n=>hierarchy(project,n));return record;
}
function instanceTarget(project:Project,selected?:string){
  const scene=editableScene(project),candidate=project.nodes.find(n=>n.id===selected);
  // The blank native project inserts a model under the camera's Focal Distance.
  return candidate&&candidate.document===scene.scene.document&&candidate.pointer.startsWith(scene.scene.pointer+'/children/')&&
    ['sceneObject','facetracker','plane_tracker_model','moving_target_tracker_model','focalDistance','3_d_object_instance_model','block_scene_model'].includes(candidate.model)?candidate:scene.focus;
}
export function modelMasters(project:Project){const scope=mainSourceScene(project);return scope?project.nodes.filter(n=>n.document===scope.owner.document&&n.model==='master3_d_object_model'):[];}
export function instantiateModel(core:CompatibilityCore,project:Project,master:SceneNode,selected?:string){
  if(!modelMasters(project).some(n=>n.id===master.id))throw Error('Select a model in this project.');
  const names=new Set(project.preview.nodes.map(n=>n.name.toLowerCase())),row=instance(hierarchy(project,master),unique(master.name,names));
  return applyAssetPackage(core,project,[appendAssetChildren(instanceTarget(project,selected),[row])],{},row.identifier);
}
function withGeometry(core:CompatibilityCore,project:Project,caches:Record<string,Uint8Array>,identifier:string){
  const native=core.exportNative(project),outer=unzipSync(native.bytes);
  const member=mainSourceScene(project)!.owner.document.split('!/')[0];
  const key=Object.hasOwn(outer,member)?member:Object.keys(outer).find(n=>n.toLowerCase().endsWith('.arproj'));
  if(!key)throw Error('The package has no writable project document.');
  const root=outer[key],inner:Record<string,Uint8Array>=root[0]===0x50&&root[1]===0x4b?unzipSync(root):{'main.json':root};
  for(const [name,bytes]of Object.entries(caches)){if(Object.hasOwn(inner,name))throw Error('A generated mesh resource already exists.');inner[name]=bytes;}
  outer[key]=zipSync(inner,{level:1});
  const next=core.import(zipSync(outer,{level:1}),key.split('/').pop()!.replace(/\.arproj$/i,'.arprojpkg'));next.name=project.name;
  const row=next.nodes.find(n=>n.identifier===identifier);if(!row)throw Error('The imported model could not be reopened.');return {project:next,select:row.id};
}
export async function importModelFile(core:CompatibilityCore,project:Project,file:File,placeInScene:boolean,selected?:string){
  const scope=editableScene(project),name=file.name;if(!isModelFilename(name)||/[\\/:*?"<>|]/.test(name)||name.trim()!==name)throw Error('Choose a local DAE, FBX, glTF, GLB or OBJ model.');
  const bytes=await readBrowserFile(file),meshes=await readStaticMeshes(core,file,bytes);
  const names=new Set(project.nodes.map(n=>n.name.toLowerCase())),label=unique(name.replace(/\.[^.]+$/,''),new Set(project.nodes.filter(n=>n.model==='asset_collection_model').map(n=>n.name.toLowerCase())));
  const locator='objects/'+label+'/'+name,collection=nativeId(defaults.collection.modelName),masterId=nativeId(defaults.master.modelName),hash=bytesToHex(md5(bytes));
  const source={...defaults.collection,identifier:collection,assetLocator:locator,assetDataHash:hash,master3DInstanceSourceHash:hash,name:label};
  const layer=scope.layers&&project.nodes.find(n=>n.parent===scope.layers!.id&&n.model==='layer');
  const layerIdentifier=layer?.name||'layer0',byMaterial=new Map<StaticSurfaceMaterial,ModelRecord>();
  const caches:Record<string,Uint8Array>={},prefabs:ModelRecord[]=[],children:ModelRecord[]=[];
  for(const mesh of meshes){
    const prefab=nativeId('gltf'),cache=crypto.randomUUID()+'.glb';caches[cache]=mesh.geometry;
    prefabs.push({...defaults.prefab,name:unique('gltf',names),identifier:prefab,assetLocator:cache,sourceIdentifier:masterId});
    const surfaces=mesh.materials.map((value,i)=>{
      let mat=byMaterial.get(value);if(!mat){mat=materialRecord(value,collection,names);byMaterial.set(value,mat);}
      return {...defaults.surface,name:'surface'+i,identifier:nativeId('surface'),materialIdentifier:mat.identifier};
    });
    children.push({...defaults.mesh,name:mesh.name,layerIdentifier,identifier:nativeId('mesh'),prefabIdentifier:prefab,children:[
      {modelName:'surfaces',identifier:nativeId('surfaces'),children:surfaces},{modelName:'blend_shapes_model',identifier:nativeId('blend_shapes_model')}]});
  }
  const master:ModelRecord={...defaults.master,name:label,layerIdentifier,identifier:masterId,sourceIdentifier:collection,children};
  const edits:ProjectEdit[]=[nativeSection(project,'asset_collections_model',[source]),nativeSection(project,'3_d_objects_model',[master]),nativeSection(project,'prefabs',prefabs),nativeSection(project,'materials',[...byMaterial.values()])];
  let identifier=masterId;
  if(placeInScene){const row=instance(master,unique(label,new Set(project.preview.nodes.map(n=>n.name.toLowerCase()))));edits.push(appendAssetChildren(instanceTarget(project,selected),[row]));identifier=row.identifier;}
  const changed=applyAssetPackage(core,project,edits,{[locator]:bytes},identifier);
  return withGeometry(core,changed.project,caches,identifier);
}
