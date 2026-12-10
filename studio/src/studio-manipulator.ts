import {Box3,Euler,Matrix4,Object3D,Quaternion,Vector3,type Camera,type Scene} from 'three';
import {TransformControls} from 'three/addons/controls/TransformControls.js';

export type Mode='translate'|'rotate'|'scale';
export interface LocalEdit{position?:number[];rotation?:number[];scale?:number[]}
/** The proxy shares the source object's parent, including tracked parents. Only
 * the selected object's local transform is written, once per completed drag. */
export class StudioManipulator {
  readonly gizmo:TransformControls;
  private object?:Object3D;private proxy=new Object3D();private center=false;private sourceId='';
  private before=new Matrix4();private inverseStart=new Matrix4();private changed=false;
  constructor(scene:Scene,camera:Camera,canvas:HTMLElement,orbit:(enabled:boolean)=>void,
    private readonly commit:(id:string,edit:LocalEdit)=>void,private readonly allowed:(id:string)=>boolean){
    this.gizmo=new TransformControls(camera,canvas);this.gizmo.setSize(.72);this.gizmo.setSpace('local');
    scene.add(this.gizmo.getHelper());
    this.gizmo.addEventListener('dragging-changed',e=>orbit(!e.value));
    this.gizmo.addEventListener('mouseDown',()=>{
      if(!this.object)return;
      this.before.copy(this.object.matrix);this.proxy.updateMatrix();this.inverseStart.copy(this.proxy.matrix).invert();this.changed=false;
    });
    this.gizmo.addEventListener('objectChange',()=>{
      const o=this.object;if(!o||!this.gizmo.dragging)return;
      this.proxy.updateMatrix();
      o.matrix.copy(this.proxy.matrix).multiply(this.inverseStart).multiply(this.before);
      if(o.matrixAutoUpdate)o.matrix.decompose(o.position,o.quaternion,o.scale);
      o.matrixWorldNeedsUpdate=true;o.updateWorldMatrix(false,true);this.changed=true;
    });
    this.gizmo.addEventListener('mouseUp',()=>{
      if(!this.object||!this.changed)return;
      const pos=new Vector3(),rot=new Quaternion(),scale=new Vector3();
      this.object.matrix.decompose(pos,rot,scale);
      const id=this.sourceId,edit:LocalEdit={},mode=this.gizmo.getMode();
      if(mode==='translate'||this.center)edit.position=pos.toArray();
      if(mode==='rotate'){const e=new Euler().setFromQuaternion(rot,this.object.matrixAutoUpdate?this.object.rotation.order:'ZYX');edit.rotation=[e.x,e.y,e.z];}
      if(mode==='scale')edit.scale=scale.toArray();
      this.changed=false;queueMicrotask(()=>this.commit(id,edit));
    });
  }
  get busy(){return this.gizmo.dragging||this.gizmo.axis!==null;}
  select(id:string,object?:Object3D){
    this.gizmo.detach();this.proxy.removeFromParent();this.sourceId=id;this.object=undefined;
    if(!object?.parent||!this.allowed(id)||!object.matrixWorldAutoUpdate)return;
    object.updateWorldMatrix(true,true);
    if(Math.abs(object.matrix.determinant())<1e-14)return;
    this.object=object;object.parent.add(this.proxy);
    object.matrix.decompose(this.proxy.position,this.proxy.quaternion,this.proxy.scale);
    if(this.center){
      const box=new Box3().setFromObject(object);
      if(!box.isEmpty())object.parent.worldToLocal(box.getCenter(this.proxy.position));
    }
    this.proxy.updateMatrix();this.proxy.updateWorldMatrix(false,false);this.gizmo.attach(this.proxy);
  }
  setMode(mode:Mode){this.gizmo.setMode(mode);}
  setLocal(local:boolean){this.gizmo.setSpace(local?'local':'world');}
  setCenter(center:boolean){this.center=center;this.select(this.sourceId,this.object);}
}
