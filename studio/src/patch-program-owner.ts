import type {Project,SceneNode} from './core';
import {currentPatchProgram} from './current-patch-program';

function resolvedMember(project:Project,owner:string,location:unknown){
  if(typeof location!=='string'||!location)return;
  const relative=location.replaceAll('\\','/').replace(/^(\.\/)+/,''),prefix=owner.slice(0,owner.lastIndexOf('/')+1);
  if(relative.split('/').some(part=>!part||part==='.'||part==='..'))return;
  const candidate=prefix+relative;
  if(Object.hasOwn(project.source_documents,candidate))return candidate;
}

/** Project and block graphs keep separate object namespaces. A split native
 * scene or patch section is associated only via its owning file's declaration. */
export function patchProgramOwner(project:Project,owner:SceneNode){
  if(owner.model!=='document'||owner.pointer!=='')return;
  const source=project.source_documents[owner.document];
  if(!source)return;
  let document=owner.document;
  let program=currentPatchProgram(project,owner.document);
  if(!program)return;
  if(Object.hasOwn(program,'sectionFileLocation')){
    if(typeof program.sectionFileLocation!=='string'||!program.sectionFileLocation.toLowerCase().endsWith('.patches'))return;
    const file=resolvedMember(project,owner.document,program.sectionFileLocation);
    if(!file)return;
    document=file;
    program=currentPatchProgram(project,file);if(!program)return;
  }
  const doc=JSON.parse(source.original_json.replace(/^\uFEFF/,''));
  const objectDocuments=new Set([owner.document]);
  for(const child of Array.isArray(doc.children)?doc.children:[]){
    if(typeof child?.sectionFileLocation!=='string'||!child.sectionFileLocation.toLowerCase().endsWith('.scene'))continue;
    const member=resolvedMember(project,owner.document,child.sectionFileLocation);
    if(member)objectDocuments.add(member);
  }
  return {program,objectDocuments,document};
}
