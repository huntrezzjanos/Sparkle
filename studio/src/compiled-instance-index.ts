import type {CompiledInstanceLayout,CompiledSceneAsset,CompiledSceneObject,PreviewMaterial,PreviewNode,Project,SceneNode} from './core';

type Mount=CompiledInstanceLayout['mounts'][number];
type ObjectRef=CompiledInstanceLayout['objects'][number];
type ResourceRef=CompiledInstanceLayout['resources'][number];
type ResourceKind=ResourceRef['kind'];

/** Exact ownership of a mounted fbfx object/resource. Never fall back to an
 * identically named item in main.json or in another use of the same block. */
export class CompiledInstanceIndex {
  private project:Project;
  private mounts=new Map<string,Mount>();
  private objects=new Map<string,ObjectRef>();
  private resources=new Map<string,ResourceRef>();
  private sourceNodes=new Map<string,SceneNode>();
  private previewNodes=new Map<string,PreviewNode>();
  readonly layout:CompiledInstanceLayout;

  constructor(project:Project){
    this.project=project;
    const layout=project.compiled_instance_layout,preview=project.compiled_instance_preview;
    if(!layout||!preview)throw new Error('Mounted compiled scene data is unavailable');
    this.layout=layout;
    for(const mount of layout.mounts){
      if(this.mounts.has(mount.instance_id))throw new Error('Duplicate compiled mount: '+mount.instance_id);
      if(!project.compiled_scenes?.[mount.source_document])throw new Error('Mounted compiled document is missing: '+mount.source_document);
      this.mounts.set(mount.instance_id,mount);
    }
    for(const object of layout.objects){
      if(this.objects.has(object.key))throw new Error('Duplicate mounted object: '+object.key);
      this.objects.set(object.key,object);
    }
    for(const resource of layout.resources){
      if(this.resources.has(resource.key))throw new Error('Duplicate mounted resource: '+resource.key);
      this.resources.set(resource.key,resource);
    }
    for(const node of project.nodes){
      const key=this.sourceKey(node.document,node.pointer);
      if(this.sourceNodes.has(key))throw new Error('Duplicate source node: '+key);
      this.sourceNodes.set(key,node);
    }
    for(const node of preview.nodes){
      if(this.previewNodes.has(node.id))throw new Error('Duplicate mounted preview node: '+node.id);
      this.previewNodes.set(node.id,node);
    }
  }

  private sourceKey(document:string,pointer:string){return document+'\0'+pointer;}
  private source(document:string,pointer:string):SceneNode {
    const found=this.sourceNodes.get(this.sourceKey(document,pointer));
    if(!found)throw new Error('Mounted source node is missing: '+document+'#'+pointer);
    return found;
  }
  private mount(instanceId:string):Mount {
    const found=this.mounts.get(instanceId);
    if(!found)throw new Error('Compiled mount is missing: '+instanceId);
    return found;
  }

  object(key:string):{mount:Mount;ref:ObjectRef;model:CompiledSceneObject;source:SceneNode;preview:PreviewNode} {
    const ref=this.objects.get(key),preview=this.previewNodes.get(key);
    if(!ref||!preview)throw new Error('Mounted compiled object is missing: '+key);
    const mount=this.mount(ref.instance_id);
    if(mount.source_document!==ref.source_document)throw new Error('Mounted object document mismatch: '+key);
    const matches=this.project.compiled_scenes![ref.source_document].objects.filter(model=>model.pointer===ref.source_pointer);
    if(matches.length!==1||matches[0].base.identifier!==ref.source_identifier)
      throw new Error('Mounted object source mismatch: '+key);
    if(preview.parent!==ref.parent_key)throw new Error('Mounted object parent mismatch: '+key);
    return {mount,ref,model:matches[0],source:this.source(ref.source_document,ref.source_pointer),preview};
  }

  resource(key:string,kind:ResourceKind):{mount:Mount;ref:ResourceRef;model:CompiledSceneAsset;source:SceneNode} {
    const ref=this.resources.get(key);
    if(!ref||ref.kind!==kind)throw new Error('Mounted compiled '+kind+' is missing: '+key);
    const mount=this.mount(ref.instance_id);
    if(mount.source_document!==ref.source_document)throw new Error('Mounted resource document mismatch: '+key);
    const graph=this.project.compiled_scenes![ref.source_document];
    const members=kind==='material'?graph.materials:kind==='texture'?graph.textures:graph.prefabs;
    const matches=members.filter(model=>model.pointer===ref.source_pointer);
    if(matches.length!==1||matches[0].identifier!==ref.identifier||matches[0].model!==ref.model)
      throw new Error('Mounted resource source mismatch: '+key);
    return {mount,ref,model:matches[0],source:this.source(ref.source_document,ref.source_pointer)};
  }

  material(key:string):{value:PreviewMaterial;source:SceneNode;mount:Mount} {
    const value=this.project.compiled_instance_preview?.materials[key];
    if(!value)throw new Error('Mounted preview material is missing: '+key);
    const resource=this.resource(key,'material');
    if(value.source_node_id!==resource.mount.instance_id+'#'+resource.source.id)
      throw new Error('Mounted material source identity mismatch: '+key);
    return {value,source:resource.source,mount:resource.mount};
  }

  /** Resolve the saved binding for one object or surface; an unresolved
   * target remains an explicit error instead of borrowing another mount. */
  binding(ownerKey:string,sourcePointer:string,kind:'prefab'|'material'){
    const owner=this.object(ownerKey);
    const matches=this.layout.references.filter(ref=>ref.owner_object_key===ownerKey&&
      ref.source_pointer===sourcePointer&&ref.kind===kind);
    if(matches.length!==1||!matches[0].target_resource_key)
      throw new Error('Mounted compiled '+kind+' binding is unresolved: '+ownerKey+'#'+sourcePointer);
    const resource=this.resource(matches[0].target_resource_key,kind);
    if(owner.mount.instance_id!==resource.mount.instance_id)
      throw new Error('Mounted binding crosses document instances: '+ownerKey);
    return resource;
  }
}
