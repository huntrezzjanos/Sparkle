import * as THREE from 'three';
import type {CameraTextureRequest,CompatibilityCore} from './core';

/** Explicit v181 storage adapter. Rows retain native upload order; source
 * orientation and the camera affine are handled separately by the caller.
 * This does not infer the live project's native camera format or delegate path. */
export class NativeCameraTexture {
  readonly texture=new THREE.DataTexture();
  private disposed=false;
  constructor(){
    this.texture.flipY=false;this.texture.premultiplyAlpha=false;
    this.texture.generateMipmaps=false;this.texture.unpackAlignment=1;
    this.texture.minFilter=THREE.LinearFilter;this.texture.magFilter=THREE.LinearFilter;
    this.texture.wrapS=THREE.ClampToEdgeWrapping;this.texture.wrapT=THREE.ClampToEdgeWrapping;
  }
  setFrame(core:CompatibilityCore,request:CameraTextureRequest):void{
    if(this.disposed)throw new Error('Camera texture has been disposed.');
    const image=core.cameraTexture(request);
    this.texture.image={data:image.rgba,width:image.width,height:image.height};
    this.texture.colorSpace=image.srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;
    this.texture.needsUpdate=true;
  }
  dispose():void{
    if(this.disposed)return;
    this.disposed=true;this.texture.dispose();
  }
}
