import type {CompatibilityCore, Project, SceneNode} from './core';

interface SourceScene {
  owner: SceneNode;
  scene: SceneNode;
  focus: SceneNode;
  version: number;
  manifest?: SceneNode;
  materials?: SceneNode;
  fonts?: SceneNode;
  layers?: SceneNode;
  canAddMaterialGroup: boolean;
  canAddFontGroup: boolean;
  missingImageGroups: string[];
}

const cache = new WeakMap<Project, SourceScene | undefined>();
const only = <T>(items: T[]) => items.length === 1 ? items[0] : undefined;
const archivedSceneVersions = new Set([73,74,84,88,133,135,136,137,148,150,160,161,162,170,171,174,178]);

/** New object templates are verified for the bundled v171 schema and native v181 scenes only. */
export function supportsNativeObjectCreation(project:Project):boolean {
  const scope=mainSourceScene(project);
  return !!scope&&project.versions.length===1&&(scope.version===171||scope.version===181);
}

// The version and capabilities of an embedded block belong to that block.
// The outer project's .arproj owns the simulator scene and its authoring menus.
export function mainSourceScene(project: Project): SourceScene | undefined {
  if (cache.has(project)) return cache.get(project);
  const scope = findScene(project);
  cache.set(project, scope);
  return scope;
}

export function withImageCollections(core:CompatibilityCore,project:Project):Project{
  const scene=mainSourceScene(project);
  if(!scene?.missingImageGroups.length)return project;
  const sections=scene.missingImageGroups.map(modelName=>({modelName,identifier:modelName+':1-'+crypto.randomUUID(),children:[]}));
  const edit={document:scene.owner.document,pointer:scene.owner.pointer,properties_json:'{}',append_children:sections};
  return core.import(new TextEncoder().encode(JSON.stringify({...project,edits:[...project.edits,edit]})));
}

/** Asset ownership follows the package's root. This lookup does not authorize
 * inserting scene templates or choosing a schema for newly created records. */
export function sourceDocumentOwner(project:Project):SceneNode|undefined{
  if(project.preview.compiled_document)return;
  const roots=project.nodes.filter(n=>n.model==='document'&&!n.pointer);
  return project.package?.root_document
    ? roots.find(n=>n.document===project.package!.root_document)
    : only(roots);
}

function findScene(project: Project): SourceScene | undefined {
  const owner=sourceDocumentOwner(project);
  const source = owner && project.source_documents[owner.document];
  if (!owner || !source) return;
  const document = JSON.parse(source.original_json.replace(/^\uFEFF/, ''));
  const version = document.version?.prod;
  if (!archivedSceneVersions.has(version) && version !== 181) return;
  const child = (model: string) => only(project.nodes.filter(n => n.parent === owner.id && n.model === model));
  let scene = child('scene');
  if (!scene) {
    const scenes = new Set<SceneNode>();
    const prefix = owner.document.slice(0, owner.document.lastIndexOf('/') + 1);
    for (const item of document.children ?? []) {
      if (typeof item?.sectionFileLocation !== 'string') continue;
      const relative = item.sectionFileLocation.replaceAll('\\', '/');
      const paths = [prefix + relative, relative];
      for (const n of project.nodes) {
        if (n.model === 'scene' && !n.pointer && paths.includes(n.document)) scenes.add(n);
      }
    }
    scene = only([...scenes]);
  }
  if (!scene) return;
  const focus = only(project.nodes.filter(n => n.model === 'focalDistance' && n.document === scene.document
    && n.pointer.startsWith(scene.pointer + '/children/')));
  if (!focus) return;
  const groups = (document.children ?? []) as {modelName?: string; sectionFileLocation?: string}[];
  const knownSections = groups.every(c => c.modelName || (typeof c.sectionFileLocation === 'string' && /\.scene$/i.test(c.sectionFileLocation)));
  const missing = (model:string) => knownSections && !groups.some(c => c.modelName === model)
    && !project.nodes.some(n=>n.parent===owner.id&&n.model===model);
  const imageGroups = document.usingPatchesV2 === true ? ['textures','exportConfig'] : ['textures'];
  return {owner, scene, focus, version, manifest: child('manifest'), materials: child('materials'), fonts: child('fonts'), layers: child('layers'),
    canAddMaterialGroup: missing('materials'), canAddFontGroup:missing('fonts'), missingImageGroups:imageGroups.filter(missing)};
}
