import * as THREE from 'three';

/** v181 1412bd070 descriptors. Context selects separate alpha factors; it is
 * not the material's colorEncoding. Native live feature overrides are outside
 * this adapter. Both branches are independently captured and tested. */
export function nativeBlendDescriptor(mode:number,context:boolean):number[]{
 if(!Number.isInteger(mode)||mode < -2147483648||mode > 2147483647||typeof context!=='boolean')
  throw new Error('Invalid native blend request');
 switch(mode){
  case 0:return [15,4,context?1:4,1,1,0,0,0,1];
  case 1:return [15,4,context?1:4,1,1,2,2,0,1];
  case 2:return [15,6,context?1:6,5,5,0,0,0,1];
  case 3:return [15,1,1,3,context?5:3,0,0,0,1];
  case 4:return [15,1,1,0,0,0,0,0,0];
  case 6:return [15,1,1,5,5,0,0,0,1];
  default:return [15,4,context?1:4,5,5,0,0,0,1];
 }
}

export function nativeBlendOptions(mode:number,context:boolean):THREE.MaterialParameters{
 const d=nativeBlendDescriptor(mode,context);
 const factors=[THREE.ZeroFactor,THREE.OneFactor,THREE.SrcColorFactor,THREE.OneMinusSrcColorFactor,
  THREE.SrcAlphaFactor,THREE.OneMinusSrcAlphaFactor,THREE.DstColorFactor];
 const equations=[THREE.AddEquation,THREE.SubtractEquation,THREE.ReverseSubtractEquation];
 return {transparent:!!d[8],blending:d[8]?THREE.CustomBlending:THREE.NoBlending,
  blendSrc:factors[d[1]],blendSrcAlpha:factors[d[2]],blendDst:factors[d[3]],blendDstAlpha:factors[d[4]],
  blendEquation:equations[d[5]],blendEquationAlpha:equations[d[6]],
  // These are exactly the modes whose captured descriptor sets material+0x50.
  // Retain the existing output-premultiplication interpretation; full native
  // output color conversion remains distinct from the verified GL blend state.
  premultipliedAlpha:mode===2||mode===3||mode===6};
}

export function sourceBlendOrdinal(mode:string):number{
 // The editable document spells mode 6 associative_alpha; fbfx serializes
 // the same native enum as associativeAlpha.
 const modes:Record<string,number>={add:0,subtract:1,multiply:2,screen:3,replace:4,alpha:5,
  associative_alpha:6,associativeAlpha:6};
 if(!Object.hasOwn(modes,mode))throw new Error(`Unsupported source blend mode: ${mode}`);
 return modes[mode];
}
export function sourceBlendOptions(mode:string,context:boolean):THREE.MaterialParameters{
 return nativeBlendOptions(sourceBlendOrdinal(mode),context);
}
