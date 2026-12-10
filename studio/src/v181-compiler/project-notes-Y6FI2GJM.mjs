import {
  omitProjectFiles
} from "./chunk-6I3NMPYC.mjs";
import {
  unzipSync
} from "./chunk-V2LPM7AP.mjs";
import "./chunk-B7F5QLE5.mjs";

// projects/spark-revival/lab/builds/sparkle-expanded-core-forward-20261204/source/editor/src/project-notes.ts
var decoder = new TextDecoder("utf-8", { fatal: true });
var normalize = (key) => key.replaceAll("\\", "/").toLowerCase();
function isWorkingNote(relative) {
  if (/^(?:notes?|readme)\.(?:txt|md)$/i.test(relative)) return true;
  return /^notes\/[^/]+\.(?:txt|md)$/i.test(relative) && !/(?:licen[cs]e|credits?|attributions?|copyright)/i.test(relative);
}
function omitUnreferencedNotes(project, saved, rejected) {
  if (saved.extension !== "arprojpkg" || !project.versions.includes(181)) return;
  const members = unzipSync(saved.bytes), roots = Object.keys(members).filter((k) => /\.arproj$/i.test(k));
  if (roots.length !== 1) return;
  const prefix = roots[0].slice(0, roots[0].lastIndexOf("/") + 1);
  const searchable = [
    ...Object.values(project.source_documents).map((d) => d.original_json),
    ...project.nodes.map((node) => node.properties_json),
    JSON.stringify(project.edits)
  ].join("\n").toLowerCase();
  const omitted = /* @__PURE__ */ new Set();
  for (const [name, bytes] of Object.entries(members)) {
    if (!name.startsWith(prefix) || !isWorkingNote(name.slice(prefix.length))) continue;
    const basename = normalize(name).split("/").at(-1);
    if (searchable.includes(basename) || searchable.includes(encodeURIComponent(basename).toLowerCase())) continue;
    try {
      if (decoder.decode(bytes).includes("\0")) continue;
    } catch {
      continue;
    }
    omitted.add(name);
  }
  if (![...omitted].some((k) => normalize(k) === normalize(rejected) || normalize(k.slice(prefix.length)) === normalize(rejected))) return;
  return omitProjectFiles(saved.bytes, omitted);
}
export {
  omitUnreferencedNotes
};
