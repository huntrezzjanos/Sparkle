import type {PreviewMaterial} from './core';

export function materialColorHex(material:PreviewMaterial):string {
 return '#'+material.color.slice(0,3).map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
}
/** Preserve alpha and the original source/compiled storage convention. */
export function materialColorEdit(material:PreviewMaterial,properties:Record<string,unknown>,hex:string,compiled:boolean):Record<string,unknown>{
 if(!/^#[0-9a-f]{6}$/i.test(hex))throw new Error('Invalid material color');
 const rgb=parseInt(hex.slice(1),16),pbr=material.kind==='pbr';
 const key=pbr?'baseColorFactor':'diffuseFactor',stored=properties[key];
 const sourceColor=typeof stored==='number'?stored:typeof stored==='string'&&/^0x[0-9a-f]{8}$/i.test(stored)?Number(stored):undefined;
 const alpha=!compiled&&sourceColor!==undefined?sourceColor>>>24:Math.round(material.color[3]*255);
 if(compiled){
  const packed=alpha*0x1000000+rgb;
  if(pbr)return {baseColorFactor:packed};
  // Spark stored the same classic color under two generations of field names.
  // Native authored exports pair diffuse and ambient when they share a source.
  const modern=properties.shadingParams!==undefined,legacy=properties.lightingParams!==undefined;
  if(modern===legacy)throw new Error('This material needs one saved classic lighting group to edit its base color.');
  const group=modern?'shadingParams':'lightingParams';
  const diffuse=modern?'diffuseFactor':'diffuseReflectance',ambient=modern?'ambientFactor':'ambientReflectance';
  const saved=properties[group];
  if(!saved||typeof saved!=='object'||Array.isArray(saved))throw new Error('Invalid saved material lighting group.');
  const fields=saved as Record<string,unknown>;
  if(!Number.isInteger(fields[diffuse]))throw new Error('This material has no explicit saved diffuse color.');
  return {[group]:{...fields,[diffuse]:packed,...(fields[ambient]===fields[diffuse]?{[ambient]:packed}:{})}};
 }
 return {[key]:typeof stored==='number'?alpha*0x1000000+rgb:'0x'+alpha.toString(16).padStart(2,'0')+hex.slice(1)};
}
export function transformField(group:string,axis:string,compiled:boolean):string {
 if(!['position','rotation','scale'].includes(group)||!['x','y','z'].includes(axis))throw new Error('Invalid transform field');
 if(group==='position')return axis;
 return compiled?(group+axis.toUpperCase()):((group==='rotation'?'r':'s')+axis);
}
