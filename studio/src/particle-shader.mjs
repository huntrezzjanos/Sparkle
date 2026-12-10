// Original ParticleTransformer IR, words 440–1373. Packing is supplied by Rust.
// Billboard matrix selection and material composition belong to scene binding.
export const sparkParticleGLSL=`
struct SparkParticleVertex {
 vec4 position; vec3 normal; vec4 tangent; vec4 color;
 mat2 uvMatrix; vec2 uvOffset; vec4 uvTrim;
};
SparkParticleVertex sparkParticleVertex(vec4 records[6],mat4 billboard,
 vec4 localPosition,vec3 localNormal,vec4 localTangent) {
 vec4 o=records[0],p=records[1];
 float pCos=o.w,pSin=o.z;
 vec3 axis=records[5].xyz,axisCos=(1.0-pCos)*axis,axisSin=axis*pSin;
 mat3 R=mat3(
  vec3(pCos+axis.x*axisCos.x,axisSin.z+axis.x*axisCos.y,axis.x*axisCos.z-axisSin.y),
  vec3(axis.x*axisCos.y-axisSin.z,pCos+axis.y*axisCos.y,axisSin.x+axis.y*axisCos.z),
  vec3(axisSin.y+axis.x*axisCos.z,axis.y*axisCos.z-axisSin.x,pCos+axis.z*axisCos.z));
 mat3 BR=mat3(billboard)*R;
 mat4 posTr=mat4(vec4(BR[0],0.0),vec4(BR[1],0.0),vec4(BR[2],0.0),vec4(0,0,0,1));
 posTr[3]=billboard[3]+vec4(p.xyz,0.0);
 SparkParticleVertex v;
 v.position=posTr*vec4(localPosition.xyz*p.w,1.0);
 v.normal=normalize(BR*localNormal);
 v.tangent=vec4(normalize((posTr*vec4(localTangent.xyz,0.0)).xyz),localTangent.w);
 v.color=records[4];v.uvMatrix=mat2(records[2].xy,records[2].zw);
 v.uvOffset=o.xy;v.uvTrim=records[3];return v;
}
// ParticleColor's original exported function multiplies all four channels.
vec4 sparkParticleColor(vec4 color,vec4 particleColor){return color*particleColor;}
`;
