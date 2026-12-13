import {unzipSync,zipSync} from 'fflate';
import {applyEdits,modify,type JSONPath} from 'jsonc-parser';
import {md5} from '@noble/hashes/legacy';
import {bytesToHex} from '@noble/hashes/utils';
import type {CompatibilityCore,NativeSparkExport,Project,SceneNode} from './core';
import {loadSourceTextExtrusion,textSurfaces} from './text-extrusion';
import {textMesh} from './text-mesh';
import {sourceLayouts,type SourceLayout} from './native-layout-tree';
import {resolveScreenRectangleLayout,type ScreenRectangleLayout} from './screen-rectangle-layout';
import {drawSourceText} from './native-layout-text';
import {projectFonts,stockFonts} from './stock-fonts';
import {writeSparkExport} from './spark-export-zip.mjs';

type RecordData=Record<string,any>;
type Asset={data:Uint8Array;locator:string};
type Drawing={fields:RecordData;prefab?:RecordData;texture?:RecordData;material?:RecordData;background?:RecordData};
const decode=new TextDecoder('utf-8',{fatal:true}),encode=new TextEncoder(),stored={level:0} as const;
const common=new Set(['modelName','identifier','name','children','animationMask','cameraVisibility','outputVisibility',
  'hidden','layerIdentifier','physicsEnabled','tags','transform','renderPassIdentifiers']);
const slots=new Set<string>(textSurfaces);
const makeId=(kind:string)=>kind+':1-'+crypto.randomUUID();
const children=(r:RecordData):RecordData[]=>r.children??[];
const set=(s:string,p:JSONPath,v:unknown)=>applyEdits(s,modify(s,p,v,{}));
function walk(n:RecordData,p:JSONPath,fn:(r:RecordData,path:JSONPath)=>void){
  children(n).forEach((child,i)=>walk(child,[...p,'children',i],fn));
  fn(n,p);
}
function asset(assets:Record<string,Asset>,data:Uint8Array,suffix:string){
  const locator=bytesToHex(md5(data))+suffix;
  assets[locator]={data,locator};
  return locator;
}

async function extrude(project:Project,node:SceneNode,assets:Record<string,Asset>):Promise<Drawing>{
  const refs=project.nodes.filter(n=>n.parent===node.id&&slots.has(n.model));
  const materials=textSurfaces.map(model=>{
    const matches=refs.filter(n=>n.model===model);
    if(matches.length!==1)throw Error('Missing or ambiguous 3D Text surface.');
    const face=JSON.parse(matches[0].properties_json);
    return face.isMaterialIdentifierEnabled===false?'':face.materialIdentifier;
  });
  const geometry=await loadSourceTextExtrusion(project,node);
  if(!geometry)return {fields:{}};
  try{
    const {data,bindings}=textMesh(geometry,materials);
    const prefab={identifier:makeId('gltf'),modelName:'gltf',descriptor:{modelName:'externalAssetDescriptor'},
      fileName:asset(assets,data,'.glb'),name:node.name};
    const surfaces=bindings.map((materialIdentifier,i)=>({modelName:'surface',identifier:makeId('surface'),
      name:node.name+' '+i,joints:[],materialIdentifier}));
    return {prefab,fields:{modelName:'mesh',prefabIdentifier:prefab.identifier,skeletonIdentifier:'',blendShapes:[],surfaces}};
  }finally{geometry.dispose();}
}

async function raster(project:Project,node:SceneNode,entry:SourceLayout|undefined,assets:Record<string,Asset>):Promise<Drawing>{
  if(!entry||!screenParent(project,entry))throw Error('2D Text export requires a screen canvas or 2D Stack.');
  const r=entry.data,{width,height}=entry.layout;
  if(r.rotation||(r.scaleX??1)!==1||(r.scaleY??1)!==1||r.materialIdentifier||!(width>0&&height>0))
    throw Error('Unsupported 2D Text transform, material or dimensions.');
  const face=projectFonts(project,node).find(f=>f.identifier===r.fontIdentifier);
  if(!face||!stockFonts.has(JSON.parse(face.properties_json).fontIdentity))throw Error('The assigned 2D Text font is unavailable.');
  if(typeof document==='undefined')throw Error('2D Text needs a browser canvas to export.');
  const text=drawSourceText(project,entry);
  try{
    await text.ready;
    const canvas=text.texture.image as HTMLCanvasElement;
    const image=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!image)throw Error('Unable to encode the 2D Text texture.');
    const texture={identifier:makeId('texture'),modelName:'texture',name:node.name,
      fileName:asset(assets,new Uint8Array(await image.arrayBuffer()),'.png'),
      originalWidth:canvas.width,originalHeight:canvas.height,colorEncoding:'sRGB',alphaPremultiplicationMode:'none',
      filter:'bilinear',sWrapMode:'clamp',tWrapMode:'clamp'};
    const uv={modelName:'textureTransform'};
    const material={identifier:makeId('defaultMaterial'),modelName:'defaultMaterial',name:node.name,
      blendMode:'alpha',depthTestEnabled:false,depthWriteEnabled:false,multiplyMode:'alphaOnly',
      diffuseTextureIdentifier:texture.identifier,diffuseTextureTransform:uv,emissiveTextureTransform:uv,environmentTextureTransform:uv,
      multiplyTextureTransform:uv,normalTextureTransform:uv,specularTextureTransform:uv,
      shadingParams:{modelName:'materialLightingParams',ambientFactor:0xffffffff,diffuseFactor:0xffffffff,emissiveFactor:0xff000000,specularFactor:0xff000000}};
    return {material,texture,fields:imageFields(entry.layout,material.identifier)};
  }finally{text.texture.dispose();text.material.dispose();}
}

function imageFields({width,height,x,y}:ScreenRectangleLayout,materialIdentifier:string){
  const dim=(value=0,unit='m')=>({modelName:'dimen',unit,value}),margin={modelName:'dimen'};
  return {modelName:'image',materialIdentifier,
    horizontalAlignment:'center',verticalAlignment:'center',width:dim(width),height:dim(height),xOffset:dim(x),yOffset:dim(-y),
    xEndOffset:dim(),yEndOffset:dim(),xCenterOffset:dim(0,'percent'),yCenterOffset:dim(0,'percent'),
    marginBottom:margin,marginEnd:margin,marginStart:margin,marginTop:margin};
}

// Compile temporary sceneObject records through the normal transform, layer and
// hierarchy writers. Only the device scene is baked. The saved project (including
// its font binaries) is embedded verbatim for File > Recover Project.
function temporaryInput(source:NativeSparkExport,drawings:Map<string,Drawing>){
  const pkg=source.extension==='arprojpkg';
  const files:Record<string,Uint8Array>=pkg?unzipSync(source.bytes):{'project.arproj':source.bytes};
  const mains=Object.keys(files).filter(k=>/\.arproj$/i.test(k));
  if(mains.length!==1)throw Error('The text project needs one root document.');
  const main=mains[0],raw=files[main],inner=raw[0]===80&&raw[1]===75?unzipSync(raw):undefined;
  const root=decode.decode(inner?.['main.json']??raw);
  const prefix=main.slice(0,main.lastIndexOf('/')+1);
  const docs=new Map([[main,root]]),seen=new Set<string>();
  for(const c of children(JSON.parse(root))){
    if(!c.sectionFileLocation?.toLowerCase().endsWith('.scene'))continue;
    const rel=c.sectionFileLocation.replaceAll('\\','/');
    const matches=[...new Set([prefix+rel,rel])].filter(k=>Object.hasOwn(files,k));
    if(matches.length!==1)throw Error('Missing or ambiguous text scene.');
    docs.set(matches[0],decode.decode(files[matches[0]]));
  }
  for(const [name,original] of docs){
    let text=original;
    walk(JSON.parse(original),[],(n,path)=>{
      if(n.modelName==='fonts'&&[...drawings.values()].some(d=>d.prefab||d.texture)){
        for(const font of children(n)){
          if(font.modelName!=='local_font_model')throw Error('Unsupported font collection for static export.');
          const key=font.assetLocator;
          if(typeof key==='string'&&/^\d+-[a-f0-9-]+$/i.test(key)){
            // v171 embeds its font inside the .arproj. Split v181 packs it
            // beside the root or in the package's internal resource folder.
            if(inner&&Object.hasOwn(inner,key))delete inner[key];
            else if(pkg){
              const paths=[...new Set([prefix+key,key,prefix+'internal/'+key,'internal/'+key])].filter(k=>Object.hasOwn(files,k));
              if(paths.length===1)delete files[paths[0]];
            }
          }
        }
        text=set(text,[...path,'children'],[]);
      }
      if(n.modelName==='manifest'){
        for(const key of ['effectUsesFonts','effectUsesTextExtrusion','effectUsesTwoDimensionalText'])
          if(n[key]===true)text=set(text,[...path,key],false);
      }
      if(!drawings.has(n.identifier))return;
      if(!['2_d_text_model','text_extrusion_model','composition_model','rectangle_model','two_d_stack_model'].includes(n.modelName)||seen.has(n.identifier))
        throw Error('Duplicate text or canvas identifier.');
      seen.add(n.identifier);
      for(let i=children(n).length-1;i>=0;i--){
        const child=children(n)[i];
        if(!slots.has(child.modelName))continue;
        if(children(child).length)throw Error('Unsupported nested 3D Text surface.');
        text=set(text,[...path,'children',i],undefined);
      }
      for(const key of Object.keys(n))if(!common.has(key))text=set(text,[...path,key],undefined);
      text=set(text,[...path,'modelName'],'sceneObject');
    });
    if(name===main&&inner){inner['main.json']=encode.encode(text);files[main]=zipSync(inner,stored);}
    else files[name]=encode.encode(text);
  }
  if(seen.size!==drawings.size)throw Error('Text inside external blocks cannot be baked.');
  return pkg?zipSync(files,stored):files[main];
}

function deviceScene(bytes:Uint8Array,drawings:Map<string,Drawing>){
  let text=decode.decode(bytes);
  const root=JSON.parse(text),tables=children(root),seen=new Set<string>();
  const materials=new Set((tables.find(t=>t.modelName==='materials')?.children??[]).map((m:RecordData)=>m.identifier));
  walk(root,[],(n,p)=>{
    const item=drawings.get(n.identifier);
    if(!item)return;
    if(n.modelName!=='sceneObject'||seen.has(n.identifier))throw Error('Invalid device text binding.');
    seen.add(n.identifier);
    if(item.fields.materialIdentifier&&!item.material&&!materials.has(item.fields.materialIdentifier))
      throw Error('The compiled scene lost a rectangle material.');
    for(const slot of item.fields.surfaces??[])if(!materials.has(slot.materialIdentifier))
      throw Error('The compiled scene lost a text surface material.');
    for(const [k,v] of Object.entries(item.fields))text=set(text,[...p,k],v);
    // Children have already been written in postorder. Draw the stack's
    // background first without replacing or renumbering any source child.
    if(item.background){
      if(!materials.has(item.background.materialIdentifier))throw Error('The compiled stack lost its background material.');
      const bg={identifier:makeId('rectangle_model'),name:n.name+' background',
        animationMask:{modelName:'animationMask'},transform:{modelName:'transform'},layerIdentifier:n.layerIdentifier,
        outputVisibility:{modelName:'outputVisibility'},visibility:{modelName:'visibility'},renderPassIdentifiers:[],tags:[],...item.background};
      if(n.children)text=applyEdits(text,modify(text,[...p,'children',0],bg,{isArrayInsertion:true}));
      else text=set(text,[...p,'children'],[bg]);
    }
  });
  if(seen.size!==drawings.size)throw Error('A text object is missing from the compiled scene.');
  for(const [key,field] of [['prefabs','prefab'],['textures','texture'],['materials','material']] as const){
    const additions=[...drawings.values()].map(d=>d[field]).filter(Boolean);
    if(!additions.length)continue;
    const i=tables.findIndex(t=>t.modelName===key);
    if(i<0)throw Error('The device scene lost its '+key+' table.');
    const path=['children',i,'children'];
    if(!tables[i].children)text=set(text,path,additions);
    else for(const item of additions)text=set(text,[...path,-1],item);
  }
  return encode.encode(text);
}

const isText=(node:SceneNode)=>node.model==='2_d_text_model'||node.model==='text_extrusion_model';
function screenParent(project:Project,entry:SourceLayout){
  return !entry.world&&(entry.node.parent===entry.canvas.id||
    project.nodes.some(n=>n.id===entry.node.parent&&n.model==='two_d_stack_model'));
}
function stackCanvas(project:Project,entry:SourceLayout|undefined){
  if(!entry||!screenParent(project,entry))throw Error('2D Stack export requires a screen canvas.');
  const r=entry.data,t=r.transform??{};
  if(r.rotation||(r.scaleX??1)!==1||(r.scaleY??1)!==1||
    [t.rx,t.ry,t.rz,t.z].some(n=>n!==undefined&&n!==0)||[t.sx,t.sy,t.sz].some(n=>n!==undefined&&n!==1))
    throw Error('2D Stack export requires an untransformed stack.');
  if(project.nodes.some(n=>n.parent===entry.node.id&&!['rectangle_model','two_d_stack_model','2_d_text_model'].includes(n.model)))
    throw Error('Unsupported object inside a 2D Stack.');
  // sourceLayouts resolves padding, gaps, alignment and distribution in
  // root canvas points. Use that same coordinate system for each nested
  // screen container, keeping visibility, parentage, order and child IDs.
  const fields={modelName:'canvas',width:entry.layout.canvasWidth,height:entry.layout.canvasHeight};
  if(!r.materialIdentifier)return {fields};
  if(r.isMaterialIdentifierEnabled===false)throw Error('The stack background material is disabled.');
  return {fields,background:imageFields(entry.layout,r.materialIdentifier)};
}
export async function compileTextAndCanvas(core:CompatibilityCore,original:Project):Promise<NativeSparkExport>{
  const source=core.exportNative(original),drawings=new Map<string,Drawing>(),assets:Record<string,Asset>={};
  const mapCanvas=original.versions.includes(181)||original.nodes.some(n=>n.model==='two_d_stack_model');
  const preview=mapCanvas&&original.nodes.some(n=>n.model==='rectangle_model'&&!JSON.parse(n.properties_json).materialIdentifier)
    ?(await import('./spark-authoring')).bindPreviewSurfaces(core,original):undefined;
  const project=preview?.copy??original;
  const layouts=sourceLayouts(project);
  // The v181 compiler accepts the same scene transforms, but its canvas
  // fields use symbolic enums instead of the numeric v171 layout records.
  if(mapCanvas)for(const node of project.nodes){
    if(!['composition_model','rectangle_model','two_d_stack_model'].includes(node.model))continue;
    const r=JSON.parse(node.properties_json),id=node.identifier;
    if(!id||drawings.has(id))throw Error('Canvas objects must have unique identifiers.');
    if(node.model==='two_d_stack_model'){
      drawings.set(id,stackCanvas(project,layouts.get(node.id)));
    }else if(node.model==='composition_model'){
      if(![0,'camera_space'].includes(r.spaceMode)||![0,'full_screen'].includes(r.sizingMode)||
        ![r.height,r.width].every(n=>Number.isFinite(n)&&n>0))throw Error('Unsupported canvas sizing or space mode.');
      drawings.set(id,{fields:{modelName:'canvas',width:r.width,height:r.height}});
    }else{
      const entry=layouts.get(node.id);
      if(!entry||!screenParent(project,entry)||!r.materialIdentifier||r.isMaterialIdentifierEnabled===false||
        r.rotation||(r.scaleX??1)!==1||(r.scaleY??1)!==1)throw Error('Unsupported rectangle position or material.');
      const layout=node.parent===entry.canvas.id?resolveScreenRectangleLayout(JSON.parse(entry.canvas.properties_json),r):entry.layout;
      drawings.set(id,{fields:imageFields(layout,r.materialIdentifier)});
    }
  }
  for(const node of project.nodes.filter(isText)){
    const r=JSON.parse(node.properties_json);
    if(!node.identifier||drawings.has(node.identifier)||typeof r.text!=='string'||r.isDynamicText||r.editable)
      throw Error('Export supports static, uniquely identified text only.');
    if(r.castShadow||r.receiveShadow||r.uTexCoordMode||r.vTexCoordMode)
      throw Error('Unsupported text shadow or texture coordinates.');
    drawings.set(node.identifier,node.model==='text_extrusion_model'
      ?await extrude(project,node,assets):await raster(project,node,layouts.get(node.id),assets));
  }
  const copy=core.import(temporaryInput(preview?core.exportNative(project):source,drawings),project.name+'.'+source.extension);
  if(copy.nodes.some(n=>isText(n)||n.model==='two_d_stack_model'||mapCanvas&&n.model==='composition_model'))
    throw Error('The project has unresolved text or canvas objects.');
  const compiled=await core.compileEffect(copy),now=new Date();
  const stamp=[now.getFullYear(),now.getMonth()+1,now.getDate(),now.getHours(),now.getMinutes(),now.getSeconds()];
  const bytes=writeSparkExport(compiled.bytes,{},stamp,stamp,undefined,false,{
    source,assets,playback:(b:Uint8Array)=>deviceScene(b,drawings)
  });
  if(bytes.length>64*1024*1024)throw Error('Generated effect exceeds the 64 MiB Studio export limit.');
  const sha256=bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)));
  const out:NativeSparkExport={bytes,sha256,extension:'arexport'};
  if(!preview)return out;
  const {writePreviewSurfaces}=await import('./preview-surface-export');
  return writePreviewSurfaces(out,source,preview.identifier,preview.surfaces);
}
