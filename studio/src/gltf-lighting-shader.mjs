import {sparkGltfMaterialGLSL} from './gltf-material-shader.mjs';
import {sparkGltfPreintegrationGLSL,sparkGltfRadianceGLSL} from './gltf-ibl-shader.mjs';

// The preserved materialMain pipeline, beginning with decoded shader inputs and
// camera-space geometry. Texture bindings, geometry production, stage placement
// and feature selection are caller responsibilities. Punctual lighting remains
// a separate input to the final composition until its implementation is recovered.
export const sparkGltfLightingGLSL = sparkGltfMaterialGLSL +
  sparkGltfPreintegrationGLSL + sparkGltfRadianceGLSL + `
struct SparkGltfLightingResult {
  SparkGltfMaterialParameters material;
  SparkGltfLayers layers;
  SparkGltfPreintegrated brdf;
  vec3 environment;
};
SparkGltfIblMaterial sparkGltfIblFields(SparkGltfMaterialParameters p) {
  SparkGltfIblMaterial m;
  m.roughness=p.perceptualRoughness;m.f0=p.f0;m.albedo=p.albedo;
  m.specularWeight=p.specularWeight;m.sheenColor=p.sheenColor;
  m.sheenRoughness=p.sheenRoughness;m.clearcoatRoughness=p.clearcoatRoughness;
  m.clearcoatF0=p.clearcoatF0;m.clearcoatStrength=p.clearcoat;m.occlusion=p.occlusion;
  return m;
}
SparkGltfLightingResult sparkGltfEnvironmentLighting(SparkGltfMaterialInputs inputs,
  SparkGltfIblFlags flags,vec3 normal,vec3 clearcoatNormal,vec3 view,mat3 viewMatrix3x3) {
  SparkGltfLightingResult r;
  r.material=sparkGltfCreateMaterial(inputs,flags.specular,flags.sheen,flags.clearcoat);
  r.layers=sparkGltfComputeLayers(r.material,view,normal,clearcoatNormal,flags.sheen,flags.clearcoat);
  SparkGltfIblMaterial m=sparkGltfIblFields(r.material);
  r.brdf=sparkGltfPreintegrate(normal,clearcoatNormal,view,m,flags);
  r.environment=sparkGltfComputeIbl(normal,clearcoatNormal,view,viewMatrix3x3,m,flags,
    r.layers.sheenAlbedoScale,r.layers.clearcoatFresnel,r.brdf);
  return r;
}
vec4 sparkGltfComposeColor(SparkGltfLightingResult r,vec3 punctual) {
  return vec4((r.environment+punctual)+r.material.emissive,r.material.alpha);
}
`;
