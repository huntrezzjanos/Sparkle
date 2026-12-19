// The standalone Player imports this module only for device scenes with a
// rig or a connected face transform. It never needs the editable package.
import {Bone,Matrix4,type Object3D} from 'three';
import {applyScriptVectors,scriptVectorPatches} from './script-vector-patches';
import {compiledLandmarks} from './compiled-landmarks';
import type {CompatibilityCore,Project} from './core';
export {resolveCompiledSkins} from './skin-palette';
export {sceneSkin} from './scene-skin';
export {compiledLandmarks};

export function joint(){return new Bone();}
export function positionSignals(project:Project,core:CompatibilityCore,groups:Map<string,Object3D>,issues:string[]){
  const bindings=scriptVectorPatches(project,core,groups,issues);
  if(!bindings.length)return;
  const identity=new Matrix4().elements,face=new Matrix4();
  return {bindings,update(matrix:ArrayLike<number>|undefined,time:number){
    applyScriptVectors(bindings,matrix?face.fromArray(core.faceScene(Array.from(matrix),identity)):undefined,time);
  }};
}
