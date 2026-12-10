import type {CompatibilityCore,Project,SceneNode} from './core';
import {applyAssetPackage,availableAssetPath} from './native-asset-package';
import {importCapturedFile} from './captured-file-imports';
import {mainSourceScene} from './source-scene';

export function replaceableTexture(project:Project,node:SceneNode|undefined):node is SceneNode{
  if(!node||node.model!=='texture'||!node.identifier||node.document!==mainSourceScene(project)?.owner.document)return false;
  const p=JSON.parse(node.properties_json);
  return p.isExternalAsset===true&&typeof p.assetLocator==='string'&&!p.externalSourceLocator;
}
export async function replaceTexture(core:CompatibilityCore,project:Project,node:SceneNode,file:File){
  if(!replaceableTexture(project,node)||!file.name.match(/\.(png|jpe?g)$/i)||/[\\/:*?"<>|]/.test(file.name))
    throw Error('Choose a PNG or JPEG for this project texture.');
  const path=availableAssetPath(project,'textures/'+file.name),filename=path.slice(path.lastIndexOf('/')+1);
  // Reuse the image importer to get the same native hash, dimensions and
  // pixel/alpha metadata. Only the original texture is edited in the project.
  const sample=await importCapturedFile(core,project,new File([file],filename,{type:file.type}));
  const next=sample.project.nodes.find(n=>n.id===sample.select&&n.model==='texture');
  const metadata=(p:Project,n:SceneNode)=>p.nodes.find(c=>c.parent===n.id&&c.model==='data_texture_metadata_model');
  const oldMeta=metadata(project,node),newMeta=next&&metadata(sample.project,next);
  if(!next||!oldMeta||!newMeta)throw Error('Could not read the replacement image metadata.');
  const p=JSON.parse(next.properties_json),m=JSON.parse(newMeta.properties_json);
  const changedMeta=Object.fromEntries(['assetDataHash','pixelsWide','pixelsHigh','colorCount','detectedAlphaChannel',
    'detectedOriginalFormat','entropyOfDistribution'].filter(k=>Object.hasOwn(m,k)).map(k=>[k,m[k]]));
  const edit=(n:SceneNode,fields:object)=>({document:n.document,pointer:n.pointer,properties_json:JSON.stringify(fields)});
  return applyAssetPackage(core,project,[edit(node,{assetLocator:path,assetDataHash:p.assetDataHash,width:p.width,height:p.height}),
    edit(oldMeta,changedMeta)],{[path]:new Uint8Array(await file.arrayBuffer())},node.identifier!);
}

export function installTextureReplacement(tree:HTMLElement,current:()=>Project,core:()=>CompatibilityCore,
  select:(id:string)=>void,apply:(change:{project:Project;select:string})=>void,report:(s:string,error?:boolean)=>void){
  const menu=document.createElement('div'),button=document.createElement('button'),picker=document.createElement('input');
  menu.id='texture-context-menu';menu.setAttribute('role','menu');menu.setAttribute('aria-label','Texture asset');menu.hidden=true;
  button.type='button';button.setAttribute('role','menuitem');button.textContent='Replace';
  picker.type='file';picker.accept='.png,.jpg,.jpeg';picker.hidden=true;picker.id='replace-texture-file';
  menu.append(button);document.body.append(menu,picker);
  let source:Project|undefined,node:SceneNode|undefined;
  function open(event:Event,element:HTMLElement,x:number,y:number){
    const id=element.closest<HTMLElement>('[data-node-id]')?.dataset.nodeId;
    const p=current(),n=p.nodes.find(row=>row.id===id);
    if(!replaceableTexture(p,n))return;
    event.preventDefault();select(n.id);source=p;node=n;
    menu.hidden=false;menu.style.left=Math.max(0,Math.min(x,innerWidth-menu.offsetWidth))+'px';
    menu.style.top=Math.max(0,Math.min(y,innerHeight-menu.offsetHeight))+'px';button.focus();
  }
  tree.addEventListener('contextmenu',e=>{if(e.target instanceof HTMLElement)open(e,e.target,e.clientX,e.clientY);});
  tree.addEventListener('keydown',e=>{
    if((e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10'))&&e.target instanceof HTMLElement){
      const r=e.target.getBoundingClientRect();open(e,e.target,r.left+10,r.bottom);
    }
  });
  document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target as Node))menu.hidden=true;});
  menu.onkeydown=e=>{if(e.key==='Escape'||e.key==='Tab'){menu.hidden=true;
    if(e.key==='Escape'&&node)tree.querySelector<HTMLElement>('[data-node-id="'+CSS.escape(node.id)+'"]')?.focus();}};
  button.onclick=()=>{menu.hidden=true;picker.click();};
  picker.onchange=async()=>{
    const file=picker.files?.[0],p=source,n=node;picker.value='';
    if(!file||!n||!p||current()!==p)return;
    try{
      const change=await replaceTexture(core(),p,n,file);
      if(current()!==p){report('The project changed. Choose Replace again.',true);return;}
      apply(change);report('Replaced '+n.name+' with '+file.name+'.');
    }catch(error){report(error instanceof Error?error.message:String(error),true);}
  };
}
