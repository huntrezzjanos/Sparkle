const svgNS='http://www.w3.org/2000/svg';
export function installGraphNavigation(editor:HTMLElement,viewport:HTMLElement,canvas:SVGSVGElement,footer:HTMLElement){
  function button(label:string){
    const b=document.createElement('button');b.type='button';b.className='patch-insert-toggle';b.textContent=label;return b;
  }
  const mapToggle=button('Show Map'),searchToggle=button('Search Patch');
  const map=document.createElementNS(svgNS,'svg');
  map.classList.add('patch-overview');map.setAttribute('aria-label','Patch graph map');
  map.setAttribute('preserveAspectRatio','xMidYMid meet');map.setAttribute('role','img');
  const mapHost=document.createElement('div');mapHost.className='patch-map-wrap';mapHost.hidden=true;mapHost.append(map);
  const panel=document.createElement('div');panel.className='patch-find';panel.hidden=true;
  const field=document.createElement('input');field.type='search';field.placeholder='Search Patch';
  field.setAttribute('aria-label','Find a patch in this graph');
  const results=document.createElement('div');results.className='patch-find-results';panel.append(field,results);
  const options=document.createElement('details');options.className='patch-graph-options';
  const summary=document.createElement('summary');summary.setAttribute('aria-label','Patch graph and zoom');summary.title='Patch graph and zoom';summary.textContent='⋯';
  const tools=editor.querySelector<HTMLElement>('.patch-graph-tools')!;
  options.append(summary,tools);footer.append(mapToggle,searchToggle,options);
  footer.append(mapHost,panel);
  function nodes(){return Array.from(canvas.querySelectorAll<SVGGElement>('g.patch-node'));}
  function scrollToPoint(clientX:number,clientY:number){
    const rect=viewport.getBoundingClientRect();
    viewport.scrollLeft+=clientX-rect.left-viewport.clientWidth/2;
    viewport.scrollTop+=clientY-rect.top-viewport.clientHeight/2;
  }
  function find(){
    results.replaceChildren();
    const query=field.value.toLocaleLowerCase().trim();
    for(const node of nodes()){
      const name=node.querySelector('.patch-card-title')?.textContent??'';
      const title=node.querySelector('title')?.textContent?.split(' · ')[0]||name;
      if(!title.toLocaleLowerCase().includes(query))continue;
      const entry=button(title);results.append(entry);
      entry.onclick=()=>{
        const rect=node.getBoundingClientRect();scrollToPoint(rect.x+rect.width/2,rect.y+rect.height/2);
        node.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
        panel.hidden=true;searchToggle.setAttribute('aria-expanded','false');searchToggle.focus();
      };
    }
    if(!results.childNodes.length)results.textContent='No matching patches';
  }
  function drawMap(){
    if(mapHost.hidden)return;
    const box=canvas.viewBox.baseVal,view=document.createDocumentFragment();
    map.setAttribute('viewBox',[box.x,box.y,box.width,box.height].join(' '));
    for(const node of nodes()){
      const source=node.querySelector('rect');if(!source)continue;
      const rect=document.createElementNS(svgNS,'rect');rect.setAttribute('transform',node.getAttribute('transform')||'');
      rect.setAttribute('width',source.getAttribute('width')||'100');rect.setAttribute('height',source.getAttribute('height')||'52');view.append(rect);
    }
    const screen=canvas.getScreenCTM(),r=viewport.getBoundingClientRect();
    if(screen&&screen.a&&screen.d){
      const inv=screen.inverse(),a=new DOMPoint(r.left,r.top).matrixTransform(inv),b=new DOMPoint(r.right,r.bottom).matrixTransform(inv);
      const rect=document.createElementNS(svgNS,'rect');rect.classList.add('map-window');rect.setAttribute('x',String(a.x));rect.setAttribute('y',String(a.y));
      rect.setAttribute('width',String(b.x-a.x));rect.setAttribute('height',String(b.y-a.y));view.append(rect);
    }
    map.replaceChildren(view);
  }
  mapToggle.onclick=()=>{mapHost.hidden=!mapHost.hidden;mapToggle.textContent=mapHost.hidden?'Show Map':'Hide Map';mapToggle.setAttribute('aria-expanded',String(!mapHost.hidden));drawMap();};
  searchToggle.onclick=()=>{panel.hidden=!panel.hidden;searchToggle.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden){field.value='';find();field.focus();}};
  field.oninput=find;field.onkeydown=e=>{if(e.key==='Enter')results.querySelector('button')?.click();if(e.key==='Escape'){panel.hidden=true;searchToggle.setAttribute('aria-expanded','false');searchToggle.focus();}};
  map.onpointerdown=e=>{const from=map.getScreenCTM(),to=canvas.getScreenCTM();if(!from||!to)return;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(from.inverse()).matrixTransform(to);scrollToPoint(p.x,p.y);};
  let queued=false;
  const refresh=()=>{if(queued||mapHost.hidden&&panel.hidden)return;queued=true;requestAnimationFrame(()=>{queued=false;drawMap();if(!panel.hidden)find();});};
  new MutationObserver(refresh).observe(canvas,{childList:true,subtree:true,attributes:true,attributeFilter:['transform','viewBox']});
  new ResizeObserver(refresh).observe(viewport);viewport.addEventListener('scroll',refresh,{passive:true});
}
