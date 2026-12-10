import {sparkEnvironmentBrdfGLSL} from './environment-shader.mjs';

// Preserved v181 PbrEnvironment functions 15/23/27/41/61/68/75/81/96/113/122.
// Texture callbacks return decoded values and preserve missing-value semantics.
// The host must select actual specialization/stage placement and supply the
// runtime lighting matrix. No feature-default or original GPU parity is implied.
export const sparkClassicPbrGLSL=sparkEnvironmentBrdfGLSL+`
struct SparkClassicSample { vec4 value; bool present; };
struct SparkClassicMaterial {
 vec3 emission; vec3 ambientFactor; vec3 diffuseFactor; vec3 specularFactor;
 float clampedRoughness; float originalRoughness; float occlusion; float alpha;
};
struct SparkClassicFlags {
 bool vertexLighting; bool bakedIbl; bool simpleAnalytic; bool vertexNormals; bool doubleSided;
};
struct SparkClassicLight { vec3 direction; vec3 color; };
vec3 sparkClassicSafeNormalize(vec3 value) {
 float scale=max((abs(value.x)+abs(value.y))+abs(value.z),0.0001);
 return normalize(value/scale);
}
SparkClassicMaterial sparkClassicMaterialParameters(mat4 lighting,SparkClassicSample baseSample,
 SparkClassicSample mrSample,SparkClassicSample occlusionSample,SparkClassicSample emissionSample,
 SparkClassicSample vertexColor) {
 vec4 base=baseSample.present?lighting[2]*baseSample.value:lighting[2];
 if(vertexColor.present)base*=vertexColor.value;
 float occlusion=occlusionSample.present?occlusionSample.value.r*lighting[3].r:lighting[3].r;
 float roughness=mrSample.present?mrSample.value.g*lighting[3].g:lighting[3].g;
 float metallic=mrSample.present?mrSample.value.b*lighting[3].b:lighting[3].b;
 vec4 emission=emissionSample.present?emissionSample.value*lighting[0]:lighting[0];
 SparkClassicMaterial p;
 p.emission=emission.rgb;p.alpha=base.a;p.occlusion=mix(1.0,occlusion,lighting[1].a);
 p.originalRoughness=roughness;p.clampedRoughness=max(roughness,uintBitsToFloat(1035355554u));
 p.specularFactor=mix(vec3(uintBitsToFloat(1025758986u)),base.rgb,vec3(metallic));
 p.diffuseFactor=mix(base.rgb*vec3(uintBitsToFloat(1064682127u)),vec3(0.0),vec3(metallic));
 p.ambientFactor=p.diffuseFactor;
 return p;
}
// Slots: base0, metallicRoughness1, occlusion2, combinedORM3, emissive4,
// normal5. Selection uses texture-object presence, before sampling/valueOr.
bool sparkClassicTexturePresent(int slot);
SparkClassicSample sparkClassicSampleTexture(int slot,vec2 uv,bool explicitLodZero);
SparkClassicSample sparkClassicReadTexture(int slot,vec2 uv,bool explicitLodZero) {
 if(!sparkClassicTexturePresent(slot))return SparkClassicSample(vec4(0.0),false);
 return sparkClassicSampleTexture(slot,uv,explicitLodZero);
}
SparkClassicMaterial sparkClassicMaterialFromTextures(mat4 lighting,vec2 uv,
 SparkClassicSample vertexColor,bool vertexLighting) {
 int mr=sparkClassicTexturePresent(1)?1:3;
 int occlusion=sparkClassicTexturePresent(2)?2:3;
 return sparkClassicMaterialParameters(lighting,
  sparkClassicReadTexture(0,uv,vertexLighting),sparkClassicReadTexture(mr,uv,vertexLighting),
  sparkClassicReadTexture(occlusion,uv,vertexLighting),sparkClassicReadTexture(4,uv,vertexLighting),vertexColor);
}
float sparkClassicVisibility(float a,float nl,float nv) {
 float a2=a*a;
 float iGL=nl+sqrt(a2+((1.0-a2)*nl)*nl);
 float iGV=nv+sqrt(a2+((1.0-a2)*nv)*nv);
 return 1.0/(iGL*iGV);
}
float sparkClassicDistribution(float a,float nh,vec3 nCrossH) {
 float t=a*nh,t2=dot(nCrossH,nCrossH),denominator=t*t+t2;
 float g=a/denominator;
 return min((g*g)*uintBitsToFloat(1050868099u),65500.0);
}
vec3 sparkClassicFresnel(vec3 f0,float vh) {
 float t=pow(1.0-vh,5.0);
 return t+f0*(1.0-t);
}
vec3 sparkClassicSimplifiedLight(SparkClassicLight light,float shadow,vec3 normal,
 vec3 view,SparkClassicMaterial p) {
 vec3 halfway=sparkClassicSafeNormalize(light.direction+view);
 float nl=dot(normal,light.direction),nh=dot(normal,halfway);
 float a=p.clampedRoughness*p.clampedRoughness;
 float n=2.0-1.9*p.clampedRoughness;
 vec3 spec=p.specularFactor*(n*pow(nh,min(1.0/(a*a),512.0)));
 vec3 diffuse=((vec3(1.0)-p.specularFactor)*p.diffuseFactor)/uintBitsToFloat(1078530011u);
 // The original does not clamp nl or nh in this specialization.
 return ((light.color*shadow)*nl)*(diffuse*p.occlusion+spec);
}
vec3 sparkClassicApplyLight(SparkClassicLight light,float shadow,vec3 normal,
 vec3 view,SparkClassicMaterial p,bool simpleAnalytic) {
 if(simpleAnalytic)return sparkClassicSimplifiedLight(light,shadow,normal,view,p);
 vec3 halfway=sparkClassicSafeNormalize(light.direction+view);
 float nl=max(dot(normal,light.direction),0.001),nv=max(dot(normal,view),0.001);
 float nh=max(dot(normal,halfway),0.0),vh=max(dot(view,halfway),0.0);
 vec3 nCrossH=cross(normal,halfway);float a=p.clampedRoughness*p.clampedRoughness;
 float visibility=sparkClassicVisibility(a,nl,nv),distribution=sparkClassicDistribution(a,nh,nCrossH);
 vec3 fresnel=sparkClassicFresnel(p.specularFactor,vh);
 vec3 diffuse=((vec3(1.0)-fresnel)*p.diffuseFactor)/uintBitsToFloat(1078530011u);
 vec3 specular=(fresnel*distribution)*visibility;
 return ((light.color*shadow)*nl)*(diffuse*p.occlusion+specular);
}
vec3 sparkClassicDirectLighting(vec3 ambient,int activeLightCount,SparkClassicLight lights[4],
 float shadows[4],vec3 normal,vec3 view,SparkClassicMaterial p,bool simpleAnalytic) {
 vec3 result=p.emission+p.ambientFactor*ambient;
 for(int i=0;i<4;i++){
  if(activeLightCount<=i)break;
  result+=sparkClassicApplyLight(lights[i],shadows[i],normal,view,p,simpleAnalytic);
 }
 return result;
}
// TextureEnv slots: mode0 sample, mode1 sampleNormalizedLod,
// mode2 sampleNormalizedLodVertex. The latter two consume normalized roughness.
SparkClassicSample sparkClassicSampleEnvironment(int slot,vec3 direction,float lod,int mode);
vec3 sparkClassicEnvironmentLighting(vec3 normal,vec3 view,SparkClassicMaterial p,
 mat3 viewMatrix,SparkClassicFlags flags) {
 vec3 reflected=reflect(-view,normal);
 vec3 wsReflected=sparkClassicSafeNormalize(reflected*viewMatrix);
 vec3 wsNormal=sparkClassicSafeNormalize(normal*viewMatrix);
 float nv=max(dot(normal,view),0.001);
 SparkClassicSample d=sparkClassicSampleEnvironment(0,wsNormal,0.0,flags.vertexLighting?2:0);
 SparkClassicSample s=sparkClassicSampleEnvironment(1,wsReflected,p.originalRoughness,flags.vertexLighting?2:1);
 vec3 diffuse=d.present?(p.diffuseFactor*p.occlusion)*d.value.rgb:vec3(0.0);
 vec3 brdf=flags.bakedIbl?p.specularFactor:sparkEnvironmentBrdf(p.specularFactor,p.clampedRoughness,nv);
 vec3 specular=s.present?brdf*s.value.rgb:vec3(0.0);
 return diffuse+specular;
}
`;
