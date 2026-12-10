// Recovered v181 ShadingUtils and EnvironmentCoordinates. WebGL2 highp required.
// Backend precision/fusion can differ from the CPU instruction interpreter.
export const sparkEnvironmentMathGLSL = `
float sparkSafeAtan(float y, float x) {
  float pi = uintBitsToFloat(1078530011u);
  float halfPi = uintBitsToFloat(1070141403u);
  if (x == 0.0) return halfPi * sign(y);
  float ax = abs(x), ay = abs(y);
  float ratio = min(ax, ay) / max(ax, ay);
  float squared = ratio * ratio;
  float a = uintBitsToFloat(3160202544u) * squared + uintBitsToFloat(1030450517u);
  a = a * squared - uintBitsToFloat(1039682609u);
  a = a * squared + uintBitsToFloat(1044927689u);
  a = a * squared - uintBitsToFloat(1051360837u);
  a = a * squared + uintBitsToFloat(1065353143u);
  float result = a * ratio;
  if (ay > ax) result = halfPi - result;
  if (x < 0.0) result = pi - result;
  if (y < 0.0) result = -result;
  return result;
}
float sparkFastAcos(float x) {
  float negative = x < 0.0 ? 1.0 : 0.0;
  float a = abs(x);
  float result = uintBitsToFloat(3164171824u) * a + uintBitsToFloat(1033377319u);
  result = result * a - uintBitsToFloat(1046033540u);
  result = result * a + uintBitsToFloat(1070140836u);
  result = result * sqrt(1.0 - a);
  result = result - (2.0 * negative) * result;
  return negative * uintBitsToFloat(1078530011u) + result;
}
vec2 sparkEnvironmentCoordinates(vec3 direction) {
  return vec2(sparkSafeAtan(direction.z, direction.x) * uintBitsToFloat(1042479491u),
              sparkFastAcos(direction.y) * uintBitsToFloat(1050868099u));
}
`;

// Recovered ColorDecoding RGBD/linear paths. Texture storage must retain encoded
// channels; RGBD division happens after filtering. The caller owns texture
// orientation, wrap/filter settings and the still-unverified mip chain.
export const sparkEnvironmentSamplingGLSL = sparkEnvironmentMathGLSL + `
vec4 sparkDecodeEnvironmentColor(vec4 encoded, bool rgbd) {
  return rgbd ? vec4(encoded.rgb / encoded.a, 1.0) : encoded;
}
vec4 sparkSampleEnvironmentLod(sampler2D image, mat3 transform, vec3 direction,
                               float normalizedLod, float maxLod, bool rgbd) {
  vec3 transformed = normalize(transform * direction);
  vec2 uv = sparkEnvironmentCoordinates(transformed);
  return sparkDecodeEnvironmentColor(textureLod(image, uv, normalizedLod * maxLod), rgbd);
}
`;

// PbrEnvironment function 75 (words 3294..3467), evaluated independently by
// tools/evaluate-pbr-environment-brdf.py. This is the analytic BRDF variant.
export const sparkEnvironmentBrdfGLSL = `
vec3 sparkEnvironmentBrdf(vec3 f0, float roughness, float ndotv) {
  vec4 c0 = vec4(-1.0, uintBitsToFloat(3168880558u), uintBitsToFloat(3205656216u), uintBitsToFloat(1018444120u));
  vec4 c1 = vec4(1.0, uintBitsToFloat(1026430075u), uintBitsToFloat(1065688760u), uintBitsToFloat(3173242634u));
  vec4 r = c0 * roughness + c1;
  float a004 = min(r.x * r.x, exp2(uintBitsToFloat(3239344865u) * ndotv)) * r.x + r.y;
  vec2 ab = vec2(uintBitsToFloat(3213172408u), uintBitsToFloat(1065688760u)) * a004 + r.zw;
  return f0 * ab.x + ab.y;
}
`;
