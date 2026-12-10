import {sparkGltfLightingGLSL} from './gltf-lighting-shader.mjs';
import {sparkGltfMaterialBindingsGLSL} from './gltf-material-bindings.mjs';
import {sparkGltfDirectLightingGLSL} from './gltf-direct-lighting.mjs';

// Original material pipeline from uniform blocks through getter, parameters,
// layer attenuation, IBL, direct lights and emissive. Geometry, decoded texture
// callbacks, shadow values and feature selection remain caller responsibilities.
export const sparkGltfPipelineGLSL=sparkGltfLightingGLSL+
 sparkGltfMaterialBindingsGLSL+sparkGltfDirectLightingGLSL+`
struct SparkGltfPipelineResult {
 vec4 color;
 vec3 environment;
 vec3 direct;
};
SparkGltfPipelineResult sparkGltfMaterialLighting(mat4 lighting,mat4 extendedLighting,
 vec2 uv,SparkGltfSample vertexColor,bool vertexLighting,SparkGltfIblFlags flags,
 vec3 normal,vec3 clearcoatNormal,vec3 view,mat3 viewMatrix3x3,
 vec3 ambient,int activeLightCount,SparkGltfDirectLight lights[4],float shadows[4]) {
 SparkGltfMaterialInputs inputs=sparkGltfInputsFromLighting(lighting,extendedLighting,
  uv,vertexColor,vertexLighting,flags.specular,flags.sheen,flags.clearcoat);
 SparkGltfLightingResult r=sparkGltfEnvironmentLighting(inputs,flags,
  normal,clearcoatNormal,view,viewMatrix3x3);
 SparkGltfPipelineResult result;
 result.environment=r.environment;
 result.direct=sparkGltfAnalyticalLighting(ambient,activeLightCount,lights,shadows,
  normal,clearcoatNormal,view,r.material,r.layers,flags.specular,flags.sheen,flags.clearcoat);
 result.color=sparkGltfComposeColor(r,result.direct);
 return result;
}
`;
