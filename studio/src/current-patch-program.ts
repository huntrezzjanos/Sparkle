import type {Project} from './core';

type Fields=Record<string,unknown>;
const cache=new WeakMap<Project,Map<string,Fields|undefined>>();

/** The inspector and the simulator must read the same version of the graph.
 * A separate native .patches member has no document model of its own. Its
 * edited root is stored in project.edits until the project is saved. */
export function currentPatchProgram(project:Project,document:string):Fields|undefined{
  let programs=cache.get(project);
  if(!programs){programs=new Map();cache.set(project,programs);}
  if(programs.has(document))return programs.get(document);
  const root=project.nodes.find(node=>node.document===document&&node.model==='document'&&node.pointer==='');
  const original=root?.properties_json??project.source_documents[document]?.original_json;
  if(!original)return;
  let program:Fields|undefined;
  try{
    let value:unknown=JSON.parse(original.replace(/^\uFEFF/,'')).visual_programming;
    if(!root)for(const edit of project.edits){
      if(edit.document!==document||edit.pointer!==''||typeof edit.properties_json!=='string')continue;
      const update=JSON.parse(edit.properties_json);
      if(update&&Object.hasOwn(update,'visual_programming'))value=update.visual_programming;
    }
    if(value&&typeof value==='object'&&!Array.isArray(value))program=value as Fields;
  }catch{/* The graph reader reports unrecognized project members elsewhere. */}
  programs.set(document,program);
  return program;
}
