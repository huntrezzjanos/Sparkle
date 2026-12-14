import catalog from './patch-catalog.json';
import archives from './patch-doc-archives.json';
import './patch-browser.css';
import {installGraphNavigation} from './patch-navigation';
import {patchGridPosition} from './patch-grid';

type Patch = (typeof catalog)[number];
type Position = [number,number];
interface Options {
  graph:()=>string;
  insert:(id:string,document:string,graph:string,position:Position)=>void;
  notify:(message:string,error?:boolean)=>void;
}

const categories = [...new Set(catalog.map(patch=>patch.category))];
function control(text:string,className='') {
  const button=document.createElement('button');
  button.type='button';button.textContent=text;button.className=className;
  return button;
}
function element<K extends keyof HTMLElementTagNameMap>(tag:K,className:string,text?:string) {
  const node=document.createElement(tag);node.className=className;
  if(text)node.textContent=text;
  return node;
}
function portTable(role:string,ports:string[][]) {
  const section=element('section','patch-doc-ports');
  section.append(element('h3','',role));
  const table=element('dl','');
  for(const [name,description] of ports){
    table.append(element('dt','',name),element('dd','',description));
  }
  section.append(table);return section;
}

export function installPatchBrowser({graph,insert,notify}:Options){
  const editor=document.getElementById('patch-editor')!;
  const viewport=document.getElementById('patch-canvas-wrap')!;
  const canvas=document.querySelector<SVGSVGElement>('#patch-canvas')!;
  for(const pref of document.querySelectorAll<HTMLButtonElement>('[data-patch-pref]')){
    const key=pref.dataset.patchPref!;
    const update=(state:boolean)=>{editor.dataset[key]=String(state);pref.setAttribute('aria-pressed',String(state));};
    update(pref.getAttribute('aria-pressed')==='true');
    pref.onclick=()=>update(editor.dataset[key]!=='true');
  }
  const footer=element('div','patch-insert-footer');
  const toggle=control('Add Patch','patch-insert-toggle');toggle.id='add-builtin-patch';
  installGraphNavigation(editor,viewport,canvas,footer);
  toggle.setAttribute('aria-haspopup','dialog');footer.append(toggle);editor.append(footer);
  const dialog=element('dialog','patch-insert-dialog');
  dialog.id='patch-browser';dialog.setAttribute('aria-label','Add Patch');
  const browser=element('div','patch-insert-browser');
  const left=element('div','patch-insert-left');
  const search=document.createElement('input');
  search.type='search';search.placeholder='Search';search.setAttribute('aria-label','Search patches');search.className='patch-search';
  const lists=element('div','patch-insert-lists');
  const categoriesList=element('div','patch-insert-categories'), items=element('div','patch-insert-items');
  categoriesList.setAttribute('aria-label','Patch categories');items.setAttribute('aria-label','Patches');
  for(const list of [categoriesList,items])list.setAttribute('role','group');
  lists.append(categoriesList,items);left.append(search,lists);
  const right=element('div','patch-insert-right'),detail=element('article','patch-document');
  detail.setAttribute('aria-live','polite');detail.tabIndex=0;
  const actions=element('div','patch-insert-actions'),documentation=control('View Documentation','patch-documentation');
  const add=control('Add Patch','patch-insert-add'),status=element('div','patch-insert-status');
  status.setAttribute('role','status');
  actions.append(documentation,add);right.append(detail,status,actions);browser.append(left,right);
  dialog.append(browser);document.body.append(dialog);
  let category=categories[0],chosen:Patch|undefined,reading=false,matches:Patch[]=[];
  let target:Position=[0,0],targetGraph='',opener:HTMLElement|undefined;
  // A toolbar insertion continues the selected row. Reserve a clear column
  // below the new card too, as the library includes arbitrarily tall patches.
  function freePosition(center:DOMPoint):Position{
    const cards=Array.from(canvas.querySelectorAll<SVGGElement>('g.patch-node'),node=>{
      const rect=node.querySelector('rect')!,{e:x,f:y}=node.transform.baseVal.getItem(0).matrix;
      return {x,y,right:x+rect.width.baseVal.value,bottom:y+rect.height.baseVal.value,selected:node.classList.contains('selected')};
    });
    const base=cards.find(c=>c.selected);
    const [left,y]=patchGridPosition(base?base.right+36:center.x-100,base?base.y:center.y-40);
    let x=left;
    for(const card of cards.sort((a,b)=>a.x-b.x)){
      if(card.bottom+20<=y||card.right+20<=x)continue;
      if(card.x>=x+250)break;
      x=patchGridPosition(card.right+36,y)[0];
    }
    return [x,y];
  }
  const identity=(patch:Patch)=>patch.category+'|'+patch.id;
  function showDetail(){
    detail.replaceChildren();detail.scrollTop=0;dialog.classList.toggle('is-reading',reading);
    documentation.textContent=reading?'Back to patches':'View Documentation';
    const active=!!chosen;
    documentation.disabled=!active;add.disabled=!active||!targetGraph.includes('#/visual_programming@');
    status.textContent=active&&!targetGraph.includes('#/visual_programming@')?'Select an editable Patches V2 graph to add a patch.':'';
    if(!chosen){detail.append(element('p','patch-no-results','No matching patches'));return;}
    const header=element('h2','',chosen.name);
    if(chosen.category==='Multipeer')header.append(element('span','patch-beta','Beta'));
    detail.append(header);
    if(chosen.description)detail.append(element('p','patch-description',chosen.description));
    if(chosen.inputs.length)detail.append(portTable('Patch Inputs',chosen.inputs));
    if(chosen.outputs.length)detail.append(portTable('Patch Outputs',chosen.outputs));
    const availability=element('section','patch-availability');
    availability.append(element('h3','','Available for:'),element('span','','Sharing Effect'));
    detail.append(availability);
    const archived=(archives as Record<string,string>)[chosen.id];
    if(reading&&archived){
      const link=element('a','patch-archived-doc','Open archived Studio guide');
      link.href=archived;link.target='_blank';link.rel='noopener noreferrer';detail.append(link);
    }
  }
  function choose(patch:Patch){
    chosen=patch;reading=false;
    for(const button of items.querySelectorAll<HTMLButtonElement>('[data-template]'))
      button.setAttribute('aria-pressed',String(button.dataset.identity===identity(patch)));
    showDetail();
  }
  function fillItems(){
    const term=search.value.trim().toLocaleLowerCase();
    matches=catalog.filter(p=>term?p.name.toLocaleLowerCase().includes(term):p.category===category);
    // Pressing Enter on an exact patch name must not insert a substring hit
    // from an earlier category (Pack vs 2D Transform Pack, for example).
    if(term)matches.sort((a,b)=>Number(b.name.toLocaleLowerCase()===term)-Number(a.name.toLocaleLowerCase()===term));
    items.replaceChildren();items.scrollTop=0;
    let section='';
    for(const patch of matches){
      const next=term?patch.category:patch.section;
      if(next!==section&&next)items.append(element('div','patch-section-label',next));
      const button=control(patch.name);button.dataset.template=patch.id;button.dataset.identity=identity(patch);
      button.onclick=()=>{dialog.dataset.selectionColumn='items';choose(patch);};button.ondblclick=()=>apply();
      items.append(button);section=next;
    }
    if(matches.length)choose(matches[0]);else{chosen=undefined;reading=false;showDetail();}
    for(const button of categoriesList.querySelectorAll<HTMLButtonElement>('button'))
      button.setAttribute('aria-pressed',String(!term&&button.textContent===category));
  }
  for(const name of categories){
    const button=control(name);button.onclick=()=>{category=name;dialog.dataset.selectionColumn='categories';search.value='';fillItems();};
    categoriesList.append(button);
  }
  categoriesList.addEventListener('focusin',()=>{dialog.dataset.selectionColumn='categories';});
  items.addEventListener('focusin',()=>{dialog.dataset.selectionColumn='items';});
  function close(){dialog.close();}
  function apply(){
    if(add.disabled||!chosen)return;
    const marker='#/visual_programming@',split=targetGraph.lastIndexOf(marker);
    if(split<0||graph()!==targetGraph){notify('Select the destination graph again.',true);close();return;}
    try{
      insert(chosen.id,targetGraph.slice(0,split),targetGraph.slice(split+marker.length),target);
      category=chosen.category;close();
      requestAnimationFrame(()=>{
        const card=canvas.querySelector<SVGGElement>('g.patch-node.selected');
        if(!card)return;
        const r=card.getBoundingClientRect(),v=viewport.getBoundingClientRect();
        if(r.right+16>v.right)viewport.scrollLeft+=r.right+16-v.right;
        if(r.left-16<v.left)viewport.scrollLeft-=v.left-r.left+16;
        if(r.bottom+16>v.bottom)viewport.scrollTop+=Math.min(r.bottom+16-v.bottom,r.top-v.top-16);
        if(r.top-16<v.top)viewport.scrollTop-=v.top-r.top+16;
      });
    }catch(error){status.textContent=error instanceof Error?error.message:String(error);}
  }
  function open(event?:MouseEvent){
    if(dialog.open)return;
    const bounds=viewport.getBoundingClientRect(),matrix=canvas.getScreenCTM();
    if(!matrix||!bounds.width)return;
    const screen=new DOMPoint(event?.clientX??bounds.left+bounds.width/2,event?.clientY??bounds.top+bounds.height/2);
    const point=screen.matrixTransform(matrix.inverse());target=event?patchGridPosition(point.x,point.y):freePosition(point);
    targetGraph=graph();opener=document.activeElement instanceof HTMLElement?document.activeElement:toggle;
    search.value='';reading=false;dialog.dataset.selectionColumn='categories';fillItems();dialog.showModal();
    const anchor=toggle.getBoundingClientRect(),gap=4;
    const x=event?.clientX??(anchor.left+anchor.width/2), y=event?.clientY??anchor.top;
    const w=dialog.offsetWidth,h=dialog.offsetHeight;
    dialog.style.left=Math.max(gap,Math.min(innerWidth-w-gap,x-w/2))+'px';
    dialog.style.top=Math.max(gap,Math.min(innerHeight-h-gap,y>=h+gap?y-h:y+gap))+'px';
    search.focus();
  }
  function emptyCanvas(event:MouseEvent){
    return event.target instanceof Element&&!event.target.closest('.patch-node,.patch-edge-hit,.patch-edge');
  }
  toggle.onclick=()=>open();
  viewport.addEventListener('dblclick',event=>{if(emptyCanvas(event)){event.preventDefault();open(event);}});
  viewport.addEventListener('contextmenu',event=>{if(emptyCanvas(event)){event.preventDefault();open(event);}});
  add.onclick=apply;documentation.onclick=()=>{reading=!reading;showDetail();detail.focus();};
  search.oninput=()=>{dialog.dataset.selectionColumn=search.value?'items':'categories';fillItems();};
  dialog.onclose=()=>{reading=false;opener?.focus({preventScroll:true});};
  dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)close();});
  dialog.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&reading){event.preventDefault();reading=false;showDetail();search.focus();return;}
    const focus=document.activeElement;
    if(categoriesList.contains(focus)&&(event.key==='ArrowUp'||event.key==='ArrowDown')){
      event.preventDefault();
      const options=Array.from(categoriesList.querySelectorAll('button'));
      const i=options.indexOf(focus as HTMLButtonElement)+(event.key==='ArrowDown'?1:-1);
      const next=options[Math.max(0,Math.min(options.length-1,i))];next.focus();next.click();return;
    }
    if(!reading&&(focus===search||items.contains(focus))){
      if(event.key==='Enter'){event.preventDefault();apply();return;}
      if((event.key==='ArrowDown'||event.key==='ArrowUp')&&chosen){
        event.preventDefault();
        const i=Math.max(0,Math.min(matches.length-1,matches.indexOf(chosen)+(event.key==='ArrowDown'?1:-1)));
        choose(matches[i]);const button=items.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
        button?.scrollIntoView({block:'nearest'});if(focus!==search)button?.focus();
      }
    }
    if(event.key==='ArrowRight'&&categoriesList.contains(focus)){event.preventDefault();items.querySelector<HTMLButtonElement>('button')?.focus();}
    if(event.key==='ArrowLeft'&&items.contains(focus)){event.preventDefault();categoriesList.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();}
  });
}
