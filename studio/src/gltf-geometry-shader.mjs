// PbrGltfGeometryInfo18/19, PbrGltfNormalMapping10/24/25 and GeometryGetter23/51.
// Include after sparkGltfMaterialGLSL for SparkGltfSample. Split at the original
// Spark fragment() boundary: interpolate the prepared normal/tangent before
// calling sparkGltfFinishGeometry with vertexLighting=false in a fragment shader.
export const sparkGltfGeometryGLSL=`
struct SparkGltfGeometryBasis {
 vec3 position;
 vec3 normal;
 vec3 tangent;
 float handedness;
};
struct SparkGltfGeometry {
 vec3 position;
 vec3 tangent;
 vec3 bitangent;
 vec3 normal;
 vec3 clearcoatNormal;
};
vec3 sparkGltfFaceNormal(vec3 normal,bool doubleSided,bool frontFacing) {
 return doubleSided&&!frontFacing?-normal:normal;
}
SparkGltfGeometryBasis sparkGltfPrepareGeometry(vec4 position,vec3 faceNormal,
 vec3 tangent,mat4 modelViewMatrix,mat3 normalMatrix,float handedness) {
 SparkGltfGeometryBasis b;
 b.normal=normalize(normalMatrix*faceNormal);
 // Native tangent uses modelView's upper3x3, NOT the inverse-transpose normal matrix.
 b.tangent=normalize(mat3(modelViewMatrix)*tangent);
 b.position=(modelViewMatrix*position).xyz;b.handedness=handedness;
 return b;
}
SparkGltfGeometry sparkGltfFinishGeometry(SparkGltfGeometryBasis b,bool vertexLighting) {
 SparkGltfGeometry g;
 g.position=b.position;
 g.normal=vertexLighting?b.normal:normalize(b.normal);
 g.tangent=vertexLighting?b.tangent:normalize(b.tangent);
 // Build after fragment normalization; do not orthogonalize or normalize this cross product.
 g.bitangent=cross(g.normal,g.tangent)*b.handedness;
 // GeometryInfo leaves coat normal undefined; getter always fills it below.
 g.clearcoatNormal=vec3(0.0);
 return g;
}
vec3 sparkGltfMappedNormal(SparkGltfGeometry g,vec3 vertexNormal,
 SparkGltfSample sampleValue,float intensity) {
 if(!sampleValue.present)return vertexNormal;
 vec3 sampledNormal=(sampleValue.value.rgb*2.0-1.0)*vec3(intensity,intensity,1.0);
 // Native normalizes the tangent-space sample only, not the TBN result.
 return mat3(g.tangent,g.bitangent,vertexNormal)*normalize(sampledNormal);
}
SparkGltfGeometry sparkGltfApplyNormalSamples(SparkGltfGeometry g,
 SparkGltfSample normalSample,SparkGltfSample coatSample,float normalScale,float coatScale) {
 vec3 vertexNormal=g.normal;
 g.normal=sparkGltfMappedNormal(g,vertexNormal,normalSample,normalScale);
 // The coat map uses the ORIGINAL vertex normal, not the base mapped normal.
 g.clearcoatNormal=sparkGltfMappedNormal(g,vertexNormal,coatSample,coatScale);
 return g;
}
// Geometry sampler slots0/1 mean normal/coat, separate from the material sampler.
// Absent texture objects return {present:false} without sampling. The callback
// owns this presence check; undefined samples also return present:false.
SparkGltfSample sparkGltfSampleGeometryTexture(int slot,vec2 uv,bool explicitLodZero);
SparkGltfGeometry sparkGltfGeometryFromBasis(SparkGltfGeometryBasis b,vec2 uv,
 bool vertexLighting,float normalScale,float coatScale) {
 SparkGltfGeometry g=sparkGltfFinishGeometry(b,vertexLighting);
 SparkGltfSample normalSample=sparkGltfSampleGeometryTexture(0,uv,vertexLighting);
 SparkGltfSample coatSample=sparkGltfSampleGeometryTexture(1,uv,vertexLighting);
 return sparkGltfApplyNormalSamples(g,normalSample,coatSample,normalScale,coatScale);
}
`;
