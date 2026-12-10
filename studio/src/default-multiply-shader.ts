/** DefaultMaterial IR 117–120, source enum order recovered at 148b6b150. */
export const sparkDefaultMultiplyGLSL=`
vec4 sparkDefaultMultiply(vec4 base,vec4 sampleValue,int mode){
 if(mode==0)return vec4(base.rgb*sampleValue.rgb,base.a);
 if(mode==1)return base*sampleValue;
 if(mode==2)return vec4(base.rgb,base.a*sampleValue.a);
 return vec4(base.rgb,base.a*(1.0-sampleValue.a));
}`;
