import template from './makeup-graph-template.json';

function equalValue(a,b){
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&equalValue(a[k],b[k]));
}

const unique=rows=>rows?.length===1?rows[0]:undefined;
const params=c=>JSON.parse(c.parameters||'{}');
const section=(doc,name)=>unique(doc?.children?.filter(r=>r.modelName===name))?.children;

/** A linked block exposes named ports, not the literal value on its output.
 * Follow the saved inside wire back to the input. It can have a different
 * name (e.g. Makeup Lightness -> Lightness) and an omitted zero default. */
function linkedValue(component,type,components,byId,blockFor){
  const output=params(component),host=output.targetBlockInstanceIdentifier;
  if(!host||output.type!==type||component.inputs?.length)return;
  const block=blockFor?.(host),graph=section(block,'components');
  if(!Array.isArray(graph))return;
  const sink=unique(graph.filter(c=>c.type==='builtin.blockOutputInside'&&params(c).name===output.name));
  if(!sink||params(sink).type!==type)return;
  const wire=unique(sink.inputs);
  if(wire?.name!=='input'||wire.connection?.portName!=='output')return;
  const source=unique(graph.filter(c=>c.identifier===wire.connection.componentIdentifier));
  if(source?.type!=='builtin.blockInputInside'||source.inputs?.length)return;
  const input=params(source);
  if(input.type!==type||!input.name)return;
  const target=unique(section(block,'blockInputs')?.filter(c=>c.name===input.name));
  if(target?.modelName!==(type==='Scalar'?'scalarInput':'vec4Input'))return;
  const outside=components.filter(c=>c.type==='builtin.blockInputOutside'&&
    params(c).targetBlockInstanceIdentifier===host&&params(c).name===input.name);
  if(outside.length){
    const port=unique(outside);
    if(!port||params(port).type!==type)return;
    const tap=unique(port.inputs);
    if(tap?.name!=='input'||tap.connection?.portName!=='signal')return;
    const signal=byId.get(tap.connection.componentIdentifier);
    if(signal?.type!=='builtin.constant'+type+'Signal'||signal.inputs?.length)return;
    return params(signal).value;
  }
  const fallback=target.defaultValue;
  if(type==='Scalar')return fallback===undefined?0:fallback;
  if(fallback?.modelName==='Vector4')return ['x','y','z','w'].map(k=>fallback[k]??0);
}

/** Match from the material's diffuse sink back to each authored control.
 * Compilers can duplicate constants or assign fresh component IDs. */
export function literalMakeupInputs(components,materialIds,blockFor){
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
      const value=c.type==='builtin.blockOutputOutside'
        ?linkedValue(c,spec.type,components,byId,blockFor)
        :c.type===type&&!c.inputs?.length?params.value:undefined;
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
        const control=template.nodes[source].control;
        const wanted=control?(byId.get(edge?.componentIdentifier)?.type==='builtin.blockOutputOutside'?'output':'signal'):output;
        if(edge?.portName!==wanted||!matches(source,edge.componentIdentifier))return false;
      }
    }
    if(!seen.has(index))seen.set(index,new Set());
    seen.get(index).add(id);
    return true;
  }
  if(matches(template.entry,root.componentIdentifier))return values;
}

