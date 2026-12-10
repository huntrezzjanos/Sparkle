import type {CompatibilityCore,Project,SceneNode} from './core';
import {importCapturedFile} from './captured-file-imports';
import {sourceTextureChoices} from './material-textures';

export type ChooseMaterialImage=(material:SceneNode,target:SceneNode,field:string,enabled:string)=>void;

/** Source files and the reference must enter history together. An embedded
 * material can share its identifier with an outer document, so check ownership. */
export async function importMaterialImage(core:CompatibilityCore,project:Project,material:SceneNode,target:SceneNode,field:string,enabled:string,file:File){
  if(!/\.(png|jpe?g)$/i.test(file.name))throw Error('Choose a PNG or JPEG texture.');
  const original=JSON.parse(target.properties_json);
  if(typeof original[enabled]!=='boolean'||!material.identifier)throw Error('This material slot cannot take a file texture.');
  const result=await importCapturedFile(core,project,file);
  const sameAsset=(n:SceneNode)=>n.identifier===material.identifier&&n.model===material.model;
  const all=result.project.nodes.filter(sameAsset);
  // Importing into a loose project can move its document into a package. Only
  // follow that change of path if this material is unique in both versions.
  let candidates=all.filter(n=>n.document===material.document);
  if(!candidates.length&&all.length===1&&project.nodes.filter(sameAsset).length===1)candidates=all;
  const matches=candidates.flatMap(owner=>{
    const slot=sourceTextureChoices(result.project,owner).find(item=>item.node.id===result.select);
    return slot?[{owner,reference:slot.reference}]:[];
  });
  if(matches.length!==1)throw Error('The imported texture must belong to the same project as this material.');
  const {owner,reference}=matches[0];
  const edited=target.id===material.id?owner:result.project.nodes.find(n=>n.document===owner.document&&n.identifier===target.identifier&&n.model===target.model&&n.pointer.startsWith(owner.pointer+'/'));
  if(!edited)throw Error('The shader input could not be located after importing the texture.');
  const next=core.edit(result.project,edited.id,JSON.stringify({[field]:reference,[enabled]:true}));
  return {project:next,select:owner.id};
}

export function addChooseImageButton(select:HTMLSelectElement,title:string,choose?:()=>void){
  const row=select.closest('label');
  if(!choose||!row)return;
  const wrapper=document.createElement('div');wrapper.className='material-texture-file-row';
  const button=document.createElement('button');button.type='button';button.textContent='Choose File…';button.setAttribute('aria-label','Choose file for '+title);
  button.onclick=choose;row.replaceWith(wrapper);wrapper.append(row,button);
}
