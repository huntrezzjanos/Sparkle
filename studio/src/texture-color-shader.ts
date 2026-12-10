/** Preserved texture-color-decode.spv. This runs after texture sampling and
 * any GPU storage conversion. Native sRGB uses pow(2.2), not piecewise sRGB. */
export const sparkTextureColorGLSL=`
vec4 sparkDecodePremultiplied(vec4 c){
  return vec4(min(c.rgb/max(c.a,0.001),vec3(1.0)),c.a);
}
vec4 sparkDecodeSrgb(vec4 c){
  return vec4(min(pow(c.rgb,vec3(2.2)),vec3(1.0)),c.a);
}
vec4 sparkTextureColor(vec4 c,int mode){
  if(mode==4)return vec4(c.rgb/c.a,1.0);
  if(mode==3)return sparkDecodePremultiplied(sparkDecodeSrgb(c));
  if(mode==2)return sparkDecodeSrgb(c);
  if(mode==1)return sparkDecodePremultiplied(c);
  return c;
}
`;
