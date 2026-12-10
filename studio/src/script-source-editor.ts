import type {CompatibilityCore,Project,SceneNode} from './core';
import {readScriptSource} from './script-source-authoring';

export interface ScriptSourceDraft {source:string;identifier:string;locator:string}
export type ScriptSourceDrafts=Map<string,ScriptSourceDraft>;
export const scriptDraftKey=(identifier:string,locator:string)=>identifier+'\0'+locator;
const editableText=(source:string)=>source.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
function savedText(value:string,original:string){
  const endings=original.match(/\r\n|\r|\n/g)??[];
  const lines=value.split('\n');
  const sameLineCount=lines.length-1===endings.length;
  const fallback=endings[0]??'\n';
  return (original.startsWith('\uFEFF')?'\uFEFF':'')+
    lines.map((line,i)=>i===lines.length-1?line:line+(sameLineCount?endings[i]:fallback)).join('');
}

export function renderScriptSourceEditor(host:HTMLElement,core:CompatibilityCore,project:Project,node:SceneNode,
  drafts:ScriptSourceDrafts,onSave:(source:string)=>Project,onCommit:(next:Project)=>void,onDraftChange:()=>void):void{
  if(node.model!=='script')return;
  let location:{locator:string;archivePath:string;source:string};
  try{location=readScriptSource(core,project,node);}
  catch(error){
    const panel=document.createElement('section');panel.className='script-source-editor';
    const heading=document.createElement('h3');heading.textContent='Script source';panel.append(heading);
    const message=document.createElement('p');message.className='script-source-note';message.textContent=error instanceof Error?error.message:String(error);panel.append(message);
    host.append(panel);return;
  }
  const key=scriptDraftKey(node.identifier??node.id,location.locator),draft=drafts.get(key);
  const original=location.source,language=/\.ts$/i.test(location.locator)?'TypeScript':'JavaScript';
  const originalText=editableText(original);
  const panel=document.createElement('section');panel.className='script-source-editor';
  const heading=document.createElement('div');heading.className='script-source-heading';
  const title=document.createElement('h3');title.textContent=language+' source';
  const path=document.createElement('code');path.textContent=location.locator;path.title=location.archivePath;
  heading.append(title,path);panel.append(heading);
  const textarea=document.createElement('textarea');textarea.className='script-source-code';textarea.spellcheck=false;textarea.wrap='off';
  textarea.setAttribute('aria-label',language+' source code');textarea.setAttribute('autocapitalize','off');textarea.setAttribute('autocomplete','off');
  textarea.value=draft?editableText(draft.source):originalText;panel.append(textarea);
  const footer=document.createElement('div');footer.className='script-source-footer';
  const status=document.createElement('span');
  const actions=document.createElement('div');actions.className='script-source-actions';
  const revert=document.createElement('button');revert.type='button';revert.textContent='Revert';
  const save=document.createElement('button');save.type='button';save.className='primary';save.textContent='Save source';
  actions.append(revert,save);footer.append(status,actions);panel.append(footer);host.append(panel);
  const update=()=>{
    const changed=textarea.value!==originalText;
    const source=changed?savedText(textarea.value,original):original;
    if(changed)drafts.set(key,{source,identifier:node.identifier??node.id,locator:location.locator});
    else drafts.delete(key);
    const lines=textarea.value.split('\n').length;
    status.textContent=changed?`${lines.toLocaleString()} lines · ${new TextEncoder().encode(source).length.toLocaleString()} bytes · unsaved edits`:`${lines.toLocaleString()} lines · ${new TextEncoder().encode(source).length.toLocaleString()} bytes`;
    save.disabled=!changed;revert.disabled=!changed;onDraftChange();
  };
  update();
  textarea.addEventListener('input',update);
  revert.onclick=()=>{textarea.value=originalText;drafts.delete(key);update();textarea.focus();};
  save.onclick=()=>{
    save.disabled=true;revert.disabled=true;status.textContent='Saving source into the Spark project…';
    try{
      const next=onSave(savedText(textarea.value,original));
      drafts.delete(key);onDraftChange();onCommit(next);
    }catch(error){
      status.textContent=error instanceof Error?error.message:String(error);
      save.disabled=textarea.value===originalText;revert.disabled=textarea.value===originalText;
    }
  };
}
