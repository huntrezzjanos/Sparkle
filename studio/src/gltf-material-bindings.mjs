// PbrGltfPbrParametersGetter64. Include after sparkGltfMaterialGLSL.
// Slots: base, MR, occlusion, combined ORM, emissive, specular weight/color,
// sheen color/roughness, clearcoat strength/roughness. Presence describes the
// texture object, independently of whether its sampler returns a defined value.
export const sparkGltfMaterialBindingsGLSL = `
bool sparkGltfTexturePresent(int slot);
SparkGltfSample sparkGltfSampleMaterialTexture(int slot,vec2 uv,bool explicitLodZero);
SparkGltfSample sparkGltfReadMaterialTexture(int slot,vec2 uv,bool explicitLodZero){
  if(sparkGltfTexturePresent(slot))return sparkGltfSampleMaterialTexture(slot,uv,explicitLodZero);
  return SparkGltfSample(vec4(0.0),false);
}
SparkGltfMaterialInputs sparkGltfInputsFromLighting(mat4 lighting,mat4 extendedLighting,
  vec2 uv,SparkGltfSample vertexColor,bool vertexLighting,
  bool specularEnabled,bool sheenEnabled,bool clearcoatEnabled){
  SparkGltfMaterialInputs i;
  i.baseColor=lighting[2];i.metallic=lighting[3].b;i.roughness=lighting[3].g;
  i.occlusion=lighting[3].r;i.occlusionStrength=lighting[1].a;i.emissive=lighting[0].rgb;
  i.specularColor=vec3(1.0);i.specular=1.0;i.sheenColor=vec3(0.0);i.sheenRoughness=0.0;
  i.clearcoat=0.0;i.clearcoatRoughness=0.0;
  if(specularEnabled){i.specularColor=extendedLighting[0].rgb;i.specular=extendedLighting[0].a;}
  if(sheenEnabled){i.sheenColor=extendedLighting[1].rgb;i.sheenRoughness=extendedLighting[1].a;}
  if(clearcoatEnabled){i.clearcoat=extendedLighting[2].r;i.clearcoatRoughness=extendedLighting[2].g;}
  i.baseColorTexture=sparkGltfReadMaterialTexture(0,uv,vertexLighting);
  i.metallicRoughnessTexture=sparkGltfReadMaterialTexture(sparkGltfTexturePresent(1)?1:3,uv,vertexLighting);
  i.occlusionTexture=sparkGltfReadMaterialTexture(sparkGltfTexturePresent(2)?2:3,uv,vertexLighting);
  i.emissiveTexture=sparkGltfReadMaterialTexture(4,uv,vertexLighting);
  i.specularTexture=sparkGltfReadMaterialTexture(5,uv,vertexLighting);
  i.specularColorTexture=sparkGltfReadMaterialTexture(6,uv,vertexLighting);
  i.sheenColorTexture=sparkGltfReadMaterialTexture(7,uv,vertexLighting);
  i.sheenRoughnessTexture=sparkGltfReadMaterialTexture(8,uv,vertexLighting);
  i.clearcoatTexture=sparkGltfReadMaterialTexture(9,uv,vertexLighting);
  i.clearcoatRoughnessTexture=sparkGltfReadMaterialTexture(10,uv,vertexLighting);
  i.vertexColor=vertexColor;return i;
}
`;
