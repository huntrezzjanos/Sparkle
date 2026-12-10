import type {Object3D} from 'three';

/** Use the core's native-order matrix without quaternion recomposition. */
export function applySourceLocalTransform(object:Object3D,matrix:number[]){
  // The shortest JSON decimal for f32 is not always that exact f64 value.
  object.matrix.fromArray(matrix.map(Math.fround));
  object.matrixAutoUpdate=false;
  object.matrixWorldNeedsUpdate=true;
}
