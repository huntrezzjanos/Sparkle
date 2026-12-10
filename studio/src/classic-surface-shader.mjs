import {sparkClassicPbrGLSL} from './classic-pbr-shader.mjs';
import {sparkClassicGeometryGLSL} from './classic-geometry-shader.mjs';
import {sparkLightInputsGLSL} from './light-inputs-shader.mjs';

// Reconstructed classic materialMain217, with explicit geometry stage boundary.
// Source lights, shadow sampling, raster interpolation and specialization are
// host inputs. The packed variant connects preserved LightInputs18/39 directly.
export const sparkClassicSurfaceGLSL=sparkClassicPbrGLSL+sparkClassicGeometryGLSL+sparkLightInputsGLSL+`
struct SparkClassicSurfaceResult {
 vec4 color; vec3 direct; vec3 environment; vec3 normal; vec3 view;
 SparkClassicMaterial material;
};
SparkClassicSurfaceResult sparkClassicSurface(SparkClassicBasis basis,mat4 lighting,
 vec2 uv,SparkClassicSample vertexColor,float handedness,float normalScale,bool frontFacing,
 SparkClassicFlags flags,mat4 viewMatrix,vec3 ambient,int count,SparkClassicLight lights[4],float shadows[4]) {
 SparkClassicSurfaceResult r;
 r.material=sparkClassicMaterialFromTextures(lighting,uv,vertexColor,flags.vertexLighting);
 r.view=sparkClassicSafeNormalize(-basis.cameraPosition.xyz);
 r.normal=sparkClassicNormal(sparkClassicTbn(basis,handedness,flags),uv,normalScale,frontFacing,flags);
 r.direct=sparkClassicDirectLighting(ambient,count,lights,shadows,r.normal,r.view,r.material,flags.simpleAnalytic);
 r.environment=sparkClassicEnvironmentLighting(r.normal,r.view,r.material,mat3(viewMatrix),flags);
 r.color=vec4(r.direct+r.environment,r.material.alpha);
 return r;
}
SparkClassicSurfaceResult sparkClassicSceneSurface(SparkClassicBasis basis,mat4 lighting,
 vec2 uv,SparkClassicSample vertexColor,float handedness,float normalScale,bool frontFacing,
 SparkClassicFlags flags,mat4 viewMatrix,vec3 ambient,int count,mat4 packedLights[4],float shadows[4]) {
 SparkClassicLight lights[4];
 for(int i=0;i<4;i++){
  lights[i]=SparkClassicLight(vec3(0.0),vec3(0.0));
  if(count>i){
   SparkLightData light=sparkLightData(sparkUnpackLight(packedLights[i]),basis.cameraPosition.xyz);
   lights[i]=SparkClassicLight(light.direction,light.color);
  }
 }
 return sparkClassicSurface(basis,lighting,uv,vertexColor,handedness,normalScale,frontFacing,
  flags,viewMatrix,ambient,count,lights,shadows);
}
`;
