import type {CompatibilityCore,MaterialOutputOptions,MaterialOutputRequest} from './core';
import {sparkMaterialOutputGLSL} from './material-output-shader';

/** Explicit research inputs. The caller must establish the source encoding and
 * renderer context; this adapter never infers them from Three's color space. */
export interface RecoveredFragmentOutput {
 request:MaterialOutputRequest;
 opacityEnabled:boolean;
}
export interface FragmentOutputSource {
 declarations:string;
 body:string;
 options?:MaterialOutputOptions;
}

/** Shared by actual classic/default materials, so their output stage can be
 * tested with captured contracts before selecting a live application profile. */
export function fragmentOutputSource(core:CompatibilityCore,binding:RecoveredFragmentOutput|undefined,
 opacity:'classicOpacity'|'defaultOpacity',threshold:'classicAlphaTest'|'defaultAlphaTest',alphaTestEnabled?:boolean):FragmentOutputSource {
 if(!binding){
  if(typeof alphaTestEnabled!=='boolean')throw new Error('Saved alpha-test activation must be explicit.');
  return {declarations:'',body:`
 gl_FragColor=vec4(r.color.rgb,r.color.a*${opacity});
 ${alphaTestEnabled?`if(gl_FragColor.a<=${threshold})discard;`:''}
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <premultiplied_alpha_fragment>`};
 }
 if(typeof binding.opacityEnabled!=='boolean')throw new Error('Output opacity activation must be explicit.');
 const options=core.materialOutput(binding.request),flag=(v:boolean)=>v?'true':'false';
 return {declarations:sparkMaterialOutputGLSL,options,body:`
 SparkMaterialOutput outputStage=sparkMaterialOutput(r.color,${opacity},${threshold},
  ${flag(binding.opacityEnabled)},${flag(options.premultiply)},${flag(options.delinearize)},${flag(options.alpha_test)});
 if(outputStage.discarded)discard;
 gl_FragColor=outputStage.color;`};
}
