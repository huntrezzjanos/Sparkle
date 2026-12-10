// Preserved PbrGltfPbrParameters functions 7,18,25,35,42,49,53,61,95,97.
// Inputs are shader-ready factors and decoded samples. Presence flags implement
// Spark's optional valueOr semantics; texture color decoding/binding is upstream.
export const sparkGltfMaterialGLSL = `
struct SparkGltfSample { vec4 value; bool present; };
struct SparkGltfMaterialInputs {
  SparkGltfSample baseColorTexture;
  SparkGltfSample metallicRoughnessTexture;
  SparkGltfSample occlusionTexture;
  SparkGltfSample emissiveTexture;
  SparkGltfSample specularTexture;
  SparkGltfSample specularColorTexture;
  SparkGltfSample sheenColorTexture;
  SparkGltfSample sheenRoughnessTexture;
  SparkGltfSample clearcoatTexture;
  SparkGltfSample clearcoatRoughnessTexture;
  vec4 baseColor;
  float metallic;
  float roughness;
  float occlusion;
  float occlusionStrength;
  vec3 emissive;
  float specular;
  vec3 specularColor;
  vec3 sheenColor;
  float sheenRoughness;
  float clearcoat;
  float clearcoatRoughness;
  SparkGltfSample vertexColor;
};
struct SparkGltfMaterialParameters {
  float perceptualRoughness;
  vec3 f0;
  float alphaRoughness;
  vec3 albedo;
  float occlusion;
  float metallic;
  vec3 baseColor;
  float alpha;
  vec3 emissive;
  float specularWeight;
  vec3 sheenColor;
  float sheenRoughness;
  float alphaSheenRoughness;
  float clearcoat;
  float clearcoatRoughness;
  float clearcoatF0;
};
struct SparkGltfLayers { float sheenAlbedoScale; vec3 clearcoatFresnel; };
vec4 sparkGltfSampleOrOne(SparkGltfSample s) { return s.present ? s.value : vec4(1.0); }
SparkGltfMaterialParameters sparkGltfCreateMaterial(SparkGltfMaterialInputs i,
  bool specularEnabled, bool sheenEnabled, bool clearcoatEnabled) {
  SparkGltfMaterialParameters p;
  // Disabled extension fields are undefined in the native IR. Initialize them
  // here, but consumers must obey their feature flags.
  p.sheenColor=vec3(0.0);p.sheenRoughness=0.0;p.alphaSheenRoughness=0.0;
  p.clearcoat=0.0;p.clearcoatRoughness=0.0;p.clearcoatF0=0.0;
  vec4 color=(i.baseColor*sparkGltfSampleOrOne(i.baseColorTexture))*sparkGltfSampleOrOne(i.vertexColor);
  p.baseColor=color.rgb;p.alpha=color.a;p.f0=vec3(uintBitsToFloat(1025758986u));
  vec4 mr=sparkGltfSampleOrOne(i.metallicRoughnessTexture);
  p.occlusion=i.occlusion*sparkGltfSampleOrOne(i.occlusionTexture).r;
  p.metallic=i.metallic*mr.b;p.perceptualRoughness=i.roughness*mr.g;
  p.occlusion=mix(1.0,p.occlusion,i.occlusionStrength);
  // Original clamps metallic only after these interpolations, including the
  // second F0 interpolation in the specular extension. Preserve this ordering.
  p.albedo=mix(p.baseColor,vec3(0.0),vec3(p.metallic));
  p.f0=mix(p.f0,p.baseColor,vec3(p.metallic));
  if(specularEnabled){
    p.specularWeight=i.specular*sparkGltfSampleOrOne(i.specularTexture).a;
    vec3 colorFactor=i.specularColor*sparkGltfSampleOrOne(i.specularColorTexture).rgb;
    vec3 dielectricF0=min(p.f0*colorFactor,vec3(1.0));
    p.f0=mix(dielectricF0,p.baseColor,vec3(p.metallic));
  }else p.specularWeight=1.0;
  if(sheenEnabled){
    p.sheenColor=sparkGltfSampleOrOne(i.sheenColorTexture).rgb*i.sheenColor;
    p.sheenRoughness=sparkGltfSampleOrOne(i.sheenRoughnessTexture).a*i.sheenRoughness;
    p.alphaSheenRoughness=max(p.sheenRoughness,uintBitsToFloat(897988541u));
    p.alphaSheenRoughness=p.alphaSheenRoughness*p.alphaSheenRoughness;
  }
  if(clearcoatEnabled){
    p.clearcoat=sparkGltfSampleOrOne(i.clearcoatTexture).r*i.clearcoat;
    p.clearcoatRoughness=sparkGltfSampleOrOne(i.clearcoatRoughnessTexture).g*i.clearcoatRoughness;
    p.clearcoatF0=uintBitsToFloat(1025758986u);
  }
  p.perceptualRoughness=clamp(p.perceptualRoughness,0.0,1.0);
  p.metallic=clamp(p.metallic,0.0,1.0);
  p.alphaRoughness=p.perceptualRoughness*p.perceptualRoughness;
  p.emissive=i.emissiveTexture.present ? i.emissiveTexture.value.rgb*i.emissive : i.emissive;
  return p;
}
SparkGltfLayers sparkGltfComputeLayers(SparkGltfMaterialParameters p,vec3 view,
  vec3 normal,vec3 clearcoatNormal,bool sheenEnabled,bool clearcoatEnabled){
  SparkGltfLayers layers;layers.sheenAlbedoScale=0.0;layers.clearcoatFresnel=vec3(0.0);
  if(sheenEnabled){
    // Native sheen uses the raw dot, unlike the clamped clearcoat dot below.
    float ndotv=dot(normal,view);
    float lutValue=(1.0-ndotv)+(0.5*ndotv)*p.sheenRoughness;
    float sheenMax=max(p.sheenColor.r,max(p.sheenColor.g,p.sheenColor.b));
    layers.sheenAlbedoScale=1.0-sheenMax*(lutValue*lutValue);
  }
  if(clearcoatEnabled){
    float ndotv=clamp(dot(clearcoatNormal,view),0.0,1.0);
    float x=clamp(1.0-ndotv,0.0,1.0),x2=x*x,x4=x2*x2,x5=x4*x;
    layers.clearcoatFresnel=vec3(p.clearcoatF0)+(vec3(1.0)-vec3(p.clearcoatF0))*x5;
  }
  return layers;
}
`;
