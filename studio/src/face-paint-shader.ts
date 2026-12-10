/** FacePaintMaterial main38, preserved v181 IR a2c6676f….
 * Uniform mapping and source texture binding are separate from this math.
 * Camera projection deliberately uses basePosition, not the deformed position.
 */
export const sparkFacePaintGLSL=`
vec2 sparkFacePaintCameraUv(mat4 modelVideo,vec4 basePosition,vec2 videoScale){
 vec4 p=modelVideo*basePosition;
 return (p.xy/p.w)*videoScale*0.5+0.5;
}
vec4 sparkFacePaintColor(vec4 cameraValue,vec4 diffuseValue,vec3 controls){
 float backgroundLuma=dot(cameraValue.rgb,vec3(0.299,0.587,0.114));
 float backgroundEffect=controls.x*mix(controls.z,backgroundLuma,controls.y);
 return vec4(diffuseValue.rgb*backgroundEffect,diffuseValue.a);
}
`;
