import type {CompatibilityCore,NativeSparkExport,Project,ProjectEdit} from './core';
import {replayBlockInputs} from './legacy-block-inputs';
import {replayModernInputs} from './modern-block-inputs';
import type {DeviceBlockEdit} from './device-transform';

const originLimit=64*1024*1024;
const allowed=new Set(['transform','hidden','baseColorFactor','diffuseFactor','roughnessFactor','metallicFactor']);
const key=(n:{document:string;pointer:string})=>JSON.stringify([n.document,n.pointer]);
const changed=()=>Error('This project has changes outside the supported object, material and block edits. Use the original revision or compile it from source.');
type Link={file:File; originalSha:string};
type Result={output:NativeSparkExport; route:'source'|'original'|'updated'};

/** A saved package no longer carries its undo log. Derive a *candidate* set of
 * edits, then have the native writer prove the whole saved archive is exactly
 * reproducible. Matching identifiers alone would lose changes to scripts,
 * companion assets, unknown fields and numbers beyond JS integer precision. */
export function replaySavedEdits(core:CompatibilityCore,base:Project,current:Project):Project{
  return replay(core,base,current,allBlockEdits(core,base,current));
}
function allBlockEdits(core:CompatibilityCore,base:Project,current:Project):DeviceBlockEdit[]{
  return [...replayBlockInputs(base,current),...replayModernInputs(core,base,current)];
}
function replay(core:CompatibilityCore,base:Project,current:Project,blocks:DeviceBlockEdit[],saved?:NativeSparkExport):Project{
  if(base.source_extension!=='arprojpkg'||current.source_extension!=='arprojpkg'||
     base.nodes.length!==current.nodes.length||Object.keys(current.package?.added_files??{}).length)throw changed();
  const lookup=new Map(current.nodes.map(node=>[key(node),node]));
  if(lookup.size!==current.nodes.length)throw changed();
  const edits:ProjectEdit[]=blocks.flatMap(b=>b.edits);
  const graphs=new Set<string>(),ports=new Set<string>(),instances=new Set<string>();
  for(const {binding} of blocks){
    if('graph' in binding){graphs.add(binding.graph.id);ports.add(binding.port.id);}
    else instances.add(binding.host.id);
  }
  for(const node of base.nodes){
    const next=lookup.get(key(node));
    if(!next||node.model!==next.model||node.identifier!==next.identifier||node.name!==next.name)throw changed();
    if(next.properties_json===node.properties_json)continue;
    const before=JSON.parse(node.properties_json),after=JSON.parse(next.properties_json);
    const patch:Record<string,unknown>=Object.create(null);
    for(const field of new Set([...Object.keys(before),...Object.keys(after)])){
      if(JSON.stringify(before[field])===JSON.stringify(after[field]))continue;
      // The paired writes above are the only graph changes we reproduce.
      // The full saved bytes below reject any unaccounted differences.
      if(field==='valuesMap'&&graphs.has(node.id)||field==='customValue'&&ports.has(node.id))continue;
      if(field==='customPortValues'&&instances.has(node.id))continue;
      if(!allowed.has(field)||!Object.hasOwn(before,field)||!Object.hasOwn(after,field))throw changed();
      patch[field]=after[field];
    }
    if(Object.keys(patch).length)edits.push({document:node.document,pointer:node.pointer,properties_json:JSON.stringify(patch)});
  }
  const candidate={...base,edits};
  const wanted=saved??core.exportNative(current),actual=core.exportNative(candidate);
  if(actual.extension!==wanted.extension||actual.sha256!==wanted.sha256)throw changed();
  return candidate;
}

async function originalProject(core:CompatibilityCore,file:File){
  const {originalExportSettings}=await import('./export-playback');
  const source=(await originalExportSettings(file)).project();
  if(!source||source.size>originLimit)throw Error('This file needs an embedded Spark project under 64 MiB.');
  const f=await source.read();
  return core.import(new Uint8Array(await f.arrayBuffer()),f.name);
}

async function fromReference(core:CompatibilityCore,current:Project,file:File,originalSha?:string,saved?:NativeSparkExport){
  if(file.size>originLimit)throw Error('Choose an original export under 64 MiB.');
  const bytes=new Uint8Array(await file.arrayBuffer());
  let base:Project|undefined;
  if(current.source_extension==='arprojpkg'&&originalSha!==current.source_sha256){
    base=await originalProject(core,file);
    if(originalSha&&base.source_sha256!==originalSha)throw Error('The original file changed. Choose it again.');
  }
  const touchesBlock=current.edits.some(e=>{
    if(e.pointer.endsWith('/valuesMap')||e.pointer.endsWith('/customPortValues'))return true;
    const data=JSON.parse(e.properties_json);
    return Object.hasOwn(data,'customValue')||Object.hasOwn(data,'customPortValues');
  });
  if(touchesBlock&&current.source_extension==='arprojpkg'&&!base){
    base=await originalProject(core,file);
    if(base.source_sha256!==current.source_sha256)throw changed();
  }
  const blocks=base?allBlockEdits(core,base,current):[];
  const snapshot=()=>saved??=core.exportNative(current);
  const input=base&&(blocks.length||base.source_sha256!==current.source_sha256)?replay(core,base,current,blocks,snapshot()):current;
  if(base&&blocks.length){
    const {extendDeviceEdits}=await import('./recovered-profiles');
    const ordinary=input.edits.slice(blocks.reduce((sum,b)=>sum+b.edits.length,0));
    const output=await extendDeviceEdits(core,base,ordinary,bytes,snapshot(),changed(),blocks);
    return {output,route:'updated' as const,originalSha:base.source_sha256};
  }
  let output:NativeSparkExport;
  try{
    output=core.exportNative(input,bytes);
  }catch(error){
    if(!input.edits.length||current.source_extension!=='arprojpkg')throw error;
    base??=await originalProject(core,file);
    if(base.source_sha256!==input.source_sha256)throw error;
    const checked=replay(core,base,current,allBlockEdits(core,base,current),snapshot());
    const {extendDeviceEdits}=await import('./recovered-profiles');
    output=await extendDeviceEdits(core,base,checked.edits,bytes,snapshot(),error);
    return {output,route:'updated' as const,originalSha:base.source_sha256};
  }
  if(output.extension!=='arexport')throw Error('The original did not yield a playback file.');
  if(input.edits.length&&current.source_extension==='arprojpkg'){
    const {wrapUpdatedProfiles}=await import('./recovered-profiles');
    output=await wrapUpdatedProfiles(output,snapshot());
  }
  return {output,route:input.edits.length?'updated' as const:'original' as const,originalSha:input.source_sha256};
}

/** Short-lived, content-addressed links for Recover Project and Save As.
 * Never store an export in a project, URL, localStorage or cloud account. */
export class RecoveredEffects{
  private readonly links=new Map<string,Link>();
  // The phone preview already builds all device profiles. Keep one verified
  // result for Save As / reopen / Export. The key includes the entire native
  // save, exact source link and runtime. Nothing is written to browser storage.
  private recent?:{core:CompatibilityCore;link:Link;sha:string;pending:Promise<{file:File;hash:string;route:Result['route']}>};
  private async playback(core:CompatibilityCore,project:Project,link:Link){
    const saved=core.exportNative(project);
    const last=this.recent;
    if(last&&last.link===link&&last.core===core&&last.sha===saved.sha256)return last.pending;
    const pending=fromReference(core,project,link.file,link.originalSha,saved).then(({output,route})=>({
      file:new File([output.bytes as BlobPart],link.file.name),hash:output.sha256,route,
    }));
    this.recent={core,link,sha:saved.sha256,pending};
    try{return await pending;}
    catch(error){if(this.recent?.pending===pending)this.recent=undefined;throw error;}
  }
  private remember(sha:string,link:Link){
    this.links.delete(sha);
    this.links.set(sha,link);
    if(this.links.size>12)this.links.delete(this.links.keys().next().value!);
  }
  recovered(project:Project,file:File){
    if(project.source_extension==='arprojpkg'&&file.size<=originLimit)
      this.remember(project.source_sha256,{file,originalSha:project.source_sha256});
  }
  saved(project:Project,saved:NativeSparkExport){
    const link=this.links.get(project.source_sha256);
    if(link&&saved.extension==='arprojpkg')this.remember(saved.sha256,link);
  }
  original(project:Project){
    return project.source_extension==='arprojpkg'?this.links.get(project.source_sha256)?.file:undefined;
  }
  async simulation(core:CompatibilityCore,project:Project){
    const link=this.links.get(project.source_sha256);
    if(!link||project.source_extension!=='arprojpkg')return;
    if(project.source_sha256===link.originalSha&&!project.edits.length&&!Object.keys(project.package?.added_files??{}).length)
      return link.file;
    return (await this.playback(core,project,link)).file;
  }
  async build(core:CompatibilityCore,project:Project,explicit?:File):Promise<Result>{
    if(explicit){
      const result=await fromReference(core,project,explicit);
      if(project.source_extension==='arprojpkg')this.remember(project.source_sha256,{file:explicit,originalSha:result.originalSha});
      return result;
    }
    const link=project.source_extension==='arprojpkg'?this.links.get(project.source_sha256):undefined;
    if(link){
      try{
        if(project.source_sha256===link.originalSha&&!project.edits.length&&!Object.keys(project.package?.added_files??{}).length)
          return await fromReference(core,project,link.file,link.originalSha);
        const {file,hash,route}=await this.playback(core,project,link);
        return {route,output:{extension:'arexport',sha256:hash,bytes:new Uint8Array(await file.arrayBuffer())}};
      }
      catch(e){
        // A changed topology or script requires the standalone compiler. Never
        // pass the previous device files off as the result of such an edit.
        try{return {output:await core.compileEffect(project),route:'source'};}
        catch(cause){throw Error('Original export: '+(e instanceof Error?e.message:e)+' Source compiler: '+(cause instanceof Error?cause.message:cause));}
      }
    }
    return {output:await core.compileEffect(project),route:'source'};
  }
}
