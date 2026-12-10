import type {CompatibilityCore,Project,SceneNode} from './core';
import {mainSourceScene} from './source-scene';
import {inspectorSection,type SourceEdit} from './source-inspector-fields';

const validation='Start with a letter and use up to 20 letters, numbers, hyphens or underscores.';
const tagPattern=/^[\p{L}][\p{L}\p{Nd}_-]{0,19}$/u;
const tagsByScene=new WeakMap<Project,Set<string>>();
function options(project:Project){
  const cached=tagsByScene.get(project);
  if(cached)return cached;
  const result=new Set<string>(),scope=mainSourceScene(project);
  if(scope)for(const candidate of project.nodes){
    if(candidate.document!==scope.scene.document||!candidate.pointer.startsWith(scope.scene.pointer+'/children/'))continue;
    const raw=JSON.parse(candidate.properties_json).tags;
    if(Array.isArray(raw))for(const tag of raw)if(typeof tag==='string')result.add(tag);
  }
  tagsByScene.set(project,result);return result;
}
export function editSceneTags(core:CompatibilityCore,project:Project,node:SceneNode,tags:string[]){
  const scope=mainSourceScene(project);
  if(!scope?.manifest)return core.edit(project,node.id,JSON.stringify({tags}));
  const any=!!tags.length||project.nodes.some(n=>n.id!==node.id&&n.document===scope.scene.document&&
    n.pointer.startsWith(scope.scene.pointer+'/children/')&&JSON.parse(n.properties_json).tags?.length>0);
  const edits=[
    {document:node.document,pointer:node.pointer,properties_json:JSON.stringify({tags})},
    {document:scope.manifest.document,pointer:scope.manifest.pointer,properties_json:JSON.stringify({effectUsesSceneObjectTags:any})},
  ];
  return core.import(new TextEncoder().encode(JSON.stringify({...project,edits:[...project.edits,...edits]})));
}
export function renderSceneTags(parent:HTMLElement,project:Project,node:SceneNode,raw:unknown,edit:SourceEdit){
  if(!Array.isArray(raw)||raw.some(item=>typeof item!=='string'))return;
  const tags=raw as string[],section=inspectorSection(parent,'Tags',false),box=document.createElement('div');
  box.className='native-tag-editor';section.append(box);
  for(const tag of tags){
    const chip=document.createElement('button');chip.type='button';chip.textContent=tag+' ×';
    chip.title='Remove '+tag;chip.setAttribute('aria-label','Remove tag '+tag);
    chip.onclick=()=>edit({tags:tags.filter(existing=>existing!==tag)});box.append(chip);
  }
  const input=document.createElement('input'),list=document.createElement('div');
  input.type='text';input.placeholder='AddTag';input.setAttribute('aria-label','Add tag to '+node.name);
  input.autocomplete='off';input.title=validation;list.className='native-tag-suggestions';list.hidden=true;
  const commit=(tag:string)=>{
    if(!tagPattern.test(tag)){input.setCustomValidity(validation);input.reportValidity();return;}
    if(tags.includes(tag)){input.value='';list.hidden=true;return;}
    edit({tags:[...tags,tag]});
  };
  const refresh=()=>{
    input.setCustomValidity('');list.replaceChildren();
    for(const tag of options(project)){
      if(tags.includes(tag)||!tag.startsWith(input.value))continue;
      const option=document.createElement('button');option.type='button';option.textContent=tag;
      option.setAttribute('aria-label','Add existing tag '+tag);
      option.onpointerdown=event=>event.preventDefault();option.onclick=()=>commit(tag);list.append(option);
    }
    list.hidden=!list.childElementCount;
  };
  input.oninput=refresh;input.onfocus=refresh;
  input.onkeydown=event=>{
    if(event.key==='Enter'&&input.value){event.preventDefault();event.stopPropagation();commit(input.value);}
    else if(event.key==='Escape'){event.stopPropagation();list.hidden=true;}
  };
  box.addEventListener('focusout',event=>{if(!(event.relatedTarget instanceof Node)||!box.contains(event.relatedTarget))list.hidden=true;});
  box.append(input,list);
}
