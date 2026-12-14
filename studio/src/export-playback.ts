import {BlobReader,BlobWriter,ZipReader,Uint8ArrayWriter,type FileEntry} from '@zip.js/zip.js/index-native.js';
import {zipSync} from 'fflate';
import {suggestedStem} from './studio-save';
import type {Geometry} from './assets';
import type {CompatibilityCore,Project} from './core';

const mib=1024*1024;
const maxArchive=64*mib,maxExpanded=64*mib,maxPlaybackBlob=256*mib;
const options={useWebWorkers:false,checkSignature:true};
const safeName=(name:string)=>name.length>0&&!name.includes('\\')&&!name.includes(':')&&!name.includes('\0')&&
  name.split('/').every(part=>part!==''&&part!=='.'&&part!=='..');

async function index(blob:Blob) {
  const reader=new ZipReader(new BlobReader(blob),options);
  const files=new Map<string,FileEntry>();
  try{
    for await(const entry of reader.getEntriesGenerator()){
      if(entry.directory)continue;
      if(files.size>=100000||!safeName(entry.filename)||files.has(entry.filename)||entry.symlink)throw Error('Invalid or ambiguous Spark archive entry.');
      files.set(entry.filename,entry);
    }
  }finally{await reader.close();}
  // BlobReader uses independent slices. Entries stay readable after close().
  return files;
}
async function entryBytes(entry:FileEntry,limit:number) {
  if(entry.uncompressedSize>limit)throw Error(entry.filename+' exceeds the reading limit.');
  return await entry.getData(new Uint8ArrayWriter(Math.min(entry.uncompressedSize,256*1024)),options);
}

/** Reuse the playback path's name, uniqueness and CRC checks when rewriting an
 * original archive. Never expand unrelated device archives just to read a scene. */
export async function recoveryMembers(blob:Blob){
  const entries=await index(blob),files:Record<string,Uint8Array>=Object.create(null);
  let left=maxPlaybackBlob;
  for(const [name,entry] of entries){
    if(entry.encrypted||entry.uncompressedSize>Math.min(left,maxArchive))
      throw Error('An original playback member exceeds the recovery limits.');
    const bytes=await entryBytes(entry,left);
    if(bytes.byteLength!==entry.uncompressedSize)throw Error('The original effect is incomplete.');
    files[name]=bytes;left-=bytes.length;
  }
  return files;
}

/** Read only the requested metadata. Opening Properties must not decompress
 * every mobile profile or import its meshes and textures into the scene. */
export async function originalExportSettings(file:File){
  const outer=await index(file),entry=outer.get('export.json');
  if(!entry)throw Error('The original export has no export.json.');
  const read=async(record:FileEntry,limit:number)=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await entryBytes(record,limit)).replace(/^\uFEFF/,''));
  const metadata=await read(entry,2*mib) as Record<string,unknown>;
  const profiles=Object.entries(metadata.files??{}).filter((pair):pair is [string,string]=>
    typeof pair[1]==='string'&&/\.(?:arfx|arxp)$/i.test(pair[1]));
  // Consult only the original manifest. A playback profile can also have a
  // main.json, but it cannot stand in for the author's editable package.
  function project(){
    const member=Object.entries(metadata.files??{}).find(([key])=>key==='project')?.[1];
    if(member==null||member==='')return;
    if(typeof member!=='string'||!safeName(member)||!(/\.arprojpkg$/i.test(member)))
      throw Error('The export refers to an unsupported project format.');
    const source=outer.get(member);
    if(!source)throw Error('The project listed in export.json is missing from this file.');
    if(source.encrypted)throw Error('The original project package is encrypted.');
    if(source.uncompressedSize>maxPlaybackBlob)throw Error('The project package exceeds the 256 MiB recovery limit.');
    const name=suggestedStem(member.split('/').pop()!.replace(/\.arprojpkg$/i,''))+'.arprojpkg';
    return {name,size:source.uncompressedSize,async read(){
      // Read one member, checking its checksum. Do not re-zip or rewrite assets.
      const blob=await source.getData(new BlobWriter(),options);
      if(blob.size!==source.uncompressedSize)throw Error('The project package is incomplete.');
      const contents=await index(blob);
      if(contents.has('export.json')||![...contents.keys()].some(key=>/\.arproj$/i.test(key)))
        throw Error('No .arproj document was found inside the project package.');
      return new File([blob],name,{type:'application/zip',lastModified:file.lastModified});
    }};
  }
  return {metadata,profiles,project,async profile(member:string){
    const bundle=outer.get(member);
    if(!bundle||!profiles.some(([,path])=>path===member))throw Error('Missing playback package '+member);
    if(bundle.uncompressedSize>maxPlaybackBlob)throw Error(member+' exceeds the playback-package reading limit.');
    let profile:Blob;
    if(!bundle.encrypted&&bundle.compressionMethod===0&&bundle.compressedSize===bundle.uncompressedSize){
      // Native exports commonly store already-compressed .arfx ZIPs. Read the
      // validated local header, then let the nested index seek directly in the File.
      // Each settings entry read below is still checked against its own CRC.
      await bundle.getData(new Uint8ArrayWriter(),{...options,checkOverlappingEntryOnly:true,checkLocalDirectory:true});
      const offset=bundle.localDirectory?.dataOffset;
      if(offset===undefined||!Number.isSafeInteger(offset)||offset<0||offset+bundle.compressedSize>file.size)throw Error('Invalid playback package offset.');
      profile=file.slice(offset,offset+bundle.compressedSize);
    }else{
      profile=await bundle.getData(new BlobWriter(),options);
    }
    const members=await index(profile);
    const root=members.get('main.json');
    const settings:Record<string,unknown>=Object.create(null);
    const isObject=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
    const optional=async(name:string)=>{
      const item=members.get(name);
      if(item)settings[name]=await read(item,2*mib);
    };
    await optional('manifest.json');
    await optional('attribution.json');
    if(root){
      const main=await read(root,maxExpanded);
      const pending:string[]=[],seen=new Set<string>();
      function documentSettings(name:string,doc:unknown){
        if(!isObject(doc))throw Error('Invalid Spark document '+name);
        const {children,...properties}=doc;settings[name]=properties;
        if(!Array.isArray(children))return;
        for(const group of children){
          if(!isObject(group)||group.modelName!=='blockPrototypes'||!Array.isArray(group.children))continue;
          for(const block of group.children){
            if(!isObject(block)||block.modelName!=='blockPrototype'||typeof block.fileName!=='string')continue;
            const relative=name.slice(0,name.lastIndexOf('/')+1)+block.fileName;
            const target=members.has(relative)?relative:block.fileName;
            if(target==='main.json'||seen.has(target))continue;
            seen.add(target);pending.push(target);
          }
        }
      }
      documentSettings('main.json',main);
      let total=0;
      for(const name of pending){
        if(seen.size>256)throw Error('Too many block documents in this profile.');
        const item=members.get(name);if(!item||!name.toLowerCase().endsWith('.json'))continue;
        total+=item.uncompressedSize;
        if(total>maxExpanded)throw Error('Block settings exceed the playback indexing limit.');
        documentSettings(name,await read(item,16*mib));
        await optional(name.slice(0,-5)+'-manifest.json');
      }
    }
    return settings;
  }};
}
async function referencedMembers(root:unknown,files:Map<string,FileEntry>){
  const documents:unknown[]=[root],names=new Set<string>(),jsonMembers=new Set<string>();
  let jsonBytes=0;
  while(documents.length){
    const queue:unknown[]=[documents.pop()];
    while(queue.length){
      const value=queue.pop();
      if(typeof value==='string'){
        const entry=files.get(value);
        if(!entry||names.has(value))continue;
        names.add(value);
        if(!/\.json$/i.test(value)||value==='main.json')continue;
        jsonMembers.add(value);
        jsonBytes+=entry.uncompressedSize;
        if(jsonMembers.size>256||jsonBytes>maxExpanded)
          throw Error('Referenced Spark JSON documents exceed the playback indexing limit.');
        const bytes=await entryBytes(entry,16*mib);
        documents.push(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
      }else if(value&&typeof value==='object')for(const child of Object.values(value))queue.push(child);
    }
  }
  return {names,jsonMembers};
}

export type ViewerImport={project:Project;member:string;source:'compiled'|'editable';omitted:{name:string;bytes:number}[];externalMeshes?:Map<string,()=>Promise<Geometry>>;fallback?:string};

async function compiledPreview(core:CompatibilityCore,entry:FileEntry,progress:(message:string)=>void):Promise<ViewerImport>{
  if(entry.uncompressedSize>maxPlaybackBlob)throw Error(entry.filename+' exceeds the 256 MiB playback-package limit.');
  const blob=await entry.getData(new BlobWriter(),options);
  const files=await index(blob);
  const main=files.get('main.json');
  if(!main)throw Error('The playback package has no main.json.');
  let project:Project;
  const omitted:ViewerImport['omitted']=[];
  const externalMeshes=new Map<string,()=>Promise<Geometry>>();
  const expanded=[...files.values()].reduce((total,file)=>total+file.uncompressedSize,0);
  if(blob.size<=maxArchive&&expanded<=maxExpanded){
    project=core.import(new Uint8Array(await blob.arrayBuffer()),entry.filename);
  }else{
    // This transient package is for playback only. Keep the user's original
    // intact and enumerate every omitted member when the Rust limits apply.
    const root=await entryBytes(main,16*mib);
    const refs=await referencedMembers(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(root)),files);
    const members:Record<string,Uint8Array>=Object.create(null);
    members['main.json']=root;
    let raw=root.length,stored=main.compressedSize;
    const priority=(file:FileEntry)=>refs.jsonMembers.has(file.filename)?2:Number(refs.names.has(file.filename));
    const sorted=[...files.values()].filter(f=>f!==main).sort((a,b)=>
      priority(b)-priority(a)||a.uncompressedSize-b.uncompressedSize);
    for(const file of sorted){
      if(raw+file.uncompressedSize>maxExpanded||stored+file.compressedSize>maxArchive){
        if(refs.names.has(file.filename)&&/\.glb$/i.test(file.filename)&&file.uncompressedSize<=maxPlaybackBlob){
          externalMeshes.set(file.filename,async()=>{
            progress('Reading '+file.filename+'…');
            const resource=await file.getData(new BlobWriter(),options);
            const {openLargeGlb}=await import('./large-glb');
            return openLargeGlb(resource,(done,total)=>progress('Loading mesh surfaces '+done+' / '+total+'…'));
          });
        }else omitted.push({name:file.filename,bytes:file.uncompressedSize});
        continue;
      }
      members[file.filename]=await entryBytes(file,maxExpanded-raw);
      raw+=file.uncompressedSize;stored+=file.compressedSize;
    }
    const packed=zipSync(members,{level:6,mtime:new Date(1980,0,1)});
    if(packed.length>maxArchive)throw Error('The selected playback resources exceed 64 MiB after packing.');
    project=core.import(packed,entry.filename);
  }
  if(!project.preview.compiled_document)throw Error('This Spark playback scene format is unsupported.');
  return {project,member:entry.filename,source:'compiled',omitted,...(externalMeshes.size?{externalMeshes}:{})};
}

export async function openViewerFile(core:CompatibilityCore,file:File,progress:(message:string)=>void):Promise<ViewerImport>{
  if(!/\.arexport$/i.test(file.name)){
    if(file.size>maxArchive)throw Error('Editable packages currently support up to 64 MiB.');
    return {project:core.import(new Uint8Array(await file.arrayBuffer()),file.name),member:file.name,source:'editable',omitted:[]};
  }
  const files=await index(file),metadata=files.get('export.json');
  if(!metadata)throw Error('This export has no export.json manifest.');
  const manifest=JSON.parse(new TextDecoder().decode(await entryBytes(metadata,2*mib)));
  if(!manifest.files||typeof manifest.files!=='object'||Array.isArray(manifest.files))throw Error('The Spark export has no file manifest.');
  const declarations:Record<string,unknown>=manifest.files;
  // The v187 native reader recognizes both uncompressed bundle suffixes.
  // Let the existing bounded parser and per-candidate fallback decide.
  const candidates=new Set([...['basic','etc','pvr'].map(key=>declarations[key]),...Object.values(declarations)]
    .filter((path):path is string=>typeof path==='string'&&/\.(?:arfx|arxp)$/i.test(path)));
  const failures:string[]=[];
  for(const name of candidates){
    const entry=files.get(name);
    if(!entry){failures.push('Missing '+name);continue;}
    progress('Opening '+name+'…');
    try{return await compiledPreview(core,entry,progress);}
    catch(error){failures.push(error instanceof Error?error.message:String(error));}
  }
  const editable=typeof declarations.project==='string'?files.get(declarations.project):undefined;
  if(editable&&editable.uncompressedSize<=maxArchive){
    progress('Opening the editable project…');
    return {project:core.import(await entryBytes(editable,maxArchive),editable.filename),
      member:editable.filename,source:'editable',omitted:[],fallback:failures[0]||'No compiled playback package was declared.'};
  }
  throw Error(failures[0]||'This export has no supported playback package.');
}
