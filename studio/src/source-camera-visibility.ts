import type {Object3D} from 'three';
import {Group} from 'three';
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

/** Keep the camera mask independent of visibility written by face tracking,
 * scene patches and the sticker picker. All children inherit the same mask. */
export class SourceCameraVisibility{
  private side:CameraSide='front';
  private gates=new Map<Group,number>();

  setSide(side:CameraSide){
    if(side===this.side)return;
    this.side=side;
    for(const [gate,mask] of this.gates)gate.visible=this.allows(mask);
  }
  private allows(mask:number){return (mask&(this.side==='front'?2:1))!==0;}
  attach(parent:Object3D,object:Object3D,restriction?:CameraRestriction){
    if(!restriction){parent.add(object);return;}
    const gate=new Group();
    gate.visible=this.allows(restriction.mask);
    gate.add(object);parent.add(gate);
    this.gates.set(gate,restriction.mask);
  }
  clear(){this.gates.clear();}
  get direction(){return this.side;}
}
