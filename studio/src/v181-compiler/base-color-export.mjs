import {applyEdits, modify} from './chunk-B656ZNZK.mjs';
import {unzipSync, zipSync} from './chunk-V2LPM7AP.mjs';

const decoder = new TextDecoder('utf-8', {fatal: true});
const encoder = new TextEncoder();
const edit = (text, path, value) => applyEdits(text, modify(text, path, value, {}));

/** Lower isolated RGB + product of two image alpha signals into native
 * texture, swizzle, multiply, RGBA pack, and base-color slot components.
 * Each channel remains sampled at runtime with the saved texture's sampler.
 */
export function prepareBaseColorExport(saved) {
  if (saved.extension !== 'arprojpkg') return;
  const members = unzipSync(saved.bytes);
  const mains = Object.keys(members).filter(name => /\.arproj$/i.test(name));
  if (mains.length !== 1) return;
  const main = mains[0], bytes = members[main];
  const inner = bytes[0] === 80 && bytes[1] === 75 ? unzipSync(bytes) : undefined;
  const text = decoder.decode(inner?.['main.json'] ?? bytes), root = JSON.parse(text);
  if (![171,178].includes(root.version?.prod)) return;
  const graph = root.visual_programming;
  if (!Array.isArray(graph?.patches) || !Array.isArray(graph.connections) || !Array.isArray(graph.graphs)) return;
  if (!Array.isArray(root.children) ||
      graph.patches.some(patch => typeof patch?.identifier !== 'string') ||
      graph.connections.some(wire => typeof wire?.toPatch !== 'string' || typeof wire.fromPatch !== 'string') ||
      graph.graphs.some(group => !Array.isArray(group?.subpatches))) return;
  const patches = new Map(graph.patches.map(patch => [patch.identifier, patch]));
  if (patches.size !== graph.patches.length) return;
  const only = rows => rows.length === 1 ? rows[0] : undefined;
  const section = model => only(root.children.filter(row => row.modelName === model))?.children ?? [];
  const remove = new Set(), components = [], textures = new Set(), slots = new Set();
  const input = (id, tag) => only(graph.connections.filter(wire => wire.toPatch === id && wire.toPort === tag));
  const record = (rows, id, model) => only(rows.filter(row => row.identifier === id && row.modelName === model));
  for (const sink of patches.values()) {
    if (sink.modelName !== 'consumer_patch_model' || sink.objectProperty !== 8) continue;
    const material = record(section('materials'), sink.object, 'metallicRoughnessPbrMaterial');
    if (!material || typeof material.name !== 'string' || slots.has(material.identifier)) continue;
    const sinkEdge = input(sink.identifier, '1'), pack = patches.get(sinkEdge?.fromPatch);
    if (sinkEdge?.fromPort !== '100' || pack?.templateId !== 'builtin.group.pack' || pack.variantInfo !== 13) continue;
    const rgb = input(pack.identifier, '1'), w = input(pack.identifier, '2'), mul = patches.get(w?.fromPatch);
    if (rgb?.fromPort !== '1' || w?.fromPort !== '100' || mul?.templateId !== 'builtin.variadicMathMul' ||
        mul.variantInfo !== 0 || mul.variadicInfo?.input !== 2) continue;
    const left = input(mul.identifier, '1'), right = input(mul.identifier, '2');
    if (left?.fromPort !== '5' || right?.fromPort !== '5') continue;
    const producers = [rgb, left, right].map(edge => patches.get(edge.fromPatch));
    const images = producers.map(row => row?.modelName === 'producer_patch_model' && record(section('textures'), row.object, 'texture'));
    if (images.some(row => !row || typeof row.name !== 'string')) continue;
    const ids = new Set([sink, pack, mul, ...producers].map(row => row.identifier));
    if ([...ids].some(id => remove.has(id) || patches.get(id).values?.length)) continue;
    const edges = new Set([sinkEdge, rgb, w, left, right]);
    if (graph.connections.some(edge => (ids.has(edge.fromPatch) || ids.has(edge.toPatch)) && !edges.has(edge))) continue;
    if (!graph.graphs.some(group => Array.isArray(group.subpatches) && [...ids].every(id => group.subpatches.includes(id)))) continue;

    const add = (suffix, type, params, connections = {}) => {
      const id = sink.identifier + '~' + suffix;
      components.push({
        modelName: 'component', identifier: id, name: id, type: 'builtin.' + type,
        parameters: JSON.stringify(params),
        inputs: Object.entries(connections).map(([name, [componentIdentifier, portName]]) => ({
          modelName: 'inputPort', identifier: id + '&' + name, name,
          connection: {modelName: 'connection', componentIdentifier, portName},
        })),
      });
      return id;
    };
    const textureIds = new Map();
    for (const image of images) {
      if (!textureIds.has(image.identifier)) {
        textureIds.set(image.identifier, add('texture' + textureIds.size, 'shaders.texture', {
          textureId: image.identifier, textureName: image.name,
        }));
      }
      textures.add(image.identifier);
    }
    const swizzle = (image, suffix, channel) => {
      const selector = add(suffix + 'selector', 'constantStringSignal', {value: channel});
      return [add(suffix, 'shaders.vectorSwizzler', {}, {
        in0: [textureIds.get(image.identifier), 'out0'], in1: [selector, 'signal'],
      }), 'out0'];
    };
    const alpha = add('multiply', 'binaryScalarMulOperator', {}, {
      left: swizzle(images[1], 'leftAlpha', 'a'), right: swizzle(images[2], 'rightAlpha', 'a'),
    });
    const rgba = add('rgba', 'vec4Pack', {}, {
      x: swizzle(images[0], 'red', 'x'), y: swizzle(images[0], 'green', 'y'),
      z: swizzle(images[0], 'blue', 'z'), w: [alpha, 'result'],
    });
    add('baseColor', 'shaders.baseColorTextureSlot', {
      materialId: material.identifier, materialName: material.name, textureSlotName: 'baseColorTexture',
    }, {in0: [rgba, 'vec4']});
    for (const id of ids) remove.add(id);
    slots.add(material.identifier);
  }
  if (!components.length) return;
  const reducedGraph = {
    ...graph,
    patches: graph.patches.filter(row => !remove.has(row.identifier)),
    connections: graph.connections.filter(row => !remove.has(row.fromPatch) && !remove.has(row.toPatch)),
    graphs: graph.graphs.map(group => ({
      ...group, subpatches: group.subpatches.filter(id => !remove.has(id)),
    })),
  };
  let reduced = edit(text, ['visual_programming'], reducedGraph);
  const textureGroup = root.children.findIndex(row => row.modelName === 'textures');
  const exportGroup = root.children.findIndex(row => row.modelName === 'exportConfig');
  const textureRows = section('textures'), settings = section('exportConfig');
  const environments = new Map(textureRows.filter(row => row.modelName === 'environment_texture_model')
    .map(row => [row.identifier, row]));
  // The stock asset uses lossless internal RGBD environment maps. The native
  // compiler accepts their named form. Keep compressed or custom profiles on
  // the general exporter, which can reject them until their mapping is known.
  textureRows.forEach((row, index) => {
    const env = environments.get(row.sourceIdentifier);
    if (row.modelName !== 'texture' || !env ||
        !['previewEnvironmentTextureIdentifier', 'diffuseEnvironmentTextureIdentifier', 'specularEnvironmentTextureIdentifier']
          .some(key => env[key] === row.identifier) ||
        row.isExternalAsset !== false || row.coordMapping !== 1 || row.targetSize !== 4 ||
        row.alphaPremultiplicationMode !== 1 || ![0, 2].includes(row.colorEncoding) ||
        ![1, 3].includes(row.filter) || row.uWrapMode !== 1 || row.vWrapMode !== 0 ||
        row.hasOfflineMipmaps !== false || row.excludeFromPackage !== false ||
        !/^[a-f0-9]{30,32}\.png$/i.test(row.assetLocator ?? '') ||
        !Array.isArray(row.exportConfigurations)) return;
    const configs = row.exportConfigurations.map(id => only(settings.filter(item => item.identifier === id)));
    if (configs.length !== 3 || configs.some(item => !item || item.modelName !== 'textureExportConfig' ||
        item.accuracy !== 1 || item.active !== true || item.compressionFormat !== 0 || item.maxResolution !== 0 ||
        item.method !== 2 || item.includeAlphaChannel !== true || item.smartQuality !== 100 ||
        item.useDithering !== false || ![0,1,2].includes(item.targetFormat)) ||
        new Set(configs.map(item => item.targetFormat)).size !== 3) return;
    const normal = {...row, coordMapping: 'equirectangular', targetSize: 'largest',
      alphaPremultiplicationMode: 'none', colorEncoding: row.colorEncoding === 2 ? 'rgbd' : 'linear',
      filter: row.filter === 3 ? 'trilinear' : 'bilinear', uWrapMode: 'repeat', vWrapMode: 'clamp'};
    reduced = edit(reduced, ['children', textureGroup, 'children', index], normal);
    for (const {identifier, modelName, targetFormat} of configs) {
      const index = settings.findIndex(item => item.identifier === identifier);
      reduced = edit(reduced, ['children', exportGroup, 'children', index],
        {identifier, modelName, targetFormat, accuracy: 'best'});
    }
  });
  const manifestIndex = root.children.findIndex(row => row.modelName === 'manifest');
  const manifest = root.children[manifestIndex];
  const capabilityNames = Object.entries({
    effectUsesFaceTracker96: 'exposeFaceTracker96', effectUsesVariadicMath: 'variadicMath',
  }).filter(([flag]) => manifest?.[flag] === true);
  for (const [flag] of capabilityNames) {
    reduced = edit(reduced, ['children', manifestIndex, flag], false);
  }
  const capabilities = names => [...new Set([...names, ...capabilityNames.map(([, name]) => name)])];
  const project = encoder.encode(reduced);
  if (inner) {
    inner['main.json'] = project;
    members[main] = zipSync(inner, {level: 0});
  } else members[main] = project;

  return {
    input: zipSync(members, {level: 0}),
    textures,
    capabilities,
    manifest(bytes) {
      const text = decoder.decode(bytes), native = JSON.parse(text);
      const current = new Map(native.capabilities.map(row => [row.name, row]));
      return encoder.encode(edit(text, ['capabilities'], capabilities([...current.keys()]).map(name => current.get(name) ?? {name})));
    },
    playback(bytes) {
      const text = decoder.decode(bytes), runtime = JSON.parse(text);
      const group = model => only(runtime.children.filter(row => row.modelName === model));
      const has = (model, ids) => [...ids].every(id =>
        group(model)?.children?.some(row => row.identifier === id));
      if (!has('textures', textures) || !has('materials', slots)) {
        throw Error('The compiled base-color patches lost a texture or material.');
      }
      const target = group('components'), earlier = target?.children ?? [];
      if (!target || components.some(component => earlier.some(row => row.identifier === component.identifier))) {
        throw Error('The compiled scene has conflicting base-color components.');
      }
      return encoder.encode(edit(text, ['children', runtime.children.indexOf(target), 'children'], [...earlier, ...components]));
    },
  };
}
