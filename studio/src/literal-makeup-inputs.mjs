import template from './makeup-graph-template.json';

function equalValue(a,b){
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&equalValue(a[k],b[k]));
}

/** Match from the material's diffuse sink back to each authored control.
 * Compilers can duplicate constants or assign fresh component IDs. */
export function literalMakeupInputs(components,materialIds){
  const sinks=components.filter(c=>c.type==='builtin.shaders.diffuseTextureSlot'&&materialIds.includes(JSON.parse(c.parameters).materialId));
  if(sinks.length!==1||JSON.parse(sinks[0].parameters).textureSlotName!=='diffuseTexture')return;
  const root=sinks[0].inputs?.[0]?.connection;
  if(root?.portName!==template.output)return;
  const byId=new Map(components.map(c=>[c.identifier,c]));
  if(byId.size!==components.length)return;
  const values=new Map(),seen=new Map();
  function matches(index,id){
    const previous=seen.get(index);
    if(previous?.has(id))return true;
    const spec=template.nodes[index],c=byId.get(id);
    if(!c)return false;
    const params=JSON.parse(c.parameters||'{}');
    if(spec.control){
      const type=spec.type==='Scalar'?'builtin.constantScalarSignal':'builtin.constantVec4Signal';
      if(c.type!==type||c.inputs?.length)return false;
      const value=params.value;
      if(spec.type==='Scalar'?!Number.isFinite(value):!Array.isArray(value)||value.length!==4||!value.every(Number.isFinite))return false;
      if(values.has(spec.control)&&!equalValue(values.get(spec.control),value))return false;
      values.set(spec.control,value);
    }else{
      const ports=c.inputs??[];
      if(c.type!==spec.op||!equalValue(params,spec.params)||ports.length!==spec.ports.length)return false;
      for(let i=0;i<ports.length;i++){
        const [name,source,output]=spec.ports[i],port=ports[i],edge=port.connection;
        if(name!==port.name)return false;
        if(source===undefined){if(edge)return false;continue;}
        const wanted=template.nodes[source].control?'signal':output;
        if(edge?.portName!==wanted||!matches(source,edge.componentIdentifier))return false;
      }
    }
    if(!seen.has(index))seen.set(index,new Set());
    seen.get(index).add(id);
    return true;
  }
  if(matches(template.entry,root.componentIdentifier))return values;
}

