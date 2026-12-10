import {
  applyEdits,
  modify
} from "./chunk-B656ZNZK.mjs";
import {
  unzipSync,
  zipSync
} from "./chunk-V2LPM7AP.mjs";
import "./chunk-B7F5QLE5.mjs";

// projects/spark-revival/lab/builds/sparkle-expanded-core-forward-20261204/source/editor/src/source-face-export.ts
var decode = new TextDecoder("utf-8", { fatal: true });
var encode = new TextEncoder();
var stored = { level: 0 };
var isZip = (b) => b[0] === 80 && b[1] === 75;
var children = (n) => Array.isArray(n.children) ? n.children : [];
var base = ["modelName", "identifier", "name", "children", "animationMask", "cameraVisibility", "outputVisibility", "hidden", "layerIdentifier", "physicsEnabled", "tags", "transform", "renderPassIdentifiers"];
var meshKeys = ["faceId", "drivingTrackerIdentifier", "castShadow", "receiveShadow", "drawHalo", "eyesMode", "mouthMode", "faceDistortionMode", "faceMeshResolution", "isMaterialIdentifierEnabled", "materialIdentifier", "renderPass"];
var field = (text, path, v) => applyEdits(text, modify(text, path, v, {
  getInsertionIndex(keys) {
    const next = keys.findIndex((k) => k > String(path.at(-1)));
    return next < 0 ? keys.length : next;
  }
}));
function shape(v) {
  if (v === void 0 || v === 3 || v === "empty") return "empty";
  if (v === 1 || v === "patched") return "patched";
  if (v === 2 || v === "filled") return "filled";
}
function visit(node, path, action, tracker) {
  const parent = node.modelName === "facetracker" ? node.identifier : tracker;
  children(node).forEach((child, i) => visit(child, [...path, "children", i], action, parent));
  action(node, path, tracker);
}
function sourceDoc(name, bytes) {
  const text = decode.decode(bytes);
  return { name, text, root: JSON.parse(text) };
}
function prepareSceneExport(source) {
  if (!["arproj", "arprojpkg"].includes(source.extension)) return;
  const packaged = source.extension === "arprojpkg";
  const files = packaged ? unzipSync(source.bytes) : { "project.arproj": source.bytes };
  const mains = Object.keys(files).filter((k) => /\.arproj$/i.test(k));
  if (mains.length !== 1) return;
  const main = mains[0], raw = files[main], inner = isZip(raw) ? unzipSync(raw) : void 0;
  const root = sourceDoc(main, inner?.["main.json"] ?? raw), version = root.root.version?.prod;
  if (![171, 178, 181].includes(version)) return;
  const docs = [root];
  for (const c of children(root.root)) {
    if (typeof c.sectionFileLocation !== "string" || !c.sectionFileLocation.toLowerCase().endsWith(".scene")) continue;
    const rel = c.sectionFileLocation.replaceAll("\\", "/"), prefix = main.slice(0, main.lastIndexOf("/") + 1);
    const keys = [.../* @__PURE__ */ new Set([prefix + rel, rel])].filter((key) => Object.hasOwn(files, key));
    if (keys.length !== 1) return;
    docs.push(sourceDoc(keys[0], files[keys[0]]));
  }
  const trackers = /* @__PURE__ */ new Set(), groups = /* @__PURE__ */ new Set(), meshes = /* @__PURE__ */ new Map(), savedSlots = new Map();
  let editorLayerIndices = 0;
  if (version === 181) children(root.root).forEach((group, groupIndex) => {
    if (group.modelName !== "layers") return;
    children(group).forEach((n, i) => {
      if (n.modelName !== "layer" || !Number.isSafeInteger(n.generationIndex) || n.generationIndex < 0) return;
      root.text = field(root.text, ["children", groupIndex, "children", i, "generationIndex"], void 0);
      editorLayerIndices++;
    });
  });
  let eligible = true;
  for (const doc of docs) visit(doc.root, [], (n, path, parentTracker) => {
    if (n.modelName === "sceneObject" && version === 181) {
      if (typeof n.identifier !== "string" || !n.identifier || groups.has(n.identifier) || Object.keys(n).some((k) => !base.includes(k) && k !== "shapeColor" && k !== "shapeType") || ![void 0, 0].includes(n.shapeType)) {
        eligible = false;
        return;
      }
      groups.add(n.identifier);
      for (const k of ["shapeType", "shapeColor"]) if (Object.hasOwn(n, k)) doc.text = field(doc.text, [...path, k], void 0);
      doc.text = field(doc.text, [...path, "modelName"], "device");
      return;
    }
    if (n.modelName !== "facetracker" && n.modelName !== "facehigh") return;
    const id = n.identifier, slot = n.faceId ?? 0;
    if (version !== 181 && n.modelName === "facetracker" && slot !== 0) {
      if (typeof id !== "string" || !id || savedSlots.has(id) || !Number.isInteger(slot) || slot < 1 || slot > 4) {
        eligible = false;
        return;
      }
      savedSlots.set(id, slot);
      return;
    }
    if (typeof id !== "string" || !id || !Number.isInteger(slot) || slot < 0 || slot > 4 || version === 181 && slot !== 0) {
      if (version === 181) eligible = false;
      return;
    }
    if (trackers.has(id) || meshes.has(id)) {
      eligible = false;
      return;
    }
    if (n.modelName === "facetracker") {
      if (version !== 181) return;
      if (Object.keys(n).some((k) => !base.includes(k) && k !== "faceId")) {
        eligible = false;
        return;
      }
      trackers.add(id);
      doc.text = field(doc.text, [...path, "modelName"], "device");
      if (Object.hasOwn(n, "faceId")) doc.text = field(doc.text, [...path, "faceId"], void 0);
      return;
    }
    const eyes = shape(n.eyesMode), mouth = shape(n.mouthMode);
    if (!eyes || !mouth || n.drawHalo === true) {
      if (version === 181) eligible = false;
      return;
    }
    if (version === 181) {
      const groups2 = children(n).filter((c) => c.modelName === "blend_shapes_model");
      if (!parentTracker || n.drivingTrackerIdentifier !== parentTracker || typeof n.materialIdentifier !== "string" || !n.materialIdentifier || n.isMaterialIdentifierEnabled !== true || n.castShadow === true || n.receiveShadow === true || ![void 0, 1, "vertex"].includes(n.faceDistortionMode) || ![void 0, 2, "high"].includes(n.faceMeshResolution) || ![void 0, 2, "main_scene"].includes(n.renderPass) || groups2.length > 1 || groups2.some((g) => children(g).length || Object.keys(g).some((k) => !["modelName", "identifier", "children"].includes(k))) || Object.keys(n).some((k) => !base.includes(k) && !meshKeys.includes(k))) {
        eligible = false;
        return;
      }
      for (const k of ["faceId", "drivingTrackerIdentifier", "drawHalo", "eyesMode", "mouthMode", "faceDistortionMode", "faceMeshResolution"]) {
        if (Object.hasOwn(n, k)) doc.text = field(doc.text, [...path, k], void 0);
      }
      if (groups2.length) doc.text = field(doc.text, [...path, "children", children(n).indexOf(groups2[0])], void 0);
      const plane = {
        modelName: "plane",
        castShadow: false,
        receiveShadow: false,
        renderPass: "main_scene",
        horizontalAlignment: "center",
        verticalAlignment: "center",
        horizontalSpacing: 0,
        verticalSpacing: 0,
        textureWidth: 0.1,
        textureHeight: 0.1
      };
      for (const [k, v] of Object.entries(plane)) doc.text = field(doc.text, [...path, k], v);
    }
    meshes.set(id, { eyes, mouth });
  });
  if (!eligible || !trackers.size && !meshes.size && !groups.size && !savedSlots.size && !editorLayerIndices) return;
  const capsIndex = children(root.root).findIndex((n) => n.modelName === "manifest"), caps = children(root.root)[capsIndex];
  if (version === 181 && trackers.size) {
    if (!trackers.size || !caps || caps.effectUsesFaceTracker !== true || caps.effectUsesFaceTracker3D !== true || ![10, 13].includes(caps.faceTrackerMinVersion) || !Number.isInteger(caps.faceTrackerMaxFaces) || caps.faceTrackerMaxFaces < 1 || caps.faceTrackerMaxFaces > 5) return;
    for (const key of ["effectUsesFaceTracker", "effectUsesFaceTracker3D"]) root.text = field(root.text, ["children", capsIndex, key], false);
  }
  for (const doc of docs) {
    const b = encode.encode(doc.text);
    if (doc === root && inner) {
      inner["main.json"] = b;
      files[main] = zipSync(inner, stored);
    } else files[doc.name] = b;
  }
  function playback(bytes) {
    if (!groups.size && !trackers.size && !meshes.size && !savedSlots.size) return bytes;
    let text = decode.decode(bytes);
    const seen = /* @__PURE__ */ new Set();
    visit(JSON.parse(text), [], (n, p) => {
      const id = n.identifier, mesh = meshes.get(id), slot = savedSlots.get(id);
      if (slot !== void 0) {
        if (seen.has(id) || n.modelName !== "facetracker" || (n.faceId ?? n.faceIndex) !== slot) {
          throw Error("The face tracker lost its saved detection slot.");
        }
        text = field(text, [...p, "faceIndex"], void 0);
        text = field(text, [...p, "faceId"], slot);
        seen.add(id);
        return;
      }
      if (groups.has(id)) {
        if (seen.has(id) || n.modelName !== "sceneObject") throw Error("The compiled group lost its scene record.");
        seen.add(id);
        return;
      }
      if (!mesh && !trackers.has(id)) return;
      if (seen.has(id)) throw Error("Duplicate native face object.");
      seen.add(id);
      if (!mesh) {
        if (n.modelName !== "sceneObject") throw Error("The compiled Face Tracker lost its scene record.");
        text = field(text, [...p, "modelName"], "facetracker");
        return;
      }
      if (n.modelName !== (version === 181 ? "plane" : "facehigh")) throw Error("The compiled Face Mesh lost its surface.");
      if (version === 181) {
        if (!n.materialIdentifier) throw Error("The compiled Face Mesh lost its material.");
        text = field(text, [...p, "modelName"], "facehigh");
        text = field(text, [...p, "blendShapes"], []);
      }
      const indices = { ...n.indicesType, eyes: mesh.eyes, modelName: "faceIndices" };
      if (mesh.mouth === "empty") delete indices.mouth;
      else indices.mouth = mesh.mouth;
      text = field(text, [...p, "indicesType"], Object.fromEntries(Object.entries(indices).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)));
    });
    if (seen.size !== groups.size + trackers.size + meshes.size + savedSlots.size) throw Error("An authored object is missing from the compiled scene.");
    return encode.encode(text);
  }
  function capabilities(names) {
    const others = names.filter((n) => n !== "faceTracker" && n !== "faceTracker3D");
    const at = others.indexOf("instruction");
    others.splice(at < 0 ? 0 : at + 1, 0, "faceTracker3D");
    return ["faceTracker", ...others];
  }
  function manifest(bytes) {
    const text = decode.decode(bytes), doc = JSON.parse(text), names = doc.capabilities.map((c) => c.name);
    const entries = new Map(doc.capabilities.map((c) => [c.name, c]));
    entries.set("faceTracker", { name: "faceTracker", config: {
      maxFaces: caps.faceTrackerMaxFaces,
      minVersion: caps.faceTrackerMinVersion,
      minNMLMLVersion: String(caps.faceTrackerMinVersion * 1e3)
    } });
    entries.set("faceTracker3D", { name: "faceTracker3D" });
    return encode.encode(field(text, ["capabilities"], capabilities(names).map((k) => entries.get(k))));
  }
  return {
    input: version === 181 ? packaged ? zipSync(files, stored) : files[main] : source.bytes,
    playback,
    ...version === 181 && trackers.size ? { capabilities, manifest } : {}
  };
}
export {
  prepareSceneExport
};
