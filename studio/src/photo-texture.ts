import {unzipSync,zipSync} from 'fflate';
import {md5} from '@noble/hashes/legacy';
import {bytesToHex} from '@noble/hashes/utils';
import type {CompatibilityCore,Project,SceneNode} from './core';
import {encodedImageSize} from './compiled-image-textures';
import {sectionReferences} from './material-textures';
import {mainSourceScene,withImageCollections} from './source-scene';
import {suggestedStem} from './studio-save';

/** Validate the actual photo before changing the project. The authoring package
 * keeps the original encoded bytes, including any color profile and EXIF data. */
export async function importPhotoTexture(core:CompatibilityCore,initial:Project,filename:string,bytes:Uint8Array){
  const size=encodedImageSize(bytes);
  if(size.kind!=='jpeg'||!size.width||!size.height)throw Error('Choose a JPEG photo.');
  const blob=new Blob([bytes.slice().buffer],{type:'image/jpeg'});
  if(typeof createImageBitmap==='function'){
    const bitmap=await createImageBitmap(blob,{imageOrientation:'none'});bitmap.close();
  }else{
    const url=URL.createObjectURL(blob);
    try{const image=new Image();image.src=url;await image.decode();}finally{URL.revokeObjectURL(url);}
  }
  return authorJpegTexture(core,initial,filename,bytes);
}

export function authorJpegTexture(core:CompatibilityCore,initial:Project,filename:string,bytes:Uint8Array){
  const size=encodedImageSize(bytes),dot=filename.lastIndexOf('.'),stem=filename.slice(0,dot);
  if(size.kind!=='jpeg'||!size.width||!size.height||!/^jpe?g$/i.test(filename.slice(dot+1)))throw Error('Choose a JPEG photo.');
  if(dot<1||filename.trim()!==filename||!stem.replace(/[. ]/g,'')||new TextEncoder().encode(filename).length>220||
    /[\\/:*?"<>|]/.test(filename)||Array.from(filename).some(c=>c.charCodeAt(0)<32))throw Error('Choose a photo filename without path or reserved characters.');
  if(!mainSourceScene(initial)||!['arproj','arprojpkg'].includes(initial.source_extension??''))throw Error('Open an editable Spark project to import a photo.');
  let project=initial;
  if(!project.package){
    const native=core.exportNative(project),name=suggestedStem(project.name);
    project=core.import(zipSync({[name+'.arproj']:native.bytes},{level:1}),name+'.arprojpkg');
    project.name=initial.name;
  }
  project=withImageCollections(core,project);
  const scope=mainSourceScene(project)!,pack=project.package!;
  const groups=project.nodes.filter(n=>n.parent===scope.owner.id);
  const textures=groups.find(n=>n.model==='textures'),configs=groups.find(n=>n.model==='exportConfig');
  if(!textures)throw Error('Open the complete project folder to import a texture.');
  const fields=(n:SceneNode)=>JSON.parse(n.properties_json);
  const sections=sectionReferences(project,scope.owner,'textures');
  const registered=new Map<string,SceneNode>();
  for(const n of project.nodes)if(n.model==='texture'&&(n.parent===textures.id||(!n.pointer&&sections.has(n.document)))){
    const locator=fields(n).assetLocator;if(typeof locator==='string')registered.set(locator.toLowerCase(),n);
  }
  const occupied=new Set([...project.asset_candidates,...Object.keys(pack.added_files??{})].map(p=>p.toLowerCase()));
  const hex=bytesToHex(bytes),ext=filename.slice(dot+1).toLowerCase();
  let name=stem,locator='textures/'+name+'.'+ext;
  for(let suffix=1;;suffix++){
    const key=locator.toLowerCase(),prior=registered.get(key);
    if(prior){
      const exact=fields(prior).assetLocator;
      const data=pack.added_files?.[exact]??core.packageAssets(pack,[exact])[exact]?.data_hex;
      if(data===hex)return {project:initial,select:initial.nodes.find(n=>n.identifier===prior.identifier&&n.name===prior.name)?.id??prior.id};
    }else if(!occupied.has(key)&&!occupied.has('internal/'+key))break;
    name=stem+' '+suffix;locator='textures/'+name+'.'+ext;
  }
  const id=(model:string)=>model+':1-'+crypto.randomUUID(),hash=bytesToHex(md5(bytes));
  const named=typeof fields(scope.focus).cameraVisibility==='string';
  const records=configs?[1,2,0].map(targetFormat=>({modelName:'textureExportConfig',identifier:id('textureExportConfig'),targetFormat,
    accuracy:named?'normal':0,active:true,cachedDeflatedExportSize:0,cachedExportSize:0,compressionFormat:0,includeAlphaChannel:true,
    maxResolution:named?'max1024':0,method:named?'fastest':0,smartQuality:100,useDithering:false})):[];
  const identifier=id('texture');
  const texture={modelName:'texture',identifier,name,assetLocator:locator,assetDataHash:hash,isExternalAsset:true,
    excludeDuringExport:false,excludeFromPackage:false,width:size.width,height:size.height,importIssues:{},
    alphaPremultiplicationMode:named?'should_premultiply':2,colorEncoding:named?'linear':0,compressionQuality:named?'high':0,
    coordMapping:named?'none':0,filter:named?'bilinear':1,uWrapMode:named?'clamp':0,vWrapMode:named?'clamp':0,
    hasOfflineMipmaps:false,targetSize:named?'largest':4,smartTextureTargetSizeLimit:named?'largest':4,
    ...(records.length?{exportConfigurations:records.map(r=>r.identifier)}:{}),
    children:[{modelName:'data_texture_metadata_model',name:'data_texture_metadata_model0',identifier:id('data_texture_metadata_model'),
      pixelsWide:size.width,pixelsHigh:size.height,assetDataHash:hash,detectedAlphaChannel:named?'no_alpha':0,detectedOriginalFormat:named?'jpeg':1}]};
  const append=(parent:SceneNode,children:object[])=>({document:parent.document,pointer:parent.pointer,properties_json:'{}',append_children:children});
  const edits=[...project.edits,append(textures,[texture])];
  if(configs)edits.push(append(configs,records));
  // Reopen the native archive with the photo at its declared relative path.
  // The core's older in-memory asset importer supports PNG and patch files.
  const staged=core.import(new TextEncoder().encode(JSON.stringify({...project,edits})));
  const saved=core.exportNative(staged),stemName=suggestedStem(initial.name);
  const files:Record<string,Uint8Array>=saved.extension==='arprojpkg'?unzipSync(saved.bytes):{[stemName+'.arproj']:saved.bytes};
  const rootMember=scope.owner.document.split('!/')[0];
  const prefix=Object.hasOwn(files,rootMember)?rootMember.slice(0,rootMember.lastIndexOf('/')+1):'';
  const destination=prefix+locator;
  if(Object.keys(files).some(key=>key.toLowerCase()===destination.toLowerCase()))throw Error('The photo filename is already used in the native project.');
  files[destination]=bytes;
  const next=core.import(zipSync(files,{level:1}),stemName+'.arprojpkg');next.name=initial.name;
  const selected=next.nodes.find(n=>n.identifier===identifier);
  if(!selected)throw Error('The photo could not be reopened from its source texture.');
  return {project:next,select:selected.id};
}
