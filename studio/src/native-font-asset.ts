import {unzipSync,zipSync} from 'fflate';
import type {CompatibilityCore,Project} from './core';
import defaultFont from './artwork/layout-controls/FacebookSans_A_Bd.ttf?inline';

let defaultBytes:Uint8Array|undefined;
export function bundledDefaultFont(){
  return defaultBytes??=Uint8Array.from(atob(defaultFont.slice(defaultFont.indexOf(',')+1)),c=>c.charCodeAt(0));
}

/** v181 embeds stock font bytes under the font record's assetLocator inside the native project. */
export function embedNativeFont(core:CompatibilityCore,project:Project,locator:string,bytes:Uint8Array):Project {
  if(!/^[0-9]+-[0-9a-f-]+$/i.test(locator))throw Error('The stock font has an invalid asset location.');
  if(project.asset_candidates.includes(locator)||project.asset_candidates.includes('internal/'+locator))return project;
  const source=project.package;
  const extension=project.source_extension??'arproj';
  const encoding=new TextEncoder();
  let original:Uint8Array;
  if(source){
    // Keep parsing bounded even for a large project. Avoid building an array of hex strings.
    original=new Uint8Array(source.archive_hex.length/2);
    for(let i=0;i<original.length;i++)original[i]=parseInt(source.archive_hex.slice(2*i,2*i+2),16);
  }else original=encoding.encode(project.source_documents['main.json'].original_json);
  const packed=(data:Uint8Array)=>data[0]===0x50&&data[1]===0x4b;
  const members:Record<string,Uint8Array>=packed(original)?unzipSync(original):{'main.json':original};
  const projectMember=source?.source_member;
  const archive=projectMember?unzipSync(members[projectMember]):members;
  const nested=source?.root_document.includes('!/')?source.root_document.split('!/')[0]:undefined;
  const inner=nested?unzipSync(archive[nested]):archive;
  if(Object.hasOwn(inner,locator))throw Error('The stock font would replace an existing project file.');
  inner[locator]=bytes;
  if(nested)archive[nested]=zipSync(inner,{level:1});
  if(projectMember)members[projectMember]=zipSync(archive,{level:1});
  const base=core.import(zipSync(members,{level:1}),project.name+'.'+extension);
  if(source?.added_files&&base.package)base.package.added_files=source.added_files;
  base.name=project.name;
  base.edits=project.edits;
  return core.import(encoding.encode(JSON.stringify(base)),project.name+'.'+extension);
}
