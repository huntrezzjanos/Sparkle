import * as THREE from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {glbPrimitiveMaterialInfo,splitGlbSurfaces} from './glb-surfaces.mjs';
import type {CompatibilityCore} from './core';

export type StaticSurfaceMaterial=THREE.MeshStandardMaterial|THREE.MeshLambertMaterial|THREE.MeshPhongMaterial|THREE.MeshBasicMaterial;
export interface StaticMesh {name:string; geometry:Uint8Array; materials:StaticSurfaceMaterial[]; triangles:number}
const maxSource=64*1024*1024;
const formatError=()=>Error('Choose a self-contained static DAE, FBX, glTF, GLB or OBJ model with supported untextured materials.');

function glbDocument(data:Uint8Array){
  if(data.length<28)throw formatError();
  const header=new DataView(data.buffer,data.byteOffset,data.byteLength),n=header.getUint32(12,true);
  if(header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2||header.getUint32(8,true)!==data.length||header.getUint32(16,true)!==0x4e4f534a||n>data.length-28)throw formatError();
  return {doc:JSON.parse(new TextDecoder().decode(data.subarray(20,20+n))),bin:data.subarray(20+n)};
}
function sparkGeometry(raw:ArrayBuffer){
  const {doc,bin}=glbDocument(new Uint8Array(raw));
  if(doc.meshes?.length!==1||!doc.meshes[0].primitives?.length)throw Error('The model did not yield triangle geometry.');
  // Studio stores each mesh as one identity node. Surface materials are saved
  // in the project, independent of the generated binary geometry.
  doc.nodes=[{mesh:0}];doc.scenes=[{nodes:[0]}];doc.scene=0;
  delete doc.materials;delete doc.extensionsUsed;delete doc.extensionsRequired;
  for(const primitive of doc.meshes[0].primitives)delete primitive.material;
  const json=new TextEncoder().encode(JSON.stringify(doc)),length=(json.length+3)&~3;
  const bytes=new Uint8Array(20+length+bin.length),out=new DataView(bytes.buffer);
  out.setUint32(0,0x46546c67,true);out.setUint32(4,2,true);out.setUint32(8,bytes.length,true);
  out.setUint32(12,length,true);out.setUint32(16,0x4e4f534a,true);bytes.fill(32,20,20+length);bytes.set(json,20);bytes.set(bin,20+length);return bytes;
}
function validateGltf(doc:Record<string,any>){
  if(doc.asset?.version!=='2.0'||doc.animations?.length||doc.skins?.length||doc.images?.length||doc.extensionsRequired?.length)throw formatError();
  if(doc.buffers?.some((buffer:{uri?:string})=>buffer.uri&&!/^data:application\/(octet-stream|gltf-buffer);base64,/i.test(buffer.uri)))throw Error('This glTF needs companion files. Choose a self-contained GLB or glTF.');
  if(doc.meshes?.some((mesh:{primitives?:{mode?:number;targets?:unknown[]}[]})=>mesh.primitives?.some(p=>(p.mode??4)!==4||p.targets?.length)))throw formatError();
}
function checkedMaterial(value:THREE.Material):StaticSurfaceMaterial{
  if(!(value instanceof THREE.MeshStandardMaterial||value instanceof THREE.MeshBasicMaterial||value instanceof THREE.MeshLambertMaterial||value instanceof THREE.MeshPhongMaterial))throw formatError();
  if(value instanceof THREE.MeshPhysicalMaterial||Object.values(value).some(v=>v?.isTexture))throw formatError();
  return value;
}
export async function readStaticMeshes(core:CompatibilityCore,file:File,bytes:Uint8Array){
  if(!bytes.length||bytes.byteLength>maxSource)throw Error('Choose a nonempty model up to 64 MiB.');
  if(/\.glb$/i.test(file.name)){
    const doc=glbDocument(bytes).doc;
    if(doc.nodes?.length===1&&JSON.stringify(doc.nodes[0])==='{"mesh":0}'&&doc.meshes?.length===1){
      const parts=splitGlbSurfaces(bytes),info=glbPrimitiveMaterialInfo(bytes);
      const materials=info.map(source=>{
        const material=new THREE.MeshStandardMaterial();
        if(source){material.name=source.name;material.color.fromArray(source.baseColorFactor);material.opacity=source.baseColorFactor[3];material.metalness=source.metallicFactor;material.roughness=source.roughnessFactor;material.emissive.fromArray(source.emissiveFactor);material.transparent=source.alphaMode==='BLEND';material.alphaTest=source.alphaMode==='MASK'?source.alphaCutoff:0;material.side=source.doubleSided?THREE.DoubleSide:THREE.FrontSide;}
        return material;
      });
      return [{name:doc.meshes[0].name||file.name.replace(/\.[^.]+$/,''),geometry:bytes,materials,triangles:parts.reduce((n,part)=>n+core.mesh(part).triangle_count,0)}];
    }
  }
  const manager=new THREE.LoadingManager();manager.setURLModifier(url=>{
    if(/^data:/i.test(url))return url;
    throw Error('This model refers to a separate file: '+url.split(/[\\/]/).pop());
  });
  let root:THREE.Object3D;
  const buffer=bytes.slice().buffer;
  const fbx=/\.fbx$/i.test(file.name),dae=/\.dae$/i.test(file.name),obj=/\.obj$/i.test(file.name);
  if(fbx){
    const {FBXLoader}=await import('three/addons/loaders/FBXLoader.js');
    root=new FBXLoader(manager).parse(buffer,'');
    // FBX declares centimeters per scene unit. Three preserves source units;
    // Spark's GLB cache stores meters. The shipped Visor converts by 0.01.
    const centimeters=Number(root.userData.unitScaleFactor??1);
    if(!Number.isFinite(centimeters)||centimeters<=0)throw Error('The FBX has an invalid scene unit scale.');
    root.scale.multiplyScalar(centimeters/100);
  }else if(dae){
    const {ColladaLoader}=await import('three/addons/loaders/ColladaLoader.js');
    const collada=new ColladaLoader(manager).parse(new TextDecoder().decode(bytes),'');
    if(!collada)throw formatError();
    if((collada.scene as unknown as {animations?:THREE.AnimationClip[]}).animations?.length)throw formatError();
    root=collada.scene;
  }else if(obj){
    const {OBJLoader}=await import('three/addons/loaders/OBJLoader.js');
    root=new OBJLoader(manager).parse(new TextDecoder().decode(bytes));
  }else{
    const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
    validateGltf(/\.glb$/i.test(file.name)?glbDocument(bytes).doc:JSON.parse(new TextDecoder().decode(bytes)));
    root=(await new GLTFLoader(manager).parseAsync(buffer,'')).scene;
  }
  const resources=new Set<THREE.Material>(),geometries=new Set<THREE.BufferGeometry>(),meshes:THREE.Mesh[]=[];
  root.traverse(obj=>{if(obj instanceof THREE.Mesh){geometries.add(obj.geometry);for(const m of ([] as THREE.Material[]).concat(obj.material))resources.add(m);meshes.push(obj);}});
  try{
    if(!meshes.length||root.animations?.length||meshes.some(m=>m instanceof THREE.SkinnedMesh||Object.keys(m.geometry.morphAttributes).length))throw formatError();
    root.updateMatrixWorld(true);
    const exporter=new GLTFExporter(),items:StaticMesh[]=[];
    for(const mesh of meshes){
      const source=mesh.geometry,materials=([] as THREE.Material[]).concat(mesh.material).map(checkedMaterial);
      if(!source.getAttribute('position')||source.getAttribute('position').count>1000000)throw Error('The mesh exceeds the supported vertex count.');
      if(source.attributes.uv1||source.attributes.uv2||source.attributes.skinIndex||source.attributes.skinWeight)throw formatError();
      const useGroups=Array.isArray(mesh.material);
      const assigned=useGroups?source.groups.map(g=>materials[g.materialIndex??0]):[materials[0]];
      if(!assigned.length||assigned.some(m=>!m))throw Error('A mesh surface has no assigned material.');
      const model=source.clone().applyMatrix4(mesh.matrixWorld);
      // Spark's FBX cache uses the opposite vertical texture coordinate from
      // the source FBX. glTF already uses the cache's orientation.
      const uv=model.getAttribute('uv');
      if(fbx&&uv)for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i));
      const indices=Array.from({length:model.index?.count??model.getAttribute('position').count},(_,i)=>model.index?.getX(i)??i);
      if(mesh.matrixWorld.determinant()<0)for(let i=0;i<indices.length;i+=3)[indices[i],indices[i+2]]=[indices[i+2],indices[i]];
      model.setIndex(indices);
      const blank=materials.map(()=>new THREE.MeshStandardMaterial());
      try{
        const raw=await exporter.parseAsync(new THREE.Mesh(model,useGroups?blank:blank[0]),{binary:true,onlyVisible:false});
        if(!(raw instanceof ArrayBuffer))throw Error('The mesh could not be encoded.');
        const geometry=sparkGeometry(raw),parts=splitGlbSurfaces(geometry);
        if(parts.length!==assigned.length)throw Error('The mesh surface order could not be preserved.');
        const triangles=parts.reduce((n,part)=>n+core.mesh(part).triangle_count,0);
        items.push({name:mesh.name||file.name.replace(/\.[^.]+$/,''),geometry,materials:assigned,triangles});
      }finally{model.dispose();for(const m of blank)m.dispose();}
    }
    return items;
  }finally{for(const g of geometries)g.dispose();for(const m of resources)m.dispose();}
}
