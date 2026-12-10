// v181 ShadingUtils + EnvironmentCoordinates, preserved under fixtures/shaders.
// Explicit float32 arithmetic follows the instruction order. GPU fusion and
// precision are not implied by this CPU implementation. Directions are supplied
// already normalized, as required by mapEquirectangularTexCoords.
const f = Math.fround;
const fromBits = bits => new Float32Array(new Uint32Array([bits]).buffer)[0];
const pi = fromBits(1078530011), halfPi = fromBits(1070141403);
const atanCoefficients = [3160202544,1030450517,1039682609,1044927689,1051360837,1065353143].map(fromBits);
const acosCoefficients = [3164171824,1033377319,1046033540,1070140836].map(fromBits);

export function sparkSafeAtan(y, x) {
  y = f(y); x = f(x);
  if (x === 0) return f(halfPi * (y === 0 ? 0 : y > 0 ? 1 : -1));
  const ax = Math.abs(x), ay = Math.abs(y);
  const ratio = f(Math.min(ax, ay) / Math.max(ax, ay));
  const squared = f(ratio * ratio), c = atanCoefficients;
  let a = f(f(c[0] * squared) + c[1]);
  a = f(f(a * squared) - c[2]);
  a = f(f(a * squared) + c[3]);
  a = f(f(a * squared) - c[4]);
  a = f(f(a * squared) + c[5]);
  let result = f(a * ratio);
  if (ay > ax) result = f(halfPi - result);
  if (x < 0) result = f(pi - result);
  if (y < 0) result = -result;
  return result;
}

export function sparkFastAcos(x) {
  x = f(x);
  const negative = x < 0 ? 1 : 0, a = Math.abs(x), c = acosCoefficients;
  let result = f(f(c[0] * a) + c[1]);
  result = f(f(result * a) - c[2]);
  result = f(f(result * a) + c[3]);
  result = f(result * f(Math.sqrt(f(1 - a))));
  result = f(result - f(f(2 * negative) * result));
  return f(f(negative * pi) + result);
}

export function sparkEnvironmentCoordinates(direction) {
  if (direction.length !== 3 || !direction.every(Number.isFinite) || Math.abs(direction[1]) > 1) {
    throw new RangeError('Expected a finite normalized direction');
  }
  return [f(sparkSafeAtan(direction[2], direction[0]) * fromBits(1042479491)),
    f(sparkFastAcos(direction[1]) * fromBits(1050868099))];
}
