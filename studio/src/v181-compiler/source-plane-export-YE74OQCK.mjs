import {
  applyEdits,
  getNodeValue,
  parseTree
} from "./chunk-B656ZNZK.mjs";
import {
  unzipSync,
  zipSync
} from "./chunk-V2LPM7AP.mjs";
import "./chunk-B7F5QLE5.mjs";
import {canvasLayoutRecord} from "./canvas-export.mjs";

// projects/spark-revival/lab/builds/sparkle-expanded-core-forward-20261204/source/editor/src/source-plane-export.ts
var decode = new TextDecoder("utf-8", { fatal: true });
var encode = new TextEncoder();
var stored = { level: 0 };
var isZip = (bytes) => bytes[0] === 80 && bytes[1] === 75;
var field = (node, key) => node.children?.find((p) => p.children?.[0].value === key)?.children?.[1];
var read = (node, key) => {
  const value = field(node, key);
  return value && getNodeValue(value);
};
function rewrite(bytes, visit) {
  const text = decode.decode(bytes), errors = [];
  const root = parseTree(text, errors, { disallowComments: true, allowTrailingComma: false });
  if (!root || errors.length) throw Error("Invalid native Spark JSON document.");
  const edits = [];
  function traverse(node,parent) {
    const changes = {};
    visit(node, changes,parent);
    const additions = /* @__PURE__ */ new Map();
    for (const [key, value] of Object.entries(changes)) {
      const current = field(node, key), literal = JSON.stringify(value);
      if (current) {
        edits.push({ offset: current.offset, length: current.length, content: literal });
        continue;
      }
      const next = node.children?.find((p) => String(p.children?.[0].value) > key);
      const offset = next?.offset ?? node.offset + node.length - 1, list = additions.get(offset) ?? [];
      list.push(JSON.stringify(key) + ":" + literal);
      additions.set(offset, list);
    }
    for (const [offset, items] of additions) {
      const tail = offset === node.offset + node.length - 1;
      edits.push({ offset, length: 0, content: tail ? (node.children?.length ? "," : "") + items.sort().join(",") : items.sort().join(",") + "," });
    }
    for (const child of field(node, "children")?.children ?? []) if (child.type === "object") traverse(child,node);
  }
  traverse(root);
  return edits.length ? encode.encode(applyEdits(text, edits)) : bytes;
}
function nativePlaneCompilerError(message) {
  return [
    "Unverified material culling mode.",
    "Unverified classic material multiply mode.",
    "Source compilation of scene object plane is not implemented.",
    "Source compilation of scene object composition_model is not implemented.",
    "Source compilation of scene object rectangle_model is not implemented.",
    "The v181 plane writer requires a flat, opaque diffuse color on an unlit alpha-blended default material."
  ].includes(message);
}
function flatPlane(node) {
  const eq = (key, ...values) => values.includes(read(node, key));
  const empty = (key) => {
    const v = read(node, key);
    return v === void 0 || Array.isArray(v) && v.length === 0;
  };
  return eq("isMaterialIdentifierEnabled", true) && typeof read(node, "materialIdentifier") === "string" && read(node, "materialIdentifier") !== "" && eq("renderPass", 2, "main_scene") && eq("horizontalAlignment", 1, "center") && eq("verticalAlignment", 1, "center") && eq("horizontalSpacing", 0) && eq("verticalSpacing", 0) && eq("textureWidth", 0.1) && eq("textureHeight", 0.1) && eq("castShadow", false) && eq("receiveShadow", false) && empty("renderPassIdentifiers") && empty("joints") && empty("blendShapes") && eq("deformationPrefabIdentifier", void 0, "") && eq("skeletonIdentifier", void 0, "") && !(field(node, "children")?.children ?? []).some((c) => read(c, "modelName") === "blendShapes" && (field(c, "children")?.children?.length ?? 0) > 0);
}
function preparePlaneExport(source) {
  if (source.extension !== "arproj" && source.extension !== "arprojpkg") return;
  const packaged = source.extension === "arprojpkg";
  const files = packaged ? unzipSync(source.bytes) : { "project.arproj": source.bytes };
  const roots = Object.keys(files).filter((key) => /\.arproj$/i.test(key));
  if (roots.length !== 1) return;
  const rootName = roots[0], originalRoot = files[rootName];
  const inside = isZip(originalRoot) ? unzipSync(originalRoot) : void 0;
  const rootBytes = inside?.["main.json"] ?? originalRoot;
  const rootJSON = JSON.parse(decode.decode(rootBytes)), version = rootJSON.version?.prod;
  if (![171, 178, 181].includes(version)) return;
  const planes = /* @__PURE__ */ new Map(), materialFlags = /* @__PURE__ */ new Map(), aliases = /* @__PURE__ */ new Map();
  const layouts=new Map();
  const sections = /* @__PURE__ */ new Set([rootName]), visited = /* @__PURE__ */ new Set();
  let eligiblePlane = false, classic = false, changed = false;
  for (const name of sections) {
    if (visited.has(name)) continue;
    visited.add(name);
    const original = name === rootName ? rootBytes : files[name];
    const updated = rewrite(original, (node, changes,parent) => {
      const ref = read(node, "sectionFileLocation");
      if (typeof ref === "string" && /\.(scene|material)$/i.test(ref)) {
        const relative = ref.replaceAll("\\", "/"), prefix = name.slice(0, name.lastIndexOf("/") + 1);
        const targets = [.../* @__PURE__ */ new Set([prefix + relative, relative])].filter((k) => Object.hasOwn(files, k));
        if (targets.length !== 1) throw Error("Open the project folder with the referenced section " + ref + ".");
        sections.add(targets[0]);
      }
      const id = read(node, "identifier"), model = read(node, "modelName");
      if (typeof id !== "string") return;
      if(version===171 && (model==="composition_model"||model==="rectangle_model")){
        if(layouts.has(id))throw Error("Duplicate native canvas or rectangle identifier.");
        layouts.set(id,canvasLayoutRecord(getNodeValue(node),parent&&{modelName:read(parent,"modelName"),width:read(parent,"width"),height:read(parent,"height")},changes));
        changes.modelName="sceneObject";eligiblePlane=true;
      }
      if (model === "facehigh" && version !== 181) eligiblePlane = true;
      if (model === "plane") {
        if (!flatPlane(node)) throw Error("The native writer requires a rigid 0.1 m Plane with centered alignment and a bound material.");
        eligiblePlane = true;
        if (version !== 181) {
          if (planes.has(id)) throw Error("Duplicate source Plane identifier.");
          planes.set(id, read(node, "materialIdentifier"));
          changes.modelName = "sceneObject";
        }
      }
      if (model !== "defaultMaterial") return;
      classic = true;
      if (name.endsWith(".material")) aliases.set(name, id);
      if (version === 181) {
        const r = read(node, "readDepth"), w = read(node, "writeDepth"), lit = read(node, "lightingEnabled");
        if (typeof r === "boolean" && typeof w === "boolean" && typeof lit === "boolean" && (r || w || lit)) {
          if (materialFlags.has(id)) throw Error("Duplicate source material identifier.");
          materialFlags.set(id, { read: r, write: w, lit });
          changes.readDepth = false;
          changes.writeDepth = false;
          if (lit) changes.lightingEnabled = false;
        }
      } else {
        if (read(node, "cullMode") === 0) changes.cullMode = "back";
        if (read(node, "multiplyMode") === 2) changes.multiplyMode = "alpha_only";
      }
    });
    if (updated === original) continue;
    changed = true;
    if (name === rootName && inside) {
      inside["main.json"] = updated;
      files[name] = zipSync(inside, stored);
    } else files[name] = updated;
  }
  if (!eligiblePlane && !classic || !changed) return;
  function playback(bytes) {
    const seenLayouts=new Set();
    const seenPlanes = /* @__PURE__ */ new Set(), seenMaterials = /* @__PURE__ */ new Set(), drawMaterials = /* @__PURE__ */ new Set();
    const result = rewrite(bytes, (node, changes) => {
      const id = read(node, "identifier"), model = read(node, "modelName");
      if (typeof id !== "string") return;
      if(layouts.has(id)){
        if(model!=="sceneObject"||seenLayouts.has(id))throw Error("Compiled canvas or rectangle lost its native scene record.");
        seenLayouts.add(id);Object.assign(changes,layouts.get(id));
        if(changes.materialIdentifier)changes.materialIdentifier=aliases.get(changes.materialIdentifier)??changes.materialIdentifier;
      }
      if (model === "defaultMaterial" || model === "metallicRoughnessPbrMaterial") drawMaterials.add(id);
      if (planes.has(id)) {
        if (model !== "sceneObject" || seenPlanes.has(id)) throw Error("Compiled Plane has no unique native scene record.");
        seenPlanes.add(id);
        changes.modelName = "plane";
        const binding = planes.get(id);
        changes.materialIdentifier = aliases.get(binding) ?? binding;
      }
      const flags = materialFlags.get(id);
      if (flags) {
        if (model !== "defaultMaterial" || seenMaterials.has(id)) throw Error("Compiled material has no unique native record.");
        seenMaterials.add(id);
        if (flags.read) changes.depthTestEnabled = true;
        if (flags.write) changes.depthWriteEnabled = true;
        if (flags.lit) changes.lightingEnabled = true;
      }
    });
    if (seenLayouts.size!==layouts.size || [...layouts.values()].some(v=>v.materialIdentifier&&!drawMaterials.has(aliases.get(v.materialIdentifier)??v.materialIdentifier)) || seenPlanes.size !== planes.size || seenMaterials.size !== materialFlags.size || [...planes.values()].some((id) => !drawMaterials.has(aliases.get(id) ?? id))) throw Error("Compiled device scene lost an authored scene object or material.");
    return result;
  }
  return { input: packaged ? zipSync(files, stored) : files[rootName], writer: { source, playback } };
}
export {
  nativePlaneCompilerError,
  preparePlaneExport
};
