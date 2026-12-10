import {publicAsset} from './public-asset';
import * as THREE from 'three';
import type {CompatibilityCore,Project} from './core';
import type {ParticleDefinition} from './particle-session';
import {particleDefinition,type ParticleBinding} from './particle-authoring';
import {supportsAuthoredTinsel} from './authored-face';
const catalogHash='1dffdd5541ca2f60722a0eeb58fbec4eb1fc294f0209121c6e6cc9fe8dcb4d90';
interface Asset {file:string;sha256:string;bytes:number;vertex_count:number;triangle_count:number}
interface Catalog {schema:string;source_main_sha256:string;assets:Record<string,Asset>;emitters:Record<string,ParticleBinding>}
export interface ParticleAsset {definition:ParticleDefinition;binding:ParticleBinding;geometry:THREE.BufferGeometry;materialId:string|null;triangles:number}
const hash=async(b:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('');
function geometry(data:{positions:number[];normals:number[]|null;uvs:number[]|null;indices:number[];tangents?:number[]|null;colors?:number[]|null}){
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(data.positions,3));g.setIndex(data.indices);
 if(data.normals)g.setAttribute('normal',new THREE.Float32BufferAttribute(data.normals,3));else g.computeVertexNormals();
 if(data.uvs)g.setAttribute('uv',new THREE.Float32BufferAttribute(data.uvs,2));
 if(data.tangents)g.setAttribute('tangent',new THREE.Float32BufferAttribute(data.tangents,4));
 if(data.colors)g.setAttribute('color',new THREE.Float32BufferAttribute(data.colors,4));
 g.computeBoundingBox();g.computeBoundingSphere();return g;
}

/** Recover original assets and adapt the explicitly supported saved controls. */
export async function loadTinselParticles(core:CompatibilityCore,project:Project):Promise<ParticleAsset[]>{
 if(!supportsAuthoredTinsel(project))throw new Error('No verified particle bundle for this project generation.');
 const response=await fetch(publicAsset('/assets/tinsel-particles/catalog.json'));if(!response.ok)throw new Error('Preserved particle catalog is unavailable.');
 const bytes=await response.arrayBuffer();if(await hash(bytes)!==catalogHash)throw new Error('Particle catalog fingerprint mismatch.');
 const catalog=JSON.parse(new TextDecoder().decode(bytes)) as Catalog;
 if(catalog.schema!=='spark-revival-particle-assets/0.1'||!Object.values(project.source_documents).some(d=>d.original_sha256===catalog.source_main_sha256))throw new Error('Particle source identity mismatch.');
 const output:ParticleAsset[]=[];
 try{
  for(const node of project.preview.nodes.filter(n=>n.model==='emitter')){
   const matches=project.nodes.filter(n=>n.id===node.id);if(matches.length!==1)throw new Error('Ambiguous emitter source.');
   const properties=JSON.parse(matches[0].properties_json) as Record<string,unknown>;
   const id=String(properties.identifier),entry=catalog.emitters[id];if(!entry)throw new Error('No preserved emitter configuration: '+node.name);
   const definition=particleDefinition(matches[0],entry);
   const prefab=properties.particlePrefabIdentifier;
   let g:THREE.BufferGeometry,triangles:number;
   if(!prefab){g=geometry(core.particleDefaultPrefab());triangles=2;}
   else{
    const a=catalog.assets[String(prefab)];if(!a||a.file!==a.sha256+'.glb'||!/^[a-f0-9]{64}\.glb$/.test(a.file))throw new Error('No verified particle prefab.');
    const response=await fetch(publicAsset('/assets/tinsel-particles/'+a.file));if(!response.ok)throw new Error('Particle prefab is unavailable.');
    const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.length!==a.bytes)throw new Error('Particle prefab size mismatch.');
    const mesh=core.mesh(bytes);
    if(mesh.source_sha256!==a.sha256||mesh.vertex_count!==a.vertex_count||mesh.triangle_count!==a.triangle_count)throw new Error('Particle prefab fingerprint mismatch.');
    g=geometry(mesh);triangles=mesh.triangle_count;
   }
   const materialId=properties.isMaterialIdentifierEnabled===false?null:typeof properties.materialIdentifier==='string'?properties.materialIdentifier:null;
   output.push({definition,binding:entry,geometry:g,materialId,triangles});
  }
  if(!output.length)throw new Error('No preserved emitters in this scene.');
  return output;
 }catch(error){for(const asset of output)asset.geometry.dispose();throw error;}
}
