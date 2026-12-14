import * as THREE from 'three';
import type {CompatibilityCore,Project,SceneNode} from './core';
import type {ParticleDefinition} from './particle-session';
import {particleControlValue,particleDefinition,particleNumberControls,type ParticleBinding} from './particle-authoring';
import type {ParticleConfigFields} from './particle-types';
import stockObjects from './captured-insert-defaults.json';
import {mainSourceScene} from './source-scene';
import {particle133} from './legacy-v133-particle';

/** Spark's compiled export of Chromaviruz emitter0. Color and gravity are the
 * empty vectors the compiler wrote, so playback keeps the constructor defaults.
 * This is not an RGB-to-HSVA conversion. */
const chromaviruzEmitter='emitter:64206-88977285-9ec0-4f13-8327-497e04df1875';
const chromaviruzPrefab='torus_shape_model:64314-88977285-9ec0-4f13-8327-497e04df1875';
const chromaviruzTorus='35b64e0ecc706504d2ae85dc07ccf9ac894dcb5b32fd5d1ec11b2022223f2cbf';
const chromaviruzConfig:ParticleConfigFields={
  modelName:'sceneParticleEmitterConfig',
  birthratePerSec:600,
  birthratePerSecDelta:0.30000001192092896,
  lifetimeInSeconds:1,
  lifetimeInSecondsPercentageDelta:0.5,
  scale:0.004000000189989805,
  initialVelocityMagnitude:0.20000000298023224,
  initialVelocityMagnitudePercentageDelta:0.4000000059604645,
  initialVelocityAngle:{modelName:'Vector3',x:-1.5707963705062866},
  initialVelocityAngleDelta:{modelName:'Vector3',x:0.3490658402442932,y:0.3490658402442932,z:0.5061454772949219},
  initialRotation:{modelName:'Vector3',x:1.5707963705062866,y:1.5707963705062866,z:1.5707963705062866},
  initialRotationDelta:{modelName:'Vector3',x:1.5707963705062866,y:1.5707963705062866,z:1.5707963705062866},
  rotationalVelocity:{modelName:'Vector3'},
  rotationalVelocityDelta:{modelName:'Vector3',x:0.3490658402442932,y:0.5235987901687622,z:0.5235987901687622},
  position:{modelName:'Vector3'},
  positionDelta:{modelName:'Vector3',x:0.02500000037252903,z:0.02500000037252903},
  colorModulationHSVA:{modelName:'Vector4'},
  colorModulationHSVADelta:{modelName:'Vector4'},
  gravity:{modelName:'Vector3'},
  particleTypeDescriptions:[],
};

export interface SourceParticleAsset {definition:ParticleDefinition;binding:ParticleBinding;geometry:THREE.BufferGeometry;materialId:string|null;triangles:number}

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

/** Point emitters with the original Plane prefab use the recovered native
 * constructor defaults. The source Inspector stores world/local as 0/1.
 * Numeric edits are mapped to the same runtime fields as packaged emitters. */
function stockPointBinding(properties:Record<string,unknown>,name:string):ParticleBinding|undefined{
  if(properties.particlePrefabIdentifier||properties.particlePrefabHash||
     properties['emitter.emissionType']!==0||typeof properties['emitter.billboarding']!=='boolean')return;
  const space=properties['emitter.spaceType'];
  if(space!==0&&space!==1)return;
  const source={...stockObjects['Particle System'],'emitter.spaceType':space,'emitter.billboarding':properties['emitter.billboarding']};
  return {name,source,compiled:{billboarding:properties['emitter.billboarding'],config:{modelName:'sceneParticleEmitterConfig',worldSpace:space===0}}};
}

/** Old point emitters use the same inspector units, but turn off components
 * through separate switches. Reference exports show inactive force, drag
 * and warmup fields serialize the constructor's disabled settings. */
export function legacyPointBinding(properties:Record<string,unknown>,name:string):ParticleBinding|undefined{
  const point=stockPointBinding(properties,name);
  if(!point||properties['emitter.spaceType']!==0||
     properties.isForceActive!==false||properties.isDragActive!==false||properties.isWarmupActive!==false||
     properties['emitter.opticalFlowSensitivity']!==0)return;
  for(const [axis,value] of Object.entries({X:1,Y:0,Z:1,W:1})){
    if(properties['emitter.minColor'+axis]!==value||properties['emitter.maxColor'+axis]!==value)return;
  }
  for(const axis of ['X','Y','Z']){
    if(properties['emitter.minPosition'+axis]!==0||properties['emitter.maxPosition'+axis]!==0)return;
  }
  const config:Record<string,unknown>={...point.compiled.config};
  for(const control of particleNumberControls){
    const value=particleControlValue(control,properties[control.source]);
    if(control.axis){
      config[control.runtime]={modelName:'Vector3',...(config[control.runtime] as Record<string,unknown>|undefined),[control.axis]:value};
    }else config[control.runtime]=value;
  }
  return {name,source:properties,compiled:{...point.compiled,config:config as ParticleConfigFields}};
}

/** The same saved emitter schema must back the Inspector and live simulation. */
export function sourcePointParticleBinding(project:Project,node:SceneNode,properties:Record<string,unknown>):ParticleBinding|undefined{
  if(node.model!=='emitter'||project.preview.compiled_document)return;
  const scene=mainSourceScene(project);
  if((scene?.version===171||scene?.version===181)&&node.document===scene.scene.document){
    return stockPointBinding(properties,node.name);
  }
  if(project.versions.length===1&&project.versions[0]>=66&&project.versions[0]<=73&&
     project.preview.nodes.some(row=>row.id===node.id)){
    try{return legacyPointBinding(properties,node.name);}catch{/* Another legacy emitter layout. */}
  }
  if(project.versions.length===1&&project.versions[0]===133&&project.preview.nodes.some(row=>row.id===node.id)){
    try{
      const {config,billboarding}=particle133(properties);
      return {source:properties,name:node.name,compiled:{config,billboarding}};
    }catch{/* Unsupported v133 emitter settings. */}
  }
}

/** Like device playback, resolve the prefab by its identifier. The source's
 * particlePrefabHash can still name the first mesh from a duplicate, and
 * can remain on an emitter after its prefab has been cleared. */
function sourceParticleMesh133(core:CompatibilityCore,project:Project,node:SceneNode,prefab:unknown){
  if(!prefab)return core.particleDefaultPrefab();
  if(!project.package||typeof prefab!=='string')return;
  const matches=project.nodes.filter(n=>n.document===node.document&&n.identifier===prefab);
  if(matches.length!==1||!['gltf','torus_shape_model','sphere_shape_model','tetrahedron_shape_model'].includes(matches[0].model))return;
  const locator=JSON.parse(matches[0].properties_json).assetLocator;
  if(typeof locator!=='string'||!/^[\w-]+\.glb$/i.test(locator))return;
  const packed=core.packageAssets(project.package,[locator])[locator];
  if(!packed||packed.data_hex.length!==packed.bytes*2)return;
  const bytes=new Uint8Array(packed.bytes);
  for(let i=0;i<bytes.length;i++)bytes[i]=parseInt(packed.data_hex.slice(i*2,i*2+2),16);
  const mesh=core.mesh(bytes);
  if(mesh.source_sha256!==packed.sha256)throw Error('Particle mesh fingerprint mismatch.');
  return mesh;
}

export function loadSourceParticles(core:CompatibilityCore,project:Project):SourceParticleAsset[]{
  const emitters=project.preview.nodes.filter(node=>node.model==='emitter');
  if(!emitters.length)return [];
  const output:SourceParticleAsset[]=[];
  try{
    for(const node of emitters){
      const matches=project.nodes.filter(item=>item.id===node.id);
      if(matches.length!==1)throw new Error('Ambiguous emitter source.');
      const properties=JSON.parse(matches[0].properties_json) as Record<string,unknown>;
      const materialId=properties.isMaterialIdentifierEnabled===false?null:typeof properties.materialIdentifier==='string'?properties.materialIdentifier:null;
      const point=sourcePointParticleBinding(project,matches[0],properties);
      if(point){
        let definition:ParticleDefinition;
        try{definition=particleDefinition(matches[0],point);}catch{continue;}
        const v133=project.versions.length===1&&project.versions[0]===133;
        if(v133&&(!materialId||!project.preview.materials[materialId]||properties.particlePrefabIdentifier&&definition.billboarding))continue;
        const mesh=v133?sourceParticleMesh133(core,project,matches[0],properties.particlePrefabIdentifier):core.particleDefaultPrefab();
        if(!mesh)continue;
        output.push({definition,binding:point,geometry:geometry(mesh),materialId,triangles:mesh.indices.length/3});
        continue;
      }
      if(!project.package||properties.identifier!==chromaviruzEmitter||properties.particlePrefabIdentifier!==chromaviruzPrefab||properties['emitter.billboarding']!==false)continue;
      const prefab=project.nodes.filter(item=>item.identifier===chromaviruzPrefab);
      if(prefab.length!==1)throw new Error('Chromaviruz particle torus is missing.');
      const locator=JSON.parse(prefab[0].properties_json).assetLocator;
      if(locator!=='64313-88977285-9ec0-4f13-8327-497e04df1875.glb')throw new Error('Chromaviruz particle torus locator changed.');
      const packed=core.packageAssets(project.package,[locator])[locator];
      if(!packed||packed.sha256!==chromaviruzTorus||packed.data_hex.length!==packed.bytes*2)throw new Error('Chromaviruz particle torus fingerprint mismatch.');
      const bytes=new Uint8Array(packed.bytes);
      for(let i=0;i<bytes.length;i++)bytes[i]=parseInt(packed.data_hex.slice(i*2,i*2+2),16);
      const mesh=core.mesh(bytes);
      if(mesh.source_sha256!==chromaviruzTorus)throw new Error('Chromaviruz particle torus fingerprint mismatch.');
      const binding:ParticleBinding={
        name:node.name,
        source:structuredClone(properties),
        compiled:{config:structuredClone(chromaviruzConfig),billboarding:false},
      };
      output.push({definition:particleDefinition(matches[0],binding),binding,geometry:geometry(mesh),materialId,triangles:mesh.triangle_count});
    }
    return output;
  }catch(error){for(const asset of output)asset.geometry.dispose();throw error;}
}
