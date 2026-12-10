import {sparkGltfPipelineGLSL} from './gltf-pipeline-shader.mjs';
import {sparkGltfGeometryGLSL} from './gltf-geometry-shader.mjs';

// The caller supplies a prepared vertex basis or its fragment-interpolated
// varyings, according to the original fragment boundary. LightData/shadow
// production, texture decoding and actual shader specialization are external.
export const sparkGltfSurfaceGLSL=sparkGltfPipelineGLSL+sparkGltfGeometryGLSL+`
struct SparkGltfSurfaceResult { SparkGltfGeometry geometry; SparkGltfPipelineResult lighting; };
SparkGltfSurfaceResult sparkGltfSurfaceLighting(SparkGltfGeometryBasis basis,
 mat4 lighting,mat4 extendedLighting,vec2 uv,SparkGltfSample vertexColor,
 bool vertexLighting,SparkGltfIblFlags flags,float normalScale,float coatNormalScale,
 mat4 viewMatrix,vec3 ambient,int activeLightCount,SparkGltfDirectLight lights[4],float shadows[4]) {
 SparkGltfGeometry g=sparkGltfGeometryFromBasis(basis,uv,vertexLighting,normalScale,coatNormalScale);
 // Original materialMain1060..1069 derives view from camera-space position.
 vec3 view=sparkGltfSafeNormalize(-g.position);
 SparkGltfSurfaceResult result;result.geometry=g;
 result.lighting=sparkGltfMaterialLighting(lighting,extendedLighting,uv,vertexColor,vertexLighting,
  flags,g.normal,g.clearcoatNormal,view,mat3(viewMatrix),ambient,activeLightCount,lights,shadows);
 return result;
}
`;
