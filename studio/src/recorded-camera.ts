import * as THREE from 'three';
import type {CameraRequest,Project} from './core';
import type {FaceMotion,FaceMotionFrame} from './face-motion';

export type CameraClipping=Pick<CameraRequest,'near'|'far'>;
export function validateCameraClipping(clipping:CameraClipping):CameraClipping{
  const {near,far}=clipping;
  if(typeof near!=='number'||typeof far!=='number'||!Number.isFinite(near)||!Number.isFinite(far)||
    Math.fround(near)<Math.fround(1e-6)||Math.fround(far)<=Math.fround(near)||Math.fround(far)>1e6)
    throw new Error('Camera clipping requires finite distances with 0.000001 <= near < far <= 1000000 (at float32 precision).');
  return {near,far};
}
/** Read the current editable document, never the preserved pre-edit JSON.
 * Gaze's original178 compiled main.json confirms these authoring fields in metres.
 * Missing Spark fields are not evidence of native defaults. */
export function projectCameraClipping(project:Pick<Project,'nodes'>&Partial<Pick<Project,'preview'|'compiled_scenes'>>):CameraClipping{
  const compiled=project.preview?.compiled_document;
  if(compiled){
    const graph=project.compiled_scenes?.[compiled];
    if(!graph||graph.format_version!==30||graph.scripting_world_unit!=='m')throw new Error('Compiled tracked camera requires an inspected fbfx30 scene measured in metres.');
    return validateCameraClipping({near:graph.camera_near,far:graph.camera_far});
  }
  const documents=project.nodes.filter(node=>node.model==='document'&&node.pointer==='');
  if(documents.length===0)return {near:.1,far:1000}; // New revival scenes only; no Spark default claim.
  if(documents.length!==1)throw new Error('Tracked camera requires one unambiguous source document.');
  const p=JSON.parse(documents[0].properties_json) as Record<string,unknown>;
  const legacyMeter=p.measurementUnit===0;
  // Original v181 serializer maps source0 to meter; original Tinsel v150 export
  // independently confirms scriptingWorldUnit=m. Other units need conversion.
  if(p.measurementUnit!=='meter'&&!legacyMeter)throw new Error('Tracked camera currently requires a source document measured in metres.');
  return validateCameraClipping({near:p.cameraNear as number,far:p.cameraFar as number});
}
export function recordedCameraRequest(clip:FaceMotion,frame:FaceMotionFrame,width:number,height:number,clipping:CameraClipping):CameraRequest{
  return trackedCameraRequest(clip.capture,frame.camera,width,height,clipping);
}
export function trackedCameraRequest(capture:{width:number;height:number;orientation:number},c:{fx:number;fy:number;cx:number;cy:number},width:number,height:number,clipping:CameraClipping):CameraRequest{
  if([capture.width,capture.height,width,height,c.fx,c.fy,c.cx,c.cy].some(v=>!Number.isFinite(v))||capture.width<=0||capture.height<=0||width<=0||height<=0||c.fx<=0)throw new Error('Invalid camera dimensions or calibration.');
  if(capture.orientation!==0||c.fx!==c.fy||c.cx!==capture.width/2||c.cy!==capture.height/2)throw new Error('Recorded view requires the centered calibration used to fit this clip.');
  return {frame:[capture.width,capture.height],orientation:0,viewport:[width,height],span:.5,
    focal:Math.fround(Math.fround(.5*c.fy)/capture.height),offset:[0,0],...validateCameraClipping(clipping),orthographic_scale:1};
}

export function applyRecordedCamera(camera:THREE.PerspectiveCamera,matrix:number[],clipping:CameraClipping){
  const {near,far}=validateCameraClipping(clipping);
  camera.position.set(0,0,0);camera.quaternion.identity();camera.scale.set(1,1,1);
  camera.near=Math.fround(near);camera.far=Math.fround(far);
  camera.projectionMatrix.fromArray(matrix.map(Math.fround));
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.updateMatrixWorld(true);
}
