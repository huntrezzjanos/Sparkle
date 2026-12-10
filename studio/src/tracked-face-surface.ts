import * as THREE from 'three';
type EyeTriple = [number, number, number];
export interface TrackedEyeCenters {
 schema:'spark-revival.tracked-eyes.v1';
 left:EyeTriple;
 right:EyeTriple;
 /** v181 IrisTracking.Eyeball.rotationValue; quaternion components are xyzw. */
 rotation?:{left:[number,number,number,number];right:[number,number,number,number]};
 /** Two image-space observations, each [pixel x, pixel y, radius in pixels]. */
 imageIris?:{available:boolean;eyes:[EyeTriple,EyeTriple]};
}
export interface TrackedFaceGeometry {positions:number[];matrix:number[];eyes?:TrackedEyeCenters}
export interface FaceSurface {mesh:THREE.Mesh;neutral:THREE.BufferGeometry;deform?:(positions:number[])=>number[]}
type DynamicFaceSurface=FaceSurface&{dynamicGeometry?:THREE.BufferGeometry;dynamicPosition?:THREE.BufferAttribute};
export function validateTrackedFace(frame:TrackedFaceGeometry){
 if(frame.positions.length!==1293*3||!frame.positions.every(Number.isFinite)||frame.matrix.length!==16||!frame.matrix.every(Number.isFinite))throw new Error('Invalid tracked face geometry');
 if(frame.eyes&&(frame.eyes.schema!=='spark-revival.tracked-eyes.v1'||[frame.eyes.left,frame.eyes.right].some(p=>!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))))throw new Error('Invalid tracked eye centers');
 const rotation=frame.eyes?.rotation;
 if(rotation!==undefined&&(!rotation||['left','right'].some(side=>{
  const q=rotation[side as 'left'|'right'];return !Array.isArray(q)||q.length!==4||!q.every(Number.isFinite)||Math.abs(Math.hypot(...q)-1)>1e-4;
 })))throw new Error('Invalid tracked eye rotation');
 const iris=frame.eyes?.imageIris;
 if(iris!==undefined&&(!iris||typeof iris.available!=='boolean'||!Array.isArray(iris.eyes)||
   iris.eyes.length!==2||iris.eyes.some(p=>!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)))){
  throw new Error('Invalid tracked iris observations');
 }
}
/** Shared deformation path for recorded and image-driven tracking. */
export function applyFaceSurfaces(items:FaceSurface[],frame:TrackedFaceGeometry){
 validateTrackedFace(frame);
 // Complete every deformation before publishing a frame, so an invalid target
 // cannot leave different surfaces showing different capture times.
 const outputs=items.map(item=>{
  const positions=item.deform?item.deform(frame.positions):frame.positions;
  if(positions.length!==1293*3||!positions.every(Number.isFinite))throw new Error('Invalid authored face deformation');
  return positions;
 });
 // Gaze's layered high face contains several surfaces with identical topology
 // and per-frame positions. Share only their dynamic position buffer; each
 // mesh keeps its own preserved geometry, indices, normals, UVs and material.
 const shared=new Map<string,{attribute:THREE.BufferAttribute;geometry:THREE.BufferGeometry}>();
 const updated=new Set<THREE.BufferGeometry>();
 for(let i=0;i<items.length;i++){
  const item=items[i],output=outputs[i];
  if(item.mesh.geometry===item.neutral){
   const normals=item.neutral.getAttribute('normal');
   if(!normals||normals.itemSize!==3||normals.count<1293)throw new Error('Preserved face normals missing');
   const key=item.deform?'deformed:'+i:'neutral:'+item.neutral.uuid;
   let slot=shared.get(key);
   if(!slot){
    const geometry=item.neutral.clone();geometry.userData={...item.neutral.userData,preservedAsset:false};
    const array=new Float32Array(output);
    const attribute=new THREE.BufferAttribute(array,3).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position',attribute);
    // v181146277af0 binds decoded template normals (geometry+0x38) to0xb.
    // Frame updater146278fa0 replaces position attributes0/0x14 only.
    geometry.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(Array.from(normals.array).slice(0,frame.positions.length)),3));
    geometry.computeBoundingBox();geometry.computeBoundingSphere();
    slot={attribute,geometry};shared.set(key,slot);
   }
   item.mesh.geometry=slot.geometry;
   const dynamic=item as DynamicFaceSurface;dynamic.dynamicGeometry=slot.geometry;dynamic.dynamicPosition=slot.attribute;
  }
  const dynamic=item as DynamicFaceSurface;
  if(dynamic.dynamicGeometry&&updated.has(dynamic.dynamicGeometry))continue;
  const positions=dynamic.dynamicPosition??item.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
  positions.array.set(output);
  const paintBase=item.mesh.geometry.getAttribute('paintBasePosition');
  if(paintBase){paintBase.array.set(frame.positions);paintBase.needsUpdate=true;}
  if(dynamic.dynamicPosition){dynamic.dynamicPosition.needsUpdate=true;dynamic.dynamicGeometry!.computeBoundingBox();dynamic.dynamicGeometry!.computeBoundingSphere();updated.add(dynamic.dynamicGeometry!);}
  else positions.needsUpdate=true;
 }
}

