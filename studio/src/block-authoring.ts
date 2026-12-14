import {unzipSync,zipSync,strFromU8} from 'fflate';
import {md5} from '@noble/hashes/legacy';
import {bytesToHex} from '@noble/hashes/utils';
import type {CompatibilityCore,Project,SceneNode,ProjectEdit} from './core';
import {mainSourceScene} from './source-scene';
import {applyAssetPackage,nativeId,appendAssetChildren,nativeSection} from './native-asset-package';

const props=(node:SceneNode)=>JSON.parse(node.properties_json);
const change=(node:SceneNode,properties:object):ProjectEdit=>({document:node.document,pointer:node.pointer,properties_json:JSON.stringify(properties)});
const folderOf=(path:string)=>path.slice(0,path.lastIndexOf('/')+1);
const base=(path:string)=>path.slice(path.lastIndexOf('/')+1).replace(/\.arblock(?:pkg)?$/i,'');
const parents=new Set(['focalDistance','facetracker','sceneObject','camera','plane','plane_tracker_model','moving_target_tracker_model','handtracker','3_d_object_instance_model','block_scene_model','facehigh']);
export function blockLocation(asset:SceneNode):string|undefined{
  if(asset.model!=='block_model')return;
  const record=props(asset),path=record.assetLocator??record.referenceLocator?.path;
  if(record.excludeFromPackage||typeof path!=='string'||!valid(path)||!/[.]arblock$/i.test(path))return;
  return path;
}
function valid(path:string){
  return path.split('/').every(s=>s&&s!=='.'&&s!=='..'&&s===s.trim()&&!/[\\:*?"<>|\x00-\x1f]/.test(s));
}
function readEntries(raw:Uint8Array,mainOnly=false){
  let size=0;
  const paths=new Set<string>();
  return unzipSync(raw,{filter(entry){
    if(entry.name.endsWith('/')||mainOnly&&entry.name!=='main.json')return false;
    const key=entry.name.toLowerCase();
    if(!valid(entry.name)||paths.has(key))throw Error('Invalid or duplicate paths in this block.');
    paths.add(key);
    if(paths.size>4096||(size+=entry.originalSize)>(mainOnly?16:64)*1024*1024)throw Error('The block is too large to import.');
    return true;
  }});
}
function available(label:string,used:string[]){
  const names=new Set(used.map(s=>s.toLowerCase()));
  let name=label;
  for(let n=0;names.has(name.toLowerCase());n++)name=label+n;
  return name;
}

/** Packaged blocks are owned by the project. Keep the original archive and
 * sibling files verbatim. Spark 171 hashes the .arblock, while 181 hashes
 * its document. A native block can predate the documentType property. */
export function importBlock(core:CompatibilityCore,project:Project,filename:string,bytes:Uint8Array){
  const scope=mainSourceScene(project);
  if(!scope||scope.version<171)throw Error('Open a Spark project with modern block instances first.');
  if(!valid(filename)||filename.includes('/')||!/[.]arblock(?:pkg)?$/i.test(filename))throw Error('Choose a Spark block or block package.');
  const pack=/pkg$/i.test(filename),files:Record<string,Uint8Array>=pack?readEntries(bytes):{[filename]:bytes};
  const roots=Object.keys(files).filter(f=>/\.arblock$/i.test(f)).sort((a,b)=>a.split('/').length-b.split('/').length);
  const root=roots[0];
  if(!root||roots[1]?.split('/').length===root.split('/').length)throw Error('Choose a package with one root Spark block.');
  const folder=folderOf(root),original=files[root],label=base(root);
  if(!label||Object.keys(files).some(f=>!f.startsWith(folder)))throw Error('The package must keep its companion files beside the root block.');
  const main=original[0]===80&&original[1]===75?readEntries(original,true)['main.json']:original;
  if(!main||!main.length)throw Error('The block has no main.json.');
  const doc=JSON.parse(strFromU8(main).replace(/^\uFEFF/,''));
  if(doc?.modelName!=='document'||!(doc.isBlockDocument===true||doc.documentType==='block'||doc.documentType===1))
    throw Error('Choose a Spark block document.');
  const assets=project.nodes.filter(n=>n.document===scope.owner.document&&n.model==='block_model');
  const name=available(label,assets.map(n=>n.name));
  const taken=[...project.asset_candidates,...assets.map(a=>blockLocation(a)??''),...Object.keys(project.package?.added_files??{})];
  let dest='blocks/'+label+'/';
  for(let i=1;taken.some(f=>f.toLowerCase().startsWith(dest.toLowerCase()));i++)dest='blocks/'+label+'('+i+')/';
  const prefix=(f:string)=>dest+f.slice(folder.length);
  const identifier=nativeId('block_model');
  const record={identifier,modelName:'block_model',name,assetLocator:prefix(root),assetDataHash:bytesToHex(md5(scope.version>=181?main:original)),
    instances:[],isExternalAsset:true,downloadable:false,excludeDuringExport:true,excludeFromPackage:false};
  const edits=[nativeSection(project,'block_documents_model',[record])];
  if(scope.manifest)edits.push(change(scope.manifest,{effectUsesBlocks:true}));
  const companions=Object.fromEntries(Object.entries(files).map(([f,b])=>[prefix(f),b]));
  return applyAssetPackage(core,project,edits,companions,identifier);
}
export function placeBlock(core:CompatibilityCore,project:Project,asset:SceneNode,parentId?:string){
  const scope=mainSourceScene(project);
  const location=blockLocation(asset);
  if(!scope||scope.version<171||asset.document!==scope.owner.document||!project.nodes.includes(asset)||!asset.identifier||!location)
    throw Error('Select a packaged block in the current project.');
  if(!project.package||!core.packageAssets(project.package,[location])[location])throw Error('Attach the project folder containing '+location+'.');
  const parent=parentId?project.nodes.find(n=>n.id===parentId):scope.focus;
  if(!parent||parent.document!==scope.scene.document||!parent.pointer.startsWith(scope.scene.pointer+'/children/')||!parents.has(parent.model))
    throw Error('Choose a 3D scene parent for this block.');
  const instances=props(asset).instances??[];
  if(!Array.isArray(instances)||instances.some(id=>typeof id!=='string')||new Set(instances).size!==instances.length)
    throw Error('The block has an ambiguous instance list.');
  const identifier=nativeId('block_scene_model');
  const name=available(asset.name||base(location),project.nodes.filter(n=>n.document===scope.scene.document&&n.pointer.startsWith(scope.scene.pointer+'/children/')).map(n=>n.name));
  const camera=project.nodes.find(n=>n.id===scope.focus.parent);
  const symbolic=camera&&typeof props(camera).cameraVisibility==='string';
  const layerIdentifier=props(parent).layerIdentifier??project.nodes.find(n=>n.parent===scope.layers?.id&&n.model==='layer')?.name??'layer0';
  const instance={identifier,name,modelName:'block_scene_model',layerIdentifier,hidden:false,physicsEnabled:false,tags:[],customPortValues:{},
    cameraVisibility:symbolic?'back|front':3,outputVisibility:symbolic?'preview|capture':3,
    animationMask:{position:false,rotation:false,scale:false},transform:{x:0,y:0,z:0,sx:1,sy:1,sz:1,rx:0,ry:0,rz:0}};
  const changes=[appendAssetChildren(parent,[instance]),change(asset,{instances:[...instances,identifier]})];
  const result=applyAssetPackage(core,project,changes,{},identifier);
  if(!result.project.preview.nodes.some(n=>n.id===result.select))throw Error('This project did not create a block instance in its scene.');
  return result;
}

/** Export a portable definition with only its own sibling files. */
export function packBlock(core:CompatibilityCore,project:Project,asset:SceneNode){
  const location=blockLocation(asset);
  if(!location||!project.nodes.includes(asset)||!project.package||mainSourceScene(project)?.owner.document!==asset.document)throw Error('Select a project block.');
  const dir=folderOf(location);
  const entries=unzipSync(core.exportNative(project).bytes);
  const roots=Object.keys(entries).filter(k=>k===location||k.endsWith('/'+location));
  if(roots.length!==1)throw Error('Missing or ambiguous block file.');
  const prefix=folderOf(roots[0]);
  const other=Object.keys(entries).filter(k=>k.startsWith(prefix)&&k!==roots[0]&&!k.endsWith('/'));
  const standalone=!/^blocks\/[^/]+\/$/i.test(dir)||other.some(k=>!k.slice(prefix.length).includes('/')&&/\.arblock$/i.test(k));
  if(standalone||!other.length)return {name:base(location)+'.arblock',bytes:entries[roots[0]]};
  const subset=Object.fromEntries([roots[0],...other].map(k=>[k.slice(prefix.length),entries[k]]));
  return {name:base(location)+'.arblockpkg',bytes:zipSync(subset,{level:1})};
}
