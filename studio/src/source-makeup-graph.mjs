/** Stock shader topology, excluding editable UI coordinates, display names, and
 * the externally supplied input values. Local IDs are mapped to traversal ordinals. */
export async function graphSignature(group,patches,ports,connections){
  const records=new Map([...patches,...ports].map(node=>[node.identifier,node]));
  if(records.size!==patches.length+ports.length)return;
  const ids=new Map(),ordered=[];
  function visit(id){
    if(ids.has(id))return;
    const row=records.get(id);
    if(!row)throw new Error('Missing group member');
    ids.set(id,ids.size);ordered.push(row);
    for(const field of ['inputPorts','outputPorts','subpatches']){
      for(const next of row[field]??[])visit(next);
    }
  }
  visit(group.identifier);
  function normalize(value){
    if(typeof value==='string')return ids.has(value)?['ref',ids.get(value)]:value;
    if(Array.isArray(value))return value.map(normalize);
    if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(key=>[key,normalize(value[key])]));
    return value;
  }
  const rootInputs=new Set(group.inputPorts);
  const rows=ordered.map(node=>{
    const content={...node};
    for(const key of ['position','name','identifier','groupName','portName'])delete content[key];
    // Packed v171 writes these defaults explicitly. Split sections omit them.
    if(Array.isArray(content.values)&&content.values.length===0)delete content.values;
    if(content.widgetStyle==='default')delete content.widgetStyle;
    if(content.portDescription==='')delete content.portDescription;
    if(content.groupDescription==='')delete content.groupDescription;
    if(content.portType==='auto')delete content.portType;
    if(typeof content.variantInfo==='number'){
      const names={0:'float',5:'vec3',8:'color',13:'shader_vec2',14:'shader_vec3'};
      content.variantInfo=names[content.variantInfo]??content.variantInfo;
    }
    if(node===group)delete content.values;
    if(rootInputs.has(node.identifier)&&content.defaultValue)content.defaultValue={t:content.defaultValue.t};
    return normalize(content);
  });
  // External wires may only join the interface on the main group.
  const edges=[];
  for(const edge of connections){
    const from=ids.get(edge.fromPatch),to=ids.get(edge.toPatch);
    if(from!==undefined&&to!==undefined)edges.push(JSON.stringify([from,edge.fromPort,to,edge.toPort]));
    else if((from!==undefined&&from!==0)||(to!==undefined&&to!==0))return;
  }
  const raw=new TextEncoder().encode(JSON.stringify([rows,edges.sort()]));
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),b=>b.toString(16).padStart(2,'0')).join('');
  return {hash,nodes:rows.length,edges:edges.length};
}
