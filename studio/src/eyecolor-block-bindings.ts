import type {Json,EyeGraphConnection} from './eyecolor-sdf-graph';

function objects(doc:Json):Record<string,Json>[] {
  const out:Record<string,Json>[]=[];
  const visit=(node:Json)=>{if(Array.isArray(node)){node.forEach(visit);return;}if(!node||typeof node!=='object')return;out.push(node);if(Array.isArray(node.children))node.children.forEach(visit);};
  visit(doc);return out;
}
function params(node:Record<string,Json>):Record<string,Json>{
  try{const p=typeof node.parameters==='string'?JSON.parse(node.parameters):node.parameters;return p&&typeof p==='object'&&!Array.isArray(p)?p:{};}catch{return {};}
}
const unique=<T>(items:T[]):T|undefined=>items.length===1?items[0]:undefined;
function input(node:Record<string,Json>,name:string):EyeGraphConnection|undefined{
  if(!Array.isArray(node.inputs))return;
  const p=unique(node.inputs.filter((p):p is Record<string,Json>=>!!p&&typeof p==='object'&&!Array.isArray(p)&&p.name===name));
  const c=p?.connection;
  if(c&&typeof c==='object'&&!Array.isArray(c)&&typeof c.componentIdentifier==='string'&&typeof c.portName==='string')return {componentIdentifier:c.componentIdentifier,portName:c.portName};
}

/** Follow the explicitly stored Outside -> instance -> Inside output/input ->
 * Outside input path. Admit only direct, typed pass-through blocks; a computed
 * output, missing instance, or ambiguous name cannot become a fabricated default. */
export function eyeColorPassThroughBindings(main:Json,prototypes:Pick<ReadonlyMap<string,Json>,'get'>):Map<string,EyeGraphConnection>{
  const host=objects(main),aliases=new Map<string,EyeGraphConnection>();
  for(const output of host.filter(n=>n.modelName==='component'&&n.type==='builtin.blockOutputOutside')){
    const p=params(output);
    if(typeof output.identifier!=='string'||typeof p.name!=='string'||typeof p.targetBlockInstanceIdentifier!=='string'||!['Scalar','Vec4','Boolean'].includes(String(p.type)))continue;
    const instance=unique(host.filter(n=>n.modelName==='blockSceneRoot'&&n.identifier===p.targetBlockInstanceIdentifier));
    const prototype=typeof instance?.prototypeIdentifier==='string'?prototypes.get(instance.prototypeIdentifier):undefined;
    if(!prototype)continue;
    const inner=objects(prototype);
    const insideOutput=unique(inner.filter(n=>n.modelName==='component'&&n.type==='builtin.blockOutputInside'&&params(n).name===p.name&&params(n).type===p.type));
    const connection=insideOutput&&input(insideOutput,'input');
    if(!connection||connection.portName!=='output')continue;
    const insideInput=unique(inner.filter(n=>n.modelName==='component'&&n.type==='builtin.blockInputInside'&&n.identifier===connection.componentIdentifier));
    if(!insideInput||params(insideInput).type!==p.type)continue;
    const name=params(insideInput).name;
    const outsideInput=unique(host.filter(n=>n.modelName==='component'&&n.type==='builtin.blockInputOutside'&&params(n).targetBlockInstanceIdentifier===p.targetBlockInstanceIdentifier&&params(n).name===name&&params(n).type===p.type));
    const source=outsideInput&&input(outsideInput,'input');
    if(source)aliases.set(output.identifier,source);
  }
  return aliases;
}
