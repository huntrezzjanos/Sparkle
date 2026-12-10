// PbrGltfAnalytical's original BRDF helpers, applyLight104 and contribution129.
// Requires material/layer structures and sparkGltfSafeNormalize. Light directions
// and colors come from the original LightData contract; source light decoding,
// attenuation, shadows and stage partition are upstream responsibilities.
export const sparkGltfDirectLightingGLSL = `
struct SparkGltfDirectLight { vec3 direction; vec3 color; };
vec3 sparkGltfDirectFresnel(vec3 f0,vec3 f90,float vDotH){
 float x=clamp(1.0-vDotH,0.0,1.0),x2=x*x,x4=x2*x2,x5=x4*x;
 return f0+(f90-f0)*x5;
}
float sparkGltfVisibilityGGX(float nl,float nv,float alpha){
 float a2=alpha*alpha;
 float ggxV=nl*sqrt((nv*nv)*(1.0-a2)+a2);
 float ggxL=nv*sqrt((nl*nl)*(1.0-a2)+a2);
 float ggx=ggxV+ggxL;
 return ggx>0.0?0.5/ggx:0.0;
}
float sparkGltfDistributionGGX(float nh,float alpha){
 float a2=alpha*alpha,f=(nh*nh)*(a2-1.0)+1.0;
 return a2/((3.1415927410125732*f)*f);
}
vec3 sparkGltfLambert(vec3 fresnel,vec3 color,float weight,bool specularEnabled){
 return specularEnabled?(1.0-fresnel*weight)*(color/3.1415927410125732):
  (1.0-fresnel)*(color/3.1415927410125732);
}
vec3 sparkGltfSpecularGGX(vec3 fresnel,float alpha,float nl,float nv,float nh,float weight,bool specularEnabled){
 float vis=sparkGltfVisibilityGGX(nl,nv,alpha),d=sparkGltfDistributionGGX(nh,alpha);
 return specularEnabled?((fresnel*weight)*vis)*d:(fresnel*vis)*d;
}
float sparkGltfSheenNumeric(float x,float alpha){
 float invAlpha=(1.0-alpha)*(1.0-alpha);
 float a=mix(21.5473,25.3245,invAlpha),b=mix(3.82987,3.32435,invAlpha);
 float c=mix(0.19823,0.16801,invAlpha),d=mix(-1.9776,-1.27393,invAlpha),e=mix(-4.32054,-4.85967,invAlpha);
 return (a/(1.0+b*pow(x,c))+d*x)+e;
}
float sparkGltfLambdaSheen(float cosine,float alpha){
 if(abs(cosine)<0.5)return exp(sparkGltfSheenNumeric(cosine,alpha));
 return exp(2.0*sparkGltfSheenNumeric(0.5,alpha)-sparkGltfSheenNumeric(1.0-cosine,alpha));
}
float sparkGltfVisibilitySheen(float nl,float nv,float alpha){
 float lambdas=(1.0+sparkGltfLambdaSheen(nv,alpha))+sparkGltfLambdaSheen(nl,alpha);
 return clamp(1.0/(lambdas*((4.0*nv)*nl)),0.0,1.0);
}
float sparkGltfDistributionCharlie(float alpha,float nh){
 float invR=1.0/alpha,sin2h=1.0-nh*nh;
 return ((2.0+invR)*pow(sin2h,invR*0.5))/6.2831854820251465;
}
vec3 sparkGltfSpecularSheen(vec3 color,float alpha,float nl,float nv,float nh){
 float d=sparkGltfDistributionCharlie(alpha,nh),vis=sparkGltfVisibilitySheen(nl,nv,alpha);
 return (color*d)*vis;
}
vec3 sparkGltfApplyLight(SparkGltfDirectLight light,float shadow,vec3 normal,
 vec3 clearcoatNormal,vec3 view,SparkGltfMaterialParameters p,SparkGltfLayers layers,
 bool specularEnabled,bool sheenEnabled,bool clearcoatEnabled){
 if(shadow==0.0)return vec3(0.0);
 float nl=max(dot(normal,light.direction),0.0),nv=max(dot(normal,view),0.0);
 // Original tests AND, not OR. Preserve the one-zero behavior.
 if(nl==0.0&&nv==0.0)return vec3(0.0);
 vec3 halfway=sparkGltfSafeNormalize(light.direction+view);
 float nh=max(dot(normal,halfway),0.0),vh=max(dot(view,halfway),0.0);
 vec3 fresnel=sparkGltfDirectFresnel(p.f0,vec3(1.0),vh);
 vec3 diffuse=sparkGltfLambert(fresnel,p.albedo,p.specularWeight,specularEnabled);
 float roughness=max(0.007921,p.alphaRoughness);
 vec3 specular=sparkGltfSpecularGGX(fresnel,roughness,nl,nv,nh,p.specularWeight,specularEnabled);
 vec3 sheen=vec3(0.0),coat=vec3(0.0);
 if(sheenEnabled)sheen=sparkGltfSpecularSheen(p.sheenColor,p.alphaSheenRoughness,nl,nv,nh);
 if(clearcoatEnabled){
  vec3 ccFresnel=sparkGltfDirectFresnel(vec3(p.clearcoatF0),vec3(1.0),vh);
  float ccNl=max(dot(clearcoatNormal,light.direction),0.0),ccNv=max(dot(clearcoatNormal,view),0.0);
  float ccNh=max(dot(clearcoatNormal,halfway),0.0);
  coat=sparkGltfSpecularGGX(ccFresnel,p.clearcoatRoughness*p.clearcoatRoughness,ccNl,ccNv,ccNh,1.0,specularEnabled)*ccNl;
 }
 vec3 radiance=diffuse+specular;
 if(sheenEnabled)radiance=radiance*layers.sheenAlbedoScale+sheen;
 radiance*=nl;
 if(clearcoatEnabled)radiance=radiance*(1.0-layers.clearcoatFresnel*p.clearcoat)+coat*p.clearcoat;
 return radiance*(light.color*shadow);
}
vec3 sparkGltfAnalyticalLighting(vec3 ambient,int activeLightCount,
 SparkGltfDirectLight lights[4],float shadows[4],vec3 normal,vec3 clearcoatNormal,vec3 view,
 SparkGltfMaterialParameters p,SparkGltfLayers layers,bool specularEnabled,bool sheenEnabled,bool clearcoatEnabled){
 vec3 result=p.albedo*ambient;
 // Original has four ordered, nested light checks. Count >4 still uses only four.
 for(int i=0;i<4;i++){
  if(activeLightCount<=i)break;
  result+=sparkGltfApplyLight(lights[i],shadows[i],normal,clearcoatNormal,view,p,layers,specularEnabled,sheenEnabled,clearcoatEnabled);
 }
 return result;
}
`;
