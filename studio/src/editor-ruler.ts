import * as THREE from 'three';

export type RulerAxis={first:number;last:number;selected?:[number,number]};
type Ruler={x:RulerAxis;y:RulerAxis};
export type RulerCanvas={id:string;width:number;height:number};

/** Read the same orthographic frustum and selected bounds the viewport draws. */
export function measureEditorRuler(camera:THREE.OrthographicCamera,selection:THREE.BoxHelper|undefined,
    canvas?:{object:THREE.Object3D;width:number;height:number}):Ruler|undefined{
  const right=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion);
  const up=new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion);
  const aligned=(v:THREE.Vector3)=>Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))>.9999;
  if(!aligned(right)||!aligned(up))return;
  const origin=new THREE.Vector3(-1,1,0).unproject(camera);
  const corner=new THREE.Vector3(1,-1,0).unproject(camera);
  let units=(v:THREE.Vector3):[number,number]=>[100*v.dot(right),100*v.dot(up)];
  if(canvas){
    const inverse=canvas.object.matrixWorld.clone().invert();
    units=v=>{const local=v.clone().applyMatrix4(inverse);return [local.x+canvas.width/2,canvas.height/2-local.y];};
  }
  const first=units(origin),last=units(corner);
  if(![...first,...last].every(Number.isFinite)||Math.abs(last[0]-first[0])<1e-7||Math.abs(last[1]-first[1])<1e-7)return;
  const x:RulerAxis={first:first[0],last:last[0]},y:RulerAxis={first:first[1],last:last[1]};
  if(selection?.visible){
    const positions=selection.geometry.getAttribute('position');
    const xs:number[]=[],ys:number[]=[];
    for(let i=0;i<positions.count;i++){
      const v=new THREE.Vector3().fromBufferAttribute(positions,i).applyMatrix4(selection.matrixWorld);
      const [a,b]=units(v);xs.push(a);ys.push(b);
    }
    if(xs.length){x.selected=[Math.min(...xs),Math.max(...xs)];y.selected=[Math.min(...ys),Math.max(...ys)];}
  }
  return {x,y};
}

