/** Raw default-material matrix packing at v181 141056f30.
 * Inputs are already converted float32 words, normally supplied by the core.
 * Copy typed arrays directly so NaN payloads and signed zero are preserved.
 * Source defaults, color conversion and opacity are deliberately upstream.
 */
export function packDefaultMaterialLighting(rgb:readonly Float32Array[],shininess:Float32Array):Float32Array {
 if(!Array.isArray(rgb)||rgb.length!==4||rgb.some(x=>!(x instanceof Float32Array)||x.length!==3)||
    !(shininess instanceof Float32Array)||shininess.length!==1)
  throw new TypeError('Default material packing requires four float32 RGB vectors and one float32 shininess value.');
 const out=new Float32Array(16);
 for(let i=0;i<4;i++){out.set(rgb[i],4*i);if(i<3)out[4*i+3]=1;}
 out.set(shininess,15);return out;
}
