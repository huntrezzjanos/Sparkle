import type {Object3D} from 'three';
import {Box3,Group,Matrix4,Mesh,Sphere,Vector3,type PerspectiveCamera} from 'three';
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
/** The automatic alpha sort flag in the source manifest is explicit.
 * For recorded world trackers, break ties within a layer and renderingOrder
 * by the original preview tree order. Keep explicit order and all depth flags. */
export function manualWorldOrder(project:Project){
  const result=new Map<string,number>();
  const scene=mainSourceScene(project);
  if(!scene?.manifest||![171,181].includes(scene.version)||project.preview.compiled_document||
    JSON.parse(scene.manifest.properties_json).effectUsesAutomaticAlphaSort!==false)return result;
  const roots=project.nodes.filter(n=>n.parent===scene.scene.id&&n.model==='plane_tracker_model');
  if(!roots.length)return result;
  const nodes=new Map(project.nodes.map(n=>[n.id,n]));
  const ordered=project.preview.nodes.filter(n=>{
    const source=nodes.get(n.id);
    return source&&roots.some(root=>root.document===source.document&&source.pointer.startsWith(root.pointer+'/children/'));
  });
  // Existing surface/depth pairs use quarter steps. Stay inside one such interval.
  for(const [index,n] of ordered.entries())result.set(n.id,(index+1)/((ordered.length+1)*4));
  return result;
}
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

/** A recording can stand in for either camera. Start on the rear side
 * only when every visual branch belongs to a single supported rear tracker.
 * Mixed scenes and projects with explicit camera control keep their defaults. */
export function initialRecordedSide(project:Project):CameraSide{
  const scene=mainSourceScene(project);
  if(!scene||![171,181].includes(scene.version))return 'front';
  if(scene.manifest&&JSON.parse(scene.manifest.properties_json).effectUsesCameraControl)return 'front';
  const gates=sourceCameraRestrictions(project);
  const trackers=project.nodes.filter(n=>
    (n.parent===scene.scene.id&&(n.model==='plane_tracker_model'||n.model==='moving_target_tracker_model'))||
    (n.parent===scene.focus.id&&n.model==='handtracker'));
  if(trackers.length!==1)return 'front';
  const tracker=trackers[0],gate=gates.get(tracker.id);
  if(!gate?.visibleInPreview||gate.mask!==1)return 'front';
  if(tracker.model==='plane_tracker_model'&&!recordedPlane(project))return 'front';
  if(tracker.model==='moving_target_tracker_model'&&JSON.parse(tracker.properties_json).isStaticTarget!==true)return 'front';
  const infrastructure=new Set(['device','camera','focalDistance','sceneObject','microphone_model',
    'ambient_light_source_model','directional_light_source_model','point_light_source_model','spot_light_source_model']);
  const preview=new Set(project.preview.nodes.map(n=>n.id));
  let hasContent=false;
  for(const n of project.nodes){
    if(n.document!==scene.scene.document||!preview.has(n.id)||n===tracker||
      !n.pointer.startsWith(scene.scene.pointer+'/children/')||infrastructure.has(n.model))continue;
    if(!n.pointer.startsWith(tracker.pointer+'/children/'))return 'front';
    hasContent=true;
  }
  return hasContent?'back':'front';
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

/** Simulate a more distant plane if the focus distance would crop the
 * artwork. Include all picker variants and ignore flat ground decals.
 * The sphere also allows a rotating model to turn about its center. */
export function fitRecordedDepth(camera:PerspectiveCamera,root:Object3D,focus:number,initial?:ReadonlyMap<Object3D,Matrix4>){
  root.updateWorldMatrix(true,true);
  const relative=new Map<Object3D,Matrix4>();
  const bounds=new Box3(),box=new Box3(),size=new Vector3();
  root.traverse(child=>{
    // Fit the starting pose even when the video decoder attaches in the
    // middle of an animation. The user's next tap reuses this distance.
    const local=(initial?.get(child)??child.matrix).clone();
    if(child!==root&&child.parent)local.premultiply(relative.get(child.parent)!);
    relative.set(child,local);
    if(!(child instanceof Mesh)||'isSkinnedMesh' in child)return;
    const geometry=child.geometry;
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    if(!geometry.boundingBox||geometry.boundingBox.isEmpty())return;
    box.copy(geometry.boundingBox).applyMatrix4(local);
    box.getSize(size);
    if(size.y<=Math.max(size.x,size.z)*1e-5)return;
    bounds.union(box);
  });
  if(bounds.isEmpty())return focus;
  const [sx,sy]=[camera.projectionMatrix.elements[0],camera.projectionMatrix.elements[5]].map(Math.abs);
  const minDepth=bounds.max.z+Math.max(sx*Math.max(-bounds.min.x,bounds.max.x),
    sy*bounds.max.y/1.5,-sy*bounds.min.y/.5);
  if(minDepth<=focus)return focus;
  const sphere=bounds.getBoundingSphere(new Sphere());
  const distance=Math.max(minDepth,sphere.center.z+Math.abs(sphere.center.x)*sx+Math.hypot(1,sx)*sphere.radius);
  return Number.isFinite(distance)&&distance-bounds.min.z<camera.far?distance:focus;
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
