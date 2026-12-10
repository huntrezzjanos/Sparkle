import {resolveEnvironmentBindings} from './environment-bindings.mjs';
import {loadEnvironmentPixels} from './environment-assets.mjs';

// Replay source edits on private documents; immutable originals remain identity.
export function environmentSourceDocuments(project, sourceHashes) {
  const documents = {};
  for (const [path, hash] of Object.entries(sourceHashes)) {
    const doc = project.source_documents[path];
    if (!doc || doc.original_sha256 !== hash) throw new Error('Environment preservation catalog does not match project: '+path);
    documents[path] = {content:JSON.parse(doc.original_json)};
  }
  // Replay the core's ordered, shallow property replacements on private copies.
  // Original documents remain the preservation identity even after authoring.
  for (const edit of project.edits ?? []) {
    if (!Object.hasOwn(documents, edit.document)) continue;
    let target = documents[edit.document].content;
    if (typeof edit.pointer !== 'string' || (edit.pointer !== '' && !edit.pointer.startsWith('/'))) {
      throw new Error('Invalid environment edit pointer');
    }
    for (const token of edit.pointer === '' ? [] : edit.pointer.slice(1).split('/')) {
      const key = token.replace(/~1/g, '/').replace(/~0/g, '~');
      if (!target || typeof target !== 'object' || !Object.hasOwn(target,key)) throw new Error('Environment edit target does not exist');
      target = target[key];
    }
    const values = JSON.parse(edit.properties_json);
    if (!target || typeof target !== 'object' || Array.isArray(target) || !values || typeof values !== 'object' || Array.isArray(values)) {
      throw new Error('Environment edit must target an object with object properties');
    }
    for (const [key,value] of Object.entries(values)) {
      if (['identifier','modelName','children'].includes(key)) throw new Error('Environment edit cannot change '+key);
      Object.defineProperty(target,key,{value,writable:true,enumerable:true,configurable:true});
    }
  }
  return documents;
}

// Bind a preservation catalog to immutable source documents before loading pixels.
// Returned data remains encoded and has no GPU resources to dispose.
export async function bindEnvironmentAssets(project, catalog, sourceHashes, baseUrl, fetcher = fetch) {
  if (catalog.schema !== 'spark-revival.environment-pixels/1' || catalog.layout !== 'rgba8-top-down-straight-encoded') {
    throw new Error('Unsupported environment pixel catalog');
  }
  const resolved = resolveEnvironmentBindings(environmentSourceDocuments(project,sourceHashes));
  const entries = new Map();
  for (const entry of catalog.textures) {
    if (entries.has(entry.document)) throw new Error('Duplicate environment catalog document');
    entries.set(entry.document,entry);
  }
  const cache = new Map();
  const materials = new Map();
  for (const material of resolved.materials) {
    const bindings = {};
    for (const [role, binding] of Object.entries(material.bindings)) {
      const entry = entries.get(binding.document);
      if (!entry || entry.assetLocator !== binding.assetLocator || entry.width !== binding.width ||
          entry.height !== binding.height || entry.colorEncoding !== binding.colorEncoding) {
        throw new Error('Environment catalog binding mismatch: '+binding.document);
      }
      let pixels = cache.get(entry.sha256);
      if (!pixels) {pixels=await loadEnvironmentPixels(entry,baseUrl,fetcher);cache.set(entry.sha256,pixels);}
      bindings[role] = {...binding,pixels};
    }
    materials.set(material.document,{...material,bindings});
  }
  return {materials,issues:resolved.issues,uniqueTextures:cache.size};
}
