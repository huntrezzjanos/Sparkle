import type {CompatibilityCore,Project,SceneNode} from './core';
import {addLayer,canAddLayer,type AuthoredChange} from './spark-authoring';
import {mainSourceScene} from './source-scene';

type Fields=Record<string,unknown>;
interface Layer {id:string;name:string;order:number;hidden:boolean;node:SceneNode}
interface Table {layers:Layer[];byKey:Map<string,Layer|null>}
const cache=new WeakMap<Project,Map<string,Table|null>>();

function buildIndex(project:Project){
  const tables=new Map<string,Table|null>();
  const groups=new Map(project.nodes.filter(n=>n.model==='layers').map(n=>[n.id,n]));
  const children=new Map<string,SceneNode[]>();
  for(const n of project.nodes){
    if(n.model!=='layer'||!n.identifier||!n.parent||!groups.has(n.parent))continue;
    const entries=children.get(n.parent)??[];
    entries.push(n);children.set(n.parent,entries);
  }
  for(const group of groups.values()){
    if(tables.has(group.document)){tables.set(group.document,null);continue;}
    const compiled=!!project.compiled_scenes?.[group.document];
    const entries=children.get(group.id)??[];
    const layers=entries.map((node,index)=>{
      const p:Fields=JSON.parse(node.properties_json);
      // The authored stack runs top-to-bottom. fbfx stores a separate
      // renderingOrder on each layer and may serialize its table in ID order.
      const order=compiled?Number(p.renderingOrder??0):entries.length-1-index;
      return {id:node.identifier!,name:node.name,order:Number.isSafeInteger(order)?order:0,hidden:p.hidden===true,node};
    });
    if(compiled)layers.sort((a,b)=>b.order-a.order);
    const byKey=new Map<string,Layer|null>();
    for(const layer of layers)for(const key of new Set(compiled?[layer.id]:[layer.id,layer.name])){
      byKey.set(key,byKey.has(key)?null:layer);
    }
    tables.set(group.document,{layers,byKey});
  }
  // A split .scene is a section of its declared .arproj. Follow the exact
  // referenced package path. Blocks with identical layer names keep their own table.
  const paths=new Set(Object.keys(project.source_documents));
  for(const root of project.nodes.filter(n=>!n.pointer&&n.model==='document')){
    const table=tables.get(root.document);
    if(!table)continue;
    const doc=JSON.parse(project.source_documents[root.document].original_json.replace(/^\uFEFF/,''));
    const prefix=root.document.slice(0,root.document.lastIndexOf('/')+1);
    for(const child of Array.isArray(doc.children)?doc.children:[]){
      const relative=child?.sectionFileLocation;
      if(typeof relative!=='string')continue;
      const ref=relative.replaceAll('\\','/');
      if(!ref.toLowerCase().endsWith('.scene'))continue;
      const matches=[...new Set([ref,prefix+ref])].filter(path=>paths.has(path));
      if(matches.length!==1)continue;
      const [path]=matches;
      if(tables.has(path)&&tables.get(path)!==table)tables.set(path,null);
      else tables.set(path,table);
    }
  }
  cache.set(project,tables);
  return tables;
}

function tableFor(project:Project,document:string){
  return (cache.get(project)??buildIndex(project)).get(document);
}

export function layerNodes(project:Project,document:string):SceneNode[]|undefined {
  return tableFor(project,document)?.layers.map(layer=>layer.node);
}

export function sceneLayer(project:Project,document:string,reference:unknown):Layer|undefined{
  if(typeof reference!=='string')return;
  return tableFor(project,document)?.byKey.get(reference)??undefined;
}

/** Source scene objects can refer to their layer by its editable display name.
 * Follow the owning layer table across split scene files, including unsaved edits.
 * Native device profiles refer to stable IDs and require only the label change. */
export function editLayerProperties(core:CompatibilityCore,project:Project,node:SceneNode,propertiesJson:string):Project{
  const fields=JSON.parse(propertiesJson);
  if(node.model!=='layer'||typeof fields?.name!=='string'||fields.name===node.name
      ||project.compiled_scenes?.[node.document])return core.edit(project,node.id,propertiesJson);
  const table=tableFor(project,node.document),layer=table?.layers.find(l=>l.node.id===node.id);
  if(!table||!layer||table.byKey.get(node.name)!==layer)throw Error('This layer has an ambiguous name in its scene.');
  const name=fields.name;
  if(!name.trim())throw Error('Enter a layer name.');
  if(table.byKey.has(name))throw Error('Choose a name that is unique in this layer stack.');
  const renamed=core.edit(project,node.id,propertiesJson);
  if(node.name===node.identifier)return renamed;
  const changes=[];
  for(const candidate of project.nodes){
    if(tableFor(project,candidate.document)!==table)continue;
    const data=JSON.parse(candidate.properties_json);
    if(data.layerIdentifier===node.name)changes.push({document:candidate.document,pointer:candidate.pointer,
      properties_json:JSON.stringify({layerIdentifier:name})});
  }
  if(!changes.length)return renamed;
  return core.import(new TextEncoder().encode(JSON.stringify({...renamed,edits:[...renamed.edits,...changes]})));
}

/** Native Inspector lists display names. Preserve the scene object's existing
 * reference spelling when committing the selection. */
export function renderSceneLayer(host:HTMLElement,project:Project,node:SceneNode,data:Fields,
  edit:(fields:Fields)=>void,create?:()=>void){
  host.replaceChildren();
  const table=tableFor(project,node.document),token=data.layerIdentifier;
  const current=sceneLayer(project,node.document,token);
  if(!table||!current||!project.preview.nodes.some(item=>item.id===node.id))return;
  const useId=token===current.id;
  const label=document.createElement('label');label.className='spark-field';label.append('Layer');
  const select=document.createElement('select');select.setAttribute('aria-label','Layer');
  const choices=new Map<string,string>();
  for(const layer of table.layers){
    const key=useId?layer.id:layer.name;
    const option=new Option(layer.name,layer.id);
    option.disabled=table.byKey.get(key)!==layer;
    if(!option.disabled)choices.set(layer.id,key);
    select.add(option);
  }
  let newLayer:HTMLOptionElement|undefined;
  if(create&&canAddLayer(project)&&node.document===mainSourceScene(project)?.scene.document){
    newLayer=new Option('Create new layer','');select.add(newLayer);
  }
  select.value=current.id;
  select.onchange=()=>{
    if(newLayer?.selected){select.value=current.id;create?.();return;}
    const key=choices.get(select.value);
    if(key&&key!==token)edit({layerIdentifier:key});
  };
  label.append(select);host.append(label);
}

export function createAndAssignSceneLayer(core:CompatibilityCore,project:Project,node:SceneNode):AuthoredChange{
  if(node.document!==mainSourceScene(project)?.scene.document)throw Error('Choose an object in the main project scene.');
  const token=JSON.parse(node.properties_json).layerIdentifier;
  const current=sceneLayer(project,node.document,token);
  if(!current)throw Error('The selected object has no resolved layer.');
  const created=addLayer(core,project);
  const next=created.project.nodes.find(n=>n.id===created.select);
  if(!next?.identifier||!sceneLayer(created.project,node.document,next.identifier))throw Error('The new layer could not be resolved in this scene.');
  const reference=token===current.id?next.identifier:next.name;
  return {project:core.edit(created.project,node.id,JSON.stringify({layerIdentifier:reference})),select:node.id};
}
