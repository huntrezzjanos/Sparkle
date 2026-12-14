import * as THREE from 'three';

const wrapNames=['clamp','repeat','mirror'];
const filterNames=['nearest','bilinear','bilinear+mipmap','trilinear'];
const wraps=[THREE.ClampToEdgeWrapping,THREE.RepeatWrapping,THREE.MirroredRepeatWrapping] as const;
const filters=[THREE.NearestFilter,THREE.LinearFilter,THREE.LinearMipmapNearestFilter,THREE.LinearMipmapLinearFilter] as const;

function ordinal(value:unknown,names:string[]){
  return typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<names.length?value:names.indexOf(String(value));
}

/** Editable records store u/v. FBFX stores s/t. Both describe the same image
 * coordinates and filtering, including the choice of mip level interpolation. */
export function applyImageSampler(texture:THREE.Texture,filter:unknown,u:unknown=0,v:unknown=0){
  const f=ordinal(filter==='bilinear_mipmap'?'bilinear+mipmap':filter,filterNames),s=ordinal(u,wrapNames),t=ordinal(v,wrapNames);
  if(f<0||s<0||t<0)return false;
  texture.wrapS=wraps[s];texture.wrapT=wraps[t];
  texture.magFilter=f===0?THREE.NearestFilter:THREE.LinearFilter;
  texture.minFilter=filters[f];texture.generateMipmaps=f>=2;
  return true;
}
