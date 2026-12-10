export function installSceneContextMenu(tree:HTMLElement,select:(id:string)=>void){
  const menu=document.createElement('div');
  menu.id='scene-object-menu';menu.setAttribute('role','menu');menu.setAttribute('aria-label','Scene object');menu.hidden=true;
  const commands=[['Add Object…','add'],['Duplicate','duplicate-object'],['Delete','delete-object']];
  function focusScene(){tree.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({preventScroll:true});}
  const buttons=commands.map(([name,id])=>{
    const command=document.getElementById(id) as HTMLButtonElement;
    const item=document.createElement('button');item.type='button';item.setAttribute('role','menuitem');item.textContent=name;
    item.onclick=()=>{menu.hidden=true;command.click();if(id!=='add')focusScene();};
    menu.append(item);return {item,command};
  });
  document.body.append(menu);
  function open(target:HTMLElement,x:number,y:number){
    const row=target.closest<HTMLElement>('[data-node-id]');
    if(!row?.dataset.nodeId)return false;
    select(row.dataset.nodeId);
    buttons.forEach(({item,command})=>item.disabled=command.disabled);
    menu.hidden=false;const rect=menu.getBoundingClientRect();
    menu.style.left=Math.max(0,Math.min(x,window.innerWidth-rect.width))+'px';
    menu.style.top=Math.max(0,Math.min(y,window.innerHeight-rect.height))+'px';
    buttons.find(({item})=>!item.disabled)?.item.focus({preventScroll:true});return true;
  }
  tree.addEventListener('contextmenu',e=>{if(e.target instanceof HTMLElement&&open(e.target,e.clientX,e.clientY))e.preventDefault();});
  tree.addEventListener('keydown',e=>{
    if(!(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10'))||!(e.target instanceof HTMLElement))return;
    const rect=e.target.getBoundingClientRect();if(open(e.target,rect.left+12,rect.bottom))e.preventDefault();
  });
  menu.onkeydown=e=>{
    const options=buttons.map(b=>b.item).filter(b=>!b.disabled),current=options.indexOf(document.activeElement as HTMLButtonElement);
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();options[(current+(e.key==='ArrowDown'?1:options.length-1))%options.length]?.focus();
    }else if(e.key==='Home'||e.key==='End'){
      e.preventDefault();options[e.key==='Home'?0:options.length-1]?.focus();
    }else if(e.key==='Escape'||e.key==='Tab'){
      menu.hidden=true;if(e.key==='Escape'){e.preventDefault();focusScene();}
    }
  };
  window.addEventListener('pointerdown',e=>{if(!menu.contains(e.target as Node))menu.hidden=true;},true);
  window.addEventListener('blur',()=>{menu.hidden=true;});
}
