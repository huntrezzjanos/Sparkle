import * as THREE from 'three';

interface EnvironmentPixels {
  width:number; height:number; colorEncoding:string; layout:string; data:Uint8Array;
}
interface EnvironmentBinding {
  width:number; height:number; colorEncoding:string; alphaPremultiplicationMode:string;
  coordMapping:string; filter:string; uWrapMode:string; vWrapMode:string;
  hasOfflineMipmaps:boolean; pixels:EnvironmentPixels;
}
export interface EnvironmentTexture {
  texture:THREE.DataTexture;
  rgbd:boolean;
  maxLod:number;
  fidelityNotes:readonly string[];
}

/** Encoded texture storage for the recovered sampling shader, not a Three envMap.
 * Orientation is an explicit caller choice until native upload tracing establishes it.
 * WebGL-generated mips are provisional; they are not claimed to match Spark's backend.
 */
export class EnvironmentTextures {
  private cache=new Map<EnvironmentPixels,Map<string,EnvironmentTexture>>();
  private disposed=false;
  acquire(binding:EnvironmentBinding,flipY:boolean):EnvironmentTexture {
    if(this.disposed)throw new Error('Environment texture library is disposed');
    const p=binding.pixels;
    if(p.layout!=='rgba8-top-down-straight-encoded' || p.width!==binding.width || p.height!==binding.height ||
       p.colorEncoding!==binding.colorEncoding || p.data.length!==p.width*p.height*4)throw new Error('Environment pixel metadata mismatch');
    if(!['linear','rgbd'].includes(binding.colorEncoding) || binding.alphaPremultiplicationMode!=='none' ||
       binding.coordMapping!=='equirectangular' || binding.uWrapMode!=='repeat' || binding.vWrapMode!=='clamp' ||
       !['bilinear','trilinear'].includes(binding.filter) || binding.hasOfflineMipmaps)throw new Error('Unsupported environment texture settings');
    const key=JSON.stringify([binding.filter,flipY]);
    let variants=this.cache.get(p);const cached=variants?.get(key);if(cached)return cached;
    const mipmapped=binding.filter==='trilinear';
    // Own the bytes: an editing consumer must not mutate an already uploaded image.
    const texture=new THREE.DataTexture(p.data.slice(),p.width,p.height,THREE.RGBAFormat,THREE.UnsignedByteType);
    texture.colorSpace=THREE.NoColorSpace;texture.premultiplyAlpha=false;texture.flipY=flipY;
    texture.unpackAlignment=1;texture.wrapS=THREE.RepeatWrapping;texture.wrapT=THREE.ClampToEdgeWrapping;
    texture.magFilter=THREE.LinearFilter;texture.minFilter=mipmapped?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;
    texture.generateMipmaps=mipmapped;texture.needsUpdate=true;
    const result={texture,rgbd:binding.colorEncoding==='rgbd',maxLod:mipmapped?Math.floor(Math.log2(Math.max(p.width,p.height))):0,
      fidelityNotes:Object.freeze(['Native image orientation remains unverified',...(mipmapped?['WebGL mip generation remains unverified against Spark']:[])])};
    if(!variants){variants=new Map();this.cache.set(p,variants);}variants.set(key,result);return result;
  }
  dispose(){
    if(this.disposed)return;
    for(const variants of this.cache.values())for(const resource of variants.values())resource.texture.dispose();
    this.cache.clear();this.disposed=true;
  }
}
