// Preserved v181 LightInputs18/39 and getters60..74, with LightData's exported
// member layouts. Uniform storage is chosen by the host; pack columns exactly as
// recovered. Light position/direction are already in the native camera space.
export const sparkLightInputsGLSL = `
struct SparkLight {
 vec3 intensity;
 vec4 position;
 vec3 direction;
 vec3 attenuation;
 vec2 spotConeCosCutoff;
};
struct SparkLightData { vec3 direction; vec3 color; };
SparkLight sparkUnpackLight(mat4 packedLight) {
 return SparkLight(packedLight[0].rgb,packedLight[1],packedLight[2].rgb,
  packedLight[3].rgb,vec2(packedLight[2].a,packedLight[3].a));
}
float sparkLightSafeLength(vec3 value) {
 // ShadingUtils48 scales before length to avoid overflow/underflow. This does
 // not clamp the returned distance; the exact zero vector still has length0.
 float m=max((abs(value.x)+abs(value.y))+abs(value.z),0.0001);
 return length(value/m)*m;
}
SparkLightData sparkLightData(SparkLight light,vec3 position) {
 vec3 toLight=light.position.xyz-position*light.position.w;
 float distance=sparkLightSafeLength(toLight);
 vec3 direction=toLight/distance;
 vec3 att=light.attenuation*vec3(1.0,distance,distance);
 float attenuation=1.0/((att.x+att.y)+att.z*att.z);
 if(light.spotConeCosCutoff.y>-1.0) {
  float cosAngle=dot(-direction,light.direction);
  attenuation*=smoothstep(light.spotConeCosCutoff.y,light.spotConeCosCutoff.x,cosAngle);
 }
 return SparkLightData(direction,light.intensity*attenuation);
}
vec4 sparkLightSpacePosition(mat4 shadowView,vec4 worldPosition) {
 // Native std::getLightSpacePosition performs no perspective divide here.
 return shadowView*worldPosition;
}
`;
