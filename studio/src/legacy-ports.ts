import type {Project,SceneNode} from './core';

export interface LegacyPin {id:string;tag:number;value:{type:number;value:unknown};owner:SceneNode;input:boolean}

/** Resolve the port identifiers preserved in editable legacy patch groups. */
export function indexLegacyPorts(project:Project,graph:SceneNode){
  const overrides=JSON.parse(graph.properties_json).valuesMap??{};
  const pins=new Map<string,LegacyPin>(), inputs=new Map<string,Map<number,LegacyPin|null>>(), wires=new Map<string,{from:string;fromOwner:string;toOwner:string}>();
  const byId=new Map(project.nodes.map(n=>[n.id,n]));
  const children=new Map<string,SceneNode[]>();
  for(const n of project.nodes)if(n.document===graph.document&&n.parent){
    const siblings=children.get(n.parent)??[];siblings.push(n);children.set(n.parent,siblings);
  }
  const todo=[graph],patches:SceneNode[]=[];
  while(todo.length){
    const n=todo.pop()!;
    for(const child of children.get(n.id)??[])todo.push(child);
    const fields=JSON.parse(n.properties_json);
    if(n.model==='patch_model')patches.push(n);
    if(n.model==='connection_model'){
      if(wires.has(fields.toPort))throw Error('Multiple wires drive an editable socket.');
      wires.set(fields.toPort,{from:fields.fromPort,fromOwner:fields.fromPatch,toOwner:fields.toPatch});
    }
    if(n.model!=='port_model'||!n.identifier)continue;
    const group=byId.get(n.parent??''),owner=byId.get(group?.parent??'');
    if(!owner||owner.model!=='patch_model')continue;
    const input=group?.model==='patch_input_ports_model';
    const pin={id:n.identifier,tag:fields.portTag,value:overrides[n.identifier]??fields.defaultValue,owner,input};
    if(pins.has(pin.id))throw Error('Duplicate editable port identifier.');
    pins.set(pin.id,pin);
    if(input){
      const tags=inputs.get(owner.id)??new Map<number,LegacyPin|null>();
      // Custom patch ports have individual identifiers and can reuse a numeric tag.
      // A tag only needs to be unique when translating a built-in socket by number.
      tags.set(pin.tag,tags.has(pin.tag)?null:pin);inputs.set(owner.id,tags);
    }
  }
  function input(n:SceneNode,tag:number){
    const p=inputs.get(n.id)?.get(tag);
    if(p===null)throw Error('Ambiguous editable socket '+tag+' on '+n.name+'.');
    if(!p)throw Error('Missing editable socket '+tag+' on '+n.name+'.');
    return p;
  }
  function upstream(pin:LegacyPin){
    const wire=wires.get(pin.id);
    if(!wire)return;
    const source=pins.get(wire.from);
    if(!source||source.owner.identifier!==wire.fromOwner||pin.owner.identifier!==wire.toOwner)throw Error('Unresolved editable wire.');
    return source;
  }
  function terminal(pin:LegacyPin){
    const visited=new Set<string>();
    while(!visited.has(pin.id)&&visited.size<256){
      visited.add(pin.id);
      const source=upstream(pin);
      if(source){pin=source;continue;}
      if(pin.input)return pin;
      const prototype=JSON.parse(pin.owner.properties_json).prototype;
      if(!['builtin.group.input','builtin.group.output','builtin.value'].includes(prototype))return pin;
      pin=input(pin.owner,inputs.get(pin.owner.id)?.has(1)?1:pin.tag);
    }
    throw Error('Cyclic or oversized editable patch connection.');
  }
  return {pins,inputs,wires,input,upstream,terminal,patches};
}
