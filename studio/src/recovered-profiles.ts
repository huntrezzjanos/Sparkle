import {bytesToHex} from '@noble/hashes/utils';
import type {CompatibilityCore,NativeSparkExport,Project,ProjectEdit} from './core';
import {recoveryMembers} from './export-playback';
import {packRecoveredMembers} from './spark-export-zip.mjs';
import {writeDeviceTransforms,writeDeviceBlockInputs,type DeviceTransformEdit} from './device-transform';
import type {DeviceBlockEdit as InputEdit} from './device-transform';

const max=64*1024*1024;
const extended=new Set(['plane_tracker_model','handtracker','2_d_text_model','audiosource']);
const has=(o:object,k:string)=>Object.hasOwn(o,k);
const blob=(b:Uint8Array)=>new Blob([b as BlobPart]);

/** The WASM writer lowers colors and axes to float32 for playback. The artist's
 * source may contain higher precision, and must survive unaltered in the ZIP. */
export async function wrapUpdatedProfiles(output:NativeSparkExport,saved:NativeSparkExport,edits:DeviceTransformEdit[]=[],blocks:InputEdit[]=[]){
  const members=await recoveryMembers(blob(output.bytes));
  const header=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(members['export.json']));
  const names=header?.files;
  if(!names||saved.extension!=='arprojpkg'||typeof names.project!=='string'||!names.project.toLowerCase().endsWith('.arprojpkg')||
    !has(members,names.project))throw Error('The original package is not recoverable.');
  members[names.project]=saved.bytes;
  const now=Date.now();
  if(edits.length||blocks.length){
    const profiles=Object.entries(names).filter(([id])=>id!=='project');
    const declared=new Set(profiles.map(([,path])=>path));
    if(!names.basic||declared.size!==profiles.length||Object.keys(members).some(k=>/\.(arfx|arxp)$/i.test(k)&&!declared.has(k)))
      throw Error('The original playback profiles are ambiguous.');
    for(const path of declared){
      if(typeof path!=='string'||!(/\.(arfx|arxp)$/i.test(path))||!has(members,path))
        throw Error('The original effect has an unsupported playback member.');
      const inner=await recoveryMembers(blob(members[path]));
      if(!inner['main.json'])throw Error('Missing original playback scene.');
      inner['main.json']=writeDeviceBlockInputs(writeDeviceTransforms(inner['main.json'],edits),blocks);
      members[path]=packRecoveredMembers(inner,true,now);
    }
  }
  const bytes=packRecoveredMembers(members,false,now);
  if(bytes.length>max)throw Error('The updated effect is larger than 64 MiB.');
  return {extension:'arexport' as const,bytes,sha256:bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))};
}

/** Only run after the standard writer refused. The base project must be the
 * embedded, unedited source. Other edits still go through Rust as a group. */
export async function extendDeviceEdits(core:CompatibilityCore,base:Project,edits:ProjectEdit[],reference:Uint8Array,saved:NativeSparkExport,reason:unknown,blocks:InputEdit[]=[]){
  const rows=new Map<string,DeviceTransformEdit>(),ordinary:ProjectEdit[]=[];
  const version=base.versions[0];
  for(const edit of edits){
    const node=base.nodes.find(n=>n.document===edit.document&&n.pointer===edit.pointer);
    if(!node?.identifier||!(extended.has(node.model)||(version<100&&node.model==='3_d_object_instance_model'))){
      ordinary.push(edit);
      continue;
    }
    if(edit.append_children_json||edit.append_children?.length)throw reason;
    const change=JSON.parse(edit.properties_json);
    if(!Object.keys(change).every(k=>k==='transform'||k==='hidden'))throw reason;
    const identifier=node.identifier;
    if(base.nodes.filter(n=>n.identifier===identifier).length!==1)throw Error('Duplicate edited object.');
    const before={...JSON.parse(node.properties_json),identifier,modelName:node.model,name:node.name};
    const previous=rows.get(identifier)?.after??before;
    rows.set(identifier,{identifier,before,after:{...previous,...change}});
  }
  if(!rows.size&&!blocks.length)throw reason;
  const partial=core.exportNative({...base,edits:ordinary},reference);
  return wrapUpdatedProfiles(partial,saved,Array.from(rows.values()),blocks);
}
