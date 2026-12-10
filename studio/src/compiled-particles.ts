import * as THREE from 'three';
import type {CompatibilityCore,Project} from './core';
import type {ParticleDefinition} from './particle-session';
import type {ParticleConfigFields} from './particle-types';
import {compiledNode} from './compiled-values';
import {sceneLayer} from './scene-layer';

export interface CompiledParticleAsset {
  definition:ParticleDefinition;
  geometry:THREE.BufferGeometry;
  materialId:string;
  triangles:number;
  parentKey:string|null;
  localMatrix:number[];
  visible:boolean;
  layerOrder:number;
  objectOrder:number;
}

function geometry(data:{positions:number[];normals:number[]|null;uvs:number[]|null;indices:number[]}){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(data.positions,3));
  g.setIndex(data.indices);
  if(data.normals)g.setAttribute('normal',new THREE.Float32BufferAttribute(data.normals,3));
  else g.computeVertexNormals();
  if(data.uvs)g.setAttribute('uv',new THREE.Float32BufferAttribute(data.uvs,2));
  g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}

function bytes(hex:string,count:number){
  if(hex.length!==count*2)throw new Error('Packaged particle mesh length mismatch.');
  const out=new Uint8Array(count);
  for(let i=0;i<count;i++)out[i]=parseInt(hex.slice(i*2,i*2+2),16);
  return out;
}

/** Use Spark's default quad only when the particle prefab reference is empty. */
export function loadCompiledParticles(core:CompatibilityCore,project:Project):CompiledParticleAsset[]{
  const doc=project.preview.compiled_document;
  const graph=doc&&project.compiled_scenes?.[doc];
  if(!doc||!graph||!project.package)return [];
  const systems=graph.objects.filter(object=>object.model==='particleSystem');
  if(!systems.length)return [];
  const output:CompiledParticleAsset[]=[];
  try{
    for(const object of systems){
      const properties=JSON.parse(compiledNode(project,object.pointer).properties_json) as Record<string,unknown>;
      const config=properties.config;
      if(!config||typeof config!=='object'||Array.isArray(config))continue;
      const fields=defaultParticleConfig(config as Record<string,unknown>);
      if(!fields)continue;
      const prefabId=properties.particlePrefabIdentifier;
      const materialId=properties.materialIdentifier;
      if(typeof materialId!=='string'||!materialId)continue;
      if(!project.preview.materials[materialId])continue;
      if(properties.billboarding!==undefined&&typeof properties.billboarding!=='boolean')continue;
      const billboarding=properties.billboarding!==false;
      const parent=object.parent_identifier?graph.objects.find(item=>item.base.identifier===object.parent_identifier):undefined;
      if(object.parent_identifier&&!parent)throw new Error('Particle emitter parent is missing.');
      if(object.base.local_matrix.length!==16)throw new Error('Particle emitter transform is incomplete.');
      let mesh;
      if(prefabId===undefined||prefabId===''){
        if(properties.particlePrefabHash)continue;
        mesh=core.particleDefaultPrefab();
      }else{
        if(billboarding||typeof prefabId!=='string')continue;
        const prefabs=graph.prefabs.filter(item=>item.identifier===prefabId&&item.model==='gltf'&&item.file_name?.endsWith('.glb'));
        if(prefabs.length!==1||!prefabs[0].file_name)continue;
        const file=prefabs[0].file_name;
        const packed=core.packageAssets(project.package,[file])[file];
        if(!packed)throw new Error('Particle prefab is missing from the package.');
        mesh=core.mesh(bytes(packed.data_hex,packed.bytes));
        if(mesh.source_sha256!==packed.sha256)throw new Error('Particle prefab fingerprint mismatch.');
      }
      const layer=sceneLayer(project,doc,object.base.layer_identifier);
      const objectOrder=Number(object.base.rendering_order_decimal);
      output.push({
        definition:{id:object.base.identifier,name:object.base.name,source:fields,billboarding},
        geometry:geometry(mesh),
        materialId,
        triangles:mesh.indices.length/3,
        parentKey:parent?`${doc}#${parent.pointer}`:null,
        localMatrix:object.base.local_matrix,
        visible:!object.base.hidden&&!layer?.hidden,
        layerOrder:layer?.order??0,
        objectOrder:Number.isSafeInteger(objectOrder)?objectOrder:0,
      });
    }
    return output;
  }catch(error){for(const asset of output)asset.geometry.dispose();throw error;}
}

/** The legacy compiler serializes the default full-texture range explicitly.
 * The simulator already supplies the same weight and indices [0, UINT32_MAX]. */
function defaultParticleConfig(config:Record<string,unknown>):ParticleConfigFields|undefined{
  if(config.modelName!=='sceneParticleEmitterConfig')return;
  const types=config.particleTypeDescriptions;
  if(types===undefined)return config as ParticleConfigFields;
  if(!Array.isArray(types))return;
  if(!types.length)return config as ParticleConfigFields;
  const descriptor=types[0];
  if(types.length!==1||!descriptor||typeof descriptor!=='object'||
     Object.keys(descriptor).length!==2||descriptor.modelName!=='sceneParticleTypeDescription'||
     descriptor.frameEndForDiffuseTexture!==-1)return;
  return {...config,particleTypeDescriptions:[]} as ParticleConfigFields;
}
