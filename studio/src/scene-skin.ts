import * as THREE from 'three';
import type {Project} from './core';

export function sceneSkin(project:Project,id:string,groups:Map<string,THREE.Object3D>,geometry:THREE.BufferGeometry,material:THREE.Material){
  const record=project.nodes.find(node=>node.id===id);
  if(!record)throw Error('Missing skinned mesh record.');
  const identifiers=new Map(project.nodes.filter(node=>node.document===record.document&&groups.has(node.id)).map(node=>[node.identifier,node]));
  const rig=identifiers.get(JSON.parse(record.properties_json).skeletonIdentifier);
  if(!rig||rig.model!=='skeleton')throw Error('Missing scene skeleton.');
  const {jointIdentifiers,inverseBindMatrices:saved}=JSON.parse(rig.properties_json);
  if(!Array.isArray(jointIdentifiers)||!jointIdentifiers.length||!saved||typeof saved!=='object'||
    Object.keys(saved).length!==jointIdentifiers.length)throw Error('Invalid scene joint palette.');
  // Older .arblock documents save the palette as an object keyed by joint
  // index. Resolve in skin palette order for either serialization.
  const inverseBindMatrices=jointIdentifiers.map((_,index)=>{
    if(!Object.hasOwn(saved,index))throw Error('Missing inverse bind matrix for joint '+index);
    return saved[index];
  });
  const bones=jointIdentifiers.map(identifier=>{
    const joint=identifiers.get(identifier);
    const bone=joint&&groups.get(joint.id);
    if(!(bone instanceof THREE.Bone))throw Error('Missing joint in scene skeleton.');
    return bone;
  });
  const inverses=inverseBindMatrices.map(matrix=>{
    const values=Array.from({length:16},(_,i)=>matrix?.['m'+(1+Math.floor(i/4))+(1+i%4)]);
    if(!values.every(Number.isFinite))throw Error('Invalid inverse bind matrix.');
    return new THREE.Matrix4().fromArray(values);
  });
  const indices=geometry.getAttribute('skinIndex'),weights=geometry.getAttribute('skinWeight');
  for(let i=0;i<indices.count;i++){
    let total=0;
    for(let j=0;j<4;j++){
      if(indices.getComponent(i,j)>=bones.length)throw Error('Vertex references an unknown joint.');
      const weight=weights.getComponent(i,j);
      if(weight<0||weight>1)throw Error('Invalid vertex skin weight.');
      total+=weight;
    }
    if(Math.abs(total-1)>0.02)throw Error('Invalid total joint influence.');
  }
  const parent=groups.get(id)!,root=groups.get(rig.id)!;
  parent.updateWorldMatrix(true,false);
  root.updateWorldMatrix(true,true);
  const relative=new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(parent.matrixWorld);
  const mesh=new THREE.SkinnedMesh(geometry,material);
  mesh.bind(new THREE.Skeleton(bones,inverses),relative);
  mesh.frustumCulled=false;
  return mesh;
}
