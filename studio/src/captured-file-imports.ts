import type {CompatibilityCore,Project,ProjectEdit,SceneNode} from './core';
import {unzipSync} from 'fflate';
import {md5} from '@noble/hashes/legacy';
import {bytesToHex} from '@noble/hashes/utils';
import {importPhotoTexture} from './photo-texture';
import {encodedImageSize} from './compiled-image-textures';
import {mainSourceScene} from './source-scene';
import {nativeId,nativeSection,availableAssetPath,applyAssetPackage,appendAssetChildren} from './native-asset-package';
import original from './captured-import-defaults.json';
import {isModelFilename} from './captured-model-picker';
import {readBrowserFile} from './platform';

const props=(n:SceneNode)=>JSON.parse(n.properties_json);
const originalName=(file:string)=>{
  if(!file||file!==file.trim()||/[\\/:*?"<>|]/.test(file)||Array.from(file).some(c=>c.charCodeAt(0)<32))throw Error('Choose a file with a valid name.');
  return file;
};
const stem=(path:string)=>path.slice(path.lastIndexOf('/')+1,path.lastIndexOf('.'));
const change=(node:SceneNode,props:object):ProjectEdit=>({document:node.document,pointer:node.pointer,properties_json:JSON.stringify(props)});

export async function importCapturedFile(core:CompatibilityCore,project:Project,file:File) {
  if(isModelFilename(file.name))return (await import('./captured-model-import')).importModelFile(core,project,file,false);
  const bytes=await readBrowserFile(file);
  if(/\.(?:arblock(?:pkg)?|js|ts)$/i.test(file.name))return importAssetReference(core,project,file.name,bytes);
  return /\.jpe?g$/i.test(file.name)?await importPhotoTexture(core,project,file.name,bytes):
    core.authorAsset(project,{action:'import',filename:file.name,data_hex:bytesToHex(bytes)});
}

function blockDocument(bytes:Uint8Array):Uint8Array|undefined {
  if(bytes[0]!==0x50||bytes[1]!==0x4b)return bytes;
  const files=unzipSync(bytes),main=Object.keys(files).find(name=>name.toLowerCase()==='main.json');
  return main?files[main]:undefined;
}

export function importColorLut(core:CompatibilityCore,project:Project,name:string,bytes:Uint8Array){
  if(!mainSourceScene(project))throw Error('Open an editable Spark project first.');
  originalName(name);
  const image=encodedImageSize(bytes),width=image.width??0,height=image.height??0;
  const side=Math.round(Math.cbrt(width*height));
  if(!/\.png$/i.test(name)||image.kind!=='png'||side<2||side**3!==width*height||width%side||height%side)throw Error('Choose a PNG containing a tiled 3D color lookup table.');
  const path=availableAssetPath(project,'textures/'+name);
  const imported=core.authorAsset(project,{action:'import',filename:path.split('/').pop()!,data_hex:bytesToHex(bytes)});
  const texture=imported.project.nodes.find(n=>n.id===imported.select);
  if(!texture?.identifier)throw Error('Could not create the source texture for this LUT.');
  const lut=nativeId('color_lut_model');
  const record={modelName:'color_lut_model',identifier:lut,name:stem(path),isTextureIdentifierEnabled:false,slicesPerCol:height/side,slicesPerRow:width/side,textureIdentifier:texture.identifier};
  const configIds=props(texture).exportConfigurations||[];
  const edits=[nativeSection(imported.project,'color_luts_data_model',[record]),change(texture,{sourceIdentifier:lut,alphaPremultiplicationMode:1})];
  for(const n of imported.project.nodes.filter(n=>n.identifier&&configIds.includes(n.identifier)))edits.push(change(n,{accuracy:1,method:2}));
  return applyAssetPackage(core,imported.project,edits,{},lut);
}

export function importAssetReference(core:CompatibilityCore,project:Project,name:string,bytes:Uint8Array){
  originalName(name);
  const script=/\.(?:js|ts)$/i.test(name),block=/\.arblock(?:pkg)?$/i.test(name);
  if(!script&&!block)throw Error('Choose a JavaScript, TypeScript or Spark block file.');
  const scope=mainSourceScene(project);
  if(!scope)throw Error('Open an editable Spark project first.');
  const sourceFiles:Record<string,Uint8Array>={};
  let bundleName=name,source=bytes,dataForHash=bytes;
  if(block){
    if(/pkg$/i.test(name)){
      const contents=unzipSync(bytes),names=Object.keys(contents).filter(n=>/\.arblock$/i.test(n));
      const roots=names.sort((a,b)=>a.split('/').length-b.split('/').length);
      if(!roots.length||roots[1]?.split('/').length===roots[0].split('/').length)throw Error('Choose a package with one root Spark block.');
      const root=roots[0],folder=root.slice(0,root.lastIndexOf('/')+1);
      source=contents[root];bundleName=root.split('/').pop()!;
      for(const [key,data] of Object.entries(contents))if(key!==root&&key.startsWith(folder)&&!key.endsWith('/'))sourceFiles[key.slice(folder.length)]=data;
    }
    const parsedBlock=blockDocument(source);
    if(!parsedBlock)throw Error('This file has no Spark block document.');
    dataForHash=parsedBlock;
    const doc=JSON.parse(new TextDecoder().decode(dataForHash));
    if(doc.modelName!=='document'||(doc.documentType!=='block'&&doc.documentType!==1))throw Error('Choose a Spark block document.');
  }
  let referenceFolder=block?'ref_asset_'+stem(bundleName):'ref_asset_scripts';
  if(block){
    const used=new Set(project.asset_candidates.map(p=>p.toLowerCase()));
    const plain=referenceFolder;
    for(let i=1;[...used].some(p=>p.startsWith(referenceFolder.toLowerCase()+'/'));i++)referenceFolder=plain+i;
  }
  const locator=availableAssetPath(project,referenceFolder+'/'+originalName(bundleName));
  const identifier=nativeId(script?'script':'block_model');
  const row={modelName:script?'script':'block_model',identifier,name:script?locator.split('/').pop():stem(locator),assetDataHash:bytesToHex(md5(dataForHash)),isExternalAsset:true,
    excludeDuringExport:block,excludeFromPackage:false,...(block?{downloadable:false}:{}),referenceLocator:{path:locator,pathType:'relative_to_project'}};
  const edits=[nativeSection(project,script?'scripts_model':'block_documents_model',[row])];
  if(scope.manifest)edits.push(change(scope.manifest,script?{effectUsesJavaScript:true,effectUsesJavaScriptScripting:true,...(/\.ts$/i.test(name)?{effectUsesTypeScript:true}:{})}:{effectUsesBlocks:true,effectUsesExternalBlocks:true}));
  return applyAssetPackage(core,project,edits,{...Object.fromEntries(Object.entries(sourceFiles).map(([k,v])=>[referenceFolder+'/'+k,v])),[locator]:source},identifier);
}

export interface TextureFrame {png:Uint8Array;width:number;height:number;colors:number;alpha:boolean;entropy:number}
export function importTextureFrames(core:CompatibilityCore,project:Project,baseName:string,frames:TextureFrame[],rate:number,plane:boolean){
  const scope=mainSourceScene(project);
  if(!scope)throw Error('Open an editable Spark project first.');
  if(!frames.length||!Number.isFinite(rate)||rate<=0)throw Error('Choose at least one frame and a valid frame rate.');
  const base=originalName(baseName).replace(/\d+$/,'')||'texture';
  let label=base;
  const used=new Set(project.nodes.map(n=>n.name.toLowerCase()));
  for(let i=1;[label,label+'AnimationSequence',label+'Material',label+'Plane'].some(n=>used.has(n.toLowerCase()));i++)label=base+i;
  const files:Record<string,Uint8Array>={};
  const children=frames.map((f,i)=>{
    const frame=structuredClone(original.frame),number=String(i).padStart(5,'0');
    const locator=availableAssetPath(project,'textures/'+number+'.png');
    const hash=bytesToHex(md5(f.png));
    frame.identifier=nativeId('texture');frame.name=stem(locator);frame.assetLocator=locator;frame.assetDataHash=hash;frame.width=f.width;frame.height=f.height;
    Object.assign(frame.children[0],{identifier:nativeId('data_texture_metadata_model'),assetDataHash:hash,pixelsWide:f.width,pixelsHigh:f.height,colorCount:f.colors,entropyOfDistribution:f.entropy,detectedAlphaChannel:f.alpha?1:0});
    files[locator]=f.png;return frame;
  });
  const group={modelName:'textureGroup',identifier:nativeId('textureGroup'),name:label,children,sequenceFramesTextureIdentifiers:children.map(n=>n.identifier)};
  const sequence={modelName:'sequenceTexture',identifier:nativeId('sequenceTexture'),name:label+'AnimationSequence',isSourceTextureIdentifierEnabled:true,sourceTextureIdentifier:group.identifier,frameRate:rate,loop:true,randomizeStartFrame:false};
  const edits=[nativeSection(project,'textures',[group,sequence])];
  if(plane){
    const material={...original.material,name:label+'Material',identifier:nativeId('defaultMaterial'),diffuseTextureName:sequence.identifier};
    const layer=scope.layers&&project.nodes.find(n=>n.parent===scope.layers!.id&&n.model==='layer');
    const surface={...original.plane,name:label+'Plane',identifier:nativeId('plane'),materialIdentifier:material.identifier,layerIdentifier:layer?.name||original.plane.layerIdentifier};
    edits.push(nativeSection(project,'materials',[material]),appendAssetChildren(scope.focus,[surface]));
  }
  return applyAssetPackage(core,project,edits,files,sequence.identifier);
}

