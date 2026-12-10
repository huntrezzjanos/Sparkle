import * as THREE from 'three';
import type {PreviewNode,Project} from './core';
import {CompiledInstanceIndex} from './compiled-instance-index';
import {CompiledEffectSignals,type CompiledExternalSignal} from './compiled-effect-signals';
import {compiledBlockTextureRoutes,type CompiledBlockTextureRoute} from './compiled-block-texture-routes';

export interface MountedEffectNodeState {
  key:string;
  node:PreviewNode;
  local_matrix:number[];
  visible:boolean;
  material_key:string|null;
  texture_route:CompiledBlockTextureRoute|null;
  texture_frame:number|null;
}
export interface MountedEffectState {nodes:MountedEffectNodeState[];evaluated_properties:number;controlled_frames:number}

/** Resolve one saved compiled snapshot into mount-scoped draw inputs. This
 * deliberately has no clock, event simulation or fallback material. */
export class MountedEffectStateResolver {
  private readonly index:CompiledInstanceIndex;
  private readonly signals:CompiledEffectSignals;
  private readonly routes:ReturnType<typeof compiledBlockTextureRoutes>['routes'];
  private readonly nodes:NonNullable<Project['compiled_instance_preview']>['nodes'];
  constructor(private readonly project:Project){
    this.index=new CompiledInstanceIndex(project);
    this.signals=new CompiledEffectSignals(project);
    const routeResult=compiledBlockTextureRoutes(project);
    if(routeResult.issues.length)throw new Error('Mounted texture routes are unresolved: '+routeResult.issues.join(' | '));
    this.routes=routeResult.routes;
    this.nodes=project.compiled_instance_preview!.nodes;
    for(const node of this.nodes)this.index.object(node.id);
  }

  resolve(external:CompiledExternalSignal):MountedEffectState {
    const snapshot=this.signals.snapshot(external);
    const properties=new Map<string,Map<string,boolean|number>>();
    for(const item of snapshot.scene_properties){
      const target=properties.get(item.object_key)??new Map<string,boolean|number>();
      if(target.has(item.property))throw new Error('Duplicate mounted scene property: '+item.object_key+' '+item.property);
      target.set(item.property,item.value);properties.set(item.object_key,target);
    }
    const frames=new Map<string,number>();
    for(const item of snapshot.sequence_frames){
      const key=item.material_key+'\0'+item.port_name;
      if(frames.has(key))throw new Error('Duplicate mounted sequence frame: '+key);
      frames.set(key,item.frame);
    }
    const nodes=this.nodes.map(node=>{
      const source=this.index.object(node.id),assigned=properties.get(node.id)??new Map();
      const position=new THREE.Vector3(),rotation=new THREE.Quaternion(),scale=new THREE.Vector3();
      const matrix=new THREE.Matrix4().fromArray(node.local_matrix.map(Math.fround));
      if(assigned.size){
        matrix.decompose(position,rotation,scale);
        for(const [key,value] of assigned){
          if(key==='Hidden'){
            if(typeof value!=='boolean')throw new Error('Mounted Hidden property is not Boolean');
            continue;
          }
          if(typeof value!=='number'||!Number.isFinite(value))throw new Error('Mounted transform property is not scalar');
          const axis=key.at(-1)?.toLowerCase();
          if(axis!=='x'&&axis!=='y'&&axis!=='z')throw new Error('Unsupported mounted scene property: '+key);
          if(key.startsWith('Position'))position.setComponent('xyz'.indexOf(axis),Math.fround(value));
          else if(key.startsWith('Scale'))scale.setComponent('xyz'.indexOf(axis),Math.fround(value));
          else throw new Error('Unsupported mounted scene property: '+key);
        }
        matrix.compose(position,rotation,scale);
      }
      let material_key:string|null=null,texture_route:CompiledBlockTextureRoute|null=null,texture_frame:number|null=null;
      if(node.asset_locator){
        if(node.material_ids.length!==1)throw new Error('Mounted drawable needs one saved material: '+node.id);
        material_key=node.material_ids[0];
        this.index.material(material_key);
        const matches=this.routes.filter(route=>route.material_key===material_key);
        if(matches.length!==1)throw new Error('Mounted drawable has no unique Texture route: '+node.id);
        texture_route=matches[0];
        texture_frame=texture_route.frame_control?frames.get(material_key+'\0'+texture_route.port_name)??null:0;
        if(texture_frame===null)throw new Error('Mounted controlled texture has no evaluated frame: '+node.id);
        if(texture_frame<0||texture_frame>=texture_route.frame_files.length)
          throw new Error('Mounted texture frame exceeds saved sequence: '+node.id);
      }
      const hidden=assigned.get('Hidden');
      // Hidden is a live override, while camera/output masks remain saved
      // constraints. Parent visibility is applied by the renderer hierarchy.
      const base=source.model.base;
      const visible=!(hidden===undefined?base.hidden:hidden)&&
        base.camera_visibility.frontCamera&&base.output_visibility.preview;
      if(hidden===undefined&&visible!==node.visible)
        throw new Error('Mounted static visibility differs from compiled preview: '+node.id);
      if(node.parent&&!this.nodes.some(parent=>parent.id===node.parent))
        throw new Error('Mounted parent is absent: '+node.id);
      if(source.preview!==node)throw new Error('Mounted preview identity changed: '+node.id);
      return {key:node.id,node,local_matrix:matrix.toArray(),visible,
        material_key,texture_route,texture_frame};
    });
    return {nodes,evaluated_properties:snapshot.scene_properties.length,
      controlled_frames:snapshot.sequence_frames.length};
  }
}
