import * as THREE from 'three';

/** One metre per cell in the original blank authoring viewport. Short segments
 * stay on screen when the distant end of a row passes behind the editor camera. */
export function createStudioFloor(){
  const divisions=48;
  const grid=new THREE.GridHelper(divisions,divisions,0x393939,0x353535);
  const position=grid.geometry.getAttribute('position');
  const color=grid.geometry.getAttribute('color');
  const points:number[]=[],colors:number[]=[];
  const start=new THREE.Vector3(),end=new THREE.Vector3(),at=new THREE.Vector3();
  for(let vertex=0;vertex<position.count;vertex+=2){
    start.fromBufferAttribute(position,vertex);end.fromBufferAttribute(position,vertex+1);
    const channels=[color.getX(vertex),color.getY(vertex),color.getZ(vertex)];
    for(let cell=0;cell<divisions;cell++){
      for(const t of [cell/divisions,(cell+1)/divisions]){
        at.lerpVectors(start,end,t);
        points.push(at.x,at.y,at.z);colors.push(...channels);
      }
    }
  }
  grid.geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  grid.geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return grid;
}
