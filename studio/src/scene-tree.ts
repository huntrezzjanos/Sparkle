import './studio-scene-tree.css';

// Column numbers assign the scene view-model glyphs in the v181 dark artwork.
// Columns zero and one hold the expanded and collapsed branch indicators.
const sceneGlyphs: readonly [string, ...string[]][] = [
  ['device_mobile', 'device'], ['camera', 'camera'], ['focal-distance', 'focaldistance'],
  ['ambient-light', 'ambientlightsource'], ['directional-light', 'directionallightsource'],
  ['microphone', 'microphone'], ['tracker', 'facetracker', 'movingtargettracker', 'planetracker', 'handtracker'],
  ['facemesh', 'facehigh', 'facemesh'], ['mesh', 'mesh'],
  ['3d-object', '3dobjectinstance', 'master3dobject'], ['environment-light', 'environmentlightsource'],
  ['point-light', 'pointlightsource'], ['spot-light', 'spotlightsource'], ['plane', 'plane'],
  ['rectangle', 'rectangle'], ['canvas', 'composition', 'canvas', 'twodstack'], ['particle-system', 'particlesystem','emitter'],
  ['speaker', 'audiosource', 'audiospatialemitter'], ['skeleton', 'skeleton'], ['joint', 'joint'],
  ['null_object', 'nullobject', 'remoteobject', 'capturedobject'], ['text', '2dtext', 'twodtext', 'textextrusion'],
  ['block', 'blockscene','blocksceneobject'], ['block-asset', 'blockroot','blockrootobject'], ['avatar', 'avatar'], ['vector_asset', 'vectorobject'],
  ['unknown_scene_object'],
];
const sceneModelColumns = new Map<string,number>();
sceneGlyphs.forEach(([, ...models], index) => {
  for (const model of models) sceneModelColumns.set(model,index);
});

function sceneIcon(model:string): HTMLSpanElement {
  const key=model.toLowerCase().replaceAll('_','').replace(/model$/,'');
  const slot=sceneModelColumns.get(key)??sceneGlyphs.length-1;
  const icon=document.createElement('span');
  icon.className='scene-object-icon';
  icon.dataset.treeGlyph=sceneGlyphs[slot][0];
  icon.style.setProperty('--glyph-x',-(slot+2)*16+'px');
  icon.setAttribute('aria-hidden','true');
  return icon;
}

function setNodeLabel(label:HTMLElement,name:string,query:string) {
  const match=query?name.toLowerCase().indexOf(query):-1;
  if(match<0){label.textContent=name;return;}
  const highlight=document.createElement('mark');
  highlight.textContent=name.slice(match,match+query.length);
  label.append(name.slice(0,match),highlight,name.slice(match+query.length));
}

export interface TreeNode {id:string;identity?:string;name:string;model:string;parent:string|null;draggable?:boolean;nullObject?:boolean}
interface SceneDrop {allows:(child:string,parent:string)=>boolean;move:(child:string,parent:string)=>void}
interface Row {node:TreeNode;depth:number;parent?:string;children:boolean;expanded:boolean;position:number;siblings:number}

/** Scene navigation only: expansion/search never mutate saved project data. */
export class SceneTree {
 private nodes=new Map<string,TreeNode>();
 private parents=new Map<string,string|undefined>();
 private children=new Map<string|undefined,string[]>();
 private expanded=new Set<string>();
 private rows:Row[]=[];
 private selected='';private query='';private modelFilter='';private source='';private limit=500;
 constructor(private tree:HTMLElement,private more:HTMLButtonElement,private summary:HTMLElement,private select:(id:string)=>void,drop?:SceneDrop){
  tree.addEventListener('click',event=>{if(event.target===tree&&this.selected)this.select('');});
  if(drop){
   let dragged='',highlight:HTMLElement|undefined;
   const row=(event:DragEvent)=>event.target instanceof Element?event.target.closest<HTMLElement>('[data-node-id]'):null;
   const clear=()=>{highlight?.classList.remove('drop-parent');highlight=undefined;};
   tree.addEventListener('dragstart',event=>{
    const target=row(event);if(!target?.draggable||!event.dataTransfer)return;
    dragged=target.dataset.nodeId!;
    event.dataTransfer.setData('application/x-spark-scene-object',dragged);event.dataTransfer.effectAllowed='move';
   });
   tree.addEventListener('dragover',event=>{
    const target=row(event);
    if(highlight!==target)clear();
    if(!dragged||!target||!drop.allows(dragged,target.dataset.nodeId!))return;
    event.preventDefault();if(event.dataTransfer)event.dataTransfer.dropEffect='move';
    highlight=target;target.classList.add('drop-parent');
   });
   tree.addEventListener('dragleave',event=>{if(!(event.relatedTarget instanceof Node)||!highlight?.contains(event.relatedTarget))clear();});
   tree.addEventListener('drop',event=>{
    const id=dragged,parent=row(event)?.dataset.nodeId;dragged='';clear();
    if(!id||!parent||!drop.allows(id,parent))return;
    event.preventDefault();this.expanded.add(parent);drop.move(id,parent);
   });
   tree.addEventListener('dragend',()=>{dragged='';clear();});
  }
  more.onclick=()=>{const first=this.limit;this.limit+=500;this.render();this.focus(this.rows[first]?.node.id);};
 }
 update(nodes:TreeNode[],selected:string,query:string,source:string,modelFilter=''){
  const reset=source!==this.source;
  // Package edits can move a scene object to another JSON pointer. Preserve the
  // user's open branches by the object's saved identity within this document.
  if(!reset){
   const expandedIdentities=new Set(Array.from(this.expanded,id=>this.nodes.get(id)?.identity??id));
   this.expanded=new Set(nodes.filter(n=>expandedIdentities.has(n.identity??n.id)).map(n=>n.id));
  }
  this.source=source;this.nodes=new Map(nodes.map(n=>[n.id,n]));this.parents.clear();this.children.clear();
  for(const n of nodes)this.parents.set(n.id,n.parent!==n.id&&n.parent&&this.nodes.has(n.parent)?n.parent:undefined);
  // Imported/derived records should be acyclic; still never hang navigation on
  // malformed parent links. Break a cycle locally without changing the source.
  const done=new Set<string>();
  for(const n of nodes){
   const path=new Set<string>();let id:string|undefined=n.id;
   while(id&&!done.has(id)){
    if(path.has(id)){this.parents.set(id,undefined);break;}
    path.add(id);id=this.parents.get(id);
   }
   for(const id of path)done.add(id);
  }
  for(const n of nodes){const parent=this.parents.get(n.id),siblings=this.children.get(parent)??[];siblings.push(n.id);this.children.set(parent,siblings);}
  if(reset){this.expanded.clear();for(const id of this.children.get(undefined)??[])this.expanded.add(id);
   for(const n of nodes)if(['device','camera','focaldistance','facetracker'].includes(n.model.toLowerCase().replaceAll('_','')))this.expanded.add(n.id);
   this.limit=500;}
  if(reset||selected!==this.selected){
   let id=this.parents.get(selected);while(id){this.expanded.add(id);id=this.parents.get(id);}
  }
  this.selected=selected;
  query=query.trim().toLowerCase();if(query!==this.query||modelFilter!==this.modelFilter)this.limit=500;this.query=query;this.modelFilter=modelFilter;
  this.render();
 }
 expandAll(){for(const id of this.children.keys())if(id)this.expanded.add(id);this.render();}
 reveal(id:string){let parent=this.parents.get(id);while(parent){this.expanded.add(parent);parent=this.parents.get(parent);}this.render();}
 collapseAll(){this.expanded.clear();this.limit=500;this.render();}
 private focus(id?:string){if(id)Array.from(this.tree.querySelectorAll<HTMLButtonElement>('[data-node-id]')).find(b=>b.dataset.nodeId===id)?.focus();}
 private choose(id:string){this.select(id);this.focus(id);}
 private toggle(id:string){if(this.query||this.modelFilter)return;if(this.expanded.has(id))this.expanded.delete(id);else this.expanded.add(id);this.render();this.focus(id);}
 private render(){
  const active=document.activeElement instanceof HTMLElement&&this.tree.contains(document.activeElement)?document.activeElement.dataset.nodeId:undefined;
  const scroll=this.tree.scrollTop,included=new Set<string>();let matches=0;
  const filtering=!!(this.query||this.modelFilter);
  if(filtering)for(const n of this.nodes.values())if((!this.modelFilter||n.model===this.modelFilter)&&`${n.name} ${n.model}`.toLowerCase().includes(this.query)){
   matches++;let id:string|undefined=n.id;while(id&&!included.has(id)){included.add(id);id=this.parents.get(id);}
  }
  const children=(parent?:string)=>(this.children.get(parent)??[]).filter(id=>!filtering||included.has(id));
  const roots=children(),stack=roots.map((id,i)=>({id,depth:0,position:i+1,siblings:roots.length})).reverse();
  this.rows=[];
  while(stack.length){
   const item=stack.pop()!,descendants=children(item.id),open=filtering||this.expanded.has(item.id);
   this.rows.push({node:this.nodes.get(item.id)!,depth:item.depth,parent:this.parents.get(item.id),children:!!descendants.length,expanded:open,position:item.position,siblings:item.siblings});
   if(open)for(let i=descendants.length-1;i>=0;i--)stack.push({id:descendants[i],depth:item.depth+1,position:i+1,siblings:descendants.length});
  }
  // When a selection comes from the viewport/inspector, keep it reachable even
  // beyond the first page. Search intentionally continues to filter selection.
  const selectedIndex=this.rows.findIndex(row=>row.node.id===this.selected);
  if(selectedIndex>=this.limit)this.limit=Math.ceil((selectedIndex+1)/500)*500;
  const visible=this.rows.slice(0,this.limit),tabId=visible.some(r=>r.node.id===active)?active:visible.some(r=>r.node.id===this.selected)?this.selected:visible[0]?.node.id;
  const fragment=document.createDocumentFragment();
  visible.forEach((row,index)=>{
   const button=document.createElement('button');button.type='button';button.className='node'+(row.node.id===this.selected?' selected':'');button.dataset.nodeId=row.node.id;
   button.draggable=!!row.node.draggable;
   button.setAttribute('role','treeitem');button.setAttribute('aria-level',String(row.depth+1));button.setAttribute('aria-posinset',String(row.position));button.setAttribute('aria-setsize',String(row.siblings));
   button.setAttribute('aria-selected',String(row.node.id===this.selected));if(row.children)button.setAttribute('aria-expanded',String(row.expanded));
   button.tabIndex=row.node.id===tabId?0:-1;button.style.setProperty('--tree-indent',20+row.depth*8+'px');
   button.title=`${row.node.name} · ${row.node.model}`;button.setAttribute('aria-label',row.node.name);
   if(row.children){
    const disclosure=document.createElement('span');disclosure.className='tree-disclosure';disclosure.setAttribute('aria-hidden','true');
    if(!filtering){disclosure.dataset.toggle='true';disclosure.title=row.expanded?'Collapse branch':'Expand branch';}
    button.append(disclosure);
   }
   const label=document.createElement('span');label.className='node-label';setNodeLabel(label,row.node.name,this.query);
   button.append(sceneIcon(row.node.nullObject?'nullobject':row.node.model),label);
   button.onclick=event=>{if((event.target as HTMLElement).closest('[data-toggle]'))this.toggle(row.node.id);else this.choose(row.node.id);};
   button.onkeydown=event=>{
    const key=event.key;let target:string|undefined;
    if(key==='ArrowDown'){
     target=this.rows[index+1]?.node.id;
     if(index+1>=this.limit&&target){this.limit+=500;this.render();}
    }else if(key==='ArrowUp')target=this.rows[index-1]?.node.id;
    else if(key==='Home')target=this.rows[0]?.node.id;
    else if(key==='End')target=visible.at(-1)?.node.id;
    else if(key==='ArrowRight'){
     if(row.children&&!row.expanded)this.toggle(row.node.id);
     else if(row.children)target=this.rows[index+1]?.node.id;
    }else if(key==='ArrowLeft'){
     if(row.children&&row.expanded&&!filtering)this.toggle(row.node.id);else target=row.parent;
    }else return;
    event.preventDefault();if(target)this.choose(target);
   };
   fragment.append(button);
  });
  this.tree.replaceChildren(fragment);this.more.hidden=this.rows.length<=this.limit;
  this.more.textContent=`Show ${Math.min(500,this.rows.length-this.limit)} more objects`;
  this.summary.textContent=filtering?`${matches} matches · ${visible.length} shown with ancestors`:`${visible.length} visible · ${this.nodes.size} total`;
  this.tree.scrollTop=scroll;this.focus(active);
 }
}
