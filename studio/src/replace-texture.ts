import type {CompatibilityCore,Project,SceneNode} from './core';
import {applyAssetPackage,availableAssetPath} from './native-asset-package';
import {md5} from '@noble/hashes/legacy';
import {bytesToHex} from '@noble/hashes/utils';
import {encodedImageSize} from './compiled-image-textures';
import {readBrowserFile} from './platform';
import {sourceSectionOwner} from './material-textures';
import {sourceDocumentOwner} from './source-scene';

export function replaceableTexture(project:Project,node:SceneNode|undefined):node is SceneNode{
  if(!node||node.model!=='texture'||!node.identifier)return false;
  if(!['arproj','arprojpkg'].includes(project.source_extension??''))return false;
  const owner=sourceDocumentOwner(project);
  if(!owner||sourceSectionOwner(project,node,'textures')?.document!==owner.document)return false;
  const p=JSON.parse(node.properties_json);
  return p.isExternalAsset===true&&typeof p.assetLocator==='string'&&!p.externalSourceLocator;
}
// Older inline textures store enums as numbers. Split section files spell them
// out. Keep each field in the representation used by the original record.
function imageStatistics(rgba:ArrayLike<number>,countColors:boolean){
  const histogram=new Map<number,number>();
  let transparent=false,fractional=false;
  for(let i=0;i<rgba.length;i+=4){
    const alpha=rgba[i+3];
    if(countColors){
      const color=rgba[i]+256*rgba[i+1]+65536*rgba[i+2]+16777216*alpha;
      histogram.set(color,(histogram.get(color)??0)+1);
    }
    transparent ||= alpha<255;
    fractional ||= alpha>0&&alpha<255;
  }
  let entropy=0;
  for(const count of histogram.values()){
    const probability=count/(rgba.length/4);
    entropy-=probability*Math.log2(probability);
  }
  return {colors:histogram.size,entropy,alpha:fractional?5:transparent?1:0};
}

async function browserPixels(file:File,width:number,height:number){
  const draw=(image:CanvasImageSource,w:number,h:number)=>{
    if(w!==width||h!==height)throw Error('Decoded dimensions differ from the image source.');
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    if(!ctx)throw Error('Cannot read the replacement image.');
    ctx.drawImage(image,0,0);
    return ctx.getImageData(0,0,width,height).data;
  };
  if(typeof createImageBitmap==='function'){
    const bitmap=await createImageBitmap(file,{imageOrientation:'none',colorSpaceConversion:'none'});
    try{return draw(bitmap,bitmap.width,bitmap.height);}finally{bitmap.close();}
  }
  const url=URL.createObjectURL(file);
  try{
    const image=new Image();image.src=url;await image.decode();
    return draw(image,image.naturalWidth,image.naturalHeight);
  }finally{URL.revokeObjectURL(url);}
}

export async function replaceTexture(core:CompatibilityCore,project:Project,node:SceneNode,file:File){
  if(!replaceableTexture(project,node)||!file.name.match(/\.(png|jpe?g)$/i)||/[\\/:*?"<>|]/.test(file.name))
    throw Error('Choose a PNG or JPEG for this project texture.');
  const metadata=project.nodes.filter(c=>c.parent===node.id&&c.model==='data_texture_metadata_model');
  if(metadata.length!==1)throw Error('Could not identify the original texture metadata.');
  const bytes=await readBrowserFile(file);
  const {kind,width,height}=encodedImageSize(bytes);
  if(kind!== (/\.png$/i.test(file.name)?'png':'jpeg'))throw Error('The file extension differs from the image format.');
  const data=JSON.parse(metadata[0].properties_json);
  const countColors=typeof data.colorCount==='number'&&data.colorCount>0;
  const rgba=kind==='png'?core.png(bytes).rgba:await browserPixels(file,width,height);
  const stats=imageStatistics(rgba,countColors),hash=bytesToHex(md5(bytes));
  const changedMeta:Record<string,unknown>={assetDataHash:hash,pixelsWide:width,pixelsHigh:height,
    detectedAlphaChannel:typeof data.detectedAlphaChannel==='string'?({0:'no_alpha',1:'one_bit',5:'eight_bit_full_range'} as const)[stats.alpha]:stats.alpha,
    detectedOriginalFormat:typeof data.detectedOriginalFormat==='string'?kind:kind==='png'?0:1};
  // Legacy projects leave histogram generation disabled (zero counts).
  // Newer records carry positive counts and entropy from the source pixels.
  if(countColors){
    changedMeta.colorCount=stats.colors;
    if(Object.hasOwn(data,'entropyOfDistribution'))changedMeta.entropyOfDistribution=stats.entropy;
  }
  for(const key of Object.keys(data))if(/Cached(Deflated)?ExportSize$/.test(key))changedMeta[key]=0;
  const path=availableAssetPath(project,'textures/'+file.name);
  const edit=(n:SceneNode,fields:object)=>({document:n.document,pointer:n.pointer,properties_json:JSON.stringify(fields)});
  return applyAssetPackage(core,project,[edit(node,{assetLocator:path,assetDataHash:hash,width,height}),
    edit(metadata[0],changedMeta)],{[path]:bytes},node.identifier!,sourceDocumentOwner(project));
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
