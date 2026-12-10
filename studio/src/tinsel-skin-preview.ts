import * as THREE from 'three';
import {FaceExtraction} from './face-extraction';

/** Research-only camera skin underlay. Reuses the recovered face extraction
 * equations, but its new binding beneath Tinsel's main face is an explicit
 * reconstruction hypothesis, not a recovered original scene node.
 */
export class TinselSkinPreview {
 private extraction:FaceExtraction;private skin:THREE.Mesh;private disposed=false;
 constructor(private source:THREE.Mesh){
  if(!source.parent)throw Error('Skin preview needs an attached face');
  this.extraction=new FaceExtraction(source.geometry);
  this.skin=new THREE.Mesh(source.geometry,new THREE.MeshBasicMaterial({map:this.extraction.target.texture,
   side:THREE.DoubleSide,depthTest:true,depthWrite:true,toneMapped:false}));
  this.skin.name='local-skin-reconstruction';this.skin.visible=false;source.parent.add(this.skin);
 }
 setActive(active:boolean){if(this.disposed)throw Error('Skin preview is disposed');this.skin.visible=active;}
 render(renderer:THREE.WebGLRenderer,positions:number[],mvp:THREE.Matrix4,scale:number[],image:THREE.Texture){
  if(this.disposed)throw Error('Skin preview is disposed');
  if(positions.length!==1293*3||!positions.every(Number.isFinite)||!mvp.elements.every(Number.isFinite)||
   scale.length!==2||!scale.every(Number.isFinite))throw Error('Invalid skin preview frame');
  this.skin.geometry=this.source.geometry;this.skin.matrixAutoUpdate=false;this.skin.matrix.copy(this.source.matrix);
  this.extraction.render(renderer,positions,mvp,scale,image);this.skin.visible=true;
 }
 dispose(){if(this.disposed)return;this.disposed=true;this.skin.removeFromParent();
  (this.skin.material as THREE.Material).dispose();this.extraction.dispose();}
}
