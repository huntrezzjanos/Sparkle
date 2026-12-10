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

  const unsupported = new Set<string>();
  const cache = new Map<string, unknown>();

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
    const inputs = Array.isArray(comp.inputs) ? comp.inputs : [];
    const port = inputs.find(
      (p) => p && typeof p === 'object' && !Array.isArray(p) && (p as Record<string, Json>).name === portName,
    ) as Record<string, Json> | undefined;
    const conn =
      port?.connection && typeof port.connection === 'object' && !Array.isArray(port.connection)
        ? (port.connection as Record<string, Json>)
        : undefined;
    if (!conn) return undefined;
    return evalRef(
      typeof conn.componentIdentifier === 'string' ? conn.componentIdentifier : undefined,
      typeof conn.portName === 'string' ? conn.portName : undefined,
      uv,
      seen,
    );
  };

  const evalComponent = (
    comp: Record<string, Json>,
    portName: string | undefined,
    uv: [number, number],
    seen: Set<string>,
  ): unknown => {
    const id = String(comp.identifier);
    const key = id + '|' + (portName || '') + '|' + uv[0].toFixed(4) + '|' + uv[1].toFixed(4);
    if (cache.has(key)) return cache.get(key);
    if (seen.has(id)) {
      unsupported.add('cycle:' + id);
      return 0;
    }
    const next = new Set(seen);
    next.add(id);
    const type = String(comp.type || '');
    const params = (parseMaybe(comp.parameters) as Record<string, unknown>) || {};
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
    } else if (type === 'builtin.variadicMathMul') {
      const a = inputVal(comp, 'value1', uv, next);
      const b = inputVal(comp, 'value2', uv, next);
      if (Array.isArray(a) || Array.isArray(b)) {
        const A = asVec4(a),
          B = asVec4(b);
        if (typeof a === 'number') out = B.map((x) => x * a);
        else if (typeof b === 'number') out = A.map((x) => x * b);
        else out = A.map((x, i) => x * B[i]);
      } else out = asNum(a) * asNum(b);
    } else if (type === 'builtin.variadicMathAdd') {
      const a = inputVal(comp, 'value1', uv, next);
      const b = inputVal(comp, 'value2', uv, next);
      if (Array.isArray(a) || Array.isArray(b)) {
        const A = asVec2(a),
          B = asVec2(b);
        out = [A[0] + B[0], A[1] + B[1]];
      } else out = asNum(a) + asNum(b);
    } else if (type === 'builtin.variadicMathDiv') {
      out = asNum(inputVal(comp, 'value1', uv, next)) / (asNum(inputVal(comp, 'value2', uv, next)) || 1e-12);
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
      const inputs = Array.isArray(comp.inputs) ? comp.inputs : [];
      const childPort = inputs.find(
        (p) => p && typeof p === 'object' && !Array.isArray(p) && (p as Record<string, Json>).name === 'in0',
      ) as Record<string, Json> | undefined;
      const conn =
        childPort?.connection && typeof childPort.connection === 'object' && !Array.isArray(childPort.connection)
          ? (childPort.connection as Record<string, Json>)
          : undefined;
      out = conn
        ? evalRef(
            typeof conn.componentIdentifier === 'string' ? conn.componentIdentifier : undefined,
            typeof conn.portName === 'string' ? conn.portName : undefined,
            [rx, ry],
            next,
          )
        : 0;
    } else if (type === 'builtin.shaders.sdfScale') {
      const pivot = asVec2(inputVal(comp, 'in1', uv, next));
      const scale = asVec2(inputVal(comp, 'in2', uv, next));
      const sx = scale[0] || 1e-12;
      const sy = scale[1] || 1e-12;
      const suv: [number, number] = [
        (uv[0] - pivot[0]) / sx + pivot[0],
        (uv[1] - pivot[1]) / sy + pivot[1],
      ];
      const inputs = Array.isArray(comp.inputs) ? comp.inputs : [];
      const childPort = inputs.find(
        (p) => p && typeof p === 'object' && !Array.isArray(p) && (p as Record<string, Json>).name === 'in0',
      ) as Record<string, Json> | undefined;
      const conn =
        childPort?.connection && typeof childPort.connection === 'object' && !Array.isArray(childPort.connection)
          ? (childPort.connection as Record<string, Json>)
          : undefined;
      const d = conn
        ? evalRef(
            typeof conn.componentIdentifier === 'string' ? conn.componentIdentifier : undefined,
            typeof conn.portName === 'string' ? conn.portName : undefined,
            suv,
            next,
          )
        : 0;
      out = asNum(d) * Math.min(Math.abs(sx), Math.abs(sy));
      if (Math.abs(sx - 1) > 1e-6 || Math.abs(sy - 1) > 1e-6) unsupported.add('sdfScale-nonunit-IQ');
    } else if (type === 'builtin.shaders.diffuseTextureSlot') {
      out = inputVal(comp, 'in0', uv, next);
    } else {
      unsupported.add(type);
      out = 0;
    }
    cache.set(key, out);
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
      cache.clear();
      const col = asVec4(evalComponent(slot, 'in0', [u, v], new Set()));
      peakMemoEntries=Math.max(peakMemoEntries,cache.size);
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
