import {sparkDefaultMultiplyGLSL} from './default-multiply-shader';

/** Shared light equation from the v181 DefaultMaterial128 fragment. */
export const sparkDirectLightGLSL=`
vec3 sparkDirectLight(vec3 direction,vec3 intensity,vec3 normal,vec3 view,
                      vec3 diffuseFactor,vec3 specularFactor,float shininess){
 vec3 reflected=reflect(-direction,normal);
 float nl=dot(direction,normal),rv=max(dot(reflected,view),0.0);
 vec3 diffuse=diffuseFactor*(intensity*max(nl,0.0));
 vec3 specular=specularFactor*(intensity*(pow(rv,shininess)*step(0.0,nl)));
 return diffuse+specular;
}
`;

/** Preserved v181 DefaultMaterial128, with explicit fragment-stage inputs.
 * This library does not choose live native specializations, pack source
 * uniforms, upload textures, or implement the final framebuffer conversion.
 */
export const sparkDefaultSurfaceGLSL=`
${sparkDefaultMultiplyGLSL}
struct SparkDefaultSample { vec4 value; bool present; };
struct SparkDefaultBasis { vec4 worldPosition; vec4 cameraPosition; vec3 normal; vec3 tangent; };
struct SparkDefaultMaterial { vec3 emission; vec3 ambientFactor; vec3 diffuseFactor; vec3 specularFactor; float shininess; };
struct SparkDefaultLight { vec3 direction; vec3 color; };
struct SparkDefaultResult { vec4 color; vec3 normal; vec3 view; SparkDefaultMaterial material; vec3 litColor; };
SparkDefaultSample sparkDefaultSampleTexture(int slot,vec2 uv);
vec3 sparkDefaultSafeNormalize(vec3 value){
 float scale=max((abs(value.x)+abs(value.y))+abs(value.z),0.0001);
 return normalize(value/scale);
}
SparkDefaultBasis sparkDefaultPrepareGeometry(vec4 position,vec3 normal,vec3 tangent,
 mat4 modelMatrix,mat4 modelViewMatrix,mat3 normalMatrix){
 return SparkDefaultBasis(modelMatrix*position,modelViewMatrix*position,
  normalize(normalMatrix*normal),normalize(mat3(modelViewMatrix)*tangent));
}
SparkDefaultMaterial sparkDefaultParameters(mat4 lighting,vec2 uv,int multiplyMode,out float alpha){
 SparkDefaultSample d=sparkDefaultSampleTexture(0,uv),m=sparkDefaultSampleTexture(1,uv);
 SparkDefaultSample s=sparkDefaultSampleTexture(4,uv),e=sparkDefaultSampleTexture(5,uv);
 vec4 diffuse=d.present?lighting[2]*d.value:lighting[2];
 if(m.present)diffuse=sparkDefaultMultiply(diffuse,m.value,multiplyMode);
 vec4 specular=s.present?lighting[3]*s.value:lighting[3];
 vec4 emission=e.present?lighting[0]*e.value:lighting[0];
 alpha=diffuse.a;
 // The retained ambient column is read but not used by materialMain128.
 return SparkDefaultMaterial(emission.rgb,diffuse.rgb,diffuse.rgb,specular.rgb,clamp(specular.a*100.0,1.0,100.0));
}
${sparkDirectLightGLSL}
vec3 sparkDefaultApplyLight(SparkDefaultLight light,float shadow,vec3 normal,vec3 view,SparkDefaultMaterial material){
 return sparkDirectLight(light.direction,light.color*shadow,normal,view,
   material.diffuseFactor,material.specularFactor,material.shininess);
}
vec3 sparkDefaultApplyLights(vec3 normal,vec3 view,SparkDefaultMaterial material,
 vec3 ambient,int count,SparkDefaultLight lights[4],float shadows[4]){
 vec3 color=material.emission+material.ambientFactor*ambient;
 for(int i=0;i<4;i++)if(count>i)color+=sparkDefaultApplyLight(lights[i],shadows[i],normal,view,material);
 return color;
}
vec2 sparkDefaultReflectionUV(vec3 normal,vec3 view){
 vec3 direction=reflect(-view,normal);
 float m=2.0*sqrt(2.0*(direction.z+1.0));
 return vec2(0.5)+vec2(direction.x,-direction.y)/m;
}
SparkDefaultResult sparkDefaultSurface(SparkDefaultBasis basis,mat4 lighting,vec2 uv,
 float handedness,vec3 normalScale,int multiplyMode,bool lightingEnabled,bool doubleSided,bool frontFacing,
 vec3 ambient,int count,SparkDefaultLight lights[4],float shadows[4]){
 float alpha;SparkDefaultMaterial material=sparkDefaultParameters(lighting,uv,multiplyMode,alpha);
 // ShadingUtils55 normalizes before AND after the fragment boundary.
 vec3 normal=normalize(basis.normal),tangent=normalize(basis.tangent);
 mat3 tbn=mat3(tangent,cross(normal,tangent)*handedness,normal);
 SparkDefaultSample normalMap=sparkDefaultSampleTexture(3,uv);
 if(normalMap.present)normal=normalize(tbn*((normalMap.value.rgb*2.0-1.0)*normalScale));
 if(doubleSided)normal=mix(-normal,normal,vec3(frontFacing?1.0:0.0));
 vec3 view=sparkDefaultSafeNormalize(-basis.cameraPosition.xyz);
 vec3 lit=lightingEnabled?sparkDefaultApplyLights(normal,view,material,ambient,count,lights,shadows):material.diffuseFactor;
 SparkDefaultSample reflective=sparkDefaultSampleTexture(2,sparkDefaultReflectionUV(normal,view));
 vec3 reflection=reflective.present?reflective.value.rgb:vec3(0.0);
 return SparkDefaultResult(vec4(lit+reflection,alpha),normal,view,material,lit);
}
`;
