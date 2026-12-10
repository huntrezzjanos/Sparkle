import {publicAsset} from './public-asset';
import * as THREE from 'three';
import type {CompatibilityCore,FaceTopologyOptions,NativeFaceTemplate} from './core';
import type {Geometry} from './assets';
import {compiledFaceTopology} from './compiled-face';
import nativeEyeRest from './native-eye-rest.json';

const fingerprint='f14fa13a969c4e1c6cb342b83a1f8a52f9a3f3436d178c88cef91d555c242e7f';
/** A neutral preservation reference, not a person-specific tracked face.
 * The native decoder reproduces v181 f32 expansion and the exact 1/960 scale.
 * Positions are already scaled. The native index selector applies source eye,
 * mouth and halo options. Dynamic tracking remains separate from this reference.
 */
export class FaceLibrary {
  private pending=new Map<string,Promise<Geometry>>();
  private template?:Promise<{bytes:Uint8Array;native:NativeFaceTemplate}>;
  constructor(private core:CompatibilityCore){}
  /** Generate neutral geometry directly from a compiled face snapshot. */
  neutralCompiled(snapshot:unknown):Promise<Geometry>{
    return this.neutral(compiledFaceTopology(this.core,snapshot));
  }
  neutral(options:FaceTopologyOptions):Promise<Geometry>{
    const key=JSON.stringify([options.mouth_mode,options.draw_halo,options.eyes_mode]);
    let result=this.pending.get(key);
    if(!result){result=this.read(options).catch(error=>{this.pending.delete(key);throw error;});this.pending.set(key,result);}
    return result;
  }
  private async loadTemplate():Promise<{bytes:Uint8Array;native:NativeFaceTemplate}>{
    const response=await fetch(publicAsset('/assets/face/'+fingerprint+'.bin'));
    if(!response.ok)throw new Error('Preserved face template is missing; rebuild the editor.');
    const bytes=new Uint8Array(await response.arrayBuffer());
    if(bytes.length!==77932)throw new Error('Face template byte count differs from the preservation record.');
    const native=this.core.nativeFace(bytes);
    const face=native.geometry;
    if(face.source_sha256!==fingerprint||face.vertex_count!==1351||face.indices.length!==7554)throw new Error('Face template fingerprint or geometry counts differ from the preservation record.');
    if(Math.fround(native.position_scale)!==Math.fround(1/960))throw new Error('Native face scale differs from the preserved runtime.');
    return {bytes,native};
  }
  /** Original v181 neutral center fallback, in meters. Baked by the Rust core
   * and compared bit for bit with the original action. Live tracking is separate. */
  async eyeCenters():Promise<{left:THREE.Vector3;right:THREE.Vector3}>{
    if(!this.template)this.template=this.loadTemplate().catch(error=>{this.template=undefined;throw error;});
    const {native}=await this.template;
    if(nativeEyeRest.template_sha256!==fingerprint||nativeEyeRest.unit!=='m')throw new Error('Native eye fallback template or units differ.');
    for(const side of ['left','right'] as const){
      for(const [slot,index]of nativeEyeRest.indices[side].entries()){
        for(let axis=0;axis<3;axis++)if(Math.fround(native.geometry.positions[index*3+axis])!==Math.fround(nativeEyeRest.points[side][slot][axis]))throw new Error('Native eye fallback vertices differ from the template.');
      }
    }
    return {left:new THREE.Vector3().fromArray(nativeEyeRest.centers.left),right:new THREE.Vector3().fromArray(nativeEyeRest.centers.right)};
  }
  private async read(options:FaceTopologyOptions):Promise<Geometry>{
    if(!this.template)this.template=this.loadTemplate().catch(error=>{this.template=undefined;throw error;});
    const {bytes,native}=await this.template;
    const face=native.geometry,topology=this.core.faceTopology(bytes,options);
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(face.positions,3));
    geometry.setAttribute('normal',new THREE.Float32BufferAttribute(face.normals,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(face.uvs,2));
    geometry.setIndex(topology.indices);geometry.computeBoundingBox();geometry.computeBoundingSphere();
    geometry.userData.preservedAsset=true;geometry.userData.neutralFace=true;
    geometry.userData.faceTopology={...options,settings:topology.settings,selectedFields:topology.selected_fields};
    return {geometry,vertices:face.vertex_count,triangles:topology.indices.length/3};
  }
}
