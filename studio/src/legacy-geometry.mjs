// This compilation stage receives only an editable root and its own assets.
// Its outputs can be merged with the scene, texture and material compiler stages.
function group(root, model) {
  const matches = root.children.filter(child => child.modelName === model);
  if (matches.length !== 1) throw new Error(`Expected one authored ${model} group`);
  return matches[0];
}

function nodesUnder(node) {
  return [node, ...(node.children ?? []).flatMap(nodesUnder)];
}

function identity(node, modelName = node.modelName) {
  if (typeof node.identifier !== 'string' || typeof node.name !== 'string') {
    throw new Error(`Missing native identity for ${modelName}`);
  }
  return {modelName, identifier: node.identifier, name: node.name};
}

function byIdentifier(a, b) {
  return a.identifier < b.identifier ? -1 : a.identifier > b.identifier ? 1 : 0;
}

export function lowerV161Geometry(root, getAsset, contentMD5) {
  const bindings = projectV161GeometryBindings(root);
  const files = new Map();
  const prefabs = bindings.prefabs.map(prefab => {
    const bytes = getAsset(prefab.assetLocator);
    if (!bytes || bytes.length < 4 || new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0, true) !== 0x46546c67) {
      throw new Error(`Missing GLB ${prefab.assetLocator}`);
    }
    const digest = contentMD5(bytes);
    if (!/^[0-9a-f]{32}$/.test(digest)) throw new Error('Invalid GLB content hash');
    const fileName = digest + '.glb';
    files.set(fileName, bytes);
    return {...identity(prefab), descriptor: {modelName: 'externalAssetDescriptor'}, fileName};
  });
  return {...bindings, prefabs, files};
}

// Preview only needs authored IDs and surface bindings. Keep that path
// independent of GLB reads, hashing and archive creation.
export function projectV161GeometryBindings(root) {
  if (root.version?.prod !== 161) throw new Error('This stage accepts a v161 source document.');
  const scene = nodesUnder(group(root, 'scene'));
  const materials = new Set((group(root, 'materials').children ?? []).map(row => row.identifier));
  const prefabs = (group(root, 'prefabs').children ?? []).map(prefab => {
    if (prefab.modelName !== 'gltf' || prefab.excludeDuringExport || prefab.isExternalAsset || !prefab.assetLocator?.toLowerCase().endsWith('.glb')) {
      throw new Error(`Unsupported authored prefab ${prefab.name}`);
    }
    return prefab;
  }).sort(byIdentifier);

  const surfaceById = new Map();
  const faceExtractionById = new Map();
  const sceneIds = new Set(scene.map(row => row.identifier));
  for (const surface of scene.filter(row => row.modelName === 'surface')) {
    if (!surface.isMaterialIdentifierEnabled || !materials.has(surface.materialIdentifier) || surface.joints?.length || surface.children?.length || surfaceById.has(surface.identifier)) {
      throw new Error(`Unresolved native surface ${surface.identifier}`);
    }
    surfaceById.set(surface.identifier, {...identity(surface), joints: [], materialIdentifier: surface.materialIdentifier});
  }
  for (const texture of group(root, 'textures').children ?? []) {
    if (texture.modelName !== 'image_sourced_texture_model') continue;
    if (texture.copyMode !== 0 || !sceneIds.has(texture.sourceSceneObjectIdentifier)) throw new Error(`Unsupported image source ${texture.name}`);
    faceExtractionById.set(texture.identifier, {...identity(texture, 'souceImageRegionTexture'), sourceIdentifier: texture.sourceSceneObjectIdentifier});
  }
  return {prefabs, surfaceById, faceExtractionById};
}
