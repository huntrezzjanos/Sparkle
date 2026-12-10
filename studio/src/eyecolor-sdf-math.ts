/** Evidence-backed Spark visual-shader SDF primitives.
 * Bodies sealed from Studio v181 SkSL templates
 * (rea-studio-shadersdf-function-bodies-2026-11-03 / codegen-owner).
 * Do not invent alternate iris formulas; extend only from new seals. */

export function approxManhattanVec2(x: number, y: number): number {
  return Math.max(Math.abs(x) + Math.abs(y), 0.0001);
}

export function safeLengthVec2(x: number, y: number): number {
  const m = approxManhattanVec2(x, y);
  const nx = x / m;
  const ny = y / m;
  return Math.hypot(nx, ny) * m;
}

export function safeNormalizeVec2(x: number, y: number): [number, number] {
  const m = approxManhattanVec2(x, y);
  const nx = x / m;
  const ny = y / m;
  const len = Math.hypot(nx, ny) || 1;
  return [nx / len, ny / len];
}

/** builtin.shaders.sdfCircle → {{{out0} = {safeLengthVec2}({in0}-{in1})-{in2};}} */
export function sdfCircle(
  px: number,
  py: number,
  cx: number,
  cy: number,
  radius: number,
): number {
  return safeLengthVec2(px - cx, py - cy) - radius;
}

function glslMod(x: number, y: number): number {
  return x - y * Math.floor(x / y);
}

/** vec4 {sdf_poly_dv}(vec2 p, float r, float n) — Studio uses atan(p.y,p.x). */
export function sdfPolyDv(
  px: number,
  py: number,
  r: number,
  n: number,
): [number, number, number, number] {
  const phi = Math.PI / n;
  const a = Math.abs(glslMod(Math.atan2(py, px), phi * 2) - phi);
  const plen = safeLengthVec2(px, py);
  const qx = Math.cos(a) * plen;
  const qy = Math.sin(a) * plen;
  const vx = Math.cos(phi) * r;
  const vy = Math.sin(phi) * r;
  return [qx - vx, qy - vy, vx, vy];
}

/** float {sdf_star_sharp}(vec2 p, float r, float R, float n) */
export function sdfStarSharp(
  px: number,
  py: number,
  r: number,
  R: number,
  n: number,
): number {
  const dv = sdfPolyDv(px, py, r, n);
  const [nx, ny] = safeNormalizeVec2(dv[3], R - dv[2]);
  return dv[0] * nx + dv[1] * ny;
}

/** sdfRotation template: mat2(c,s,-s,c) * (p-pivot) + pivot (GLSL column-major). */
export function sdfRotateAround(
  px: number,
  py: number,
  pivotX: number,
  pivotY: number,
  angleRad: number,
): [number, number] {
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  const dx = px - pivotX;
  const dy = py - pivotY;
  return [c * dx - s * dy + pivotX, s * dx + c * dy + pivotY];
}

export const EYECOLOR_SDF_MATH_NOTE =
  'Host SDF math ports Studio SkSL safeLengthVec2/sdfCircle/sdf_poly_dv/sdf_star_sharp/sdfRotation templates; full eyeColor component graph → diffuseTextureSlot executor still open.';
