import {unzipSync} from 'fflate';
import type {CompatibilityCore,NativeSparkExport,Project} from './core';
import {mainSourceScene} from './source-scene';
import {layerNodes} from './scene-layer';

const mib=1024*1024;
const ignored=new Set(['.git','.svn','node_modules','__macosx']);
const pathFor=(file:File)=>file.webkitRelativePath.replaceAll('\\','/');
const dirname=(path:string)=>path.slice(0,path.lastIndexOf('/')+1);
const isIgnored=(path:string)=>path.split('/').some(part=>ignored.has(part.toLowerCase()));
export interface ProjectFolderLimits {maxExpandedBytes?:number;maxPackedBytes?:number}

export function projectRoots(files:File[]):File[] {
  return files.filter(file=>/\.arproj$/i.test(file.name)&&!isIgnored(pathFor(file)))
    .sort((a,b)=>pathFor(a).split('/').length-pathFor(b).split('/').length||pathFor(a).localeCompare(pathFor(b)));
}

export function chooseProjectRoot(roots:File[],dialog:HTMLDialogElement):Promise<File|null> {
  if(!roots.length)throw Error('No .arproj file was found in this folder.');
  if(roots.length===1)return Promise.resolve(roots[0]);
  const select=dialog.querySelector('select')!;
  select.replaceChildren(...roots.map((file,i)=>new Option(pathFor(file).split('/').slice(1).join('/'),String(i))));
  dialog.returnValue='';
  return new Promise(resolve=>{
    dialog.addEventListener('close',()=>resolve(dialog.returnValue==='open'?roots[select.selectedIndex]:null),{once:true});
    dialog.showModal();
  });
}

function localPath(value:string,base=''):string|undefined {
  const path=value.replaceAll('\\','/');
  if(!path||path.startsWith('/')||path.includes(':')||path.includes('\0'))return;
  const parts=base.split('/').filter(Boolean);
  for(const item of path.split('/')){
    if(item==='.'||!item)continue;
    if(item==='..'){if(!parts.length)return;parts.pop();}
    else parts.push(item);
  }
  return parts.join('/')||undefined;
}

type Ref={path:string;section:boolean};
function references(document:unknown):Ref[] {
  const refs:Ref[]=[],pending:unknown[]=[document];
  while(pending.length){
    const node=pending.pop();
    if(!node||typeof node!=='object')continue;
    for(const [key,value] of Object.entries(node)){
      if(typeof value==='string'&&(key==='sectionFileLocation'||key==='assetLocator'))refs.push({path:value,section:key==='sectionFileLocation'});
      else if(value&&typeof value==='object')pending.push(value);
    }
  }
  return refs;
}

function projectScalars(value:unknown,prefix='',result=new Map<string,string>()){
  if(Array.isArray(value)){value.forEach((item,index)=>projectScalars(item,`${prefix}/${index}`,result));return result;}
  if(value&&typeof value==='object')for(const [key,item] of Object.entries(value)){
    if(key==='identifier'||key==='createdAt'||key==='updatedAt'||key.endsWith('Timestamp'))continue;
    projectScalars(item,`${prefix}/${key}`,result);
  }else if(['string','number','boolean'].includes(typeof value))result.set(prefix,String(value));
  return result;
}
function projectIdentifiers(value:unknown,result=new Set<string>()){
  if(Array.isArray(value)){for(const item of value)projectIdentifiers(item,result);return result;}
  if(value&&typeof value==='object')for(const [key,item] of Object.entries(value)){
    if(key==='identifier'&&typeof item==='string')result.add(item);
    else if(item&&typeof item==='object')projectIdentifiers(item,result);
  }
  return result;
}
function exactProjectOwner(target:unknown,candidate:unknown){
  const a=projectScalars(target),b=projectScalars(candidate),idsA=projectIdentifiers(target),idsB=projectIdentifiers(candidate);
  return a.size===b.size&&[...a].every(([key,value])=>b.get(key)===value)
    &&idsA.size===idsB.size&&[...idsA].every(id=>idsB.has(id));
}
function compatibleProjectOwner(target:unknown,candidate:unknown){
  const a=projectScalars(target),b=projectScalars(candidate),idsA=projectIdentifiers(target),idsB=projectIdentifiers(candidate);
  const shared=[...b].filter(([key])=>a.has(key));
  return shared.length>0&&shared.every(([key,value])=>a.get(key)===value)
    &&shared.length/Math.max(1,a.size)>=0.95&&shared.length/Math.max(1,b.size)>=0.95
    &&[...idsB].every(id=>idsA.has(id))&&idsB.size/Math.max(1,idsA.size)>=0.95;
}
function hasSceneReference(document:unknown,basename:string){
  return references(document).some(ref=>ref.section&&ref.path.slice(ref.path.lastIndexOf('/')+1).toLowerCase()===basename.toLowerCase());
}
function parseJson(bytes:Uint8Array):unknown|undefined{
  try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes).replace(/^\uFEFF/,''));}catch{return;}
}
function packedProjectRoots(bytes:Uint8Array):unknown[]{
  if(bytes[0]!==80||bytes[1]!==75){const root=parseJson(bytes);return root===undefined?[]:[root];}
  try{
    const archive=unzipSync(bytes,{filter:entry=>entry.name.toLowerCase().endsWith('.arproj')&&entry.originalSize<=16*mib});
    return Object.entries(archive).filter(([name])=>name.toLowerCase().endsWith('.arproj')).flatMap(([,data])=>{
      const root=parseJson(data);return root===undefined?[]:[root];
    });
  }catch{return [];}
}
const folderDigest=async(bytes:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes.slice().buffer)),v=>v.toString(16).padStart(2,'0')).join('');

// Preserve the selected root verbatim. Only material actually belonging to it
// should consume the Rust importer's finite expanded and compressed budgets.
export async function buildProjectFolder(files:File[],root:File,bytes:Uint8Array,original:Project,retained?:Record<string,Uint8Array>,limits:ProjectFolderLimits={}) {
  const maxExpandedBytes=limits.maxExpandedBytes??64*mib,maxPackedBytes=limits.maxPackedBytes??64*mib;
  if(!Number.isSafeInteger(maxExpandedBytes)||maxExpandedBytes<1||!Number.isSafeInteger(maxPackedBytes)||maxPackedBytes<1)
    throw Error('Invalid project-folder size limits.');
  const folder=dirname(pathFor(root));
  if(!folder)throw Error('This browser did not provide folder-relative paths. Use Open for a single file.');
  const available=new Map<string,File>();
  const selectionName=pathFor(root).split('/')[0],archiveFiles=new Map<string,File>(),archiveByBasename=new Map<string,{path:string;file:File}[]>(),archiveByDirectory=new Map<string,File[]>();
  for(const file of files){
    const path=pathFor(file);
    if(file===root||isIgnored(path))continue;
    if(path.startsWith(selectionName+'/')){
      const relative=path.slice(selectionName.length+1),directory=dirname(relative).replace(/\/$/,''),basename=relative.slice(relative.lastIndexOf('/')+1).toLowerCase();
      archiveFiles.set(relative,file);
      const names=archiveByBasename.get(basename)??[];names.push({path:relative,file});archiveByBasename.set(basename,names);
      const siblings=archiveByDirectory.get(directory)??[];siblings.push(file);archiveByDirectory.set(directory,siblings);
    }
    if(path.startsWith(folder))available.set(path.slice(folder.length),file);
  }
  const aliasOrigins=new Map<string,string[]>(),ownerCache=new WeakMap<File,Promise<unknown[]>>(),sceneCache=new WeakMap<File,Promise<{bytes:Uint8Array;document:unknown}|undefined>>();
  const ownerPath=original.package?.root_document??original.nodes.find(node=>node.model==='document'&&!node.pointer)?.document;
  const ownerSource=ownerPath&&original.source_documents[ownerPath];
  const targetRoot=ownerSource&&parseJson(new TextEncoder().encode(ownerSource.original_json));
  const fileOwnerRoots=(file:File)=>{
    let cached=ownerCache.get(file);if(cached)return cached;
    cached=(async()=>{
      if(file.size>64*mib)return [];
      try{return packedProjectRoots(new Uint8Array(await file.arrayBuffer()));}catch{return [];}
    })();ownerCache.set(file,cached);return cached;
  };
  const fileScene=(file:File)=>{
    let cached=sceneCache.get(file);if(cached)return cached;
    cached=(async()=>{
      if(file.size>Math.min(maxExpandedBytes-total,64*mib))return;
      try{
        const bytes=new Uint8Array(await file.arrayBuffer()),document=parseJson(bytes);
        return document&&typeof document==='object'&&(document as {modelName?:unknown}).modelName==='scene'?{bytes,document}:undefined;
      }catch{return;}
    })();sceneCache.set(file,cached);return cached;
  };
  const embedded=new Set([...original.asset_candidates,...Object.keys(retained??{})]);
  const entries:Record<string,Uint8Array>=Object.create(null);
  entries[root.name]=bytes;
  const modified=new Map([[root.name,root.lastModified]]);
  let total=bytes.length;
  const pending:{doc:unknown;path:string;origins?:string[]}[]=[];
  const seenDocuments=new Set<string>(),missing=new Set<string>(),seenModels=new Set<string>();
  const text=new TextDecoder('utf-8',{fatal:true});
  for(const [path,source] of Object.entries(original.source_documents)){
    const innerPath=path.split('!/').at(-1)!;
    pending.push({doc:JSON.parse(source.original_json.replace(/^\uFEFF/,'')),path:innerPath,origins:aliasOrigins.get(innerPath)});
    seenDocuments.add(innerPath);
  }
  async function add(path:string){
    if(entries[path])return entries[path];
    const file=available.get(path)!;
    if(file.size>maxExpandedBytes-total)throw Error(`The selected project and its referenced files exceed the ${Math.ceil(maxExpandedBytes/mib)} MiB import limit.`);
    total+=file.size;
    const data=new Uint8Array(await file.arrayBuffer());
    entries[path]=data;modified.set(path,file.lastModified);
    return data;
  }
  const exists=(path:string)=>embedded.has(path)||available.has(path);
  async function readDocument(path:string){
    if(retained&&Object.hasOwn(retained,path))return retained[path];
    if(!embedded.has(path))return await add(path);
    const result=unzipSync(bytes,{filter:entry=>{
      if(entry.name!==path)return false;
      if(entry.originalSize>16*mib)throw Error('Project document exceeds 16 MiB: '+path);
      return true;
    }});
    if(!result[path])throw Error('Cannot read embedded document '+path);
    return result[path];
  }
  while(pending.length){
    const {doc,path,origins:documentOrigins}=pending.pop()!;
    const origins=documentOrigins??aliasOrigins.get(path);
    for(const ref of references(doc)){
      const rel=localPath(ref.path);
      if(!rel){missing.add(ref.path);continue;}
      const choices=ref.section?[rel,localPath(ref.path,dirname(path))]:[rel,'internal/'+rel];
      let member=choices.find((p):p is string=>!!p&&exists(p));
      // Windows appends " (n)" when a duplicate companion is copied into a
      // folder, but the authored .arproj reference still uses the original
      // basename. Recover only a unique numbered-copy .scene in this selected
      // project folder, and alias its bytes under the original authored path.
      if(!member&&ref.section&&/\.scene$/i.test(ref.path)){
        for(const expected of choices){
          if(!expected)continue;
          const leaf=expected.slice(expected.lastIndexOf('/')+1);
          const escaped=leaf.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\.scene$/i,'');
          const suffix=new RegExp('^'+escaped+' \\(\\d+\\)\\.scene$','i');
          const copies=[...available.entries()].filter(([candidate])=>suffix.test(candidate.slice(candidate.lastIndexOf('/')+1)));
          if(copies.length===1){member=expected;available.set(expected,copies[0][1]);break;}
        }
      }
      // A selected archive can also contain the missing scene beside a sibling
      // project copy. Use it only when that sibling's entire root document is
      // an exact or near-exact non-conflicting root match for the selected
      // project. Basename alone is not enough.
      if(!member&&ref.section&&targetRoot&&/\.scene$/i.test(ref.path)){
        const basename=ref.path.slice(ref.path.lastIndexOf('/')+1).toLowerCase(),candidates=archiveByBasename.get(basename)??[],exact:{path:string;file:File;bytes:Uint8Array;digest:string}[]=[],compatible:{path:string;file:File;bytes:Uint8Array;digest:string}[]=[];
        for(const candidate of candidates){
          const directory=dirname(candidate.path).replace(/\/$/,''),siblings=archiveByDirectory.get(directory)??[];
          let exactOwner=false,compatibleOwner=false;
          for(const sibling of siblings){
            if(!/\.arproj$/i.test(sibling.name))continue;
            for(const ownerDocument of await fileOwnerRoots(sibling)){
              if(!hasSceneReference(ownerDocument,basename))continue;
              if(exactProjectOwner(targetRoot,ownerDocument))exactOwner=true;
              else if(compatibleProjectOwner(targetRoot,ownerDocument))compatibleOwner=true;
            }
          }
          if(!exactOwner&&!compatibleOwner)continue;
          const scene=await fileScene(candidate.file);if(!scene)continue;
          (exactOwner?exact:compatible).push({path:candidate.path,file:candidate.file,bytes:scene.bytes,digest:await folderDigest(scene.bytes)});
        }
        const qualified=exact.length?exact:compatible;
        const variants=new Set(qualified.map(candidate=>candidate.digest));
        const allDigests=await Promise.all(candidates.map(async candidate=>{
          const scene=await fileScene(candidate.file);return scene?folderDigest(scene.bytes):undefined;
        }));
        const allVariants=new Set(allDigests.filter((digest):digest is string=>!!digest));
        if(qualified.length>0&&variants.size===1&&(exact.length>0||allVariants.size===1)){
          const expected=choices.find((path):path is string=>!!path);
          if(expected){member=expected;available.set(expected,qualified[0].file);aliasOrigins.set(expected,[...new Set(qualified.map(candidate=>candidate.path))]);}
        }
      }
      // Follow a recovered document's own relative references back into the
      // same verified sibling project directory, then store each companion at
      // the authored target path. Ordinary projects never search outside their
      // selected project folder.
      if(!member&&origins?.length){
        const expected=choices.find((path):path is string=>!!path);
        const actuals=[...new Set(origins.flatMap(origin=>ref.section?[localPath(ref.path,dirname(origin)),localPath(ref.path)]:
          [localPath(ref.path,dirname(origin)),localPath('internal/'+rel,dirname(origin)),localPath(rel,dirname(origin))])
          .filter((candidate):candidate is string=>!!candidate&&archiveFiles.has(candidate)))];
        const dependencyVariants=new Set(await Promise.all(actuals.map(async actual=>folderDigest(new Uint8Array(await archiveFiles.get(actual)!.arrayBuffer())))));
        if(expected&&actuals.length&&dependencyVariants.size===1){
          member=expected;available.set(expected,archiveFiles.get(actuals[0])!);aliasOrigins.set(expected,actuals);
        }
      }
      if(!member){missing.add(ref.path);continue;}
      if(!embedded.has(member))await add(member);
      if(ref.section&&!seenDocuments.has(member)){
        seenDocuments.add(member);
        pending.push({doc:JSON.parse(text.decode(await readDocument(member))),path:member,origins:aliasOrigins.get(member)});
      }
      if(/\.gltf$/i.test(member)&&!seenModels.has(member)){
        seenModels.add(member);
        const gltf=JSON.parse(text.decode(await readDocument(member)));
        for(const resource of [...(gltf.buffers??[]),...(gltf.images??[])]){
          const uri=resource.uri;
          if(typeof uri!=='string'||/^data:/i.test(uri))continue;
          let decoded:string;
          try{decoded=decodeURIComponent(uri);}catch{missing.add(uri);continue;}
          const sidecar=localPath(decoded,dirname(member));
          if(!sidecar){missing.add(member+' → '+uri);continue;}
          if(!exists(sidecar)&&origins?.length){
            const actuals=[...new Set(origins.map(origin=>localPath(decoded,dirname(origin))).filter((candidate):candidate is string=>!!candidate&&archiveFiles.has(candidate)))];
            const variants=new Set(await Promise.all(actuals.map(async actual=>folderDigest(new Uint8Array(await archiveFiles.get(actual)!.arrayBuffer())))));
            if(actuals.length&&variants.size===1){available.set(sidecar,archiveFiles.get(actuals[0])!);aliasOrigins.set(sidecar,actuals);}
          }
          if(!exists(sidecar))missing.add(member+' → '+uri);
          else if(!embedded.has(sidecar))await add(sidecar);
        }
      }
      // Scripts can import local modules by name at runtime. Keep the authored
      // script tree, including its TypeScript configuration, as one source set.
      const scriptFolder=member.match(/^(?:internal\/)?scripts\//i)?.[0];
      if(scriptFolder&&!seenModels.has(scriptFolder)){
        seenModels.add(scriptFolder);
        for(const name of available.keys()){
          if(name.startsWith(scriptFolder)&&/\.(?:[cm]?[jt]sx?|json)$/i.test(name)&&!embedded.has(name))await add(name);
        }
        if(origins?.length){
          const actualFolders=[...new Set(origins.map(origin=>origin.match(/^(?:internal\/)?scripts\//i)?.[0]).filter((folder):folder is string=>!!folder))];
          for(const actualFolder of actualFolders){
            const relativeNames=new Set([...archiveFiles.keys()].filter(name=>name.startsWith(actualFolder)&&/\.(?:[cm]?[jt]sx?|json)$/i.test(name)).map(name=>name.slice(actualFolder.length)));
            for(const relative of relativeNames){
              const authored=scriptFolder+relative;if(exists(authored))continue;
              const actuals=[...new Set(origins.map(origin=>{
                const folder=origin.match(/^(?:internal\/)?scripts\//i)?.[0];return folder===actualFolder?folder+relative:undefined;
              }).filter((name):name is string=>!!name&&archiveFiles.has(name)))];
              const variants=new Set(await Promise.all(actuals.map(async actual=>folderDigest(new Uint8Array(await archiveFiles.get(actual)!.arrayBuffer())))));
              if(actuals.length&&variants.size===1){available.set(authored,archiveFiles.get(actuals[0])!);aliasOrigins.set(authored,actuals);await add(authored);}
            }
          }
        }
      }
    }
  }
  const attached=Object.keys(entries).length-1;
  if(!attached)return {bytes,filename:root.name,attached,missing,expandedBytes:total,packedBytes:bytes.length};
  const {writeSparkProject}=await import('./spark-export-zip.mjs');
  const packed=writeSparkProject(entries,modified,root.lastModified);
  if(packed.length>maxPackedBytes)throw Error(`The selected project and its referenced files pack to more than ${Math.ceil(maxPackedBytes/mib)} MiB.`);
  return {bytes:packed,filename:root.name.replace(/\.arproj$/i,'.arprojpkg'),attached,missing,expandedBytes:total,packedBytes:packed.length};
}

function sourceArchive(saved:NativeSparkExport,project:Project,looseName:string){
  if(saved.extension==='arproj')return {name:looseName,files:{[looseName]:saved.bytes}};
  if(saved.extension!=='arprojpkg')throw Error('Choose an editable project to attach a folder.');
  const files:Record<string,Uint8Array>=unzipSync(saved.bytes);
  const known=project.package?.root_document.split('!/')[0];
  const roots=Object.keys(files).filter(key=>/\.arproj$/i.test(key));
  const name=known&&Object.hasOwn(files,known)&&/\.arproj$/i.test(known)?known:roots.length===1?roots[0]:undefined;
  if(!name)throw Error('The open project has more than one possible main document.');
  return {name,files};
}
const sha256=async(bytes:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes.slice().buffer)),v=>v.toString(16).padStart(2,'0')).join('');

function restoreLayerBindings(core:CompatibilityCore,origin:Project,completed:Project,added:Set<string>):Project{
  const scope=mainSourceScene(completed);
  if(!scope||!added.has(scope.scene.document))return completed;
  const owner=origin.package?.root_document??origin.nodes.find(n=>n.model==='document'&&!n.pointer)?.document;
  const old=owner&&layerNodes(origin,owner),now=layerNodes(completed,scope.owner.document);
  if(!old||!now)return completed;
  const oldNames=new Map<string,string>();
  for(const layer of old){
    const next=now.find(n=>n.identifier===layer.identifier);
    if(next&&next.name!==layer.name&&layer.name!==layer.identifier&&old.filter(n=>n.name===layer.name).length===1)oldNames.set(layer.name,next.name);
  }
  if(!oldNames.size)return completed;
  const changes=completed.nodes.filter(n=>n.document===scope.scene.document).flatMap(node=>{
    const name=oldNames.get(JSON.parse(node.properties_json).layerIdentifier);
    return name?[{document:node.document,pointer:node.pointer,properties_json:JSON.stringify({layerIdentifier:name})}]:[];
  });
  return changes.length?core.import(new TextEncoder().encode(JSON.stringify({...completed,edits:[...completed.edits,...changes]}))):completed;
}

/** Restore missing companions into the currently edited native archive. Match the
 * selected .arproj by its contents and keep every already available project file. */
export async function attachProjectFiles(core:CompatibilityCore,current:Project,origin:Project,files:File[],dialog:HTMLDialogElement,stem:string){
  const defaultName=stem.replace(/\.arproj$/i,'')+'.arproj';
  const working=sourceArchive(core.exportNative(current),current,defaultName);
  const opened=sourceArchive(core.exportNative(origin),origin,defaultName);
  const hashes=new Set(await Promise.all([sha256(opened.files[opened.name]),sha256(working.files[working.name])]));
  if(origin.source_extension==='arproj')hashes.add(origin.source_sha256);
  const matches:File[]=[];
  for(const root of projectRoots(files)){
    if(root.size>64*mib)continue;
    if(hashes.has(await sha256(new Uint8Array(await root.arrayBuffer()))))matches.push(root);
  }
  if(!matches.length)throw Error('Choose the folder containing the .arproj that is open in Sparkle.');
  const root=await chooseProjectRoot(matches,dialog);
  if(!root)return;
  const prefix=dirname(working.name),retained:Record<string,Uint8Array>=Object.create(null);
  for(const [key,bytes] of Object.entries(working.files))if(key!==working.name&&key.startsWith(prefix))retained[key.slice(prefix.length)]=bytes;
  const editedRoot=working.files[working.name],document=core.import(editedRoot,root.name);
  const bundle=await buildProjectFolder(files,root,editedRoot,document,retained);
  if(!bundle.attached)return {attached:0,missing:bundle.missing,root,project:current};
  const companions=unzipSync(bundle.bytes);delete companions[root.name];
  for(const [name,data] of Object.entries(companions)){
    const destination=prefix+name;
    if(Object.hasOwn(working.files,destination))throw Error('The selected folder conflicts with an existing project file: '+name);
    working.files[destination]=data;
  }
  if(Object.values(working.files).reduce((sum,b)=>sum+b.length,0)>64*mib)throw Error('The combined project exceeds the 64 MiB import limit.');
  const {writeSparkProject}=await import('./spark-export-zip.mjs');
  const bytes=writeSparkProject(working.files,new Map(),root.lastModified);
  if(bytes.length>64*mib)throw Error('The combined project exceeds the 64 MiB packed limit.');
  const packed=core.import(bytes,root.name.replace(/\.arproj$/i,'.arprojpkg'));packed.name=current.name;
  const next=restoreLayerBindings(core,origin,packed,new Set(Object.keys(companions).map(key=>prefix+key)));
  return {project:next,attached:bundle.attached,missing:bundle.missing,root,bytes:next===packed?bytes:core.exportNative(next).bytes};
}
