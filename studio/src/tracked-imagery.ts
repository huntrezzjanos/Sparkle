import * as THREE from 'three';
import {cameraImageCrop} from './recorded-imagery';
/** Owned, synchronized RGBA pixels. Input is top-down; GPU storage is bottom-up. */
export class TrackedImagery {
 readonly source=new THREE.DataTexture();readonly background=new THREE.DataTexture();
 private pixels?:Uint8Array;
 private disposed=false;
 width=0;height=0;
 constructor(){
  for(const texture of [this.source,this.background]){
   texture.colorSpace=THREE.SRGBColorSpace;texture.flipY=false;texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;
  }
 }
 setFrame(width:number,height:number,rgba:Uint8Array){
  if(this.disposed)throw new Error('Tracked imagery is disposed');
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>1920||height>1080||!(rgba instanceof Uint8Array)||rgba.length!==width*height*4)throw new Error('Invalid tracked image');
  if(width!==this.width||height!==this.height){
   // WebGL's immutable texture allocation cannot change dimensions in place.
   // Release both references before replacing their shared upload source.
   if(this.pixels){this.source.dispose();this.background.dispose();}
   this.pixels=new Uint8Array(rgba.length);
   const shared=new THREE.TextureSource({data:this.pixels,width,height});
   this.source.source=shared;this.background.source=shared;
   this.width=width;this.height=height;
  }
  const pixels=this.pixels!,stride=width*4;
  // Ordinary camera frames own separate transferable storage. Preserve the
  // previous copy semantics if an editing caller feeds our own buffer back.
  if(rgba.buffer===pixels.buffer)rgba=rgba.slice();
  for(let y=0;y<height;y++)pixels.set(rgba.subarray(y*stride,(y+1)*stride),(height-1-y)*stride);
  // Independent UV transforms, one image and one GPU upload per frame.
  this.source.needsUpdate=true;this.background.needsUpdate=true;
 }
 resize(width:number,height:number){const crop=cameraImageCrop(this.width,this.height,width,height);this.background.repeat.set(...crop.repeat);this.background.offset.set(...crop.offset);this.background.updateMatrix();}
 dispose(){
  if(this.disposed)return;this.disposed=true;
  this.source.dispose();this.background.dispose();this.pixels=undefined;
  this.source.image={data:new Uint8Array(0),width:0,height:0};this.width=0;this.height=0;
 }
}
