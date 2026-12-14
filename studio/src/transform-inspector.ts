import type {Project, SceneNode} from './core';
import {transformField} from './editor-values';
import {hasLayoutTransforms} from './native-layout-tree';
import './transform-inspector.css';

const groups = ['position', 'scale', 'rotation'] as const;
const axes = ['x', 'y', 'z'] as const;
type Group = typeof groups[number];
type Axis = typeof axes[number];
type Fields = Record<string, unknown>;
type VectorEdit = Partial<Record<Group, readonly number[]>>;
type TransformBinding = {
  nodeId: string;
  model: string;
  cameraCanvas: boolean;
  layoutObject: boolean;
  value: (group: Group, axis: Axis) => number;
  patch: (edit: Partial<Record<Group, Partial<Record<Axis, number>>>>) => Fields;
};

/** The compiled scene reader resolves both inline transforms and older child components.
 * Retain the other eight values, including ones the display rounds. */
export function inspectorTransform(project: Project, node: SceneNode): TransformBinding | undefined {
  const preview = project.preview.nodes.find(item => item.id === node.id);
  const cube = node.model === 'revival.cube';
  if (!preview && !cube) return;
  const properties = JSON.parse(node.properties_json);
  const compiled = !!project.compiled_scenes?.[node.document];
  const source: Fields = {...properties.transform};
  if (compiled && !properties.transform && preview) {
    for (const group of groups) {
      axes.forEach((axis, i) => {
        source[transformField(group, axis, true)] = preview.transform[group][i];
      });
    }
  }
  return {
    nodeId: node.id,
    model: node.model,
    layoutObject:hasLayoutTransforms(project,node),
    cameraCanvas:node.model==='composition_model'&&[0,'camera_space'].includes(properties.spaceMode),
    value(group, axis) {
      const stored = cube ? properties[group]?.[axis] : source[transformField(group, axis, compiled)];
      return typeof stored === 'number' ? stored : (group === 'scale' ? 1 : 0);
    },
    patch(edit) {
      const result: Fields = {};
      const transform = {...source};
      for (const group of groups) {
        if (!edit[group]) continue;
        if (cube) result[group] = {...properties[group], ...edit[group]};
        else for (const axis of axes) {
          const value = edit[group]?.[axis];
          if (value !== undefined) transform[transformField(group, axis, compiled)] = value;
        }
      }
      return cube ? result : {transform};
    },
  };
}

export function gizmoTransformPatch(binding: TransformBinding, edit: VectorEdit): Fields | undefined {
  const changes: Partial<Record<Group, Partial<Record<Axis, number>>>> = {};
  for (const group of groups) {
    const vector = edit[group];
    if (!vector) continue;
    if (vector.length !== 3 || !vector.every(Number.isFinite)) return;
    changes[group] = {x:vector[0], y:vector[1], z:vector[2]};
  }
  return binding.patch(changes);
}

const toDisplay = (raw: number, group: Group) => group === 'rotation' ? raw * (180 / Math.PI) : raw;
const toStored = (value: number, group: Group) => group === 'rotation' ? value * (Math.PI / 180) : value;

function format(value: number) {
  return String(Number(value.toFixed(5)));
}

/** Evaluate numerical field input with normal operator precedence, without executing code. */
export function fieldNumber(text: string): number | undefined {
  const input = text.trim();
  if (!input || input.length > 256) return;
  const tokens = input.match(/(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|[a-zA-Z_][a-zA-Z_0-9]*|\S/g) ?? [];
  let i = 0;
  function atom(): number {
    const token = tokens[i++];
    if (token === '+') return atom();
    if (token === '-') return -atom();
    if (token === '(') {
      const n = sum();
      return tokens[i++] === ')' ? n : NaN;
    }
    if (token === 'pi') return Math.PI;
    if (Object.hasOwn(unaryFunctions, token) || token === 'atan2' || token === 'mod' || token === 'fmod') {
      if (tokens[i++] !== '(') return NaN;
      const arg = sum();
      if (Object.hasOwn(unaryFunctions, token)) return tokens[i++] === ')' ? unaryFunctions[token](arg) : NaN;
      if (tokens[i++] !== ',') return NaN;
      const second = sum();
      if (tokens[i++] !== ')') return NaN;
      return token === 'atan2' ? Math.atan2(arg, second) : arg % second;
    }
    return token && /^(?:\d|\.)/.test(token) ? Number(token) : NaN;
  }
  function product(): number {
    let n = atom();
    while (tokens[i] === '*' || tokens[i] === '/') {
      const operator = tokens[i++];
      const rhs = atom();
      n = operator === '*' ? n * rhs : rhs === 0 ? NaN : n / rhs;
    }
    return n;
  }
  function sum(): number {
    let n = product();
    while (tokens[i] === '+' || tokens[i] === '-') {
      const operator = tokens[i++];
      const rhs = product();
      n += operator === '+' ? rhs : -rhs;
    }
    return n;
  }
  const n = sum();
  return i === tokens.length && Number.isFinite(n) ? n : undefined;
}

// Names exposed by the stock v181 numeric field parser. Trigonometry in an
// expression uses radians even when the final Rotation field displays degrees.
const unaryFunctions: Record<string,(v:number)=>number> = {
  abs: Math.abs, fabs: Math.abs, acos: Math.acos, asin: Math.asin, atan: Math.atan,
  ceil: Math.ceil, cos: Math.cos, cosh: Math.cosh, exp: Math.exp, floor: Math.floor,
  log: Math.log, log10: Math.log10, sin: Math.sin, sinh: Math.sinh, sqrt: Math.sqrt,
  tan: Math.tan, tanh: Math.tanh,
};

export class TransformInspector {
  private binding?: TransformBinding;
  private patchButtons=new Map<Group,HTMLButtonElement>();
  private controls: {group: Group; axis: Axis; input: HTMLInputElement; expression?: {node: string; value: string; text: string}}[] = [];

  constructor(private host: HTMLElement, private apply: (nodeId: string, fields: Fields) => void) {
    for (const group of groups) {
      const row = document.createElement('div');
      row.className = 'scene-axis-row';
      const caption = document.createElement('span');
      caption.textContent = group[0].toUpperCase() + group.slice(1);
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', caption.textContent);
      row.append(caption);
      const arrow=document.createElement('button');
      arrow.className='transform-patch';arrow.type='button';arrow.textContent='→';arrow.hidden=true;
      this.patchButtons.set(group,arrow);
      caption.prepend(arrow);
      const vector = document.createElement('div');
      vector.className = 'scene-axis-values';
      for (const axis of axes) {
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'text';
        input.inputMode = 'decimal';
        input.spellcheck = false;
        input.autocomplete = 'off';
        input.setAttribute('role', 'spinbutton');
        input.setAttribute('aria-label', group + ' ' + axis);
        if (group === 'rotation') input.title = 'Rotation in degrees';
        const suffix = document.createElement('span');
        suffix.textContent = axis.toUpperCase();
        suffix.setAttribute('aria-hidden','true');
        label.append(input, suffix);
        vector.append(label);
        const control: typeof this.controls[number] = {group, axis, input};
        this.controls.push(control);
        let dirty = false;
        const restore = () => {
          if (this.binding) input.value = format(toDisplay(this.binding.value(group, axis), group));
        };
        const submit = (next?: number) => {
          if (!this.binding || input.disabled) return;
          const text = input.value;
          const savedDisplay = toDisplay(this.binding.value(group, axis), group);
          const value = next ?? fieldNumber(text);
          dirty = false;
          if (value === undefined || savedDisplay === value || (next === undefined && text === format(savedDisplay))) {
            restore();
            return;
          }
          const raw = toStored(value, group);
          control.expression = undefined;
          if (Number.isFinite(Math.fround(raw))) {
            this.apply(this.binding.nodeId, this.binding.patch({[group]:{[axis]:raw}}));
            const stored = format(toDisplay(this.binding.value(group, axis), group));
            if (next === undefined && text !== stored && Math.fround(raw) === Math.fround(this.binding.value(group, axis))) {
              control.expression = {node:this.binding.nodeId,value:stored,text};
            }
          }
          restore();
        };
        input.addEventListener('input', () => { dirty = true; });
        input.addEventListener('focus', () => {
          dirty = false;
          if (control.expression) input.value = control.expression.text;
          input.select();
        });
        input.addEventListener('blur', () => { if (dirty) submit(); else restore(); });
        input.addEventListener('keydown', event => {
          if (event.isComposing) return;
          if (event.key === 'Escape') {
            dirty = false;
            input.blur();
          } else if (event.key === 'Enter') {
            input.blur();
          } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            const value = fieldNumber(input.value);
            const step = event.ctrlKey ? 100 : event.altKey ? 0.1 : 1;
            if (value !== undefined) submit(Number((value + (event.key === 'ArrowUp' ? step : -step)).toFixed(5)));
          } else return;
          event.preventDefault();
          event.stopPropagation();
        });
      }
      row.append(vector);
      host.append(row);
    }
  }

  update(binding: TransformBinding | undefined,options?:ReadonlyMap<Group,{node?:SceneNode;wired:boolean}>,activate?:(group:Group)=>void) {
    this.binding = binding;
    this.host.hidden = !binding||binding.layoutObject;
    if (!binding||binding.layoutObject) return;
    for(const [group,button] of this.patchButtons){
      const entry=options?.get(group);
      button.hidden=!entry;button.dataset.created=String(!!entry?.node);
      button.title=(entry?.node?'Show ':'Create ')+group+' patch';
      button.setAttribute('aria-label',button.title);
      if(entry?.wired)button.title+=' · Controlled by the Patch Editor';
      button.onclick=()=>activate?.(group);
    }
    for (const control of this.controls) {
      const {group, axis, input} = control;
      const current = format(toDisplay(binding.value(group, axis), group));
      if (control.expression?.node !== binding.nodeId || control.expression.value !== current) control.expression = undefined;
      input.value = current;
      input.setAttribute('aria-valuenow', current);
      input.setAttribute('aria-valuetext', group === 'rotation' ? current + ' degrees' : current);
      if(options?.get(group)?.wired)input.title='Connected to a patch. Use the arrow to show it in the Patch Editor.';
      else if(group==='rotation')input.title='Rotation in degrees';
      else input.removeAttribute('title');
      input.disabled = !!options?.get(group)?.wired || binding.cameraCanvas || group === 'scale' && ['point_light_source_model','pointLightSource'].includes(binding.model);
    }
  }
}
