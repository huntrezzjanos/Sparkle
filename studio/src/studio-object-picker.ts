import type {SceneInsertion} from './spark-authoring';
import './studio-object-picker.css';

type ObjectSelection=SceneInsertion|'3D Object';
const objects: {name:ObjectSelection; description:string; glyph:number}[]=[
  {name:'Face Tracker',description:'Follow a face and move its child objects with it.',glyph:8},
  {name:'Plane Tracker',description:'Position objects on a tracked surface in the world.',glyph:8},
  {name:'Target Tracker',description:'Attach objects to an image target.',glyph:8},
  {name:'Hand Tracker',description:'Track a hand and attach scene objects to its movement.',glyph:8},
  {name:'Face Mesh',description:'Add a mesh that follows the shape and expressions of a tracked face.',glyph:9},
  {name:'Plane',description:'Add a flat surface in 3D space.',glyph:15},
  {name:'Null Object',description:'Group objects and transform them together.',glyph:22},
  {name:'3D Object',description:'Select a 3D object.',glyph:11},
  {name:'3D Text',description:'Extrude text with front, side and back surfaces.',glyph:23},
  {name:'Canvas',description:'Place 2D objects relative to the screen.',glyph:17},
  {name:'Rectangle',description:'Draw a rectangular surface inside a canvas.',glyph:16},
  {name:'2D Stack',description:'Arrange 2D objects inside a canvas.',glyph:17},
  {name:'2D Text',description:'Place text inside a canvas.',glyph:23},
  {name:'Ambient Light',description:'Light the scene evenly from every direction.',glyph:5},
  {name:'Directional Light',description:'Cast parallel light rays in one direction.',glyph:6},
  {name:'Environment Light',description:'Light the scene with an environment texture.',glyph:12},
  {name:'Point Light',description:'Illuminate objects around a point.',glyph:13},
  {name:'Spot Light',description:'Illuminate a cone in the direction the light faces.',glyph:14},
  {name:'Vector Object',description:'Place a scalable vector object in the scene.',glyph:27},
  {name:'Speaker',description:'Play audio from a position in the scene.',glyph:19},
  {name:'Particle System',description:'Emit particles from a point in the scene.',glyph:18},
];
export const scenePickerMarkup=`
  <div id="add-objects" role="dialog" aria-label="Add Object" hidden>
    <div class="insert-list">
      <label class="insert-search"><span class="library-icon find" aria-hidden="true"></span><input type="search" aria-label="Search objects" placeholder="Search" role="combobox" aria-expanded="true" aria-controls="insert-options" autocomplete="off"></label>
      <div id="insert-options" role="listbox" aria-label="Scene objects">${objects.map(({name,glyph},i)=>
        `<button type="button" role="option" id="insert-option-${i}" data-picker-index="${i}" tabindex="-1"><i aria-hidden="true" style="--object-x:-${16*glyph}px"></i>${name}</button>`).join('')}</div>
      <span class="insert-empty" hidden>No results</span>
    </div>
    <div class="insert-details"><h2></h2><p></p><div class="insert-footer"><button type="button" class="insert-confirm">Insert</button></div></div>
  </div>`;

export function installScenePicker(trigger:HTMLButtonElement,popup:HTMLElement,insert:(type:ObjectSelection)=>void,available:(type:ObjectSelection)=>boolean){
  const search=popup.querySelector<HTMLInputElement>('input')!, details=popup.querySelector<HTMLElement>('.insert-details')!;
  const rows=Array.from(popup.querySelectorAll<HTMLButtonElement>('[data-picker-index]'));
  const confirm=popup.querySelector<HTMLButtonElement>('.insert-confirm')!;
  let selected=-1;
  function select(index:number){
    selected=index;
    rows.forEach((row,i)=>row.setAttribute('aria-selected',String(i===index)));
    if(index<0)search.removeAttribute('aria-activedescendant');else search.setAttribute('aria-activedescendant',rows[index].id);
    details.hidden=index<0;
    popup.querySelector<HTMLElement>('.insert-empty')!.hidden=index>=0;
    if(index>=0){
      details.querySelector('h2')!.textContent=objects[index].name;
      details.querySelector('p')!.textContent=objects[index].description;
      rows[index].scrollIntoView({block:'nearest'});
    }
    confirm.disabled=index<0||!available(objects[index].name);
  }
  function filter(){
    const query=search.value.trim().toLowerCase();
    rows.forEach((row,i)=>{row.hidden=!objects[i].name.toLowerCase().includes(query);});
    select(rows.findIndex(row=>!row.hidden));
  }
  function close(){
    popup.hidden=true;trigger.setAttribute('aria-expanded','false');trigger.focus();
  }
  function commit(){
    if(selected<0||!available(objects[selected].name))return;
    const object=objects[selected].name;
    close();insert(object);
  }
  function position(){
    if(popup.hidden)return;
    const anchor=trigger.getBoundingClientRect(), rect=popup.getBoundingClientRect(), margin=4;
    popup.style.left=Math.max(margin,Math.min(anchor.left,window.innerWidth-rect.width-margin))+'px';
    const below=anchor.bottom+margin;
    const top=anchor.top-margin>=rect.height?anchor.top-rect.height-margin:Math.min(below,window.innerHeight-rect.height-margin);
    popup.style.top=Math.max(margin,top)+'px';
  }
  trigger.onclick=()=>{
    if(!popup.hidden){close();return;}
    popup.hidden=false;trigger.setAttribute('aria-expanded','true');
    position();search.value='';filter();search.focus();
  };
  search.oninput=filter;
  rows.forEach((row,index)=>{row.onclick=()=>select(index);row.ondblclick=commit;});
  popup.onkeydown=event=>{
    if(event.isComposing)return;
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();}
    if(event.key==='Enter'&&event.target!==confirm){event.preventDefault();commit();}
    if(event.key==='ArrowDown'||event.key==='ArrowUp'){
      event.preventDefault();event.stopPropagation();
      const shown=rows.map((row,i)=>row.hidden?-1:i).filter(i=>i>=0);
      if(shown.length)select(shown[Math.max(0,Math.min(shown.length-1,shown.indexOf(selected)+(event.key==='ArrowDown'?1:-1)))]);
    }
  };
  confirm.onclick=commit;
  window.addEventListener('resize',position);
}
