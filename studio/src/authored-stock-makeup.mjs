import {graphSignature} from './source-makeup-graph.mjs';
import stock from './source-makeup-stock.json' with {type:'json'};

const cache=new WeakMap();
const destinations=new WeakMap();
const colors=new Set(['Lips Color','Eyeliner Color','Eyeshadow Color']);
const current=node=>JSON.parse(node.properties_json);
const unique=list=>list.length===1?list[0]:undefined;
const diffuseSlot=fields=>fields.objectProperty===11||fields.objectProperty==='diffuse_texture_slot';
export function hasEditableMakeupSink(project,materialIds){
  if(project.preview.compiled_document)return false;
  let ids=destinations.get(project);
  if(!ids){
    ids=new Set(project.nodes.filter(n=>n.model==='consumer_patch_model').map(current)
      .filter(n=>diffuseSlot(n)&&typeof n.object==='string').map(n=>n.object));
    destinations.set(project,ids);
  }
  return materialIds.some(id=>ids.has(id));
}
function unpackColor(value){
  if(!Number.isInteger(value)||value<0||value>0xffffffff)return;
  return [16,8,0,24].map(shift=>(value>>>shift&255)/255);
}
function scalarOrColor(stored,color){
  if(color&&stored?.t==='color')return unpackColor(stored.v);
  if(color&&stored?.t==='vec4'&&Array.isArray(stored.v)&&stored.v.length===4&&stored.v.every(Number.isFinite))return stored.v;
  if(!color&&stored?.t==='double'&&Number.isFinite(stored.v))return stored.v;
}
function getPatches(project,document,table){
  const prefix='/visual_programming/'+table+'/';
  return project.nodes.filter(node=>node.document===document&&node.pointer.startsWith(prefix)&&!node.pointer.slice(prefix.length).includes('/')).map(current);
}
async function resolve(project,materialIds,core){
  if(!project.package||!hasEditableMakeupSink(project,materialIds))return;
  const sinks=project.nodes.filter(n=>n.model==='consumer_patch_model').filter(n=>{
    const fields=current(n);return materialIds.includes(fields.object)&&diffuseSlot(fields);
  });
  const sink=unique(sinks);if(!sink)return;
  const patches=getPatches(project,sink.document,'patches'),ports=getPatches(project,sink.document,'ports'),connections=getPatches(project,sink.document,'connections');
  const all=new Map(patches.map(n=>[n.identifier,n]));
  const output=unique(connections.filter(n=>n.toPatch===sink.identifier&&n.toPort==='1'));
  const group=all.get(output?.fromPatch);
  if(group?.modelName!=='patch_group_model'||output.fromPort!==stock.outputTag)return;
  if((await graphSignature(group,patches,ports,connections))?.hash!==stock.graph)return;
  const groupPorts=new Map(ports.map(n=>[n.identifier,n]));
  const assetById=id=>unique(project.nodes.filter(n=>n.identifier===id));
  const inputs=new Map(),textures=new Map();
  const blockOutputs=new Map();
  for(const portId of group.inputPorts){
    const port=groupPorts.get(portId),spec=stock.ports[port?.portTag];
    if(!spec)return;
    const incoming=connections.filter(c=>c.toPatch===group.identifier&&c.toPort===port.portTag);
    if(incoming.length>1)return;
    const edge=incoming[0],producer=all.get(edge?.fromPatch);
    if(edge&&producer?.modelName!=='producer_patch_model')return;
    const object=edge&&assetById(producer.object);
    if(spec.texture||spec.face){
      if(!object||edge.fromPort!=='0')return;
      if(spec.face){if(object.model!=='image_sourced_texture_model')return;continue;}
      const fields=current(object);
      if(object.model!=='texture'||typeof fields.assetLocator!=='string'||(fields.colorEncoding!=='linear'&&fields.colorEncoding!==0))return;
      textures.set(spec.texture,fields.assetLocator);
      continue;
    }
    let literal;
    if(edge){
      if(object?.model!=='block_scene_model')return;
      if(!blockOutputs.has(object.id)){
        const defs=project.nodes.filter(n=>n.model==='block_model'&&current(n).instances?.includes(object.identifier));
        const def=unique(defs);if(!def)return;
        const locator=current(def).assetLocator;
        const asset=core.packageAssets(project.package,[locator])[locator];
        if(!asset)return;
        if(asset.sha256===stock.block){
          const instance=current(object);
          blockOutputs.set(object.id,tag=>{
            const binding=stock.outputs[tag];
            if(binding)return instance.customPortValues?.[binding.instanceInput]??binding.default;
          });
        }else{
          // Older packed blocks store their actual input/output forwarding graph.
          const {staticBlockOutput}=await import('./legacy-block-scale.ts');
          blockOutputs.set(object.id,tag=>{
            const value=staticBlockOutput(project,core,object,tag,def.document);
            return {t:Array.isArray(value)?'vec'+value.length:typeof value==='number'?'double':'bool',v:value};
          });
        }
      }
      literal=blockOutputs.get(object.id)(edge.fromPort);
    }else{
      const local=(group.values??[]).filter(v=>v.port===port.portTag);
      if(local.length>1)return;
      literal=local[0]?.value??port.defaultValue;
    }
    const resolved=scalarOrColor(literal,colors.has(spec.control));
    if(resolved===undefined)return;
    inputs.set(spec.control,resolved);
  }
  if(inputs.size===12&&textures.size===4)return {inputs,textures};
}
/** Resolves one material's saved shader. A changed graph or unknown signal is left to the general renderer. */
export function authoredStockMakeup(project,materialIds,core){
  let byMaterial=cache.get(project);if(!byMaterial)cache.set(project,byMaterial=new Map());
  const key=JSON.stringify(materialIds);
  if(!byMaterial.has(key))byMaterial.set(key,resolve(project,materialIds,core).catch(()=>undefined));
  return byMaterial.get(key);
}
