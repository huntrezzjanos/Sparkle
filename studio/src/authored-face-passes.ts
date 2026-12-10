import type {Project} from './core';

type FaceProcessor = 'retouchingProcessor' | 'preProcessorWarp';

/** Matched authored and exported face IDs in v73, v88, v133, v148 and v171.
 * The editable document uses a different numeric enum from fbfx. Resolve its
 * material in the same document before treating a saved face as a pass input. */
export function authoredFaceProcessors(project:Pick<Project,'nodes'|'preview'>):Map<string,FaceProcessor> {
  const passes = new Map<string,FaceProcessor>();
  if (project.preview.compiled_document) return passes;
  const materials = new Map<string,Map<string,string>>();
  for (const node of project.nodes) {
    if (node.model !== 'retouchingMaterial' && node.model !== 'blend_shape_to_warp_map_material_model') continue;
    if (!node.identifier) continue;
    let document = materials.get(node.document);
    if (!document) materials.set(node.document, document = new Map());
    document.set(node.identifier, node.model);
  }
  if (!materials.size) return passes;
  for (const node of project.nodes) {
    if (node.model !== 'facehigh') continue;
    const props = JSON.parse(node.properties_json);
    const material = materials.get(node.document)?.get(props.materialIdentifier);
    if ((props.renderPass === 5 || props.renderPass === 'retouchingProcessor') && material === 'retouchingMaterial') {
      passes.set(node.id, 'retouchingProcessor');
    } else if ((props.renderPass === 8 || props.renderPass === 'preProcessorWarp') && material === 'blend_shape_to_warp_map_material_model') {
      passes.set(node.id, 'preProcessorWarp');
    }
  }
  return passes;
}
