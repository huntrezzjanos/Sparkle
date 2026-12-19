import type {CompatibilityCore,SceneNode} from './core';
import type {MountedBlockPlane} from './authored-block-instances';
import {legacyScreenProgram} from './legacy-screen-program';
import {modernInputs,type ModernBinding} from './modern-block-inputs';
import {connectedBlockScalar,modernDiffuseProgram} from './modern-diffuse-program';
import {scalarSignal} from './modern-gesture-transforms';
import {patchProgramOwner} from './patch-program-owner';
import {sourceDocumentOwner} from './source-scene';

// The editable block stores a signed tag and its host writes the unsigned
// decimal spelling. modernInputs already pairs those IDs without rounding.
function blockReader(core:CompatibilityCore,plane:MountedBlockPlane){
  const {owner,host}=plane;
  let bindings:ModernBinding[]|undefined;
  return (id:string)=>{
    const instance=owner.nodes.find(n=>n.id===host);
    if(!instance)throw Error('Missing plane block instance.');
    bindings??=modernInputs(core,owner,instance);
    const key=id.replace(/^block_port_model:/,'block_input_port_model:');
    const binding=bindings.find(b=>b.key===key);
    if(!binding)throw Error('Missing plane block input '+id+'.');
    const field={type:binding.current.type,value:binding.sourceValue};
    if(!binding.locked)return field;
    const root=sourceDocumentOwner(owner),graph=root&&patchProgramOwner(owner,root)?.program;
    if(!root||!graph||!Array.isArray(graph.patches)||!Array.isArray(graph.connections))
      throw Error('Missing containing patch graph.');
    const sinks=graph.patches.filter(p=>p.modelName==='block_input_patch_model'&&
      p.object===instance.identifier&&p.blockPortDefinitionModelIdentifier===key);
    const tag=binding.patchId.slice(binding.patchId.lastIndexOf('~')+1);
    if(sinks.length!==1||field.type!==0)throw Error('Unsupported connection to '+binding.name+'.');
    const wires=graph.connections.filter(c=>c.toPatch===sinks[0].identifier);
    if(wires.length!==1||wires[0].toPort!==tag)throw Error('Missing or ambiguous input on '+binding.name+'.');
    const wire=wires[0];
    const sample=scalarSignal(connectedBlockScalar(owner,core,root,wire.fromPatch,wire.fromPort));
    if(!sample||!Number.isFinite(Math.fround(sample(0))))throw Error('Unsupported signal on '+binding.name+'.');
    return {...field,sample};
  };
}

/** A primitive plane has no GLB locator. Resolve its material in the child
 * package, while patches can take inputs from this particular instance. */
export function blockPlaneSurface(core:CompatibilityCore,plane:MountedBlockPlane){
  const {project,node}=plane;
  function record(id:string):SceneNode{
    const row=project.nodes.find(n=>n.id===id);
    if(!row)throw Error('Missing plane or material record.');
    return row;
  }
  const p=JSON.parse(record(node.id).properties_json);
  const width=p.textureWidth??.1,height=p.textureHeight??.1;
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||
    p.renderPassIdentifiers?.length||p.deformationPrefabIdentifier)
    throw Error('Unsupported plane dimensions or render pass.');
  const source=project.preview.materials[p.materialIdentifier];
  if(!p.materialIdentifier&&p.isMaterialIdentifierEnabled!==true)return {width,height};
  if(!source||!p.isMaterialIdentifierEnabled)throw Error('Missing plane material.');
  const material=record(source.source_node_id),fields=JSON.parse(material.properties_json);
  const program=modernDiffuseProgram(project,core,material)??
    legacyScreenProgram(project,material,true,blockReader(core,plane));
  // Early default materials use RGB24 with transparency stored separately.
  const opacity=material.model==='defaultMaterial'&&Number.isInteger(fields.diffuseFactor)&&
    fields.diffuseFactor>=0&&fields.diffuseFactor<=0xffffff&&Number.isFinite(fields.transparency)
    ?fields.transparency:undefined;
  return {width,height,source,program,opacity};
}
