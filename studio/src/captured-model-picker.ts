import type {CompatibilityCore,Project} from './core';
import {mainSourceScene} from './source-scene';
import type {AuthoredChange} from './spark-authoring';

type Context={project:()=>Project;core:()=>CompatibilityCore;selected:()=>string;commit:(result:AuthoredChange)=>void;error:(reason:unknown)=>void};
export const isModelFilename=(name:string)=>/\.(?:dae|fbx|gltf|glb|obj)$/i.test(name);
export function installModelPicker(ctx:Context){
  const picker=document.createElement('dialog');picker.className='studio-menu-dialog model-picker';picker.setAttribute('aria-label','Select 3D object');
  picker.innerHTML='<header><h2>Select 3D object</h2><button type="button" aria-label="Close">×</button></header><section><div class="model-choices"></div><button type="button" data-model-file>From Computer…</button></section>';
  const choices=picker.querySelector<HTMLElement>('.model-choices')!,chooseFile=picker.querySelector<HTMLButtonElement>('[data-model-file]')!;
  const files=document.createElement('input');files.type='file';files.accept='.dae,.fbx,.gltf,.glb,.obj';files.hidden=true;files.id='model-source-file';
  document.body.append(picker,files);picker.querySelector('header button')!.addEventListener('click',()=>picker.close());
  let chooseProject:Project|undefined,chooseParent='';
  const finish=(before:Project,result:AuthoredChange)=>{if(before!==ctx.project())throw Error('The project changed during model import. Choose the model again.');ctx.commit(result);};
  const place=async(id:string,parent:string)=>{
    const before=ctx.project(),master=before.nodes.find(n=>n.id===id);if(!master)return;
    const {instantiateModel}=await import('./captured-model-import');finish(before,instantiateModel(ctx.core(),before,master,parent));
  };
  const show=()=>{
    const before=ctx.project(),scope=mainSourceScene(before);if(!scope)return;
    chooseProject=before;chooseParent=ctx.selected();choices.replaceChildren();
    for(const row of before.nodes.filter(n=>n.model==='master3_d_object_model'&&n.document===scope.owner.document)){
      const b=document.createElement('button');b.type='button';b.textContent=row.name;
      b.onclick=()=>{picker.close();void place(row.id,chooseParent).catch(ctx.error);};choices.append(b);
    }
    if(!picker.open)picker.showModal();(choices.querySelector('button')??chooseFile).focus();
  };
  chooseFile.onclick=()=>files.click();
  files.onchange=async()=>{
    const before=chooseProject,file=files.files?.[0];files.value='';if(!file||!before)return;
    picker.close();try{const {importModelFile}=await import('./captured-model-import');finish(before,await importModelFile(ctx.core(),before,file,true,chooseParent));}catch(error){ctx.error(error);}
  };
  const tree=document.getElementById('tree')!;
  tree.addEventListener('dragover',e=>{if(e.dataTransfer?.types.includes('application/x-spark-model')){e.preventDefault();e.dataTransfer.dropEffect='copy';}});
  tree.addEventListener('drop',e=>{
    const id=e.dataTransfer?.getData('application/x-spark-model');if(!id)return;
    e.preventDefault();const target=(e.target as Element).closest<HTMLElement>('[data-node-id]');void place(id,target?.dataset.nodeId||'').catch(ctx.error);
  });
  document.getElementById('insert-3d-model')!.onclick=show;
  return show;
}
