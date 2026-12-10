import compilerUrl from './v181-compiler/legacy-graph.wasm?url';
import type {Project,SceneNode} from './core';

interface GraphCompiler {
  memory: WebAssembly.Memory;
  alloc(size:number):number;
  free(pointer:number,size:number):void;
  lower(pointer:number,size:number):bigint;
}
let loading:Promise<GraphCompiler>|undefined;
function compiler(){
  return loading??=(async()=>{
    const response=await fetch(compilerUrl);
    if(!response.ok)throw Error('Could not load the legacy patch compiler.');
    const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());
    return instance.exports as unknown as GraphCompiler;
  })().catch(error=>{loading=undefined;throw error;});
}

const encoder=new TextEncoder(),decoder=new TextDecoder();
export async function lowerLegacyComponents(root:unknown):Promise<unknown[]>{
  const api=await compiler(),input=encoder.encode(JSON.stringify(root));
  const pointer=api.alloc(input.length);
  let output=0,size=0;
  try{
    new Uint8Array(api.memory.buffer,pointer,input.length).set(input);
    const packed=api.lower(pointer,input.length);
    output=Number(packed&0xffffffffn);size=Number(packed>>32n);
    const result=JSON.parse(decoder.decode(new Uint8Array(api.memory.buffer,output,size)));
    if(!Array.isArray(result.Ok))throw Error(result.Err??'Unrecognized legacy patch graph.');
    return result.Ok;
  }finally{
    if(output)api.free(output,size);
    api.free(pointer,input.length);
  }
}

const cache=new WeakMap<Project,Map<string,Promise<unknown[]>>>();
export function editableLegacyComponents(project:Project,owner:SceneNode):Promise<unknown[]>{
  let docs=cache.get(project);
  if(!docs){docs=new Map();cache.set(project,docs);}
  const cached=docs.get(owner.document);
  if(cached)return cached;
  const pending=(async()=>{
    // The inspector edits the current node records. Rebuild their tree so
    // saved values, reparenting and newly added nodes all reach the compiler.
    const children=new Map<string,SceneNode[]>();
    for(const n of project.nodes){
      if(n.document!==owner.document||!n.parent)continue;
      const list=children.get(n.parent)??[];
      list.push(n);children.set(n.parent,list);
    }
    function current(n:SceneNode):Record<string,unknown>{
      const record=JSON.parse(n.properties_json);
      const nested=children.get(n.id);
      if(nested)record.children=nested.map(current);
      return record;
    }
    return lowerLegacyComponents(current(owner));
  })();
  docs.set(owner.document,pending);
  return pending;
}
