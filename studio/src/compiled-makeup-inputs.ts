import type {Project} from './core';
import {literalMakeupInputs} from './literal-makeup-inputs.mjs';

type Component={identifier:string;type:string;parameters:string;inputs?:{connection?:{componentIdentifier:string;portName:string}}[]};
const compiledComponents=new WeakMap<Project,Component[]>();
export function compiledMakeupInputs(project:Project,materialIds:readonly string[]):Map<string,unknown>|undefined {
  const host=project.preview.compiled_document;
  if(!host)return;
  let components=compiledComponents.get(project);
  if(!components){
    const source=project.source_documents[host];
    if(!source)return;
    const document=JSON.parse(source.original_json);
    const group=document.children?.find((node:{modelName:string})=>node.modelName==='components');
    components=Array.isArray(group?.children)?group.children as Component[]:[];
    compiledComponents.set(project,components);
  }
  if(!components.length)return;
  // Formatting, unrelated controls and regenerated IDs all change a block's
  // digest. Validate the actual shader and follow only its linked inputs.
  const documents=new Map<string,unknown>();
  return literalMakeupInputs(components,materialIds,id=>{
    const links=project.compiled_block_links?.filter(l=>l.host_document===host&&l.host_identifier===id);
    if(links?.length!==1)return;
    const path=links[0].target_document,file=project.source_documents[path];
    if(!file)return;
    if(!documents.has(path))documents.set(path,JSON.parse(file.original_json));
    return documents.get(path);
  });
}
