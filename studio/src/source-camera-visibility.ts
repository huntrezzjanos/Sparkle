import type {Object3D} from 'three';
import {Group,Vector3,type PerspectiveCamera} from 'three';
import type {Project} from './core';
import {mainSourceScene} from './source-scene';

export type CameraSide='front'|'back';

function mask(value:unknown,names:readonly [string,string]):number|undefined{
  if(typeof value==='number'&&Number.isSafeInteger(value)&&value>=0)return value&3;
  if(typeof value!=='string')return;
  let bits=0;
  for(const token of value.split('|')){
    if(token===names[0])bits|=1;
    else if(token===names[1])bits|=2;
    else if(token!=='')return;
  }
  return bits;
}

export interface CameraRestriction {mask:number;visibleInPreview:boolean}
const cached=new WeakMap<Project,Map<string,CameraRestriction>>();

/** In native editable scenes, Render In and Enable For are independent.
 * The Studio fixtures include both ordinal masks and named flags. */
export function sourceCameraRestrictions(project:Project):Map<string,CameraRestriction>{
  const prior=cached.get(project);
  if(prior)return prior;
  const result=new Map<string,CameraRestriction>();
  cached.set(project,result);
  const scene=mainSourceScene(project);
  if(!scene||(scene.version!==181&&scene.version!==171))return result;
  const previewNodes=new Set(project.preview.nodes.map(node=>node.id));
  for(const node of project.nodes){
    if(!previewNodes.has(node.id)||node.document!==scene.scene.document||!node.pointer.startsWith(scene.scene.pointer+'/children/'))continue;
    const fields=JSON.parse(node.properties_json);
    const cameras=mask(fields.cameraVisibility,['back','front']);
    if(cameras===undefined||cameras===3)continue;
    const output=fields.outputVisibility===undefined?1:mask(fields.outputVisibility,['preview','capture']);
    if(output===undefined)continue;
    result.set(node.id,{mask:cameras,visibleInPreview:!fields.hidden&&(output&1)!==0});
  }
  return result;
}

/** A recorded video has no world tracking pose. Only simulate the simple
 * horizontal, rear-only tracker at scene root, never image targets or blocks. */
export function recordedPlane(project:Project){
  const scene=mainSourceScene(project);
  if(!scene||![171,181].includes(scene.version))return;
  const trackers=project.nodes.filter(n=>n.parent===scene.scene.id&&n.model==='plane_tracker_model');
  if(trackers.length!==1)return;
  const node=trackers[0],fields=JSON.parse(node.properties_json);
  const gate=sourceCameraRestrictions(project).get(node.id);
  if(!gate?.visibleInPreview||gate.mask!==1||fields.mode!==0||fields.isTrackingTarget!==false||
    typeof fields.automaticDropEnabled!=='boolean')return;
  const focus=project.preview.nodes.find(n=>n.id===scene.focus.id);
  if(!focus)return;
  const depth=-focus.transform.position[2];
  if(!Number.isFinite(depth)||depth<=0)return;
  return {id:node.id,depth,automatic:fields.automaticDropEnabled as boolean};
}

/** Intersect a recorded camera ray with the project's focal plane. The
 * simulator camera is at the origin, facing -Z. No writes to source TRS. */
export function pointAtDepth(camera:PerspectiveCamera,x:number,y:number,depth:number){
  if(![x,y,depth].every(Number.isFinite)||Math.abs(x)>1||Math.abs(y)>1||
    depth<=camera.near||depth>=camera.far)return;
  const ray=new Vector3(x,y,0).applyMatrix4(camera.projectionMatrixInverse);
  if(!ray.toArray().every(Number.isFinite)||ray.z>=0)return;
  return ray.multiplyScalar(-depth/ray.z);
}

/** Keep the camera mask independent of visibility written by face tracking,
 * scene patches and the sticker picker. All children inherit the same mask. */
export class SourceCameraVisibility{
  private side:CameraSide='front';
  private gates=new Map<Group,number>();
  private plane?:Group;

  setSide(side:CameraSide){
    if(side===this.side)return;
    this.place();
    this.side=side;
    for(const [gate,mask] of this.gates)gate.visible=this.allows(mask);
  }
  // The camera gate belongs to the preview, outside the authored node.
  // Waiting for a tap is different from disabling simulation entirely.
  place(object?:Object3D,position?:Vector3){
    if(this.plane){
      this.plane.position.set(0,0,0);
      this.plane.visible=this.allows(this.gates.get(this.plane)!);
      this.plane=undefined;
    }
    const gate=object?.parent;
    if(this.side!=='back'||!(gate instanceof Group)||this.gates.get(gate)!==1)return;
    this.plane=gate;
    gate.visible=!!position;
    if(position)gate.position.copy(position);
  }
  private allows(mask:number){return (mask&(this.side==='front'?2:1))!==0;}
  attach(parent:Object3D,object:Object3D,restriction?:CameraRestriction){
    if(!restriction){parent.add(object);return;}
    const gate=new Group();
    gate.visible=this.allows(restriction.mask);
    gate.add(object);parent.add(gate);
    this.gates.set(gate,restriction.mask);
  }
  clear(){this.place();this.gates.clear();}
  get direction(){return this.side;}
}
