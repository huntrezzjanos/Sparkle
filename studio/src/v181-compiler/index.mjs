import "./chunk-B7F5QLE5.mjs";

// projects/spark-revival/lab/builds/sparkle-expanded-core-forward-20261204/source/editor/src/public-asset.ts
function publicAsset(path) {
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("..")) throw new Error("Invalid application asset path");
  const routeLocal = path === "/core.wasm" || path === "/studio-core.wasm" || path.startsWith("/assets/studio/dolapo/") || path.startsWith("/assets/studio/builtin-env/");
  const base = routeLocal ? "/sparkle/" : "/infilteriterations-mirror/";
  return base.replace(/\/$/, "") + path;
}

// projects/spark-revival/lab/builds/sparkle-expanded-core-forward-20261204/source/editor/src/source-scene.ts
var cache = /* @__PURE__ */ new WeakMap();
var only = (items) => items.length === 1 ? items[0] : void 0;
function mainSourceScene(project) {
  if (cache.has(project)) return cache.get(project);
  const scope = findScene(project);
  cache.set(project, scope);
  return scope;
}
function withImageCollections(core, project) {
  const scene = mainSourceScene(project);
  if (!scene?.missingImageGroups.length) return project;
  const sections = scene.missingImageGroups.map((modelName) => ({ modelName, identifier: modelName + ":1-" + crypto.randomUUID(), children: [] }));
  const edit = { document: scene.owner.document, pointer: scene.owner.pointer, properties_json: "{}", append_children: sections };
  return core.import(new TextEncoder().encode(JSON.stringify({ ...project, edits: [...project.edits, edit] })));
}
function findScene(project) {
  if (project.preview.compiled_document) return;
  const roots = project.nodes.filter((n) => n.model === "document" && !n.pointer);
  const owner = project.package?.root_document ? roots.find((n) => n.document === project.package.root_document) : only(roots);
  const source = owner && project.source_documents[owner.document];
  if (!owner || !source) return;
  const document = JSON.parse(source.original_json.replace(/^\uFEFF/, ""));
  const version = document.version?.prod;
  if (version !== 171 && version !== 181) return;
  const child = (model) => only(project.nodes.filter((n) => n.parent === owner.id && n.model === model));
  let scene = child("scene");
  if (!scene) {
    const scenes = /* @__PURE__ */ new Set();
    const prefix = owner.document.slice(0, owner.document.lastIndexOf("/") + 1);
    for (const item of document.children ?? []) {
      if (typeof item?.sectionFileLocation !== "string") continue;
      const relative = item.sectionFileLocation.replaceAll("\\", "/");
      const paths = [prefix + relative, relative];
      for (const n of project.nodes) {
        if (n.model === "scene" && !n.pointer && paths.includes(n.document)) scenes.add(n);
      }
    }
    scene = only([...scenes]);
  }
  if (!scene) return;
  const focus = only(project.nodes.filter((n) => n.model === "focalDistance" && n.document === scene.document && n.pointer.startsWith(scene.pointer + "/children/")));
  if (!focus) return;
  const groups = document.children ?? [];
  const knownSections = groups.every((c) => c.modelName || typeof c.sectionFileLocation === "string" && /\.scene$/i.test(c.sectionFileLocation));
  const missing = (model) => knownSections && !groups.some((c) => c.modelName === model) && !project.nodes.some((n) => n.parent === owner.id && n.model === model);
  const imageGroups = document.usingPatchesV2 === true ? ["textures", "exportConfig"] : ["textures"];
  return {
    owner,
    scene,
    focus,
    version,
    manifest: child("manifest"),
    materials: child("materials"),
    layers: child("layers"),
    canAddMaterialGroup: missing("materials"),
    missingImageGroups: imageGroups.filter(missing)
  };
}

// projects/spark-revival/lab/builds/sparkle-expanded-core-forward-20261204/source/editor/src/float-json.ts
function stringifyFloatInputs(value) {
  const parents = /* @__PURE__ */ new Set();
  const encode = (v) => {
    if (typeof v === "number") {
      if (!Number.isFinite(v)) throw new Error("Float inputs must be finite.");
      return Object.is(v, -0) ? "-0.0" : JSON.stringify(v);
    }
    if (v === null || typeof v === "string" || typeof v === "boolean") return JSON.stringify(v);
    if (typeof v !== "object") throw new Error("Expected JSON input values.");
    if (parents.has(v)) throw new Error("Cyclic input is not supported.");
    parents.add(v);
    try {
      if (Array.isArray(v)) return "[" + v.map(encode).join(",") + "]";
      if (Object.getPrototypeOf(v) !== Object.prototype && Object.getPrototypeOf(v) !== null) throw new Error("Expected plain JSON input.");
      return "{" + Object.entries(v).filter(([, x]) => x !== void 0).map(([k, x]) => JSON.stringify(k) + ":" + encode(x)).join(",") + "}";
    } finally {
      parents.delete(v);
    }
  };
  return encode(value);
}

// projects/spark-revival/lab/builds/sparkle-expanded-core-forward-20261204/source/editor/src/prepared-face-blend.ts
function prepareFaceBlend(wasm, request, fallback) {
  const snapshot = structuredClone(request), count = snapshot.base.length;
  const number = (value) => {
    if (typeof value !== "number" || !Number.isFinite(value)) throw new Error("Face blend inputs must be finite numbers.");
    return Object.is(value, -0) ? "-0.0" : String(value);
  };
  const vector = (values) => {
    if (!Array.isArray(values)) throw new Error("Face blend requires numeric arrays.");
    return "[" + values.map(number).join(",") + "]";
  };
  if (!Array.isArray(snapshot.targets)) throw new Error("Face blend requires a target array.");
  const prepare = wasm.compat_face_blend_prepare;
  const apply = wasm.compat_face_blend_apply;
  let disposed = false;
  const validate = (initial) => {
    if (disposed) throw new Error("Prepared face blend is disposed.");
    if (!Array.isArray(initial) || initial.length !== count || initial.some((v) => typeof v !== "number" || !Number.isFinite(Math.fround(v)))) throw new Error("Face blend requires matching finite initial positions.");
  };
  if (typeof prepare !== "function" || typeof apply !== "function") {
    fallback({ ...snapshot, initial: snapshot.base });
    return { native: false, apply(initial) {
      validate(initial);
      return fallback({ ...snapshot, initial });
    }, dispose() {
      disposed = true;
    } };
  }
  const targets = snapshot.targets.map((t) => `{"positions":${vector(t.positions)},"uvs":${vector(t.uvs)},"weight":${number(t.weight)},"scale":${number(t.scale)}}`);
  const bytes = new TextEncoder().encode(`{"base":${vector(snapshot.base)},"uvs":${vector(snapshot.uvs)},"initial":${vector(snapshot.base)},"targets":[${targets.join(",")}]}`);
  if (bytes.length > 32 * 1024 * 1024) throw new Error("Face blend input exceeds 32 MiB.");
  let input = 0, prepared = 0, preparedLength = 0, frame = 0;
  const check = (pointer, length, magic) => {
    const result = new Uint8Array(wasm.memory.buffer, pointer, length);
    if (length < 4 || String.fromCharCode(...result.subarray(0, 4)) !== magic) {
      const error = JSON.parse(new TextDecoder().decode(result));
      throw new Error(error.error ?? "Invalid prepared face blend response.");
    }
  };
  try {
    input = wasm.compat_alloc(bytes.length);
    if (!input) throw new Error("Cannot allocate face blend preparation.");
    new Uint8Array(wasm.memory.buffer, input, bytes.length).set(bytes);
    const packed = prepare(input, bytes.length);
    prepared = Number(packed & 0xffffffffn);
    preparedLength = Number(packed >> 32n);
    check(prepared, preparedLength, "FBP1");
    if (preparedLength < 12 || new DataView(wasm.memory.buffer, prepared, preparedLength).getUint32(4, true) !== count) throw new Error("Invalid prepared face blend count.");
    frame = wasm.compat_alloc(count * 4);
    if (!frame) throw new Error("Cannot allocate face blend frame.");
  } catch (error) {
    if (prepared) wasm.compat_free(prepared, preparedLength);
    if (frame) wasm.compat_free(frame, count * 4);
    throw error;
  } finally {
    if (input) wasm.compat_free(input, bytes.length);
  }
  return { native: true, apply(initial) {
    validate(initial);
    const view = new DataView(wasm.memory.buffer, frame, count * 4);
    initial.forEach((v, i) => view.setFloat32(i * 4, v, true));
    let output = 0, length = 0;
    try {
      const packed = apply(prepared, preparedLength, frame, count * 4);
      output = Number(packed & 0xffffffffn);
      length = Number(packed >> 32n);
      check(output, length, "FBO1");
      if (length !== 4 + count * 4) throw new Error("Invalid prepared face blend output count.");
      const values = new DataView(wasm.memory.buffer, output + 4, count * 4);
      return Array.from({ length: count }, (_, i) => values.getFloat32(i * 4, true));
    } finally {
      if (output) wasm.compat_free(output, length);
    }
  }, dispose() {
    if (disposed) return;
    disposed = true;
    wasm.compat_free(prepared, preparedLength);
    wasm.compat_free(frame, count * 4);
    prepared = frame = 0;
  } };
}

// projects/spark-revival/lab/builds/sparkle-expanded-core-forward-20261204/source/editor/src/core.ts
var CompatibilityCore = class _CompatibilityCore {
  constructor(wasm) {
    this.wasm = wasm;
  }
  wasm;
  static async load(bytes) {
    const response = bytes ? new Response(bytes, { headers: { "Content-Type": "application/wasm" } }) : await fetch(publicAsset("/core.wasm"));
    if (!response.ok) throw new Error("Build the Rust WebAssembly core with tools/build-editor.ps1 first.");
    const result = typeof WebAssembly.instantiateStreaming === "function" && response.headers.get("Content-Type")?.split(";")[0] === "application/wasm" ? await WebAssembly.instantiateStreaming(response, {}) : await WebAssembly.instantiate(await response.arrayBuffer(), {});
    return new _CompatibilityCore(result.instance.exports);
  }
  call(operation, input) {
    let pointer = 0;
    let outputPointer = 0;
    let outputLength = 0;
    try {
      if (input) {
        pointer = this.wasm.compat_alloc(input.length);
        if (!pointer) throw new Error("Input exceeds the 64 MiB limit.");
        new Uint8Array(this.wasm.memory.buffer, pointer, input.length).set(input);
      }
      const packed = operation === "compat_new" ? this.wasm.compat_new() : this.wasm[operation](pointer, input.length);
      outputPointer = Number(packed & 0xffffffffn);
      outputLength = Number(packed >> 32n);
      const json = new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer, outputPointer, outputLength));
      const result = JSON.parse(json);
      if (!result.ok) throw new Error(result.error);
      return operation === "compat_asset_author" || operation === "compat_package_assets" || operation === "compat_export_native" || operation === "compat_compile_effect" || operation === "compat_png" ? result.result : operation === "compat_mesh" ? result.mesh : operation === "compat_face" || operation === "compat_face_native" ? result.face : result.project;
    } finally {
      if (pointer) this.wasm.compat_free(pointer, input.length);
      if (outputPointer) this.wasm.compat_free(outputPointer, outputLength);
    }
  }
  import(bytes, sourceFilename) {
    const project = this.call("compat_import", bytes);
    const extension = sourceFilename?.match(/\.([^.\\/]+)$/)?.[1]?.toLowerCase();
    if (extension === "arproj" || extension === "arprojpkg" || extension === "arexport") project.source_extension = extension;
    return project;
  }
  authorAsset(project, action) {
    if (action.action === "import" && /\.png$/i.test(action.filename)) project = withImageCollections(this, project);
    const request = { project, namespace: crypto.randomUUID(), ...action };
    return this.call("compat_asset_author", new TextEncoder().encode(JSON.stringify(request)));
  }
  exportNative(project, reference) {
    const source = new TextEncoder().encode(JSON.stringify(project));
    const result = reference ? this.callReference(source, reference) : this.call("compat_export_native", source);
    return this.decodeNativeExport(result);
  }
  async compileEffect(project) {
    try {
      return await this.compileEffectSource(project);
    } catch (error) {
      const note = error instanceof Error && /^The v181 source writer needs a verified asset compiler for (.+\.(?:txt|md))\.$/i.exec(error.message);
      if (!note) throw error;
      const { omitUnreferencedNotes } = await import("./project-notes-Y6FI2GJM.mjs");
      const bytes = omitUnreferencedNotes(project, this.exportNative(project), note[1]);
      if (!bytes) throw error;
      const runtimeProject = this.import(bytes, project.name + ".arprojpkg");
      runtimeProject.name = project.name;
      return this.compileEffectSource(runtimeProject);
    }
  }
  async compileEffectSource(project) {
    const start = /* @__PURE__ */ new Date();
    const localDate = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()];
    const clock = { unix_seconds: Math.floor(start.getTime() / 1e3), export_date: start.toISOString().slice(0, 19) + "+0000", local_date: localDate(start) };
    const compile = (editable) => this.call(
      "compat_compile_effect",
      new TextEncoder().encode(JSON.stringify({ project: editable, ...clock }))
    );
    const open = (bytes2, extension) => {
      const input2 = this.import(bytes2, project.name + "." + extension);
      input2.name = project.name;
      return input2;
    };
    const adaptScene = !project.preview.compiled_document && project.versions.some((v) => v === 171 || v === 178 || v === 181) && project.nodes.some((n) => n.model === "facehigh" || n.model === "facetracker" || project.versions.includes(181) && (n.model === "sceneObject" || n.model === "layer" && Object.hasOwn(JSON.parse(n.properties_json), "generationIndex")));
    const savedScene = adaptScene ? this.exportNative(project) : void 0;
    const scene = savedScene ? (await import("./source-face-export-ARY26FVK.mjs")).prepareSceneExport(savedScene) : void 0;
    const sceneInput = scene && savedScene && scene.input !== savedScene.bytes ? open(scene.input, savedScene.extension) : project;
    const hasBaseColorPatches = !project.preview.compiled_document && project.versions.some(v => v === 171 || v === 178) &&
      project.nodes.some(node => node.model === "metallicRoughnessPbrMaterial");
    const original = hasBaseColorPatches ? savedScene ?? this.exportNative(project) : void 0;
    const baseColor = original ? (await import("./base-color-export.mjs")).prepareBaseColorExport(original) : void 0;
    const input = baseColor ? open(baseColor.input, "arprojpkg") : sceneInput;
    let source, planeWriter;
    try {
      source = compile(input);
    } catch (error) {
      const { nativePlaneCompilerError, preparePlaneExport } = await import("./source-plane-export-YE74OQCK.mjs");
      if (!(error instanceof Error)) throw error;
      const imageError = /^(Texture transcoding is not implemented for |Unverified texture profile configuration for |The v181 source writer has no verified playback mapping for the textures section|Unverified v181 flat-material property diffuseTextureName|The v181 source writer needs a verified asset compiler for )/.test(error.message);
      const maskError = error.message === "Unverified source material field multiplyTextureName." &&
        project.nodes.some(n=>n.model==="personSegmentationTexture");
      if (!imageError && !maskError && !nativePlaneCompilerError(error.message)) throw error;
      const saved = this.exportNative(input);
      const compilePlane = (document, reason) => {
        if (!(reason instanceof Error) || !nativePlaneCompilerError(reason.message)) throw reason;
        const prepared = preparePlaneExport(document);
        if (!prepared) throw reason;
        const result = compile(open(prepared.input, document.extension));
        planeWriter = prepared.writer;
        return result;
      };
      const { preparePngExport } = await import("./source-png-export-4JWOPSU7.mjs");
      const png = preparePngExport(saved, data => this.png(data), baseColor?.textures);
      if (png && "input" in png) {
        if (!png.input) throw new Error("The native PNG writer produced no reduced project archive.");
        const reduced = open(png.input, "arprojpkg");
        try {
          source = compile(reduced);
        } catch (reason) {
          source = compilePlane(this.exportNative(reduced), reason);
        }
        const plane = planeWriter;
        planeWriter = {
          source: saved,
          profileAssets: png.profileAssets,
          profileReplacedNames: png.profileReplacedNames,
          playback: (bytes2, profile) => png.playback(plane ? plane.playback(bytes2) : bytes2, profile)
        };
      } else source = compilePlane(saved, error);
    }
    if (project.versions.includes(181)) {
      const profileSource = this.exportNative(input);
      const { preparePngExport } = await import("./source-png-export-4JWOPSU7.mjs");
      const nativeProfiles = preparePngExport(profileSource);
      if (nativeProfiles && !("input" in nativeProfiles)) {
        const earlier = planeWriter;
        const profileReplacedNames = { ...earlier?.profileReplacedNames ?? {} };
        for (const profile of ["basic", "pvr", "etc"]) {
          profileReplacedNames[profile] = [.../* @__PURE__ */ new Set([...profileReplacedNames[profile] ?? [], ...nativeProfiles.profileReplacedNames?.[profile] ?? []])];
        }
        planeWriter = {
          ...earlier,
          source: earlier?.source ?? profileSource,
          profileAssets: { ...earlier?.profileAssets ?? {}, ...nativeProfiles.profileAssets },
          profileReplacedNames,
          playback: (bytes2, profile) => nativeProfiles.playback(earlier ? earlier.playback(bytes2, profile) : bytes2, profile)
        };
      }
    }
    if (baseColor) {
      const earlier = planeWriter;
      planeWriter = {
        ...earlier,
        source: original,
        capabilities: baseColor.capabilities, manifest: baseColor.manifest,
        playback: (bytes2, profile) => baseColor.playback(earlier ? earlier.playback(bytes2, profile) : bytes2)
      };
    }
    if (scene && savedScene) {
      const earlier = planeWriter;
      planeWriter = {
        ...earlier,
        source: savedScene,
        playback: (bytes2, profile) => scene.playback(earlier ? earlier.playback(bytes2, profile) : bytes2),
        manifest: scene.manifest ?? earlier?.manifest,
        capabilities: scene.capabilities ?? earlier?.capabilities
      };
    }
    const { writeSparkExport } = await import("./spark-export-zip-IWYTAVOL.mjs");
    const finish = /* @__PURE__ */ new Date();
    const bytes = writeSparkExport(this.decodeNativeExport(source).bytes, source.asset_sources, clock.local_date, localDate(finish), {
      unixSeconds: Math.floor(finish.getTime() / 1e3),
      exportDate: finish.toISOString().slice(0, 19) + "+0000"
    }, project.source_extension === "arproj" || project.edits.length > 0 || Object.keys(project.package?.added_files ?? {}).length > 0, planeWriter);
    if (planeWriter && bytes.length > 64 * 1024 * 1024) throw Error("Generated effect exceeds the Studio\u2019s current export size limit.");
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    return { extension: "arexport", bytes, sha256: Array.from(hash, (v) => v.toString(16).padStart(2, "0")).join(""), warnings: source.warnings ?? [] };
  }
  decodeNativeExport(result) {
    if (!result.data_hex || result.data_hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(result.data_hex)) throw new Error("Rust core returned invalid native export bytes.");
    const bytes = new Uint8Array(result.data_hex.length / 2);
    for (let i = 0; i < bytes.length; i++) bytes[i] = Number.parseInt(result.data_hex.slice(i * 2, i * 2 + 2), 16);
    return { extension: result.extension, sha256: result.sha256, bytes };
  }
  packageAssets(packageData, locators) {
    return this.call("compat_package_assets", new TextEncoder().encode(JSON.stringify({ package: packageData, locators })));
  }
  callReference(source, reference) {
    let left = 0, right = 0, out = 0, length = 0;
    try {
      left = this.wasm.compat_alloc(source.length);
      right = this.wasm.compat_alloc(reference.length);
      if (!left || !right) throw new Error("The project exceeds the local export size limit.");
      new Uint8Array(this.wasm.memory.buffer, left, source.length).set(source);
      new Uint8Array(this.wasm.memory.buffer, right, reference.length).set(reference);
      const packed = this.wasm.compat_export_reference(left, source.length, right, reference.length);
      out = Number(packed & 0xffffffffn);
      length = Number(packed >> 32n);
      const result = JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer, out, length)));
      if (!result.ok) throw new Error(result.error);
      return result.result;
    } finally {
      if (left) this.wasm.compat_free(left, source.length);
      if (right) this.wasm.compat_free(right, reference.length);
      if (out) this.wasm.compat_free(out, length);
    }
  }
  create() {
    return this.call("compat_new");
  }
  mesh(bytes) {
    return this.call("compat_mesh", bytes);
  }
  ktx(bytes) {
    if (bytes.length < 68 || bytes.length > 24 * 1024 * 1024) throw Error("Invalid KTX input length");
    const pointer = this.wasm.compat_alloc(bytes.length);
    if (!pointer) throw Error("Unable to allocate KTX input");
    let out = 0, length = 0;
    try {
      new Uint8Array(this.wasm.memory.buffer, pointer, bytes.length).set(bytes);
      const packed = this.wasm.compat_ktx(pointer, bytes.length);
      out = Number(packed & 0xffffffffn);
      length = Number(packed >> 32n);
      if (!out || length < 4) throw Error("Invalid KTX decoder reply");
      const data = new Uint8Array(this.wasm.memory.buffer, out, length);
      const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
      const width = view.getUint32(0, true);
      if (!width) throw Error(new TextDecoder().decode(data.subarray(4)));
      if (length < 12) throw Error("Truncated KTX decoder reply");
      const height = view.getUint32(4, true), format = view.getUint32(8, true);
      if (length !== 12 + width * height * 4) throw Error("Incorrect KTX pixel count");
      return { width, height, format, rgba: data.slice(12) };
    } finally {
      this.wasm.compat_free(pointer, bytes.length);
      if (out) this.wasm.compat_free(out, length);
    }
  }
  png(bytes) {
    return this.call("compat_png", bytes);
  }
  face(bytes) {
    return this.call("compat_face", bytes);
  }
  nativeFace(bytes) {
    return this.call("compat_face_native", bytes);
  }
  faceScene(pose, local) {
    const bytes = new TextEncoder().encode(JSON.stringify({ pose, local, tracked: true }));
    let input = 0, output = 0, length = 0;
    try {
      input = this.wasm.compat_alloc(bytes.length);
      if (!input) throw new Error("Cannot allocate face transform.");
      new Uint8Array(this.wasm.memory.buffer, input, bytes.length).set(bytes);
      const operation = this.wasm.compat_face_scene;
      const packed = operation(input, bytes.length);
      output = Number(packed & 0xffffffffn);
      length = Number(packed >> 32n);
      const result = JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer, output, length)));
      if (!result.ok || !Array.isArray(result.matrix)) throw new Error(result.error ?? "Missing face transform.");
      return result.matrix.map(Math.fround);
    } finally {
      if (input) this.wasm.compat_free(input, bytes.length);
      if (output) this.wasm.compat_free(output, length);
    }
  }
  textureTransform(source, wrapper) {
    const bytes = new TextEncoder().encode(JSON.stringify({ source, wrapper }));
    let input = 0, output = 0, length = 0;
    try {
      input = this.wasm.compat_alloc(bytes.length);
      if (!input) throw new Error("Cannot allocate texture transform.");
      new Uint8Array(this.wasm.memory.buffer, input, bytes.length).set(bytes);
      const operation = this.wasm.compat_texture_affine;
      const packed = operation(input, bytes.length);
      output = Number(packed & 0xffffffffn);
      length = Number(packed >> 32n);
      const result = JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer, output, length)));
      if (!result.ok) throw new Error(result.error ?? "Missing texture transform.");
      return { affine: result.transform.affine.map(Math.fround), matrix: result.transform.matrix.map(Math.fround) };
    } finally {
      if (input) this.wasm.compat_free(input, bytes.length);
      if (output) this.wasm.compat_free(output, length);
    }
  }
  colorContract(operation, request) {
    const bytes = new TextEncoder().encode(JSON.stringify(request));
    const limit = operation === "compat_boolean_decode" ? 256 * 1024 : operation === "compat_compiled_scene_inspect" ? 32 * 1024 * 1024 : operation === "compat_camera_i420" || operation === "compat_camera_bgra" || operation === "compat_camera_texture" ? 64 * 1024 * 1024 : operation === "compat_manifest_feature_query" || operation === "compat_manifest_feature_transfer" || operation === "compat_manifest_feature_load" || operation === "compat_compiled_manifest_fields" || operation === "compat_manifest_properties" || operation === "compat_gatekeeper_query" || operation === "compat_project_change_query" || operation === "compat_project_change_version" || operation === "compat_project_change_range" || operation === "compat_property_load_gate" || operation === "compat_project_changes_normalize" || operation === "compat_project_feature_query" || operation === "compat_source_load_inspect" || operation === "compat_face_source_inspect" ? 1024 * 1024 : 4096;
    if (bytes.length > limit) throw new Error("Color contract input exceeds its buffer limit.");
    const invoke = this.wasm[operation];
    if (!invoke) throw new Error("This core does not include the recovered color contracts.");
    let input = 0, output = 0, length = 0;
    try {
      input = this.wasm.compat_alloc(bytes.length);
      if (!input) throw new Error("Cannot allocate color contract input.");
      new Uint8Array(this.wasm.memory.buffer, input, bytes.length).set(bytes);
      const packed = invoke(input, bytes.length);
      output = Number(packed & 0xffffffffn);
      length = Number(packed >> 32n);
      const response = JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer, output, length)));
      if (!response.ok || !Object.hasOwn(response, "result")) throw new Error(response.error ?? "Missing color contract result.");
      return response.result;
    } finally {
      if (input) this.wasm.compat_free(input, bytes.length);
      if (output) this.wasm.compat_free(output, length);
    }
  }
  /** Numeric action only. Callers must resolve native template points and tracked 3D eye data. */
  eyeballCenter(request) {
    return this.colorContract("compat_eyeball_center", request);
  }
  /** Original native-unit primitive; callers must resolve mapped live vertices and units. */
  trackedEyeCenter(pointsNative) {
    return this.colorContract("compat_tracked_eye_center", { points_native: pointsNative });
  }
  /** Numeric iris fallback only; absence/availability is resolved by the tracker. */
  irisFallback(pointsNative) {
    return this.colorContract("compat_iris_fallback", { points_native: pointsNative });
  }
  /** Native eye direction rotation; this does not infer an iris observation. */
  eyeRotation(irisNative, centerNative) {
    return this.colorContract("compat_eye_rotation", { iris_native: irisNative, center_native: centerNative });
  }
  irisPosition(request) {
    return this.colorContract("compat_iris_position", request);
  }
  materialOutput(request) {
    return this.colorContract("compat_material_output", request);
  }
  compiledMaterialDefaults(model) {
    return this.colorContract("compat_compiled_material_defaults", { model });
  }
  compiledTextureDefaults() {
    return this.colorContract("compat_compiled_texture_defaults", {});
  }
  framebufferSrgbFormat(request) {
    return this.colorContract("compat_framebuffer_srgb_format", request);
  }
  textureFormat(request) {
    return this.colorContract("compat_texture_format", request);
  }
  projectColorSpace(request) {
    const value = request.graphics_config.globalColorSpace;
    if (typeof value === "number" && !Number.isSafeInteger(value)) throw new Error("Use an exact safe integer for the JavaScript color-space input.");
    if (Object.hasOwn(request.graphics_config, "globalColorSpace") && value === void 0) throw new Error("Explicit undefined is not a missing color-space field.");
    return this.colorContract("compat_project_color_space", request);
  }
  colorSpaceMessage(request) {
    if (!Number.isInteger(request.entry_id) || request.entry_id < 0 || request.entry_id > 4294967295) throw new Error("entry_id must be an exact u32.");
    if (!Number.isInteger(request.mode) || request.mode < -2147483648 || request.mode > 2147483647) throw new Error("mode must be an exact i32.");
    if (!Array.isArray(request.metadata) || request.metadata.length !== 17) throw new Error("metadata must contain 17 bytes.");
    for (const byte of request.metadata) if (!Number.isInteger(byte) || byte < 0 || byte > 255) throw new Error("metadata must contain exact bytes.");
    return Uint8Array.from(this.colorContract("compat_color_space_message", request));
  }
  inspectColorSpaceMessage(bytes, studioVersion = 181) {
    if (!(bytes instanceof Uint8Array) || bytes.length !== 34) throw new Error("Expected a 34-byte color-mode frame.");
    return this.colorContract("compat_color_space_message_inspect", { studio_version: studioVersion, bytes: Array.from(bytes) });
  }
  cameraI420(request) {
    if (!(request.bgra instanceof Uint8Array) || request.bgra.length > 16 * 1024 * 1024) throw new Error("Expected bounded BGRA byte storage.");
    for (const key of ["width", "height", "source_stride", "source_offset"]) {
      if (!Number.isSafeInteger(request[key])) throw new Error("Image layout must use exact integers.");
    }
    const raw = this.colorContract(
      "compat_camera_i420",
      { ...request, bgra: Array.from(request.bgra) }
    );
    return { ...raw, y: Uint8Array.from(raw.y), u: Uint8Array.from(raw.u), v: Uint8Array.from(raw.v) };
  }
  cameraUploadAffine(request) {
    if (!Number.isInteger(request.rotation) || request.rotation < -2147483648 || request.rotation > 2147483647) throw new Error("Camera rotation must be an exact i32.");
    for (const key of ["flag0", "flag1"]) {
      if (!Number.isInteger(request[key]) || request[key] < 0 || request[key] > 255) throw new Error("Camera metadata flags must be exact bytes.");
    }
    const out = this.colorContract("compat_camera_upload_affine", request);
    return { affine: out.affine.map(Math.fround), matrix: out.matrix.map(Math.fround) };
  }
  textureColor(request) {
    if (!Number.isInteger(request.encoding) || request.encoding < -2147483648 || request.encoding > 2147483647) throw new Error("Texture encoding must be an exact i32.");
    if (!Number.isInteger(request.premultiplied) || request.premultiplied < 0 || request.premultiplied > 255) throw new Error("Texture premultiplication flag must be an exact byte.");
    return this.colorContract("compat_texture_color", request);
  }
  cameraBgra(request) {
    for (const field of ["y", "u", "v"]) {
      if (!(request[field] instanceof Uint8Array) || request[field].length > 16 * 1024 * 1024) throw new Error("Expected bounded I420 byte planes.");
    }
    if (!Number.isSafeInteger(request.width) || !Number.isSafeInteger(request.height)) throw new Error("Image dimensions must be exact integers.");
    const raw = this.colorContract(
      "compat_camera_bgra",
      { ...request, y: Array.from(request.y), u: Array.from(request.u), v: Array.from(request.v) }
    );
    return { ...raw, bgra: Uint8Array.from(raw.bgra) };
  }
  cameraTexture(request) {
    if (!(request.bgra instanceof Uint8Array) || request.bgra.length > 16 * 1024 * 1024) throw new Error("Expected bounded BGRA texture storage.");
    for (const key of ["width", "height", "source_stride", "native_format"]) {
      if (!Number.isSafeInteger(request[key])) throw new Error("Camera texture layout must use exact integers.");
    }
    const raw = this.colorContract("compat_camera_texture", { ...request, bgra: Array.from(request.bgra) });
    return { ...raw, rgba: Uint8Array.from(raw.rgba) };
  }
  // Registered runtime settings; the caller supplies captured defaults/overrides.
  validateGatekeeper(request) {
    if (!request || typeof request !== "object" || Array.isArray(request) || request.studio_version !== 181 || typeof request.fallback !== "boolean" || Object.keys(request).some((key) => !["studio_version", "name", "entries", "fallback"].includes(key)) || !request.entries || typeof request.entries !== "object" || Array.isArray(request.entries)) {
      throw new Error("Expected bounded Studio 181 gatekeeper entries and an explicit fallback.");
    }
    const entries = Object.entries(request.entries), encoder = new TextEncoder();
    if (entries.length > 1024 || [request.name, ...entries.map(([name]) => name)].some((name) => typeof name !== "string" || name.includes("\0") || encoder.encode(name).length > 64) || entries.some(([, entry]) => !entry || typeof entry !== "object" || Array.isArray(entry) || typeof entry.default_value !== "boolean" || Object.keys(entry).some((key) => !["default_value", "stored_value", "override_value"].includes(key)) || [entry.stored_value, entry.override_value].some((value) => value !== void 0 && value !== null && typeof value !== "boolean"))) {
      throw new Error("Expected NUL-free names up to 64 UTF-8 bytes, boolean defaults and optional boolean overrides.");
    }
  }
  gatekeeper(request) {
    this.validateGatekeeper(request);
    return this.colorContract("compat_gatekeeper_query", request);
  }
  validateProjectChanges(request, nameLimit) {
    const validName = (name) => typeof name === "string" && !name.includes("\0") && new TextEncoder().encode(name).length <= nameLimit;
    if (!request || typeof request !== "object" || Array.isArray(request) || request.studio_version !== 181 || !validName(request.name) || !Array.isArray(request.enabled_changes) || request.enabled_changes.length > 1024 || request.enabled_changes.some((name) => typeof name !== "string" || name.includes("\0") || new TextEncoder().encode(name).length > 256)) {
      throw new Error("Expected bounded Studio 181 project change names.");
    }
    const v = request.project_version;
    if (v !== null && v !== void 0 && (!v || typeof v !== "object" || Array.isArray(v) || Object.keys(v).some((k) => !["prod", "patch", "dev"].includes(k)) || !Number.isInteger(v.prod) || v.prod < 0 || v.prod > 4294967295 || !Number.isInteger(v.patch) || v.patch < 0 || v.patch > 4294967295 || !Number.isInteger(v.dev) || v.dev < -2147483648 || v.dev > 2147483647)) throw new Error("Expected an exact native project version triple.");
  }
  projectChange(request) {
    this.validateProjectChanges(request, 256);
    if (Object.keys(request).some((k) => !["studio_version", "name", "project_version", "enabled_changes"].includes(k))) throw new Error("Unknown project change field.");
    return this.colorContract("compat_project_change_query", request);
  }
  projectChangeVersion(request) {
    this.validateProjectChanges(request, 256);
    if (request.project_version == null || Object.keys(request).some((k) => !["studio_version", "name", "project_version", "enabled_changes"].includes(k))) throw new Error("Expected a loaded project version and known change fields.");
    return this.colorContract("compat_project_change_version", request);
  }
  projectChangeRange(request) {
    if (!request || typeof request !== "object" || Array.isArray(request) || request.project_version == null || Object.keys(request).some((k) => !["studio_version", "start", "end", "project_version", "enabled_changes"].includes(k))) throw new Error("Expected a loaded project change range.");
    this.validateProjectChanges({ studio_version: request.studio_version, name: request.start, project_version: request.project_version, enabled_changes: request.enabled_changes }, 256);
    if (request.end != null) this.validateProjectChanges({ studio_version: request.studio_version, name: request.end, project_version: request.project_version, enabled_changes: request.enabled_changes }, 256);
    return this.colorContract("compat_project_change_range", request);
  }
  propertyLoadGate(request) {
    if (!request || typeof request !== "object" || Array.isArray(request) || Object.keys(request).some((k) => !["studio_version", "start", "end", "model_version", "enabled_changes"].includes(k))) throw new Error("Expected a property load gate request.");
    this.validateProjectChanges({ studio_version: request.studio_version, name: request.start, project_version: request.model_version, enabled_changes: request.enabled_changes }, 256);
    if (request.end != null) this.validateProjectChanges({ studio_version: request.studio_version, name: request.end, project_version: request.model_version, enabled_changes: request.enabled_changes }, 256);
    const names = [request.start, ...request.end == null ? [] : [request.end], ...request.enabled_changes];
    if (names.some((n) => /[\uD800-\uDFFF]/u.test(n))) throw new Error("Expected valid Unicode change names.");
    return this.colorContract("compat_property_load_gate", request);
  }
  projectFeature(request) {
    this.validateProjectChanges(request, 64);
    if (Object.keys(request).some((k) => !["studio_version", "name", "project_version", "enabled_changes", "overrides", "entries", "fallback"].includes(k)) || !request.overrides || typeof request.overrides !== "object" || Array.isArray(request.overrides) || Object.entries(request.overrides).length > 1024 || Object.entries(request.overrides).some(([name, value]) => name.includes("\0") || new TextEncoder().encode(name).length > 64 || typeof value !== "boolean")) {
      throw new Error("Expected bounded boolean project overrides.");
    }
    this.validateGatekeeper({ studio_version: request.studio_version, name: request.name, entries: request.entries, fallback: request.fallback });
    return this.colorContract("compat_project_feature_query", request);
  }
  inspectFaceSource(request) {
    if (!request || typeof request !== "object" || Array.isArray(request) || request.studio_version !== 181 || typeof request.document_json !== "string" || Object.keys(request).some((k) => !["studio_version", "document_json"].includes(k))) {
      throw new Error("Expected Studio 181 face property JSON text.");
    }
    return this.colorContract("compat_face_source_inspect", request);
  }
  compiledFaceDefaults(model) {
    return this.colorContract("compat_compiled_face_defaults", { model });
  }
  compiledSceneDefaults() {
    return this.colorContract("compat_compiled_scene_defaults", {});
  }
  inspectCompiledScene(documentJson) {
    if (typeof documentJson !== "string") throw new Error("Expected compiled document JSON text.");
    return this.colorContract("compat_compiled_scene_inspect", { document_json: documentJson });
  }
  applyCompiledFaceEnum(request) {
    if (!request || typeof request !== "object" || Array.isArray(request) || Object.keys(request).some((k) => !["model", "field", "previous", "value_decimal"].includes(k)) || !Number.isInteger(request.previous) || request.previous < -2147483648 || request.previous > 2147483647 || typeof request.value_decimal !== "string" || !/^\-?[0-9]{1,19}$/.test(request.value_decimal)) {
      throw new Error("Expected a compiled face enum, previous i32 and exact signed i64 decimal text.");
    }
    return this.colorContract("compat_compiled_face_enum", request);
  }
  decodeSourceBoolean(request) {
    if (!request || typeof request !== "object" || Array.isArray(request) || request.studio_version !== 181 || typeof request.value_json !== "string" || new TextEncoder().encode(request.value_json).length > 32 * 1024 || Object.keys(request).some((key) => !["studio_version", "value_json"].includes(key))) {
      throw new Error("Expected Studio 181 scalar JSON text, at most 32 KiB.");
    }
    return this.colorContract("compat_boolean_decode", request);
  }
  inspectCompiledManifest(request) {
    if (!request || typeof request !== "object" || Array.isArray(request) || request.studio_version !== 181 || typeof request.document_json !== "string" || new TextEncoder().encode(request.document_json).length > 128 * 1024 || Object.keys(request).some((key) => !["studio_version", "document_json"].includes(key))) {
      throw new Error("Expected Studio 181 compiled manifest JSON text, at most 128 KiB.");
    }
    return this.colorContract("compat_compiled_manifest_fields", request);
  }
  inspectSourceLoad(request) {
    if (!request || typeof request !== "object" || Array.isArray(request) || request.studio_version !== 181 || typeof request.document_json !== "string" || Object.keys(request).some((k) => !["studio_version", "document_json"].includes(k))) {
      throw new Error("Expected Studio 181 source JSON text.");
    }
    return this.colorContract("compat_source_load_inspect", request);
  }
  normalizeProjectChanges(request) {
    if (!request || typeof request !== "object" || Array.isArray(request) || request.project_version == null || Object.keys(request).some((k) => !["studio_version", "project_version", "enabled_changes"].includes(k))) throw new Error("Expected a loaded project version and explicit change names.");
    this.validateProjectChanges({ ...request, name: "" }, 256);
    return this.colorContract("compat_project_changes_normalize", request);
  }
  // Saved effect properties alone do not establish resolved runtime features.
  manifestFeature(request) {
    if (!request || typeof request !== "object" || Array.isArray(request) || request.studio_version !== 181 || Object.keys(request).some((key) => !["studio_version", "name", "enabled_features", "optional_features"].includes(key)) || !Array.isArray(request.enabled_features) || request.enabled_features.length > 1024 || !request.optional_features || typeof request.optional_features !== "object" || Array.isArray(request.optional_features)) {
      throw new Error("Expected bounded Studio 181 manifest feature collections.");
    }
    const entries = Object.entries(request.optional_features), encoder = new TextEncoder();
    if (entries.length > 1024 || entries.some(([, value]) => typeof value !== "boolean") || [request.name, ...request.enabled_features, ...entries.map(([name]) => name)].some((name) => typeof name !== "string" || encoder.encode(name).length > 64)) {
      throw new Error("Expected feature names of at most 64 UTF-8 bytes and boolean optional values.");
    }
    return this.colorContract("compat_manifest_feature_query", request);
  }
  validateManifestFeatureCollections(request) {
    if (!request || typeof request !== "object" || Array.isArray(request) || request.studio_version !== 181 || Object.keys(request).some((key) => !["studio_version", "enabled_features", "optional_features"].includes(key)) || !Array.isArray(request.enabled_features) || request.enabled_features.length > 1024 || !request.optional_features || typeof request.optional_features !== "object" || Array.isArray(request.optional_features)) {
      throw new Error("Expected bounded Studio 181 feature transfer collections.");
    }
    const entries = Object.entries(request.optional_features), encoder = new TextEncoder();
    if (entries.length > 1024 || entries.some(([, value]) => typeof value !== "boolean") || [...request.enabled_features, ...entries.map(([name]) => name)].some((name) => typeof name !== "string" || name.includes("\0") || encoder.encode(name).length > 64)) {
      throw new Error("Expected NUL-free names of at most 64 UTF-8 bytes and boolean optional values.");
    }
  }
  manifestFeatureTransfer(request) {
    this.validateManifestFeatureCollections(request);
    return this.colorContract("compat_manifest_feature_transfer", request);
  }
  loadManifestFeatures(request) {
    this.validateManifestFeatureCollections(request);
    return this.colorContract("compat_manifest_feature_load", request);
  }
  manifestProperties(request) {
    if (!request || typeof request !== "object" || Array.isArray(request) || request.studio_version !== 181 || Object.keys(request).some((key) => !["studio_version", "properties", "enabled_features"].includes(key)) || !request.properties || typeof request.properties !== "object" || Array.isArray(request.properties) || !Array.isArray(request.enabled_features) || request.enabled_features.length > 1024) {
      throw new Error("Expected resolved Studio 181 manifest booleans and an enabled feature set.");
    }
    const entries = Object.entries(request.properties), encoder = new TextEncoder();
    if (entries.length > 310 || entries.some(([name, value]) => name.includes("\0") || encoder.encode(name).length > 128 || value !== null && typeof value !== "boolean") || request.enabled_features.some((name) => typeof name !== "string" || name.includes("\0") || encoder.encode(name).length > 64)) {
      throw new Error("Manifest properties or feature names exceed the verified input contract.");
    }
    return this.colorContract("compat_manifest_properties", request);
  }
  facePaintUniforms(request) {
    if (!Number.isFinite(request.paint_brightness) || !Number.isFinite(request.background_influence)) throw new Error("Face paint controls must be finite.");
    const result = this.colorContract("compat_face_paint_uniforms", request);
    return { controls: result.controls.map(Math.fround) };
  }
  materialUniforms(request) {
    if (Object.values(request).some((value) => typeof value === "number" && !Number.isFinite(value))) throw new Error("Material factors must be finite.");
    const bytes = new TextEncoder().encode(JSON.stringify(request));
    let input = 0, output = 0, length = 0;
    try {
      input = this.wasm.compat_alloc(bytes.length);
      if (!input) throw new Error("Cannot allocate material uniforms.");
      new Uint8Array(this.wasm.memory.buffer, input, bytes.length).set(bytes);
      const operation = this.wasm.compat_material_uniforms;
      const packed = operation(input, bytes.length);
      output = Number(packed & 0xffffffffn);
      length = Number(packed >> 32n);
      const result = JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer, output, length)));
      if (!result.ok) throw new Error(result.error ?? "Missing material uniforms.");
      const u = result.uniforms;
      return {
        material_lighting: u.material_lighting.map(Math.fround),
        extended_material_lighting: u.extended_material_lighting.map(Math.fround),
        normal_scale: Math.fround(u.normal_scale),
        clearcoat_normal_scale: Math.fround(u.clearcoat_normal_scale)
      };
    } finally {
      if (input) this.wasm.compat_free(input, bytes.length);
      if (output) this.wasm.compat_free(output, length);
    }
  }
  lightModels(request) {
    const bytes = new TextEncoder().encode(stringifyFloatInputs(request));
    let input = 0, output = 0, length = 0;
    try {
      input = this.wasm.compat_alloc(bytes.length);
      if (!input) throw new Error("Cannot allocate light models.");
      const operation = this.wasm.compat_light_models;
      if (!operation) throw new Error("This core does not include runtime light model conversion.");
      new Uint8Array(this.wasm.memory.buffer, input, bytes.length).set(bytes);
      const packed = operation(input, bytes.length);
      output = Number(packed & 0xffffffffn);
      length = Number(packed >> 32n);
      const result = JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer, output, length)));
      if (!result.ok || !Array.isArray(result.records)) throw new Error(result.error ?? "Missing light model records.");
      return result.records;
    } finally {
      if (input) this.wasm.compat_free(input, bytes.length);
      if (output) this.wasm.compat_free(output, length);
    }
  }
  lightRecords(sources) {
    const bytes = new TextEncoder().encode(stringifyFloatInputs({ sources }));
    let input = 0, output = 0, length = 0;
    try {
      input = this.wasm.compat_alloc(bytes.length);
      if (!input) throw new Error("Cannot allocate light sources.");
      new Uint8Array(this.wasm.memory.buffer, input, bytes.length).set(bytes);
      const operation = this.wasm.compat_light_records;
      const packed = operation(input, bytes.length);
      output = Number(packed & 0xffffffffn);
      length = Number(packed >> 32n);
      const result = JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer, output, length)));
      if (!result.ok || !Array.isArray(result.records)) throw new Error(result.error ?? "Missing light records.");
      return result.records;
    } finally {
      if (input) this.wasm.compat_free(input, bytes.length);
      if (output) this.wasm.compat_free(output, length);
    }
  }
  lightUniforms(request) {
    const bytes = new TextEncoder().encode(stringifyFloatInputs(request));
    let input = 0, output = 0, length = 0;
    try {
      input = this.wasm.compat_alloc(bytes.length);
      if (!input) throw new Error("Cannot allocate light uniforms.");
      new Uint8Array(this.wasm.memory.buffer, input, bytes.length).set(bytes);
      const operation = this.wasm.compat_light_uniforms;
      const packed = operation(input, bytes.length);
      output = Number(packed & 0xffffffffn);
      length = Number(packed >> 32n);
      const result = JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer, output, length)));
      if (!result.ok) throw new Error(result.error ?? "Missing light uniforms.");
      return result.uniforms;
    } finally {
      if (input) this.wasm.compat_free(input, bytes.length);
      if (output) this.wasm.compat_free(output, length);
    }
  }
  materialLod(request) {
    for (const values of [request.camera_basis, request.camera_position, request.object_position])
      if (!Array.isArray(values) || values.length !== 4 || values.some((value) => !Number.isFinite(value))) throw new Error("Expected finite four-component material LOD inputs.");
    const bytes = new TextEncoder().encode(JSON.stringify(request));
    let input = 0, output = 0, length = 0;
    try {
      input = this.wasm.compat_alloc(bytes.length);
      if (!input) throw new Error("Cannot allocate material LOD inputs.");
      new Uint8Array(this.wasm.memory.buffer, input, bytes.length).set(bytes);
      const operation = this.wasm.compat_material_lod;
      const packed = operation(input, bytes.length);
      output = Number(packed & 0xffffffffn);
      length = Number(packed >> 32n);
      const result = JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer, output, length)));
      if (!result.ok) throw new Error(result.error ?? "Missing material LOD selection.");
      return result.selection;
    } finally {
      if (input) this.wasm.compat_free(input, bytes.length);
      if (output) this.wasm.compat_free(output, length);
    }
  }
  materialLodFromMatrices(request) {
    for (const values of [request.camera_matrix, request.model_matrix])
      if (!Array.isArray(values) || values.length !== 16 || values.some((value) => !Number.isFinite(value))) throw new Error("Expected finite 4x4 material LOD matrices.");
    const bytes = new TextEncoder().encode(JSON.stringify(request));
    let input = 0, output = 0, length = 0;
    try {
      input = this.wasm.compat_alloc(bytes.length);
      if (!input) throw new Error("Cannot allocate material LOD matrices.");
      new Uint8Array(this.wasm.memory.buffer, input, bytes.length).set(bytes);
      const operation = this.wasm.compat_material_lod_matrices;
      const packed = operation(input, bytes.length);
      output = Number(packed & 0xffffffffn);
      length = Number(packed >> 32n);
      const result = JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer, output, length)));
      if (!result.ok) throw new Error(result.error ?? "Missing material LOD matrix result.");
      return { camera_position: result.result.camera_position.map(Math.fround), selection: result.result.selection };
    } finally {
      if (input) this.wasm.compat_free(input, bytes.length);
      if (output) this.wasm.compat_free(output, length);
    }
  }
  particleOperation(operation, request, limit) {
    const fn = this.wasm[operation];
    if (typeof fn !== "function") throw new Error(`This core does not include ${operation}.`);
    const bytes = new TextEncoder().encode(stringifyFloatInputs(request));
    if (bytes.length > limit) throw new Error("Particle input exceeds the operation size limit.");
    let input = 0, output = 0, length = 0;
    try {
      input = this.wasm.compat_alloc(bytes.length);
      if (!input) throw new Error("Cannot allocate particle input.");
      new Uint8Array(this.wasm.memory.buffer, input, bytes.length).set(bytes);
      const packed = fn(input, bytes.length);
      output = Number(packed & 0xffffffffn);
      length = Number(packed >> 32n);
      const response = JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer, output, length)));
      if (!response.ok) throw new Error(response.error ?? "Missing particle result.");
      return response.result;
    } finally {
      if (input) this.wasm.compat_free(input, bytes.length);
      if (output) this.wasm.compat_free(output, length);
    }
  }
  particleClockOutput(state) {
    for (const value of [state.start_ns, state.last_birth_ns, state.last_tick_ns])
      if (!Number.isSafeInteger(value)) throw new Error("Particle clock output exceeds JavaScript integer precision.");
  }
  /** Effective low32 seed bits. OS entropy and effect-wide call ordering are external. */
  particleRandomSeed(seed) {
    if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) throw new Error("Random seed must be an unsigned 32-bit integer.");
    return this.particleOperation("compat_random_seed", { seed }, 128);
  }
  particleRandomGenerate(request) {
    return this.particleOperation("compat_random_generate", request, 32 * 1024);
  }
  /** Original model defaults/conversion/finalization; full deserialization is separate. */
  particleConfig(source) {
    if (source && typeof source === "object" && "warmupDurationInMillis" in source && !Number.isSafeInteger(source.warmupDurationInMillis))
      throw new Error("Particle warmup must be an exact safe integer.");
    const result = this.particleOperation("compat_particle_config", source, 32 * 1024);
    if (!Number.isSafeInteger(result.warmup_ms)) throw new Error("Particle warmup output exceeds JavaScript integer precision.");
    return result;
  }
  /** Original packed draw records. Does not submit geometry or emulate shaders. */
  particleRender(records) {
    if (!Array.isArray(records) || records.length > 65536) throw new Error("Expected at most 65536 particle render records.");
    return this.particleOperation("compat_particle_render", records, 32 * 1024 * 1024).map((record) => record.map(Math.fround));
  }
  particleSort(request) {
    return this.particleOperation("compat_particle_sort", request, 8 * 1024 * 1024);
  }
  particleDefaultPrefab() {
    return this.particleOperation("compat_particle_default_prefab", {}, 128);
  }
  /** Original clear preserves clocks/rate/next ID; death records retain input order. */
  particleClear(request) {
    this.particleClockOutput(request.state);
    const result = this.particleOperation("compat_particle_clear", request, 32 * 1024 * 1024);
    this.particleClockOutput(result.state);
    return result;
  }
  particleConfigApply(request) {
    if (!Number.isSafeInteger(request.now_ns)) throw new Error("Particle clocks must be exact safe integers.");
    this.particleClockOutput(request.state);
    if (request.source && typeof request.source === "object" && "warmupDurationInMillis" in request.source && !Number.isSafeInteger(request.source.warmupDurationInMillis))
      throw new Error("Particle warmup must be an exact safe integer.");
    const result = this.particleOperation("compat_particle_config_apply", request, 32 * 1024 * 1024);
    this.particleClockOutput(result.state);
    if (!Number.isSafeInteger(result.settings.warmup_ms)) throw new Error("Particle warmup output exceeds JavaScript integer precision.");
    return result;
  }
  particleInitialize(request) {
    for (const value of [request.now_ns, request.warmup_ms])
      if (!Number.isSafeInteger(value)) throw new Error("Particle clocks must be exact safe integers.");
    const result = this.particleOperation("compat_particle_initialize", request, 32 * 1024);
    this.particleClockOutput(result.state);
    return result;
  }
  /** Consumes the recovered generator transactionally in exact numerical tick order. */
  particleSeededTick(request) {
    for (const value of [request.now_ns, request.warmup_ms, request.state.start_ns, request.state.last_birth_ns, request.state.last_tick_ns])
      if (!Number.isSafeInteger(value)) throw new Error("Particle clocks must be exact safe integers.");
    const result = this.particleOperation("compat_particle_seeded_tick", request, 32 * 1024 * 1024);
    this.particleClockOutput(result.tick.state);
    return result;
  }
  /** Recovered spawn modifier transform. */
  particleTransform(request) {
    const bytes = new TextEncoder().encode(stringifyFloatInputs(request));
    let input = 0, output = 0, length = 0;
    if (bytes.length > 8192) throw new Error("Particle transform input exceeds 8 KiB.");
    try {
      input = this.wasm.compat_alloc(bytes.length);
      if (!input) throw new Error("Cannot allocate particle transform input.");
      new Uint8Array(this.wasm.memory.buffer, input, bytes.length).set(bytes);
      const operation = this.wasm.compat_particle_transform;
      if (typeof operation !== "function") throw new Error("This core does not include the particle transform.");
      const packed = operation(input, bytes.length);
      output = Number(packed & 0xffffffffn);
      length = Number(packed >> 32n);
      const response = JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer, output, length)));
      if (!response.ok) throw new Error(response.error ?? "Missing particle transform result.");
      const result = response.result;
      return { position: result.position.map(Math.fround), velocity: result.velocity.map(Math.fround), basis: result.basis.map(Math.fround) };
    } finally {
      if (input) this.wasm.compat_free(input, bytes.length);
      if (output) this.wasm.compat_free(output, length);
    }
  }
  /** Recovered particle numerics with explicit RNG samples and transactional state. */
  particleTick(request) {
    for (const clock of [request.now_ns, request.warmup_ms, request.state.start_ns, request.state.last_birth_ns, request.state.last_tick_ns])
      if (!Number.isSafeInteger(clock)) throw new Error("Particle clocks must be exact safe integer nanoseconds/milliseconds.");
    const bytes = new TextEncoder().encode(stringifyFloatInputs(request));
    if (bytes.length > 32 * 1024 * 1024) throw new Error("Particle lifecycle input exceeds 32 MiB.");
    let input = 0, output = 0, length = 0;
    try {
      input = this.wasm.compat_alloc(bytes.length);
      if (!input) throw new Error("Cannot allocate particle input.");
      new Uint8Array(this.wasm.memory.buffer, input, bytes.length).set(bytes);
      const operation = this.wasm.compat_particle_tick;
      if (typeof operation !== "function") throw new Error("This core does not include the particle lifecycle.");
      const packed = operation(input, bytes.length);
      output = Number(packed & 0xffffffffn);
      length = Number(packed >> 32n);
      const response = JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer, output, length)));
      if (!response.ok) throw new Error(response.error ?? "Missing particle lifecycle result.");
      const result = response.result;
      for (const clock of [result.state.start_ns, result.state.last_birth_ns, result.state.last_tick_ns])
        if (!Number.isSafeInteger(clock)) throw new Error("Particle clock output exceeds JavaScript integer precision.");
      return result;
    } finally {
      if (input) this.wasm.compat_free(input, bytes.length);
      if (output) this.wasm.compat_free(output, length);
    }
  }
  /** Recovered CPU UV-based blend arithmetic; source/runtime routing is separate. */
  prepareFaceBlend(request) {
    return prepareFaceBlend(this.wasm, request, (r) => this.faceBlend(r));
  }
  faceBlend(request) {
    const number = (value) => {
      if (typeof value !== "number" || !Number.isFinite(value)) throw new Error("Face blend inputs must be finite numbers.");
      return Object.is(value, -0) ? "-0.0" : String(value);
    };
    const vector = (values) => {
      if (!Array.isArray(values)) throw new Error("Face blend requires numeric arrays.");
      return "[" + values.map(number).join(",") + "]";
    };
    if (!Array.isArray(request.targets)) throw new Error("Face blend requires a target array.");
    const targets = request.targets.map((t) => `{"positions":${vector(t.positions)},"uvs":${vector(t.uvs)},"weight":${number(t.weight)},"scale":${number(t.scale)}}`);
    const bytes = new TextEncoder().encode(`{"base":${vector(request.base)},"uvs":${vector(request.uvs)},"initial":${vector(request.initial)},"targets":[${targets.join(",")}]}`);
    let input = 0, output = 0, length = 0;
    try {
      input = this.wasm.compat_alloc(bytes.length);
      if (!input) throw new Error("Cannot allocate face blend input.");
      new Uint8Array(this.wasm.memory.buffer, input, bytes.length).set(bytes);
      const operation = this.wasm.compat_face_blend;
      const packed = operation(input, bytes.length);
      output = Number(packed & 0xffffffffn);
      length = Number(packed >> 32n);
      const result = JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer, output, length)));
      if (!result.ok || !Array.isArray(result.positions)) throw new Error(result.error ?? "Missing face blend positions.");
      return result.positions.map(Math.fround);
    } finally {
      if (input) this.wasm.compat_free(input, bytes.length);
      if (output) this.wasm.compat_free(output, length);
    }
  }
  environmentTransform(rotation) {
    if (rotation.length !== 3 || rotation.some((value) => !Number.isFinite(value))) throw new Error("Expected three finite environment rotation angles.");
    const bytes = new TextEncoder().encode("[" + rotation.map((value) => Object.is(value, -0) ? "-0.0" : JSON.stringify(value)).join(",") + "]");
    let input = 0, output = 0, length = 0;
    try {
      input = this.wasm.compat_alloc(bytes.length);
      if (!input) throw new Error("Cannot allocate environment rotation.");
      new Uint8Array(this.wasm.memory.buffer, input, bytes.length).set(bytes);
      const operation = this.wasm.compat_environment_transform;
      const packed = operation(input, bytes.length);
      output = Number(packed & 0xffffffffn);
      length = Number(packed >> 32n);
      const result = JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer, output, length)));
      if (!result.ok) throw new Error(result.error ?? "Missing environment rotation.");
      return result.matrix.map(Math.fround);
    } finally {
      if (input) this.wasm.compat_free(input, bytes.length);
      if (output) this.wasm.compat_free(output, length);
    }
  }
  /** Existing WASM T*Rz*Ry*Rx*S path; used by host patch staging without a core rebuild. */
  sceneTransform(transform) {
    if (!transform || typeof transform !== "object" || !["position", "rotation", "scale"].every((key) => Array.isArray(transform[key]) && transform[key].length === 3 && transform[key].every((value) => Number.isFinite(value)))) {
      throw new Error("Expected finite position, rotation and scale triples.");
    }
    const encode = (values) => values.map((value) => Object.is(value, -0) ? "-0.0" : JSON.stringify(value)).join(",");
    const bytes = new TextEncoder().encode(`{"position":[${encode(transform.position)}],"rotation":[${encode(transform.rotation)}],"scale":[${encode(transform.scale)}]}`);
    let input = 0, output = 0, length = 0;
    try {
      input = this.wasm.compat_alloc(bytes.length);
      if (!input) throw new Error("Cannot allocate scene transform.");
      new Uint8Array(this.wasm.memory.buffer, input, bytes.length).set(bytes);
      const operation = this.wasm.compat_scene_transform;
      if (!operation) throw new Error("This core does not include scene transform conversion.");
      const packed = operation(input, bytes.length);
      output = Number(packed & 0xffffffffn);
      length = Number(packed >> 32n);
      const result = JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer, output, length)));
      if (!result.ok || !Array.isArray(result.matrix)) throw new Error(result.error ?? "Missing scene transform.");
      return result.matrix.map(Math.fround);
    } finally {
      if (input) this.wasm.compat_free(input, bytes.length);
      if (output) this.wasm.compat_free(output, length);
    }
  }
  cameraProjection(request) {
    const bytes = new TextEncoder().encode(JSON.stringify(request));
    let input = 0, output = 0, length = 0;
    try {
      input = this.wasm.compat_alloc(bytes.length);
      if (!input) throw new Error("Cannot allocate camera projection.");
      new Uint8Array(this.wasm.memory.buffer, input, bytes.length).set(bytes);
      const operation = this.wasm.compat_camera_projection;
      const packed = operation(input, bytes.length);
      output = Number(packed & 0xffffffffn);
      length = Number(packed >> 32n);
      const result = JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer, output, length)));
      if (!result.ok) throw new Error(result.error ?? "Missing camera projection.");
      return Object.fromEntries(Object.entries(result.projection).map(([k, v]) => [k, v.map(Math.fround)]));
    } finally {
      if (input) this.wasm.compat_free(input, bytes.length);
      if (output) this.wasm.compat_free(output, length);
    }
  }
  faceTopology(bytes, options) {
    const request = new TextEncoder().encode(JSON.stringify(options));
    let model = 0, input = 0, output = 0, length = 0;
    try {
      model = this.wasm.compat_alloc(bytes.length);
      input = this.wasm.compat_alloc(request.length);
      if (!model || !input) throw new Error("Face topology input exceeds the memory limit.");
      new Uint8Array(this.wasm.memory.buffer, model, bytes.length).set(bytes);
      new Uint8Array(this.wasm.memory.buffer, input, request.length).set(request);
      const packed = this.wasm.compat_face_topology(model, bytes.length, input, request.length);
      output = Number(packed & 0xffffffffn);
      length = Number(packed >> 32n);
      const result = JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer, output, length)));
      if (!result.ok) throw new Error(result.error);
      return result.topology;
    } finally {
      if (model) this.wasm.compat_free(model, bytes.length);
      if (input) this.wasm.compat_free(input, request.length);
      if (output) this.wasm.compat_free(output, length);
    }
  }
  edit(project, nodeId, propertiesJson) {
    return this.call("compat_edit", new TextEncoder().encode(JSON.stringify({ project, node_id: nodeId, properties_json: propertiesJson })));
  }
  add(project) {
    return this.call("compat_add", new TextEncoder().encode(JSON.stringify(project)));
  }
};

// projects/spark-revival/lab/builds/sparkle-expanded-core-forward-20261204/source/editor/src/compiler.ts
async function openCompiler(wasm) {
  const core = await CompatibilityCore.load(wasm);
  return async (bytes, filename, name) => {
    const editable = core.import(bytes, filename);
    editable.name = name;
    const result = await core.compileEffect(editable);
    if (result.warnings?.length) throw Error(result.warnings.join(" "));
    return result;
  };
}
export {
  openCompiler
};
