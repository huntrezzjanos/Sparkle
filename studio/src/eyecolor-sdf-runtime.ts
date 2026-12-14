/** Cache baked eyeColor SDF diffuse textures for viewport admit. */
import type {CompatibilityCore, Project} from './core';
import {bakeEyeColorSdfDiffuse, type EyeColorSdfBake, type Json} from './eyecolor-sdf-graph';
import {eyeColorPassThroughBindings} from './eyecolor-block-bindings';

export type EyeColorSdfTexture = EyeColorSdfBake & {key: string};

const cache = new Map<string, EyeColorSdfTexture>();

function hexBytes(dataHex: string, bytes: number): Uint8Array {
  if (dataHex.length !== bytes * 2 || !/^[0-9a-f]*$/.test(dataHex))
    throw new Error('Invalid packaged block document bytes.');
  const out = new Uint8Array(bytes);
  for (let i = 0; i < bytes; i++) out[i] = parseInt(dataHex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function walk(node: unknown, visit: (obj: Record<string, unknown>) => void): void {
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit);
    return;
  }
  if (!node || typeof node !== 'object') return;
  visit(node as Record<string, unknown>);
  const children = (node as Record<string, unknown>).children;
  if (Array.isArray(children)) for (const child of children) walk(child, visit);
}

export function eyeColorSdfTextureKey(project: Project, fileName: string): string {
  return `${project.package?.sha256 ?? project.source_sha256 ?? 'project'}:${fileName}`;
}

export function getEyeColorSdfTexture(key: string): EyeColorSdfTexture | undefined {
  return cache.get(key);
}

export function admitEyeColorSdfDiffuse(
  project: Project,
  fileName: string,
  compiled: Json,
  materialId: string,
): EyeColorSdfTexture | undefined {
  if (!project.package) return;
  const key = eyeColorSdfTextureKey(project, JSON.stringify([fileName, materialId]));
  const hit = cache.get(key);
  if (hit) return hit;
  const bake = bakeEyeColorSdfDiffuse(compiled, 128, {materialId});
  if (!bake || bake.unsupported.length) return;
  const texture = {...bake, key};
  cache.set(key, texture);
  return texture;
}

export const EYECOLOR_SDF_RUNTIME_NOTE =
  'Eyeball diffuse samples host-executed eyeColor SDF graph (sealed Studio math) via diffuseTextureSlot.';

/** Inline eyeColor graphs live in the main scene, with controls routed through
 * an explicitly linked pass-through block. Material IDs select the exact slot. */
export function admitInlineEyeColorSdfDiffuse(core:CompatibilityCore,project:Project,materialId:string):EyeColorSdfTexture|undefined{
  if(!project.package)return;
  const key=eyeColorSdfTextureKey(project,`main.json:${materialId}`),hit=cache.get(key);
  if(hit)return hit;
  try{
    const main=JSON.parse(project.source_documents['main.json'].original_json) as Json;
    const files = new Map<string, string | undefined>();
    walk(main, obj => {
      if (obj.modelName !== 'blockPrototype' || typeof obj.identifier !== 'string') return;
      const file = typeof obj.fileName === 'string' ? obj.fileName : undefined;
      files.set(obj.identifier, files.has(obj.identifier) ? undefined : file);
    });
    const decoded = new Map<string, Json | undefined>();
    const blockOutputs = eyeColorPassThroughBindings(main, {
      get(id) {
        const file = files.get(id);
        if (!file) return;
        if (!decoded.has(file)) {
          let document: Json | undefined;
          try {
            const asset = core.packageAssets(project.package!, [file])[file];
            if (asset) document = JSON.parse(new TextDecoder().decode(hexBytes(asset.data_hex, asset.bytes)));
          } catch { /* Other blocks may still have valid, independent ports. */ }
          decoded.set(file, document);
        }
        return decoded.get(file);
      },
    });
    const bake=bakeEyeColorSdfDiffuse(main,128,{materialId,blockOutputs});
    if(!bake||bake.unsupported.length)return;
    const texture={...bake,key};cache.set(key,texture);return texture;
  }catch{return;}
}
