import type {NativeSparkExport,Project} from './core';
import {unzipSync} from 'fflate';
import {omitProjectFiles} from './spark-export-zip.mjs';

const decoder=new TextDecoder('utf-8',{fatal:true});
const normalize=(key:string)=>key.replaceAll('\\','/').toLowerCase();

function isWorkingNote(relative:string){
  if(/^(?:notes?|readme)\.(?:txt|md)$/i.test(relative))return true;
  return /^notes\/[^/]+\.(?:txt|md)$/i.test(relative)&&!/(?:licen[cs]e|credits?|attributions?|copyright)/i.test(relative);
}

/** Folder archives can contain the artist's own documentation alongside the
 * effect. Keep it in File → Save. Feed only the runtime project to Export
 * Effect when the v181 compiler identifies an unreferenced documentation file. */
export function omitUnreferencedNotes(project:Project,saved:NativeSparkExport,rejected:string){
  if(saved.extension!=='arprojpkg'||!project.versions.includes(181))return;
  const members=unzipSync(saved.bytes),roots=Object.keys(members).filter(k=>/\.arproj$/i.test(k));
  if(roots.length!==1)return;
  const prefix=roots[0].slice(0,roots[0].lastIndexOf('/')+1);
  const searchable=[
    ...Object.values(project.source_documents).map(d=>d.original_json),
    ...project.nodes.map(node=>node.properties_json),
    JSON.stringify(project.edits)
  ].join('\n').toLowerCase();
  const omitted=new Set<string>();
  for(const [name,bytes] of Object.entries(members)){
    if(!name.startsWith(prefix)||!isWorkingNote(name.slice(prefix.length)))continue;
    const basename=normalize(name).split('/').at(-1)!;
    if(searchable.includes(basename)||searchable.includes(encodeURIComponent(basename).toLowerCase()))continue;
    try{if(decoder.decode(bytes).includes('\0'))continue;}catch{continue;}
    omitted.add(name);
  }
  if(![...omitted].some(k=>normalize(k)===normalize(rejected)||normalize(k.slice(prefix.length))===normalize(rejected)))return;
  return omitProjectFiles(saved.bytes,omitted);
}
