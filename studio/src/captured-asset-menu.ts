import {unzipSync} from 'fflate';
import {openTemplate} from './studio-templates';
import templates from './artwork/templates/catalog.json';
import {type AssetPreset} from './captured-asset-authoring';

type LibraryCategory='Home'|'3D Objects'|'Music and Sound'|'Patch Assets'|'Textures'|'Blocks'|'Script Packages'|'Color LUTs';
const categories:LibraryCategory[]=['Home','3D Objects','Music and Sound','Patch Assets','Textures','Blocks','Script Packages','Color LUTs'];
const samples:{name:string;category:LibraryCategory;template:string;path:string}[]=[
  {name:'Icosahedron',category:'3D Objects',template:'3danimatedposter',path:'objects/Icosahedron/Icosahedron.gltf'},
  {name:'Visor',category:'3D Objects',template:'headdecoration',path:'blocks/block0/objects/Visor(1)/Visor.fbx'},
  {name:'Quick Animation',category:'Patch Assets',template:'3dstickers',path:'blocks/block0/patches/Quick Animation.arp'},
  {name:'Colour Correction',category:'Patch Assets',template:'colorfilter',path:'patches/Colour Correction.arp'},
  {name:'Manip Ring',category:'Patch Assets',template:'2dstickers',path:'patches/manip_ring.arp'},
  ...[1,2,3].map(i=>({name:'2D Stickers • Icon '+i,category:'Textures' as const,template:'2dstickers',path:'textures/icon_'+i+'.png'})),
];
interface Commands{
  create:(kind:AssetPreset)=>void;
  importFile:(file:File)=>Promise<void>;
  importAnimation:()=>void;
  importLut:()=>void;
  scriptReference:()=>void;
  onError:(error:unknown)=>void;
}
const button=(label:string,action:()=>void)=>{
  const btn=document.createElement('button');btn.type='button';btn.textContent=label;btn.onclick=action;return btn;
};
export function installCapturedAssetMenu(commands:Commands){
  const menu=document.getElementById('add-asset-menu') as HTMLDetailsElement;
  const pop=menu.querySelector<HTMLElement>('.asset-menu-popup')!;
  const importButton=document.getElementById('import-asset') as HTMLButtonElement;
  const material=document.getElementById('new-material-asset') as HTMLButtonElement;
  const empty=document.getElementById('asset-empty')!;
  const close=()=>{menu.open=false;};
  const recentlyImported=new Set<number>();
  const dialog=document.createElement('dialog');
  dialog.className='captured-library';
  dialog.setAttribute('aria-label','AR Library');
  dialog.innerHTML='<header><h2>AR Library</h2><button type="button" aria-label="Close AR Library">×</button></header><main><nav aria-label="Library categories"></nav><section><input type="search" aria-label="Search library"><div class="captured-library-results"></div><p role="status"></p></section></main>';
  document.body.append(dialog);
  const search=dialog.querySelector('input')!;
  const nav=dialog.querySelector('nav')!;
  const results=dialog.querySelector<HTMLElement>('.captured-library-results')!;
  const status=dialog.querySelector<HTMLElement>('[role=status]')!;
  let category:LibraryCategory='Home',recentOnly=false;
  const packages=new Map<string,Promise<Record<string,Uint8Array>>>();
  const selectAsset=async(index:number)=>{
    const sample=samples[index];
    const data=packages.get(sample.template)||openTemplate(templates.find(t=>t.id===sample.template)!)
      .then(result=>result.file.arrayBuffer()).then(buffer=>unzipSync(new Uint8Array(buffer)));
    packages.set(sample.template,data);
    try{
      const source=(await data)[sample.path];
      if(!source)throw Error('The selected asset is missing from its original package.');
      const file=new File([source.slice().buffer],sample.path.split('/').pop()!);
      await commands.importFile(file);
      recentlyImported.add(index);recent.disabled=false;
      status.textContent=file.name+' added to the project.';
    }catch(error){packages.delete(sample.template);commands.onError(error);status.textContent=String(error);}
  };
  function paint(){
    for(const b of nav.querySelectorAll<HTMLButtonElement>('button'))b.setAttribute('aria-pressed',String(b.textContent===category));
    search.placeholder='Search '+(recentOnly?'recent assets':category==='Home'?'assets':category);
    results.replaceChildren();
    for(const [i,sample] of samples.entries()){
      if((recentOnly&&!recentlyImported.has(i))||(category!=='Home'&&category!==sample.category)||!sample.name.toLowerCase().includes(search.value.trim().toLowerCase()))continue;
      const item=button(sample.name,()=>{item.disabled=true;void selectAsset(i).finally(()=>{item.disabled=false;});});
      item.title='Import from '+templates.find(t=>t.id===sample.template)!.title;
      results.append(item);
    }
    status.textContent=results.childElementCount?'Available from the preserved Studio templates.':'No matching assets in the preserved library.';
  }
  for(const name of categories)nav.append(button(name,()=>{category=name;recentOnly=false;paint();}));
  search.oninput=paint;dialog.querySelector('header button')!.addEventListener('click',()=>dialog.close());
  const library=(name:LibraryCategory='Home',recent=false)=>{
    close();category=name;recentOnly=recent;search.value='';paint();dialog.showModal();search.focus();
  };
  const action=(name:string,run:()=>void)=>{
    const b=button(name,()=>{close();run();});b.dataset.assetCommand=name;return b;
  };
  const newPreset=(name:string,kind:AssetPreset)=>action(name,()=>commands.create(kind));
  function branch(name:string,...children:HTMLElement[]){
    const branch=document.createElement('details');branch.name='native-asset-submenu';
    const summary=document.createElement('summary');summary.textContent=name;
    const items=document.createElement('div');items.className='captured-asset-children';items.append(...children);
    branch.append(summary,items);
    branch.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')branch.open=true;});
    summary.addEventListener('click',e=>{if(e instanceof PointerEvent&&e.pointerType==='mouse'){e.preventDefault();branch.open=true;}});
    summary.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();branch.open=true;items.querySelector('button')?.focus();}});
    branch.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'&&branch.open){e.preventDefault();branch.open=false;summary.focus();}});
    return branch;
  }
  const recent=action('Recent From AR Library',()=>library('Home',true));recent.disabled=true;
  importButton.textContent='From Computer…';
  pop.replaceChildren(branch('Import',importButton,action('Texture Animation…',commands.importAnimation),action('Color LUT…',commands.importLut)),
    action('Search AR Library',()=>library()),recent,newPreset('Animation Sequence','sequence'),
    branch('Block',newPreset('Block','block'),action('Search AR Library',()=>library('Blocks'))),material,
    branch('Playback Controller',newPreset('Audio Playback Controller','audio'),newPreset('Animation Playback Controller','animation')),
    branch('Script',action('Reference',commands.scriptReference),newPreset('JavaScript','javascript'),newPreset('TypeScript','typescript'),action('Search AR Library',()=>library('Script Packages'))),
    newPreset('Shader Code Asset','shader'),action('Environment Texture',()=>library('Textures')));
  pop.addEventListener('pointerover',event=>{
    const item=(event.target as Element).closest('button');
    if(item?.parentElement===pop)pop.querySelectorAll('details[open]').forEach(el=>el.removeAttribute('open'));
  });
  menu.addEventListener('toggle',()=>{if(!menu.open)pop.querySelectorAll('details[open]').forEach(el=>el.removeAttribute('open'));});
  const emptyImport=empty.querySelector('button')!;
  emptyImport.textContent='From Computer';
  const label=document.createElement('small');label.textContent='Import:';
  const searchLabel=document.createElement('small');searchLabel.textContent='Search:';
  empty.replaceChildren(label,emptyImport,searchLabel,button('AR Library',()=>library()));
}

