import type {Project} from './core';

type JsonObject=Record<string,unknown>;
export interface CompiledBlockTextureRoute {
  block_instance_id:string;
  block_document:string;
  host_object_key:string;
  parent_document:string;
  material_key:string;
  material_identifier:string;
  port_name:string;
  source_component_type:string;
  texture_identifier:string;
  frame_rate:number|null;
  frame_files:string[];
  frame_control:{
    parent_component_id:string;
    output_port_name:string;
    block_component_id:string;
    producer_component_id:string;
    producer_type:string;
    producer_parameters:Record<string,unknown>;
    block_input_sources:{name:string;type:string;inside_component_id:string;outside_component_id:string;source_component_id:string;source_type:string;source_parameters:Record<string,unknown>}[];
  }|null;
}
export interface CompiledBlockTextureRoutesResult {
  routes:CompiledBlockTextureRoute[];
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
function children(value:JsonObject,label:string):JsonObject[] {
  if(!Array.isArray(value.children))throw new Error(label+' children are missing');
  return value.children.map((item,i)=>object(item,`${label} child ${i}`));
}
function group(root:JsonObject,model:string):JsonObject[] {
  const matches=children(root,'compiled document').filter(item=>item.modelName===model);
  if(matches.length!==1)throw new Error(`Expected one ${model} group; found ${matches.length}`);
  return children(matches[0],model);
}
function indexed(items:JsonObject[],label:string):Map<string,JsonObject> {
  const result=new Map<string,JsonObject>();
  for(const item of items){
    const id=string(item.identifier,label+' identifier');
    if(result.has(id))throw new Error('Duplicate '+label+' identifier: '+id);
    result.set(id,item);
  }
  return result;
}
function parameters(component:JsonObject):JsonObject {
  return object(JSON.parse(string(component.parameters,'component parameters')),'component parameters');
}
function producerId(component:JsonObject,inputName:string):string {
  if(!Array.isArray(component.inputs))throw new Error('Component inputs are missing');
  const matches=component.inputs.filter(item=>object(item,'component input').name===inputName);
  if(matches.length!==1)throw new Error(`Expected one ${inputName} component input`);
  const input=object(matches[0],'component input');
  const connection=object(input.connection,'component connection');
  return string(connection.componentIdentifier,'connected component identifier');
}
function document(project:Project,name:string):JsonObject {
  const source=project.source_documents[name];
  if(!source)throw new Error('Mounted source document is missing: '+name);
  return object(JSON.parse(source.original_json),'mounted source document');
}
function safeMember(name:string):boolean {
  return !!name&&!name.includes('\\')&&!name.includes(':')&&
    name.split('/').every(part=>!!part&&part!=='.'&&part!=='..');
}

function blockInputSources(startId:string,blockComponents:Map<string,JsonObject>,parentComponents:Map<string,JsonObject>,hostIdentifier:string){
  const pending=[startId],seen=new Set<string>();
  const bindings:NonNullable<CompiledBlockTextureRoute['frame_control']>['block_input_sources']=[];
  while(pending.length){
    const id=pending.pop()!;
    if(seen.has(id))continue;
    const component=blockComponents.get(id);
    if(!component)throw new Error('Frame signal references a missing block component: '+id);
    seen.add(id);
    if(component.type==='builtin.blockInputInside'){
      const inside=parameters(component),name=string(inside.name,'block signal input name');
      const type=string(inside.type,'block signal input type');
      const outside=[...parentComponents.values()].filter(value=>{
        if(value.type!=='builtin.blockInputOutside')return false;
        const p=parameters(value);
        return p.name===name&&p.type===type&&p.targetBlockInstanceIdentifier===hostIdentifier;
      });
      if(outside.length!==1)throw new Error('No unique outside signal input: '+name);
      const sourceId=producerId(outside[0],'input'),source=parentComponents.get(sourceId);
      if(!source)throw new Error('Block signal input has a missing parent producer: '+name);
      bindings.push({name,type,inside_component_id:id,
        outside_component_id:string(outside[0].identifier,'outside signal identifier'),
        source_component_id:sourceId,source_type:string(source.type,'signal producer type'),
        source_parameters:parameters(source)});
    }
    if(!Array.isArray(component.inputs))continue;
    for(const raw of component.inputs){
      const input=object(raw,'component input');
      if(input.connection!==undefined){
        const connection=object(input.connection,'component connection');
        pending.push(string(connection.componentIdentifier,'upstream component identifier'));
      }
    }
  }
  return bindings.sort((a,b)=>a.name.localeCompare(b.name));
}

/** Resolve a compiled block's saved Texture inputs to its material diffuse
 * slots and exact package-member names. No signal is evaluated here. */
export function compiledBlockTextureRoutes(project:Project):CompiledBlockTextureRoutesResult {
  const layout=project.compiled_instance_layout;
  if(!layout)return {routes:[],issues:['Compiled instance layout is unavailable']};
  const routes:CompiledBlockTextureRoute[]=[],issues:string[]=[];
  for(const mount of layout.mounts){
    if(!mount.host_object_key)continue;
    try{
      const host=layout.objects.find(item=>item.key===mount.host_object_key);
      if(!host)throw new Error('Block host object is missing');
      const parentMount=layout.mounts.find(item=>item.instance_id===host.instance_id);
      if(!parentMount)throw new Error('Parent mount is missing');
      const blockComponents=indexed(group(document(project,mount.source_document),'components'),'block component');
      const parentRoot=document(project,parentMount.source_document);
      const parentComponents=indexed(group(parentRoot,'components'),'parent component');
      const parentTextures=indexed(group(parentRoot,'textures'),'parent texture');
      for(const slot of blockComponents.values()){
        if(slot.type!=='builtin.shaders.diffuseTextureSlot')continue;
        const slotId=string(slot.identifier,'diffuse slot identifier');
        try{
          const materialId=string(parameters(slot).materialId,'material identifier');
          const resources=layout.resources.filter(resource=>resource.instance_id===mount.instance_id&&
            resource.kind==='material'&&resource.identifier===materialId);
          if(resources.length!==1)throw new Error('Diffuse slot has no unique mounted material');
          const inside=blockComponents.get(producerId(slot,'in0'));
          if(inside?.type!=='builtin.blockInputInside')throw new Error('Diffuse slot input is not a block input');
          const insideParams=parameters(inside);
          const portName=string(insideParams.name,'block input name');
          if(insideParams.type!=='Texture')throw new Error('Diffuse slot input is not a Texture port');
          const outside=[...parentComponents.values()].filter(component=>{
            if(component.type!=='builtin.blockInputOutside')return false;
            const value=parameters(component);
            return value.name===portName&&value.type==='Texture'&&
              value.targetBlockInstanceIdentifier===host.source_identifier;
          });
          if(outside.length!==1)throw new Error('No unique outside Texture port named '+portName);
          const source=parentComponents.get(producerId(outside[0],'input'));
          if(!source||!['builtin.shaders.texture','builtin.sequenceTexture'].includes(String(source.type)))
            throw new Error('Outside Texture port has no admitted texture producer');
          const textureId=string(parameters(source).textureId,'texture identifier');
          const texture=parentTextures.get(textureId);
          if(!texture)throw new Error('Texture producer points to a missing saved texture');
          const frameIds=texture.modelName==='sequenceTexture'
            ?Array.isArray(texture.frames)?texture.frames:[]
            :texture.modelName==='texture'?[textureId]:[];
          if(!frameIds.length)throw new Error('Texture route has no saved frames');
          const frameFiles=frameIds.map((frameId,i)=>{
            const frame=parentTextures.get(string(frameId,`frame ${i} identifier`));
            if(frame?.modelName!=='texture')throw new Error(`Saved texture frame ${i} is missing`);
            const file=string(frame.fileName,`frame ${i} file name`);
            if(!safeMember(file))throw new Error(`Frame ${i} has an unsafe package path`);
            return file;
          });
          const frameRate=texture.modelName==='sequenceTexture'&&typeof texture.frameRate==='number'
            &&Number.isFinite(texture.frameRate)&&texture.frameRate>0?texture.frameRate:null;
          let frameControl:CompiledBlockTextureRoute['frame_control']=null;
          if(texture.modelName==='sequenceTexture'){
            const controls=[...parentComponents.values()].filter(component=>{
              if(component.type!=='builtin.sequenceTexture'||parameters(component).textureIdentifier!==textureId)return false;
              const output=parentComponents.get(producerId(component,'currentFrame'));
              return output?.type==='builtin.blockOutputOutside'&&
                parameters(output).targetBlockInstanceIdentifier===host.source_identifier;
            });
            if(controls.length!==1)throw new Error('Sequence texture has no unique currentFrame controller');
            const outsideOutput=parentComponents.get(producerId(controls[0],'currentFrame'));
            if(outsideOutput?.type!=='builtin.blockOutputOutside')
              throw new Error('Sequence currentFrame is not sourced by a block output');
            const outsideParams=parameters(outsideOutput);
            const outputName=string(outsideParams.name,'block output name');
            if(outsideParams.type!=='Scalar'||outsideParams.targetBlockInstanceIdentifier!==host.source_identifier)
              throw new Error('Sequence currentFrame points to another block or output type');
            const insideOutputs=[...blockComponents.values()].filter(component=>{
              if(component.type!=='builtin.blockOutputInside')return false;
              const value=parameters(component);
              return value.name===outputName&&value.type==='Scalar';
            });
            if(insideOutputs.length!==1)throw new Error('No unique inside block output for currentFrame');
            const frameProducer=blockComponents.get(producerId(insideOutputs[0],'input'));
            if(!frameProducer)throw new Error('Block frame producer is missing');
            frameControl={parent_component_id:string(controls[0].identifier,'sequence controller identifier'),
              output_port_name:outputName,
              block_component_id:string(insideOutputs[0].identifier,'inside block output identifier'),
              producer_component_id:string(frameProducer.identifier,'frame producer identifier'),
              producer_type:string(frameProducer.type,'frame producer type'),
              producer_parameters:parameters(frameProducer),
              block_input_sources:blockInputSources(string(frameProducer.identifier,'frame producer identifier'),
                blockComponents,parentComponents,host.source_identifier)};
          }
          routes.push({block_instance_id:mount.instance_id,block_document:mount.source_document,
            host_object_key:mount.host_object_key,parent_document:parentMount.source_document,
            material_key:resources[0].key,material_identifier:materialId,
            port_name:portName,source_component_type:String(source.type),
            texture_identifier:textureId,frame_rate:frameRate,frame_files:frameFiles,frame_control:frameControl});
        }catch(error){issues.push(`${mount.source_document}#${slotId}: ${error instanceof Error?error.message:String(error)}`);}
      }
    }catch(error){issues.push(`${mount.source_document}: ${error instanceof Error?error.message:String(error)}`);}
  }
  return {routes,issues};
}
