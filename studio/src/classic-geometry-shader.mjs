// PbrEnvironment126/130/143/155. Include after sparkClassicPbrGLSL.
// Prepare per vertex, interpolate the basis when neither vertex flag is set,
// then finish at the original fragment boundary. This differs from glTF:
// normalize AFTER applying the TBN normal map; flip AFTER normal mapping.
export const sparkClassicGeometryGLSL=`
struct SparkClassicBasis { vec4 worldPosition; vec4 cameraPosition; vec3 normal; vec3 tangent; };
SparkClassicBasis sparkClassicPrepareGeometry(vec4 localPosition,vec3 normal,vec3 tangent,
 mat4 modelMatrix,mat4 modelViewMatrix,mat3 normalMatrix) {
 SparkClassicBasis b;
 b.worldPosition=modelMatrix*localPosition;b.cameraPosition=modelViewMatrix*localPosition;
 b.normal=normalize(normalMatrix*normal);b.tangent=normalize(mat3(modelViewMatrix)*tangent);
 return b;
}
mat3 sparkClassicTbn(SparkClassicBasis b,float handedness,SparkClassicFlags flags) {
 vec3 normal=b.normal,tangent=b.tangent;
 if(!flags.vertexLighting&&!flags.vertexNormals){normal=normalize(normal);tangent=normalize(tangent);}
 return mat3(tangent,cross(normal,tangent)*handedness,normal);
}
vec3 sparkClassicNormal(mat3 tbn,vec2 uv,float scale,bool frontFacing,SparkClassicFlags flags) {
 bool vertex=flags.vertexLighting||flags.vertexNormals;
 SparkClassicSample sampleValue=sparkClassicReadTexture(5,uv,vertex);
 vec3 normal=tbn[2];
 if(sampleValue.present){
  vec3 sampled=(sampleValue.value.rgb*2.0-1.0)*vec3(scale,scale,1.0);
  normal=normalize(tbn*sampled);
 }
 if(flags.doubleSided){
  if(vertex){if(normal.z<0.0)normal=-normal;}
  else normal=mix(-normal,normal,vec3(frontFacing?1.0:0.0));
 }
 return normal;
}
`;
