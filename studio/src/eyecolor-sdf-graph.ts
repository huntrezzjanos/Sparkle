/** Execute packaged eyeColor visual-shader SDF graph → RGBA diffuse.
 * Uses sealed Studio formulas from eyecolor-sdf-math.ts. No invent bake. */

import {
  sdfCircle,
  sdfRotateAround,
  sdfStarSharp,
  EYECOLOR_SDF_MATH_NOTE,
} from './eyecolor-sdf-math';

export type Json = null | boolean | number | string | Json[] | {[k: string]: Json};
export type EyeGraphConnection={componentIdentifier:string;portName:string};
export type EyeGraphOptions={materialId?:string;blockOutputs?:ReadonlyMap<string,EyeGraphConnection>};

function walk(node: Json, visit: (obj: Record<string, Json>) => void): void {
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit);
    return;
  }
  if (!node || typeof node !== 'object') return;
  visit(node as Record<string, Json>);
  const children = (node as Record<string, Json>).children;
  if (Array.isArray(children)) for (const child of children) walk(child, visit);
}

function parseMaybe(s: unknown): unknown {
  if (typeof s !== 'string') return s ?? null;
  try {
    return JSON.parse(s);
  } catch {
    return s;
  }
}

function asVec4(v: unknown): [number, number, number, number] {
  if (Array.isArray(v) && v.length >= 3)
    return [Number(v[0]) || 0, Number(v[1]) || 0, Number(v[2]) || 0, v.length > 3 && Number.isFinite(Number(v[3])) ? Number(v[3]) : 1];
  if (typeof v === 'number') return [v, v, v, 1];
  return [0, 0, 0, 1];
}
function asNum(v: unknown): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (Array.isArray(v)) return Number(v[0]) || 0;
  return 0;
}
function asVec2(v: unknown): [number, number] {
  if (Array.isArray(v) && v.length >= 2) return [Number(v[0]) || 0, Number(v[1]) || 0];
  if (typeof v === 'number') return [v, v];
  return [0, 0];
}
const mathOperators = new Map<string, (left:number, right:number)=>number>([
  ['builtin.variadicMathAdd', (a,b) => a+b],
  ['builtin.variadicMathSub', (a,b) => a-b],
  ['builtin.variadicMathMul', (a,b) => a*b],
  ['builtin.variadicMathDiv', (a,b) => a/b],
  ['builtin.variadicMathMin', Math.min],
  ['builtin.variadicMathMax', Math.max],
]);

function combineNumeric(left:unknown, right:unknown, op:(a:number,b:number)=>number): number | number[] | undefined {
  if (typeof left === 'number' && typeof right === 'number') {
    const result = op(left,right);
    return Number.isFinite(result) ? result : undefined;
  }
  const a = Array.isArray(left) ? left : undefined, b = Array.isArray(right) ? right : undefined;
  const vector = a ?? b;
  if (!vector || vector.length < 2 || vector.length > 4 || (a && b && a.length !== b.length)) return;
  if (!(a ? a.every(Number.isFinite) : Number.isFinite(left)) || !(b ? b.every(Number.isFinite) : Number.isFinite(right))) return;
  const result = vector.map((_,i) => op(a ? a[i] : left as number, b ? b[i] : right as number));
  return result.every(Number.isFinite) ? result : undefined;
}

function mixV(a: unknown, b: unknown, t: unknown): [number, number, number, number] {
  const A = asVec4(a),
    B = asVec4(b),
    u = asNum(t);
  return [
    A[0] * (1 - u) + B[0] * u,
    A[1] * (1 - u) + B[1] * u,
    A[2] * (1 - u) + B[2] * u,
    A[3] * (1 - u) + B[3] * u,
  ];
}
function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.min(Math.max((x - e0) / (e1 - e0 + 1e-12), 0), 1);
  return t * t * (3 - 2 * t);
}

export type EyeColorSdfBake = {
  size: number;
  rgba: Uint8ClampedArray;
  unsupported: string[];
  peakMemoEntries: number;
  note: string;
};

export function bakeEyeColorSdfDiffuse(compiled: Json, size = 128, options:EyeGraphOptions={}): EyeColorSdfBake | undefined {
  const byId = new Map<string, Record<string, Json>>();
  const components: Record<string, Json>[] = [];
  walk(compiled, (o) => {
    if (typeof o.identifier === 'string') byId.set(o.identifier, o);
    if (o.modelName === 'component') components.push(o);
  });
  const slots = components.filter((c) => c.type === 'builtin.shaders.diffuseTextureSlot'&&
    (options.materialId===undefined||(parseMaybe(c.parameters) as Record<string,unknown>|null)?.materialId===options.materialId));
  if (slots.length!==1) return undefined;
  const slot=slots[0];
  const diffuseInputs = Array.isArray(slot.inputs) ? slot.inputs.filter(port =>
    port && typeof port === 'object' && !Array.isArray(port) && port.name === 'in0') : [];
  const diffuseInput = diffuseInputs[0];
  if (diffuseInputs.length !== 1 || !diffuseInput || typeof diffuseInput !== 'object'
      || Array.isArray(diffuseInput) || !diffuseInput.connection) return undefined;

  const unsupported = new Set<string>();
  type Component = Record<string, Json>;
  type UV = [number, number];
  const sampled = new Map<UV, Map<Component, unknown>>();
  const uniformValues = new Map<Component, unknown>();
  let sampledEntries = 0;
  // Parameters are fixed across the whole image. Decode each JSON record once.
  const parameters=new Map(components.map(c=>[c,(parseMaybe(c.parameters) as Record<string,unknown>)||{}]));
  const connections = new Map<Component, Map<string, EyeGraphConnection>>();
  for (const component of components) {
    const inputs = new Map<string, EyeGraphConnection>();
    for (const port of Array.isArray(component.inputs) ? component.inputs : []) {
      if (!port || typeof port !== 'object' || Array.isArray(port) || typeof port.name !== 'string') continue;
      const edge = port.connection;
      if (!edge || typeof edge !== 'object' || Array.isArray(edge) || typeof edge.componentIdentifier !== 'string') continue;
      if (inputs.has(port.name)) continue;
      inputs.set(port.name,{componentIdentifier:edge.componentIdentifier,portName:String(edge.portName ?? '')});
    }
    connections.set(component, inputs);
  }

  const resolveRef = (fromId: string | undefined) => {
    if (!fromId) return null;
    const id = fromId.startsWith('stub:') ? fromId.slice(5) : fromId;
    return byId.get(fromId) || byId.get(id) || null;
  };
  const constValue = (obj: Record<string, Json> | null) => {
    if (!obj) return undefined;
    const params = parseMaybe(obj.parameters) as Record<string, unknown> | null;
    if (params && typeof params === 'object' && 'value' in params) return params.value;
    if (obj.defaultValue !== undefined) return obj.defaultValue;
    if (obj.value !== undefined) return obj.value;
    return undefined;
  };

  // Only SDF geometry samples UV. Trace the remaining inputs once so artist
  // controls, color mixes and other spatially constant branches run once per bake.
  const uniform = new Map<Component, boolean>();
  function isUniform(node: Component | null): boolean {
    if (!node || node.modelName !== 'component') return true;
    if (uniform.has(node)) return uniform.get(node)!;
    uniform.set(node, false); // a cycle cannot be folded
    if (String(node.type).startsWith('builtin.shaders.sdf')) return false;
    const alias = options.blockOutputs?.get(String(node.identifier));
    const edges = node.type === 'builtin.blockOutputOutside' && alias
      ? [alias] : connections.get(node)!.values();
    for (const edge of edges) if (!isUniform(resolveRef(edge.componentIdentifier))) return false;
    uniform.set(node, true);
    return true;
  }

  const evalRef = (
    fromId: string | undefined,
    fromPort: string | undefined,
    uv: [number, number],
    seen: Set<string>,
  ): unknown => {
    const obj = resolveRef(fromId);
    if (!obj) {
      unsupported.add('missing:' + fromId);
      return 0;
    }
    if (obj.modelName === 'component') return evalComponent(obj, fromPort, uv, seen);
    const v = constValue(obj);
    if (v !== undefined) return v;
    unsupported.add('const:' + String(obj.identifier));
    return 0;
  };

  const inputVal = (
    comp: Record<string, Json>,
    portName: string,
    uv: [number, number],
    seen: Set<string>,
  ) => {
    const edge = connections.get(comp)?.get(portName);
    if (!edge) {
      unsupported.add('missing-input:' + comp.identifier + ':' + portName);
      return undefined;
    }
    return evalRef(edge.componentIdentifier, edge.portName, uv, seen);
  };

  const evalComponent = (
    comp: Record<string, Json>,
    portName: string | undefined,
    uv: [number, number],
    seen: Set<string>,
  ): unknown => {
    const id = String(comp.identifier);
    // The supported components each implement a single output. Sharing a UV
    // tuple means the whole branch is evaluated at the same sample position.
    let cache = isUniform(comp) ? uniformValues : sampled.get(uv);
    if (!cache) {
      cache = new Map();
      sampled.set(uv, cache);
    }
    if (cache.has(comp)) return cache.get(comp);
    if (seen.has(id)) {
      unsupported.add('cycle:' + id);
      return 0;
    }
    const next = seen;
    next.add(id);
    const type = String(comp.type || '');
    const params = parameters.get(comp)!;
    let out: unknown = 0;

    if(type==='builtin.blockOutputOutside'){
      const source=options.blockOutputs?.get(id);
      if(source)out=evalRef(source.componentIdentifier,source.portName,uv,next);
      else unsupported.add('unbound-block-output:'+id);
    } else if (
      type === 'builtin.constantScalarSignal' ||
      type === 'builtin.constantVec2Signal' ||
      type === 'builtin.constantVec4Signal' ||
      type === 'builtin.constantBoolSignal'
    ) {
      out = type==='builtin.constantBoolSignal'?(params.value===true||params.value==='true'):params.value;
    } else if (type === 'builtin.blockInputInside') {
      out = params.value;
      if (params.type === 'Boolean') out = params.value === true || params.value === 'true';
    } else if (mathOperators.has(type)) {
      const op = mathOperators.get(type)!;
      const ports = connections.get(comp)!;
      const count = params.inputsCount ?? ports.size;
      if (typeof count !== 'number' || count < 2 || !Number.isInteger(count) || count !== ports.size) {
        unsupported.add('invalid-input-count:' + id);
      } else {
        out = inputVal(comp,'value1',uv,next);
        for (let i=2; i<=count; i++) {
          out = combineNumeric(out,inputVal(comp,'value'+i,uv,next),op);
          if (out === undefined) {
            unsupported.add('invalid-operands:' + id);
            break;
          }
        }
      }
    } else if (type === 'builtin.mathMix') {
      out = mixV(inputVal(comp, 'left', uv, next), inputVal(comp, 'right', uv, next), inputVal(comp, 'third', uv, next));
    } else if (type === 'builtin.mathSmoothStep') {
      out = smoothstep(
        asNum(inputVal(comp, 'right', uv, next)),
        asNum(inputVal(comp, 'third', uv, next)),
        asNum(inputVal(comp, 'left', uv, next)),
      );
    } else if (type === 'builtin.mathToRange') {
      const t = asNum(inputVal(comp, 'left', uv, next));
      const mn = asNum(inputVal(comp, 'right', uv, next));
      const mx = asNum(inputVal(comp, 'third', uv, next));
      out = mn + t * (mx - mn);
    } else if (type === 'builtin.IfThenElseOperator') {
      out = inputVal(comp, 'condition', uv, next)
        ? inputVal(comp, 'then', uv, next)
        : inputVal(comp, 'else', uv, next);
    } else if (type === 'builtin.2DPointPack') {
      out = [asNum(inputVal(comp, 'x', uv, next)), asNum(inputVal(comp, 'y', uv, next))];
    } else if (type === 'builtin.shaders.sdfCircle') {
      const c = asVec2(inputVal(comp, 'in0', uv, next));
      const r = asNum(inputVal(comp, 'in1', uv, next));
      out = sdfCircle(uv[0], uv[1], c[0], c[1], r);
    } else if (type === 'builtin.shaders.sdfStar') {
      const c = asVec2(inputVal(comp, 'in0', uv, next));
      const r = asNum(inputVal(comp, 'in1', uv, next));
      const R = asNum(inputVal(comp, 'in2', uv, next));
      const n = asNum(inputVal(comp, 'in3', uv, next));
      out = sdfStarSharp(uv[0] - c[0], uv[1] - c[1], r, R, n);
    } else if (type === 'builtin.shaders.sdfRotation') {
      const pivot = asVec2(inputVal(comp, 'in1', uv, next));
      const angle = (asNum(inputVal(comp, 'in2', uv, next)) * Math.PI) / 180;
      const [rx, ry] = sdfRotateAround(uv[0], uv[1], pivot[0], pivot[1], -angle);
      out = inputVal(comp, 'in0', [rx, ry], next);
    } else if (type === 'builtin.shaders.sdfScale') {
      const pivot = asVec2(inputVal(comp, 'in1', uv, next));
      const scale = asVec2(inputVal(comp, 'in2', uv, next));
      const sx = scale[0] || 1e-12;
      const sy = scale[1] || 1e-12;
      const suv: [number, number] = [
        (uv[0] - pivot[0]) / sx + pivot[0],
        (uv[1] - pivot[1]) / sy + pivot[1],
      ];
      const d = inputVal(comp, 'in0', suv, next);
      out = asNum(d) * Math.min(Math.abs(sx), Math.abs(sy));
      // Uniform resizing multiplies all signed distances by the same factor.
      // Anisotropic scaling needs the local surface normal for exact distances.
      if (!scale[0] || !scale[1] || Math.abs(Math.abs(sx)-Math.abs(sy))>1e-6) unsupported.add('sdfScale-nonuniform');
    } else if (type === 'builtin.shaders.diffuseTextureSlot') {
      out = inputVal(comp, 'in0', uv, next);
    } else {
      unsupported.add(type);
      out = 0;
    }
    seen.delete(id);
    cache.set(comp, out);
    if (cache !== uniformValues) sampledEntries++;
    return out;
  };

  const rgba = new Uint8ClampedArray(size * size * 4);
  let peakMemoEntries=0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;
      // Graph evaluation is pure for each texel. Keep reuse within its DAG,
      // without retaining every intermediate from the entire texture on mobile.
      sampled.clear();
      sampledEntries = 0;
      const col = asVec4(evalComponent(slot, 'in0', [u, v], new Set()));
      peakMemoEntries=Math.max(peakMemoEntries,uniformValues.size + sampledEntries);
      const i = (y * size + x) * 4;
      rgba[i] = Math.max(0, Math.min(255, Math.round(col[0] * 255)));
      rgba[i + 1] = Math.max(0, Math.min(255, Math.round(col[1] * 255)));
      rgba[i + 2] = Math.max(0, Math.min(255, Math.round(col[2] * 255)));
      rgba[i + 3] = Math.max(0, Math.min(255, Math.round(col[3] * 255)));
    }
  }
  return {
    size,
    rgba,
    unsupported: [...unsupported].sort(),
    peakMemoEntries,
    note: EYECOLOR_SDF_MATH_NOTE + ' Graph executor fills eyeball diffuseTextureSlot.',
  };
}

export const EYECOLOR_SDF_GRAPH_NOTE =
  'Host executes packaged eyeColor SDF/mix/smoothstep graph into eyeball diffuse using sealed Studio SkSL math.';
