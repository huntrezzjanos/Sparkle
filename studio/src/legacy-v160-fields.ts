// Legacy groups store individual component and port IDs inside their bodies.
// The shared graph compiler synthesizes these IDs when lowering modern templates.
// Resolve just the unambiguous v160 group shapes back to their saved identities.
type Row=Record<string,any>;
const children=(node:Row|undefined):Row[]=>Array.isArray(node?.children)?node.children:[];
const unique=(rows:Row[])=>rows.length===1?rows[0]:undefined;
function input(node:Row,tag:number){
  const group=unique(children(node).filter(n=>n.modelName==='patch_input_ports_model'));
  return unique(children(group).filter(n=>n.modelName==='port_model'&&n.portTag===tag))?.identifier;
}
const groups:Record<string,{owner:string;ports:Record<string,[number,number?]>}>={
  'builtin.timeDriverWithEnabled':{owner:'builtin.group.loopAnimation',ports:{duration:[1,102],enabled:[4,101],reverse:[6],reset:[5,104]}},
  'builtin.sampler':{owner:'builtin.group.transition',ports:{start:[1,102],end:[2,103]}},
  'builtin.animation':{owner:'builtin.group.transition',ports:{progress:[1,101],sampler:[2]}},
  'builtin.pointSignal':{owner:'builtin.group.position',ports:{point:[1,101]}},
  'builtin.sceneObjectPositionX':{owner:'builtin.group.position',ports:{signal:[2]}},
  'builtin.sceneObjectPositionY':{owner:'builtin.group.position',ports:{signal:[2]}},
  'builtin.sceneObjectPositionZ':{owner:'builtin.group.position',ports:{signal:[2]}}
};

export function restorePatchIdentities(root:Row,compiled:unknown[]):unknown[]{
  const graph=unique(children(root).filter(n=>n.modelName==='patch_graphs_model'));
  if(!graph||!compiled.length)return compiled;
  const owners=new Map<string,Row[]>();
  function index(n:Row){
    if(n.modelName==='patch_model'&&typeof n.identifier==='string'&&n.prototype?.startsWith('builtin.group.')){
      const k=n.identifier.slice('patch_model:'.length);
      const matches=owners.get(k)??[];matches.push(n);owners.set(k,matches);
    }
    children(n).forEach(index);
  }
  index(graph);
  const components=compiled as Row[],ids=new Map<string,string>(),ports=new Map<string,string>();
  const valid=(id:unknown):id is string=>typeof id==='string'&&id.length>0;
  for(const node of components){
    if(node.identifier?.startsWith('stub:'))continue;
    const match=/^(?:template|consumer)_patch_model:(.+)_\d+$/.exec(node.identifier);
    const owner=match&&unique(owners.get(match[1])??[]);
    const definition=groups[node.type];
    if(!owner||!Object.hasOwn(groups,node.type)||owner.prototype!==definition.owner)return compiled;
    const body=unique(children(owner).filter(n=>n.modelName==='patches_model'));
    const original=unique(children(body).filter(n=>n.modelName==='patch_model'&&n.prototype===node.type));
    if(!original||!valid(original.identifier))return compiled;
    ids.set(node.identifier,original.identifier);
    for(const port of node.inputs){
      if(!Object.hasOwn(definition.ports,port.name))return compiled;
      const [local,outer]=definition.ports[port.name];
      const inner=input(original,local);
      if(!valid(inner)||!valid(port.identifier)||ports.has(port.identifier))return compiled;
      ports.set(port.identifier,inner);
      const from=port.connection.componentIdentifier;
      if(from.startsWith('stub:')){
        const id=outer?input(owner,outer):inner;
        if(!valid(id)||ids.has(from)&&ids.get(from)!=='stub:'+id)return compiled;
        ids.set(from,'stub:'+id);
      }
    }
  }
  // Renaming must be a bijection. Leave mixed or unrecognized graphs intact.
  if(ids.size!==components.length||new Set(ids.values()).size!==ids.size||
     new Set(ports.values()).size!==ports.size||components.some(c=>!ids.has(c.identifier)||
       c.inputs.some((p:Row)=>!ids.has(p.connection.componentIdentifier))))return compiled;
  return components.map(c=>{
    const identifier=ids.get(c.identifier)!;
    const inputs=c.inputs.map((p:Row)=>({...p,identifier:ports.get(p.identifier),
      connection:{...p.connection,componentIdentifier:ids.get(p.connection.componentIdentifier)}}));
    return {...c,identifier,name:identifier.replace(/^stub:/,''),inputs};
  }).sort((a,b)=>a.identifier<b.identifier?-1:a.identifier>b.identifier?1:0);
}

// Identity records for extensions introduced after v160 are inserted by the
// newer material writer. Retain any populated transform and all authored data.
export function matchDeviceFields(doc:Row){
  for(const material of children(children(doc).find(g=>g.modelName==='materials'))){
    if(material.modelName!=='metallicRoughnessPbrMaterial')continue;
    for(const channel of ['clearcoatNormal','clearcoatRoughness','clearcoat','sheenColor','sheenRoughness','specularColor','specular','transmission']){
      const key=channel+'TextureTransform',t=material[key];
      if(t?.modelName==='textureTransform'&&Object.keys(t).length===1&&!material[channel+'TextureIdentifier'])delete material[key];
    }
  }
  function visit(node:Row){
    if((node.modelName==='ambientLightSource'||node.modelName==='directionalLightSource')&&
       Array.isArray(node.hitTestingVolumes)&&!node.hitTestingVolumes.length)delete node.hitTestingVolumes;
    if(node.modelName==='environmentLightSource'&&node.layers===undefined)node.layers=[];
    children(node).forEach(visit);
  }
  children(doc).filter(n=>n.modelName==='scene').forEach(visit);
}
