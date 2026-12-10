import type {Project} from './core';

type JsonObject=Record<string,unknown>;
export interface CompiledSceneSignalRoute {
  mount_instance_id:string;
  source_document:string;
  object_key:string;
  object_identifier:string;
  property:string;
  sink_component_id:string;
  source_component_id:string;
  source_port:string;
  source_type:string;
  source_parameters:Record<string,unknown>;
}
export interface CompiledSceneSignalRoutesResult {
  routes:CompiledSceneSignalRoute[];
  issues:string[];
}

function object(value:unknown,label:string):JsonObject {
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Error(label+' must be an object');
  return value as JsonObject;
}
function string(value:unknown,label:string):string {
  if(typeof value!=='string'||!value)throw new Error(label+' must be a nonempty string');
  return value;
}
function parameters(component:JsonObject):JsonObject {
  return object(JSON.parse(string(component.parameters,'component parameters')),'component parameters');
}
function components(project:Project,name:string):Map<string,JsonObject> {
  const source=project.source_documents[name];
  if(!source)throw new Error('Compiled source document is missing: '+name);
  const root=object(JSON.parse(source.original_json),'compiled document');
  if(!Array.isArray(root.children))throw new Error('Compiled document children are missing');
  const groups=root.children.map(item=>object(item,'compiled group'))
    .filter(item=>item.modelName==='components');
  if(groups.length!==1||!Array.isArray(groups[0].children))
    throw new Error('Compiled document has no unique components group: '+name);
  const result=new Map<string,JsonObject>();
  for(const raw of groups[0].children){
    const component=object(raw,'compiled component');
    const id=string(component.identifier,'component identifier');
    if(result.has(id))throw new Error('Duplicate compiled component: '+name+'#'+id);
    result.set(id,component);
  }
  return result;
}

/** Resolve saved scene-property patch sinks to their exact mounted objects.
 * This is connection ownership only; the signal and native patch semantics
 * have not been evaluated. */
export function compiledSceneSignalRoutes(project:Project):CompiledSceneSignalRoutesResult {
  const layout=project.compiled_instance_layout;
  if(!layout)return {routes:[],issues:['Compiled instance layout is unavailable']};
  const routes:CompiledSceneSignalRoute[]=[],issues:string[]=[];
  const cache=new Map<string,Map<string,JsonObject>>();
  for(const mount of layout.mounts){
    let graph=cache.get(mount.source_document);
    try{
      if(!graph){graph=components(project,mount.source_document);cache.set(mount.source_document,graph);}
    }catch(error){issues.push(`${mount.source_document}: ${error instanceof Error?error.message:String(error)}`);continue;}
    for(const sink of graph.values()){
      const type=String(sink.type??'');
      if(!type.startsWith('builtin.sceneObject')||type==='builtin.sceneObject')continue;
      const id=String(sink.identifier??type);
      try{
        const input=Array.isArray(sink.inputs)?sink.inputs.map(x=>object(x,'scene signal input'))
          .filter(x=>x.name==='signal'):[];
        if(input.length!==1)throw new Error('Scene property has no unique signal input');
        const connection=object(input[0].connection,'scene signal connection');
        const sourceId=string(connection.componentIdentifier,'scene signal source identifier');
        const source=graph.get(sourceId);
        if(!source)throw new Error('Scene signal source component is missing: '+sourceId);
        const objectId=string(parameters(sink).identifier,'scene property object identifier');
        const targets=layout.objects.filter(item=>item.instance_id===mount.instance_id&&
          item.source_document===mount.source_document&&item.source_identifier===objectId);
        if(targets.length!==1)throw new Error(`Scene property has ${targets.length} mounted objects: ${objectId}`);
        routes.push({mount_instance_id:mount.instance_id,source_document:mount.source_document,
          object_key:targets[0].key,object_identifier:objectId,
          property:type.slice('builtin.sceneObject'.length),sink_component_id:id,
          source_component_id:sourceId,source_port:string(connection.portName,'scene signal source port'),
          source_type:string(source.type,'scene signal source type'),source_parameters:parameters(source)});
      }catch(error){issues.push(`${mount.source_document}#${id}: ${error instanceof Error?error.message:String(error)}`);}
    }
  }
  return {routes,issues};
}
