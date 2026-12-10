import {unzipSync,zipSync} from 'fflate';
import type {CompatibilityCore,Project,ProjectEdit,SceneNode} from './core';
import {mainSourceScene} from './source-scene';
import {suggestedStem} from './studio-save';

export const nativeId=(model:string)=>model+':1-'+crypto.randomUUID();
export const appendAssetChildren=(p:SceneNode,children:object[]):ProjectEdit=>({
  document:p.document,pointer:p.pointer,properties_json:'{}',append_children:children,
});
export function nativeSection(project:Project,model:string,children:object[]):ProjectEdit {
  const owner=mainSourceScene(project)?.owner;
  if(!owner)throw Error('Open an editable Spark project first.');
  const section=project.nodes.find(n=>n.parent===owner.id&&n.model===model);
  return section?appendAssetChildren(section,children):appendAssetChildren(owner,[{modelName:model,identifier:nativeId(model),children}]);
}

/** Studio appends category 2 when the first texture appears in the main Assets
 * panel and removes it when the last texture disappears, preserving custom order. */
export function textureCategoryEdit(project:Project,present:boolean):ProjectEdit[]{
  const owner=mainSourceScene(project)?.owner;
  if(!owner)return [];
  const objects=JSON.parse(owner.properties_json).objects;
  if(!Array.isArray(objects))return [];
  const index=objects.findIndex(item=>item?.modelName==='assets_config_model'&&Array.isArray(item.categoriesOrder));
  if(index<0)return [];
  const order:unknown[]=objects[index].categoriesOrder;
  if(order.includes(2)===present)return [];
  const categoriesOrder=present?[...order,2]:order.filter(id=>id!==2);
  return [{document:owner.document,pointer:owner.pointer+'/objects/'+index,properties_json:JSON.stringify({categoriesOrder})}];
}
export function availableAssetPath(project:Project,path:string){
  const set=new Set([...project.asset_candidates,...Object.keys(project.package?.added_files??{}),...project.nodes.flatMap(n=>{
    const data=JSON.parse(n.properties_json);
    return [data.assetLocator,data.referenceLocator?.path].filter((x):x is string=>typeof x==='string');
  })].map(x=>x.toLowerCase().replaceAll('\\','/')));
  const dot=path.lastIndexOf('.');
  let next=path;
  for(let count=1;set.has(next.toLowerCase())||set.has('internal/'+next.toLowerCase());count++)next=path.slice(0,dot)+' '+count+path.slice(dot);
  return next;
}
export function applyAssetPackage(core:CompatibilityCore,project:Project,edits:ProjectEdit[],files:Record<string,Uint8Array>,identifier:string){
  const scene=mainSourceScene(project);
  if(!scene)throw Error('Open an editable Spark project first.');
  let next=core.import(new TextEncoder().encode(JSON.stringify({...project,edits:[...project.edits,...edits]})));
  if(Object.keys(files).length){
    const save=core.exportNative(next),stem=suggestedStem(project.name);
    const members:Record<string,Uint8Array>=save.extension==='arprojpkg'?unzipSync(save.bytes):{[stem+'.arproj']:save.bytes};
    const root=scene.owner.document.split('!/')[0];
    const prefix=Object.hasOwn(members,root)?root.slice(0,root.lastIndexOf('/')+1):'';
    const occupied=new Set(Object.keys(members).map(p=>p.toLowerCase()));
    for(const [relative,data] of Object.entries(files)){
      if(relative.split('/').some(p=>!p||p==='.'||p==='..'||/[\\:]/.test(p)))throw Error('Choose an asset with a valid relative path.');
      const dest=prefix+relative;
      if(occupied.has(dest.toLowerCase()))throw Error('The asset path is already used: '+relative);
      occupied.add(dest.toLowerCase());members[dest]=data;
    }
    next=core.import(zipSync(members,{level:1}),stem+'.arprojpkg');
    next.name=project.name;
  }
  const selected=next.nodes.find(n=>n.identifier===identifier);
  if(!selected)throw Error('Could not reopen the new asset from its native record.');
  return {project:next,select:selected.id};
}
