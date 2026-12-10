import * as THREE from 'three';

/** Authored Spark point attenuation (constant, linear, quadratic).
 * Omitted x/y retain constructor defaults 1.0 / 0.0 — see
 * evidence/locate-prayer-attenuation-decay-2026-10-30.json. */
export type SparkPointAttenuation={
  constant:number;
  linear:number;
  quadratic:number;
};

/** CPU packer stores sqrt(quadratic) in packed z; recovered light-inputs
 * shader squares (packed.z * distance). Same formula as
 * editor/src/light-inputs-shader.mjs. */
export function packSparkPointAttenuation(authored:SparkPointAttenuation):THREE.Vector3{
  if(!(authored.quadratic>=0)||!Number.isFinite(authored.quadratic)){
    throw new Error('Spark point attenuation quadratic must be finite and >=0');
  }
  return new THREE.Vector3(
    authored.constant,
    authored.linear,
    Math.fround(Math.sqrt(authored.quadratic)),
  );
}

const ATTEN_LINE='light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );';
const SPARK_LINE=[
  'vec3 sparkAtt = sparkPointAttenuation * vec3(1.0, lightDistance, lightDistance);',
  'light.color *= 1.0 / max((sparkAtt.x + sparkAtt.y) + sparkAtt.z * sparkAtt.z, 1e-4);',
].join('\n\t\t');

/** Replace THREE point distance falloff with sealed Spark 1/(c+l*d+q*d^2)
 * (via packed sqrt(q)). Does not invent a THREE.decay equivalence. */
export function bindSparkPointAttenuation(
  material:THREE.Material,
  packed:THREE.Vector3,
):void{
  const prior=material.userData.sparkPointAttenuationBound;
  if(prior===true){
    const uniform=material.userData.sparkPointAttenuationUniform as THREE.IUniform|undefined;
    if(uniform)uniform.value.copy(packed);
    return;
  }
  const base=material.onBeforeCompile;
  const baseKey=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>baseKey+':spark-point-attenuation';
  material.onBeforeCompile=(shader,renderer)=>{
    if(typeof base==='function')base.call(material,shader,renderer);
    shader.uniforms.sparkPointAttenuation={value:packed.clone()};
    material.userData.sparkPointAttenuationUniform=shader.uniforms.sparkPointAttenuation;
    if(!shader.fragmentShader.includes('uniform vec3 sparkPointAttenuation')){
      shader.fragmentShader='uniform vec3 sparkPointAttenuation;\n'+shader.fragmentShader;
    }
    // Three expands shader chunks after onBeforeCompile. Expand this chunk
    // here so the native falloff replaces the point-light calculation.
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_pars_begin>',()=>THREE.ShaderChunk.lights_pars_begin);
    if(shader.fragmentShader.includes(ATTEN_LINE)){
      shader.fragmentShader=shader.fragmentShader.replace(ATTEN_LINE,SPARK_LINE);
    }
  };
  material.userData.sparkPointAttenuationBound=true;
  material.userData.sparkPointAttenuationPacked=[packed.x,packed.y,packed.z];
  material.needsUpdate=true;
}

/** When every host Spark point light shares one packed attenuation, bind that
 * formula onto MeshStandard/MeshPhong materials (Prayer: all three are 1/(1+d^2)). */
export function sharedPackedAttenuation(
  packedList:THREE.Vector3[],
):THREE.Vector3|undefined{
  if(!packedList.length)return undefined;
  const first=packedList[0]!;
  for(const packed of packedList){
    if(packed.x!==first.x||packed.y!==first.y||packed.z!==first.z)return undefined;
  }
  return first.clone();
}
