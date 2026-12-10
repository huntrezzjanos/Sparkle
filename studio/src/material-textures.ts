import type {Project,SceneNode} from './core';
import {unzipSync} from 'fflate';

interface RecordRef {modelName?:string;sectionFileLocation?:string;children?:RecordRef[]}
type Group='materials'|'textures'|'scene';
const cache=new WeakMap<Project,Map<string,Map<string,string>>>();
type Owner=Pick<SceneNode,'id'|'document'>;
let blockCache:{archive:string;roots:Map<string,RecordRef>}|undefined;

// Some Studio cores expose a block's scene and materials as editable records
// while preserving its .arblock manifest only as an original package member.
function preservedBlocks(project:Project):Map<string,RecordRef>{
  const pkg=project.package;
  if(pkg&&blockCache?.archive===pkg.sha256)return blockCache.roots;
  const roots=new Map<string,RecordRef>();
  if(!pkg)return roots;
  const names=new Set(project.asset_candidates.filter(path=>/\.arblock$/i.test(path)&&!project.source_documents[path]));
  if(names.size){
    const archive=new Uint8Array(pkg.archive_hex.length/2);
    for(let i=0;i<archive.length;i++)archive[i]=parseInt(pkg.archive_hex.slice(2*i,2*i+2),16);
    let size=0;
    const members=unzipSync(archive,{filter:entry=>{
      if(!names.has(entry.name)||entry.originalSize>16*1024*1024||size+entry.originalSize>64*1024*1024)return false;
      size+=entry.originalSize;return true;
    }});
    for(const [name,bytes] of Object.entries(members)){
      try{
        const block=JSON.parse(new TextDecoder().decode(bytes)) as RecordRef;
        if(block.modelName==='document'&&Array.isArray(block.children))roots.set(name,block);
      }catch{/* Older binary block manifests supply no JSON section ownership. */}
    }
  }
  blockCache={archive:pkg.sha256,roots};return roots;
}

/** Map an owning document's section files to the relative reference it authored.
 * Blocks may have their own materials/ and textures/ with the same filenames. */
export function sectionReferences(project:Project,owner:Owner,group:Group):Map<string,string>{
  let scopes=cache.get(project);
  if(!scopes){scopes=new Map();cache.set(project,scopes);}
  const key=owner.document+'\0'+group,cached=scopes.get(key);if(cached)return cached;
  const result=new Map<string,string>(),documents=project.source_documents;
  const source=documents[owner.document];
  const root:RecordRef|undefined=source?JSON.parse(source.original_json.replace(/^\uFEFF/,'')):preservedBlocks(project).get(owner.document);
  if(!root)return result;
  const prefix=owner.document.slice(0,owner.document.lastIndexOf('/')+1),extension={materials:'.material',textures:'.texture',scene:'.scene'}[group];
  function read(row:RecordRef){
    const ref=row.sectionFileLocation;
    if(typeof ref==='string'&&ref.toLowerCase().endsWith(extension)){
      const file=prefix+ref.replaceAll('\\','/').replace(/^(\.\/)+/,'');
      if(Object.hasOwn(documents,file))result.set(file,ref);
    }
    row.children?.forEach(read);
  }
  root.children?.filter(row=>group==='scene'?typeof row.sectionFileLocation==='string':row.modelName===group).forEach(read);
  scopes.set(key,result);return result;
}

/** A model belongs to its inline document or the unique root declaring its section. */
export function sourceSectionOwner(project:Project,node:SceneNode,section:'materials'|'scene'):Owner|undefined{
  const roots:Owner[]=project.nodes.filter(n=>!n.pointer&&n.model==='document');
  const inline=roots.find(root=>root.document===node.document);
  if(inline)return inline;
  for(const name of preservedBlocks(project).keys())roots.push({id:name+'#',document:name});
  const owners=roots.filter(root=>sectionReferences(project,root,section).has(node.document));
  return owners.length===1?owners[0]:undefined;
}

export interface TextureChoice {node:SceneNode;reference:string}
// Sampled by ordinary material slots in Studio's own projects, including
// Background's person mask, a finished render pass, and a texture animation.
const materialTextureTypes=new Set([
  'texture','cameraTexture','colorTexture','image_sourced_texture_model',
  'sequenceTexture','personSegmentationTexture','render_pass_texture_model','dependent_texture_model',
]);
export function sourceTextureChoices(project:Project,material:SceneNode):TextureChoice[]{
  if(project.compiled_scenes?.[material.document])return [];
  const owner=sourceSectionOwner(project,material,'materials');
  if(!owner)return [];
  const group=project.nodes.find(n=>n.parent===owner.id&&n.model==='textures');
  const files=sectionReferences(project,owner,'textures'),choices:TextureChoice[]=[];
  for(const node of project.nodes){
    if(!node.identifier||!materialTextureTypes.has(node.model))continue;
    const reference=node.parent===group?.id&&group?node.identifier:!node.pointer?files.get(node.document):undefined;
    if(reference)choices.push({node,reference});
  }
  return choices;
}
