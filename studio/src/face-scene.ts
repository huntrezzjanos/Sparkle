import type {Matrix4,Object3D} from 'three';

/** Spark's face tracker writes a global transform (component 006d6cbb8e31893d).
 * Retain the saved hierarchy and local matrix; skip inherited parent motion
 * while tracking, and let children inherit this verified world pose normally.
 */
export function applyTrackedWorldTransform(rig:Object3D,world:Matrix4){
  rig.matrixWorldAutoUpdate=false;
  rig.matrixWorld.copy(world);
  rig.matrixWorldNeedsUpdate=true;
}
export function releaseTrackedWorldTransform(rig:Object3D){
  rig.matrixWorldAutoUpdate=true;
  rig.matrixWorldNeedsUpdate=true;
}
