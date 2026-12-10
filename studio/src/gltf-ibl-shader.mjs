// Preserved v181 PbrGltfIbl function 65. The caller provides the original GGX
// lookup contract: an RGBA sample at explicit LOD zero, or vec4(0,0,0,1) when
// absent. Resource selection, decoding and native sampler setup remain separate.
// This library is not yet selected by the viewport: live feature state is unknown.
export const sparkGltfPreintegrationGLSL = `
vec4 sparkGltfGgxLookup(vec2 uv);
struct SparkGltfIblMaterial {
  float roughness;
  vec3 f0;
  vec3 albedo;
  float specularWeight;
  vec3 sheenColor;
  float sheenRoughness;
  float clearcoatRoughness;
  float clearcoatF0;
  float clearcoatStrength;
  float occlusion;
};
struct SparkGltfIblFlags {
  bool multiscattering;
  bool baked;
  bool specular;
  bool sheen;
  bool clearcoat;
};
struct SparkGltfPreintegrated {
  vec3 singleScatter;
  vec3 multiScatter;
  vec3 albedo;
  vec3 sheen;
  vec3 clearcoat;
};
float sparkGltfPow5(float x) {
  float x2 = x * x;
  float x4 = x2 * x2;
  return x * x4;
}
SparkGltfPreintegrated sparkGltfPreintegrate(vec3 normal, vec3 clearcoatNormal,
  vec3 view, SparkGltfIblMaterial material, SparkGltfIblFlags flags) {
  SparkGltfPreintegrated result;
  // The original leaves disabled extension fields undefined. Zero them so this
  // reusable GLSL value is deterministic; callers must still obey the flags.
  result.sheen = vec3(0.0);
  result.clearcoat = vec3(0.0);
  if (flags.baked) {
    result.singleScatter = material.f0;
    result.multiScatter = vec3(0.0);
    result.albedo = material.albedo;
    return result;
  }
  float ndotv = clamp(dot(normal, view), 0.0, 1.0);
  vec2 f_ab = sparkGltfGgxLookup(clamp(vec2(ndotv, material.roughness), 0.0, 1.0)).xy;
  vec3 fr = max(vec3(1.0 - material.roughness), material.f0) - material.f0;
  vec3 ks = material.f0 + fr * sparkGltfPow5(1.0 - ndotv);
  vec3 fssEss = ks * f_ab.x + f_ab.y;
  if (flags.specular) fssEss *= material.specularWeight;
  result.singleScatter = fssEss;
  if (flags.multiscattering) {
    float ems = 1.0 - (f_ab.x + f_ab.y);
    vec3 fAvg = material.f0 + (1.0 - material.f0) / 21.0;
    if (flags.specular) fAvg *= material.specularWeight;
    vec3 fmsEms = (fssEss * ems) * fAvg / (1.0 - fAvg * ems);
    vec3 eDiff = (1.0 - fssEss) - fmsEms;
    result.multiScatter = fmsEms;
    result.albedo = material.albedo * eDiff;
  } else {
    result.multiScatter = vec3(0.0);
    result.albedo = material.albedo;
  }
  if (flags.sheen) {
    float sheenBrdf = sparkGltfGgxLookup(clamp(vec2(ndotv, material.sheenRoughness), 0.0, 1.0)).z;
    result.sheen = material.sheenColor * sheenBrdf;
  }
  if (flags.clearcoat) {
    float ccNdotV = clamp(dot(clearcoatNormal, view), 0.0, 1.0);
    vec2 ccFab = sparkGltfGgxLookup(clamp(vec2(ccNdotV, material.clearcoatRoughness), 0.0, 1.0)).xy;
    vec3 ccFr = max(vec3(1.0 - material.clearcoatRoughness), vec3(material.clearcoatF0)) - material.clearcoatF0;
    vec3 ccKs = material.clearcoatF0 + ccFr * sparkGltfPow5(1.0 - ccNdotV);
    result.clearcoat = ccKs * ccFab.x + ccFab.y;
    if (flags.specular) result.clearcoat *= material.specularWeight;
  }
  return result;
}
`;

// Preserved PbrGltfIbl function 63 and ShadingUtils float3 safeNormalize (45).
// Environment callbacks accept world-space directions; normalized LOD is passed
// through, including the original sheenRoughness+0.5. Do not clamp it here.
export const sparkGltfRadianceGLSL = `
vec4 sparkGltfEnvironmentSpecular(vec3 direction, float normalizedLod);
vec4 sparkGltfEnvironmentDiffuse(vec3 direction);
vec3 sparkGltfSafeNormalize(vec3 v) {
  float magnitude = max((abs(v.x) + abs(v.y)) + abs(v.z), uintBitsToFloat(953267991u));
  return normalize(v / magnitude);
}
vec3 sparkGltfComputeIbl(vec3 normal, vec3 clearcoatNormal, vec3 view,
  mat3 toWorldSpace, SparkGltfIblMaterial material, SparkGltfIblFlags flags,
  float sheenAlbedoScale, vec3 clearcoatFresnel, SparkGltfPreintegrated preintegrated) {
  vec3 reflection = normalize(reflect(-view, normal));
  reflection = sparkGltfSafeNormalize(reflection * toWorldSpace);
  vec3 specular = sparkGltfEnvironmentSpecular(reflection, material.roughness).rgb;
  specular *= preintegrated.singleScatter;
  vec3 diffuse = sparkGltfEnvironmentDiffuse(sparkGltfSafeNormalize(normal * toWorldSpace)).rgb;
  diffuse *= flags.multiscattering ? (preintegrated.albedo + preintegrated.multiScatter) : preintegrated.albedo;
  vec3 sheen = vec3(0.0), clearcoat = vec3(0.0);
  if (flags.sheen) {
    sheen = sparkGltfEnvironmentSpecular(reflection, material.sheenRoughness + 0.5).rgb;
    sheen *= preintegrated.sheen;
  }
  if (flags.clearcoat) {
    vec3 clearcoatReflection = normalize(reflect(-view, clearcoatNormal));
    clearcoatReflection = sparkGltfSafeNormalize(clearcoatReflection * toWorldSpace);
    clearcoat = sparkGltfEnvironmentSpecular(clearcoatReflection, material.clearcoatRoughness).rgb;
    clearcoat *= preintegrated.clearcoat * material.clearcoatStrength;
  }
  vec3 radiance = diffuse + specular;
  if (flags.sheen) radiance = radiance * sheenAlbedoScale + sheen;
  if (flags.clearcoat) radiance = radiance * (1.0 - clearcoatFresnel * material.clearcoatStrength) + clearcoat;
  return radiance * material.occlusion;
}
`;
