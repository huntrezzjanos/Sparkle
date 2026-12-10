/** Preserved v181 BlendShapeToWarpMap library, 1494fc8e0..1494fd04c.
 * The caller supplies the original undeformed and deformed positions under the
 * same MVP. This is a displacement-map producer, not a camera compositor.
 * Kept separate from the live renderer until processor routing is established.
 */
export const sparkFaceWarpGLSL=`
struct SparkFaceWarp { vec4 position; vec4 color; };
SparkFaceWarp sparkFaceWarp(mat4 mvp,vec4 base,vec4 distorted,
 float maskRed,bool maskPresent){
 vec4 basePosition2D=mvp*base;
 vec4 distortedPosition2D=mvp*distorted;
 vec3 displacement=basePosition2D.xyz/basePosition2D.w
                  -distortedPosition2D.xyz/distortedPosition2D.w;
 vec3 packedDisplacement=displacement*2.5+0.5;
 return SparkFaceWarp(distortedPosition2D,
  vec4(packedDisplacement,maskPresent?maskRed:0.0));
}
`;

/** v181 ImageWarp library, 1495076e0..149507d14. Samples are explicit so the
 * original optional-texture fallback can be tested independently of uploads.
 * The processor clears its map separately; an absent map is NOT neutral.
 */
export const sparkImageWarpGLSL=`
vec2 sparkImageWarpUV(vec2 uv,vec4 packedDisplacement,bool mapPresent){
 vec4 packed=mapPresent?packedDisplacement:vec4(0.0);
 return uv+(packed.xy-0.5)*0.20000000298023224;
}
vec4 sparkImageWarpColor(vec4 imageColor,bool imagePresent,
 vec4 packedDisplacement,bool mapPresent){
 vec4 packed=mapPresent?packedDisplacement:vec4(0.0);
 vec4 color=imagePresent?imageColor:vec4(0.0);
 return vec4(color.rgb,step(0.009999999776482582,packed.a));
}
`;
