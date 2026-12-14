import * as THREE from 'three';

/** Paint's luminance operates on camera channel values in these device
 * profiles. The backdrop and PBR samplers still need the sRGB texture.
 * Separate upload versions keep the two views synchronized on every frame. */
export class PaintCamera {
 private view?:{input:THREE.Texture;source:THREE.Texture['source'];sampler:THREE.Texture;version:number};
 sample(input:THREE.Texture,sdk?:string,warp?:number){
   if(input.colorSpace!==THREE.SRGBColorSpace||!(warp===73||sdk==='133.0'||sdk==='171.0'))return input;
   let view=this.view;
   if(!view||view.input!==input||view.source!==input.source){
     this.dispose();
     const sampler=input.clone();
     sampler.source=new THREE.TextureSource(input.source.data);
     sampler.colorSpace=THREE.NoColorSpace;
     this.view=view={input,source:input.source,sampler,version:-1};
   }
   if(view.version!==input.version){
     view.sampler.source.data=input.source.data;
     view.sampler.needsUpdate=true;
     view.version=input.version;
   }
   return view.sampler;
 }
 dispose(){this.view?.sampler.dispose();this.view=undefined;}
}
