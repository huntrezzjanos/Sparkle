import type {CompatibilityCore,Project,SceneNode} from './core';
import type {AuthoredChange} from './spark-authoring';
import {canEditSceneObject,canPasteSceneObject,copySceneObject,editSceneObject,pasteSceneObject,type SceneClipboardItem} from './scene-edit';
import {chooseSaveName,downloadCopy,suggestedStem} from './studio-save';
import {zipSync} from 'fflate';
import type {Viewport} from './viewport';
import {listRecentProjects,readRecentProject} from './welcome-recent';
import {showTemplateGallery,openTemplate} from './studio-templates';
import type {StudioTemplate} from './studio-templates';
import {mountStudioLearn} from './studio-learn';
import {productName,version} from '../package.json';
import tips from './captured-creator-tips.json';
import type {StudioTour} from './captured-studio-tours';
import './captured-menu.css';
import {studioConsoleMessage,toggleStudioConsole} from './studio-console';

interface Options {
  viewport:()=>Viewport|undefined;
  project:()=>Project|undefined;
  openFile:(file:File,name?:string,parentPath?:string)=>Promise<boolean>;
  notify:(text:string,error?:boolean)=>void;
  core:()=>CompatibilityCore;
  selected:()=>SceneNode|undefined;
  commit:(change:AuthoredChange)=>void;
  select?:(id:string)=>void;
}

export function installCapturedMenuActions({viewport,project,openFile,notify,core,selected,commit,select}:Options){
  const nav=document.querySelector<HTMLElement>('.spark-menu')!;
  const stage=document.querySelector<HTMLElement>('#viewport')!;
  const title=document.getElementById('title')!;
  const recent=nav.querySelector<HTMLDetailsElement>('[data-recent-menu]')!;
  const menuItem=(action:string)=>nav.querySelector<HTMLButtonElement>('[data-menu-action="'+CSS.escape(action)+'"]');
  const click=(id:string)=>document.getElementById(id)?.click();
  // Both menus operate on the same asset library with the same project permissions.
  const assetPopup=document.querySelector<HTMLElement>('#add-asset-menu .asset-menu-popup')!;
  const assetLinks=Array.from(nav.querySelectorAll<HTMLButtonElement>('[data-asset-link]'));
  function assetTarget(link:HTMLButtonElement){
    const parts=link.dataset.assetLink!.split('|'),command=parts.pop(),branch=parts[0];
    return Array.from(assetPopup.querySelectorAll<HTMLButtonElement>('[data-asset-command]')).find(button=>{
      const group=button.closest('details');
      return button.dataset.assetCommand===command&&(branch?group?.querySelector(':scope > summary')?.textContent===branch:group===assetPopup.closest('details'));
    });
  }
  function syncAssetLinks(){for(const link of assetLinks){const target=assetTarget(link);link.disabled=!target||target.disabled;}}
  for(const link of assetLinks)link.onclick=()=>assetTarget(link)?.click();
  new MutationObserver(syncAssetLinks).observe(assetPopup,{attributes:true,attributeFilter:['disabled'],childList:true,subtree:true});
  syncAssetLinks();
  const button=(label:string,run:()=>void)=>{
    const el=document.createElement('button');
    el.type='button';el.textContent=label;el.onclick=run;return el;
  };
  function checked(action:string,value:boolean){menuItem(action)?.setAttribute('aria-pressed',String(value));}
  const dialog=document.createElement('dialog');
  dialog.className='studio-menu-dialog';
  dialog.setAttribute('aria-labelledby','studio-menu-dialog-title');
  dialog.innerHTML='<header><h2 id="studio-menu-dialog-title"></h2><button type="button" aria-label="Close">×</button></header><section></section>';
  const content=dialog.querySelector('section')!;
  dialog.querySelector('button')!.onclick=()=>dialog.close();
  document.body.append(dialog);
  const show=(name:string)=>{
    content.replaceChildren();
    dialog.querySelector('h2')!.textContent=name;
    dialog.dataset.page=name;
    if(!dialog.open)dialog.showModal();
  };
  const line=(text:string,container:HTMLElement=content)=>{
    const el=document.createElement('p');el.textContent=text;container.append(el);return el;
  };
  function diagnostic(assetSummary:boolean){
    const p=project();
    show(assetSummary?'Asset Summary':'Missing Assets');
    if(!p){line('Open a project.');return;}
    if(assetSummary){
      line(p.name);
      const list=document.createElement('ul');
      const paths=Array.from(new Set(p.asset_candidates)).sort();
      content.append(list);
      for(const name of paths){const li=document.createElement('li');li.textContent=name;list.append(li);}
      if(!paths.length)line('No asset files in this project.');
    }else{
      const missing=p.diagnostics.filter(d=>d.code==='unresolved_assets'||d.code==='unresolved_sections');
      for(const row of missing)line(row.message);
      if(!missing.length)line('No missing assets reported.');
      for(const id of ['attach-project-folder','attach-project-zip']){
        const original=document.getElementById(id) as HTMLButtonElement|null;
        if(original&&!original.hidden&&!original.disabled)content.append(button(original.textContent||'Attach…',()=>{dialog.close();original.click();}));
      }
    }
  }
  let tip=0;
  function showTip(){
    show('Creator Tips');
    const heading=document.createElement('h3');heading.textContent=tips[tip].title;content.append(heading);
    line(tips[tip].description);
    const back=button('Previous',()=>{tip--;showTip();}),next=button('Next',()=>{tip++;showTip();});
    back.disabled=tip===0;next.disabled=tip===tips.length-1;content.append(back,next);
  }
  let recentRead=0;
  async function refreshRecent(){
    const generation=++recentRead;
    const host=recent.querySelector<HTMLElement>('.studio-submenu');
    if(!host)return;
    try{
      const rows=await listRecentProjects();
      if(generation!==recentRead)return;
      if(rows.length){
        host.replaceChildren(...rows.map(row=>button(row.name,async()=>{
          try{
            const file=await readRecentProject(row.id);
            if(!file)throw Error('This recent project is no longer available.');
            await openFile(file,row.name,row.parentPath);
          }catch(error){notify(String(error),true);}
        })));
      }else{
        const empty=document.createElement('span');empty.className='menu-empty';empty.textContent='No Recent Projects';host.replaceChildren(empty);
      }
    }catch(error){if(generation===recentRead){host.textContent='Recent projects unavailable';studioConsoleMessage('warning',String(error));}}
  }
  recent.addEventListener('toggle',()=>{if(recent.open)void refreshRecent();});
  void refreshRecent();
  const fps=document.createElement('output');fps.hidden=true;fps.className='studio-fps';fps.setAttribute('aria-label','Viewport frames per second');stage.append(fps);
  let timer=0;
  function toggleFps(){
    window.clearInterval(timer);
    fps.hidden=!fps.hidden;checked('fps',!fps.hidden);
    if(fps.hidden)return;
    let last=performance.now(),count=viewport()?.renderedFrames||0;
    fps.textContent='— FPS';
    timer=window.setInterval(()=>{
      const now=performance.now(),frames=viewport()?.renderedFrames||0;
      fps.textContent=Math.round(Math.max(0,frames-count)*1000/(now-last))+' FPS';
      last=now;count=frames;
    },500);
  }
  let showGrid=true,large=false;
  let previousMenuView:{direction:string;projection:string}|undefined;
  const headerFilter=document.querySelector<HTMLElement>('[data-gizmo-filter]')?.closest('details');
  const modes=document.createElement('details');
  modes.className='viewport-header-menu';modes.setAttribute('name','viewport-menu');
  modes.innerHTML='<summary>Editing Mode</summary><div class="viewport-options"></div>';
  const modesBody=modes.querySelector('div')!;
  for(const [id,label] of [['edit-3d','Edit 3D Objects'],['edit-2d','Edit 2D Objects']]){
    const option=button(label,()=>{mode(id==='edit-2d');modes.open=false;modes.querySelector('summary')?.focus();});
    option.dataset.editMode=id;option.setAttribute('aria-pressed',String(id==='edit-3d'));modesBody.append(option);
  }
  headerFilter?.before(modes);
  checked('edit-3d',true);checked('edit-2d',false);
  function mode(twoD:boolean){
    if(twoD===Boolean(previousMenuView))return;
    if(twoD){
      previousMenuView={
        direction:viewOptions?.querySelector<HTMLElement>('[data-viewport-direction][aria-pressed=true]')?.dataset.viewportDirection||"Bird's Eye",
        projection:viewOptions?.querySelector<HTMLElement>('[data-projection][aria-pressed=true]')?.dataset.projection||'perspective',
      };
    }
    viewport()?.setEditorMode2D(twoD);
    chooseDirection(twoD?'Front':previousMenuView!.direction);
    chooseProjection(twoD?'orthographic':previousMenuView!.projection);
    if(!twoD)previousMenuView=undefined;
    for(const option of modes.querySelectorAll<HTMLButtonElement>('[data-edit-mode]')){
      const active=twoD===(option.dataset.editMode==='edit-2d');
      option.setAttribute('aria-pressed',String(active));checked(option.dataset.editMode!,active);
    }
  }
  const viewOptions=document.querySelector<HTMLElement>('[data-viewport-direction]')?.parentElement;
  const chooseDirection=(value:string)=>{
    viewOptions?.querySelectorAll<HTMLButtonElement>('[data-viewport-direction]').forEach(option=>{
      const active=option.dataset.viewportDirection===value;
      option.setAttribute('aria-pressed',String(active));
      checked('direction-'+option.dataset.viewportDirection,active);
    });
  };
  const chooseProjection=(value:string)=>{
    for(const option of viewOptions?.querySelectorAll<HTMLButtonElement>('[data-projection]')||[]){
      const active=option.dataset.projection===value;
      option.setAttribute('aria-pressed',String(active));checked('camera-'+option.dataset.projection,active);
    }
  };
  if(viewOptions){
    const bird=button("Bird's Eye",()=>{
      viewport()?.setViewDirection("Bird's Eye");
      const menu=viewOptions.closest('details');if(menu){menu.open=false;menu.querySelector('summary')?.focus();}
    });
    bird.dataset.viewportDirection="Bird's Eye";
    viewOptions.insertBefore(bird,viewOptions.querySelector('[data-viewport-direction]'));
    viewOptions.addEventListener('click',event=>{
      if(!previousMenuView)return;
      const button=(event.target as Element).closest<HTMLButtonElement>('button');
      if(button?.dataset.projection==='perspective'||button?.dataset.viewportDirection&&button.dataset.viewportDirection!=='Front')mode(false);
    },true);
    viewOptions.addEventListener('click',event=>{
      const target=(event.target as Element).closest<HTMLButtonElement>('button');
      if(target?.dataset.viewportDirection)chooseDirection(target.dataset.viewportDirection);
      if(target?.dataset.projection)chooseProjection(target.dataset.projection);
    });
    chooseDirection("Bird's Eye");
  }
  checked('camera-perspective',true);checked('camera-orthographic',false);checked('grid',true);checked('large-font',false);checked('fps',false);
  const current=menuItem('current-window')!;
  let clipboard:SceneClipboardItem|undefined;
  function clipboardState(){
    const p=project(),select=selected();
    for(const key of ['cut','copy'])menuItem(key)!.disabled=!p||!canEditSceneObject(p,select);
    menuItem('paste')!.disabled=!p||!canPasteSceneObject(p,clipboard);
    menuItem('package')!.disabled=!p||!['arproj','arprojpkg'].includes(p.source_extension||'');
  }
  nav.addEventListener('pointerdown',clipboardState,true);
  nav.addEventListener('keydown',clipboardState,true);
  nav.addEventListener('sparkle-refresh-commands',clipboardState);
  async function packageCurrent(){
    const snapshot=project();
    if(!snapshot)return;
    if(snapshot.diagnostics.some(row=>row.count>0&&['unresolved_assets','unresolved_sections'].includes(row.code))){
      diagnostic(false);return;
    }
    const name=await chooseSaveName(suggestedStem(title.textContent||snapshot.name),'arprojpkg');
    if(!name)return;
    const source=core().exportNative(snapshot);
    let bytes:Uint8Array;
    if(source.extension==='arprojpkg')bytes=source.bytes;
    else if(source.extension==='arproj')bytes=zipSync({[name+'.arproj']:source.bytes},{level:1});
    else throw Error('Package an editable .arproj project.');
    downloadCopy(new File([bytes.slice().buffer],name+'.arprojpkg',{type:'application/zip'}));
    notify('Downloaded '+name+'.arprojpkg');
  }
  const setTitle=()=>{current.textContent=title.textContent||'Untitled';};
  new MutationObserver(setTitle).observe(title,{subtree:true,characterData:true,childList:true});setTitle();
  async function useTemplate(template:StudioTemplate){
    try{
      const {file,name}=await openTemplate(template);
      if(await openFile(file,name))dialog.close();
    }catch(error){notify(String(error),true);}
  }
  let tourSetup:Promise<(name:StudioTour)=>void>|undefined;
  async function act(action:string){
    if(action.startsWith('tour-')){
      const setup=tourSetup??=import('./captured-studio-tours').then(({installStudioTours})=>installStudioTours({
        open:openFile,select:identifier=>{const n=project()?.nodes.find(row=>row.identifier===identifier);if(n)select?.(n.id);},
        useTemplate,notify,
      })).catch(error=>{tourSetup=undefined;throw error;});
      (await setup)(action.slice(5) as StudioTour);
    }else if(action.startsWith('camera-')){
      viewOptions?.querySelector<HTMLButtonElement>('[data-projection="'+action.slice(7)+'"]')?.click();
    }else if(action.startsWith('direction-')){
      viewOptions?.querySelector<HTMLButtonElement>('[data-viewport-direction="'+CSS.escape(action.slice(10))+'"]')?.click();
    }else if(action.startsWith('move-')){
      viewport()?.moveEditorCamera(action.slice(5));
    }else switch(action){
      case 'cut':case 'copy':{
        const p=project(),node=selected();if(!p||!canEditSceneObject(p,node))break;
        const item=copySceneObject(core(),p,node,action==='cut');
        if(action==='cut')commit(editSceneObject(core(),p,node,'delete'));
        clipboard=item;clipboardState();break;
      }
      case 'paste':{
        const p=project();if(!p||!clipboard||!canPasteSceneObject(p,clipboard))break;
        commit(pasteSceneObject(core(),p,clipboard,selected()));clipboardState();break;
      }
      case 'package':await packageCurrent();break;
      case 'grid':showGrid=!showGrid;viewport()?.setEditorGrid(showGrid);checked('grid',showGrid);break;
      case 'edit-2d':mode(true);break;
      case 'edit-3d':mode(false);break;
      case 'large-font':large=!large;document.documentElement.classList.toggle('studio-large-font',large);checked('large-font',large);break;
      case 'fps':toggleFps();break;
      case 'assets':case 'missing':diagnostic(action==='assets');break;
      case 'console':toggleStudioConsole();break;
      case 'search':click('rail-search');break;
      case 'templates':
        show('Templates');
        showTemplateGallery(content,useTemplate);break;
      case 'close':window.location.assign(location.pathname);break;
      case 'about':show('About');line(productName+' '+version);break;
      case 'zoom':
        if(document.fullscreenElement)await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
        break;
      case 'current-window':stage.tabIndex=-1;stage.focus();break;
      case 'tips':showTip();break;
      case 'tutorials':
        show('Tutorials');
        mountStudioLearn(content,useTemplate);break;
    }
  }
  const run=(action:string)=>void act(action).catch((error:unknown)=>notify(String(error),true));
  nav.addEventListener('click',event=>{
    const action=(event.target as Element).closest<HTMLButtonElement>('[data-menu-action]')?.dataset.menuAction;
    if(action)run(action);
  });
  window.addEventListener('keydown',event=>{
    if(event.defaultPrevented||event.isComposing||document.querySelector('dialog[open],.studio-welcome'))return;
    const target=event.target;
    if(target instanceof Element&&target.closest('input,textarea,select,[contenteditable=true],#patch-editor,[role=listbox]'))return;
    const key=event.key.toLowerCase();
    if(event.ctrlKey||event.metaKey){
      if(event.altKey&&!event.shiftKey&&['i','a'].includes(key))run(key==='i'?'console':'assets');
      else if(event.shiftKey&&!event.altKey&&key==='w')run('templates');
      else if(event.shiftKey&&!event.altKey&&key===',')click('project-settings');
      else if(event.shiftKey&&!event.altKey&&key==='p')click('player');
      else if(!event.shiftKey&&!event.altKey&&key==='f')run('search');
      else if(!event.shiftKey&&!event.altKey&&key==='i')click('import-asset');
      else if(!event.shiftKey&&!event.altKey&&['x','c','v'].includes(key)&&
              (target===document.body||target instanceof Element&&target.closest('#tree,.spark-menu,.scene-stage'))){
        const action=key==='x'?'cut':key==='c'?'copy':'paste';
        clipboardState();if(menuItem(action)?.disabled)return;run(action);
      }
      else if(!event.shiftKey&&!event.altKey&&key==='arrowleft')click('device-rotate');
      else return;
    }else{
      if(event.altKey||event.shiftKey||nav.querySelector('[aria-expanded=true]')||
         target instanceof Element&&target!==document.body&&!stage.contains(target))return;
      const moves:Record<string,string>={w:'forward',s:'backward',a:'left',d:'right',c:'up',x:'down'};
      if(key==='f')click('frame-selected');else if(moves[key])run('move-'+moves[key]);else return;
    }
    event.preventDefault();
  });
}
