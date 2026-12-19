import * as THREE from 'three';
import {zipSync} from 'fflate';
import {assetBytes} from './compiled-values';
import type {CompatibilityCore,PreviewNode,Project} from './core';
import {applySourceLocalTransform} from './scene-transform';
import {sourceSectionOwner} from './material-textures';
import {sceneLayer} from './scene-layer';
import {blockLocation} from './block-authoring';

interface Mount {at:string;project:Project;root:PreviewNode;branch:PreviewNode[]}
const cache=new WeakMap<Project,{mounts:Mount[];issues:string[]}>();

function blockMounts(project:Project,core:CompatibilityCore){
  const saved=cache.get(project);
  if(saved)return saved;
  const mounts:Mount[]=[],issues:string[]=[];
  if(!project.preview.compiled_document&&project.package){
    const sceneIds=new Set(project.preview.nodes.filter(n=>n.model==='block_scene_model').map(n=>n.id));
    const instances=new Map<string,string|null>();
    for(const node of project.nodes){
      if(!sceneIds.has(node.id)||!node.identifier)continue;
      const owner=sourceSectionOwner(project,node,'scene');
      if(!owner)continue;
      const key=JSON.stringify([owner.document,node.identifier]);
      instances.set(key,instances.has(key)?null:node.id);
    }
    const owners=new Map<string,string[]>();
    for(const node of project.nodes){
      if(node.model!=='block_model')continue;
      const props=JSON.parse(node.properties_json);
      const location=blockLocation(node);
      if(!location||!Array.isArray(props.instances))continue;
      for(const id of props.instances){
        const at=instances.get(JSON.stringify([node.document,id]));
        if(!at)continue;
        const locators=owners.get(at)??[];
        locators.push(location);owners.set(at,locators);
      }
    }
    const sources=new Map<string,Omit<Mount,'at'>>();
    for(const [at,files] of owners){
      try{
        if(files.length!==1)throw Error('Several block definitions claim the same instance');
        const file=files[0];
        let definition=sources.get(file);
        if(!definition){
          const entry=core.packageAssets(project.package,[file])[file];
          if(!entry)throw Error('Missing packaged block');
          const bytes=assetBytes(entry.data_hex);
          let nested=core.import(bytes,'block.arprojpkg');
          // A block's GLBs are usually internal. Images and nested blocks can
          // live in sibling folders beside the .arblock in the parent package.
          const folder=file.slice(0,file.lastIndexOf('/')+1);
          const members=new Set(project.asset_candidates);
          const embedded=new Set(nested.asset_candidates);
          const companions:Record<string,Uint8Array>=Object.create(null);
          const required=new Set<string>();
          const subfolders:string[]=[];
          for(const row of nested.nodes){
            if(!['texture','dependent_texture_model','block_model'].includes(row.model))continue;
            const path=JSON.parse(row.properties_json).assetLocator;
            if(typeof path!=='string')continue;
            required.add(path);
            if(row.model==='block_model'&&path.includes('/'))subfolders.push(path.slice(0,path.lastIndexOf('/')+1));
          }
          for(const path of members){
            if(!path.startsWith(folder)||path===file)continue;
            const rel=path.slice(folder.length);
            if(!required.has(rel)&&!subfolders.some(prefix=>rel.startsWith(prefix)))continue;
            if(!/\.(png|jpe?g|arblock)$/i.test(rel)||embedded.has(rel)||embedded.has('internal/'+rel))continue;
            if(!rel||rel.split('/').some(part=>!part||part==='.'||part==='..'))continue;
            const asset=core.packageAssets(project.package,[path])[path];
            if(asset)companions[rel]=assetBytes(asset.data_hex);
          }
          if(Object.keys(companions).length){
            companions['block.arproj']=bytes;
            nested=core.import(zipSync(companions,{level:0}),'block.arprojpkg');
          }
          const roots=nested.preview.nodes.filter(n=>n.model==='block_root_object_model');
          if(roots.length!==1)throw Error('Expected one authored block root');
          const root=roots[0],branch:PreviewNode[]=[];
          const children=new Map<string,PreviewNode[]>();
          for(const n of nested.preview.nodes){
            if(!n.parent)continue;
            const siblings=children.get(n.parent)??[];
            siblings.push(n);children.set(n.parent,siblings);
          }
          const queue=[root];
          for(let i=0;i<queue.length;i++){
            const n=queue[i];branch.push(n);queue.push(...(children.get(n.id)??[]));
          }
          definition={project:nested,root,branch};sources.set(file,definition);
        }
        if(definition.branch.some(n=>n.asset_locator||n.model==='block_scene_model'||n.model==='plane'))mounts.push({at,...definition});
      }catch(error){issues.push(files[0]+': '+(error instanceof Error?error.message:String(error)));}
    }
  }
  const result={mounts,issues};cache.set(project,result);return result;
}

export interface MountedBlockMesh {
  node:PreviewNode;project:Project;groups:Map<string,THREE.Object3D>;group:THREE.Object3D;instance:string;
}
export interface MountedBlockPlane extends MountedBlockMesh {
  owner:Project;host:string;
}
export function mountAuthoredBlockMeshes(project:Project,core:CompatibilityCore,scene:Map<string,THREE.Object3D>,issues:string[],planes?:MountedBlockPlane[]){
  const meshes:MountedBlockMesh[]=[];
  const ancestors=new Set<string>();
  let count=0;
  function mount(parent:Project,groups:Map<string,THREE.Object3D>,topInstance?:string){
    const result=blockMounts(parent,core);issues.push(...result.issues);
    for(const block of result.mounts){
      const host=groups.get(block.at);if(!host)continue;
      const key=block.project.source_sha256;
      if(ancestors.has(key)||ancestors.size>=16||++count>1024){issues.push('Nested block instance limit or cycle');return;}
      const instance=topInstance??block.at;
      const local=new Map<string,THREE.Object3D>();
      const records=new Map(block.project.nodes.map(node=>[node.id,node]));
      for(const n of block.branch){
        const group=n.model==='joint'?new THREE.Bone():new THREE.Group();
        const record=records.get(n.id);
        const layer=record&&sceneLayer(block.project,record.document,JSON.parse(record.properties_json).layerIdentifier);
        group.name=n.name;group.visible=n.visible&&!layer?.hidden;group.userData.sourceId=instance;
        // Three replaces the active group order at every nested Group. A
        // block must stay on its instance's layer, including imported pivots,
        // so an earlier depth-only mesh can occlude its visible surfaces.
        group.renderOrder=host.renderOrder;
        applySourceLocalTransform(group,n.local_matrix);
        const anchor=n.id===block.root.id?host:local.get(n.parent!);
        anchor!.add(group);local.set(n.id,group);
        if(n.asset_locator)meshes.push({node:n,group,project:block.project,groups:local,instance});
        else if(n.model==='plane')planes?.push({node:n,group,project:block.project,groups:local,instance,owner:parent,host:block.at});
      }
      ancestors.add(key);mount(block.project,local,instance);ancestors.delete(key);
    }
  }
  mount(project,scene);
  return meshes;
}
