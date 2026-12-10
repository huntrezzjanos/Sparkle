import {sparkGltfSurfaceGLSL} from './gltf-surface-shader.mjs';
import {sparkLightInputsGLSL} from './light-inputs-shader.mjs';

// Connect preserved LightInputs to materialMain's geometry and analytical
// lighting. Packed light positions/directions and geometry.position share
// camera space. Shadow sampling remains an explicit caller responsibility.
export const sparkGltfSceneSurfaceGLSL=sparkGltfSurfaceGLSL+sparkLightInputsGLSL+`
SparkGltfSurfaceResult sparkGltfSceneSurfaceLighting(SparkGltfGeometryBasis basis,
 mat4 lighting,mat4 extendedLighting,vec2 uv,SparkGltfSample vertexColor,
 bool vertexLighting,SparkGltfIblFlags flags,float normalScale,float coatNormalScale,
 mat4 viewMatrix,vec3 ambient,int activeLightCount,mat4 packedLights[4],float shadows[4]) {
 SparkGltfGeometry g=sparkGltfGeometryFromBasis(basis,uv,vertexLighting,normalScale,coatNormalScale);
 SparkGltfDirectLight lights[4];
 for(int i=0;i<4;i++) {
  lights[i]=SparkGltfDirectLight(vec3(0.0),vec3(0.0));
  // Do not evaluate unused slots: retained storage can contain arbitrary bits.
  if(activeLightCount>i) {
   SparkLightData data=sparkLightData(sparkUnpackLight(packedLights[i]),g.position);
   lights[i]=SparkGltfDirectLight(data.direction,data.color);
  }
 }
 SparkGltfSurfaceResult result;result.geometry=g;
 result.lighting=sparkGltfMaterialLighting(lighting,extendedLighting,uv,vertexColor,vertexLighting,
  flags,g.normal,g.clearcoatNormal,sparkGltfSafeNormalize(-g.position),mat3(viewMatrix),
  ambient,activeLightCount,lights,shadows);
 return result;
}
`;
