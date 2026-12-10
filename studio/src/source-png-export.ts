import {unzipSync,zipSync} from 'fflate';
import {applyEdits,modify,type JSONPath} from 'jsonc-parser';
import {md5} from '@noble/hashes/legacy';
import {bytesToHex} from '@noble/hashes/utils';
import type {NativeSparkExport} from './core';

type Fields=Record<string,any>;
interface FileDocument {name:string; text:string; root:Fields}
interface Resource {file:FileDocument; fields:Fields; path:JSONPath; section?:string}
interface ImageMember {data:Uint8Array; locator:string}
const decoder=new TextDecoder('utf-8',{fatal:true}),encoder=new TextEncoder(),stored={level:0} as const;
const zip=(b:Uint8Array)=>b[0]===80&&b[1]===75;
const edit=(text:string,path:JSONPath,value:unknown)=>applyEdits(text,modify(text,path,value,{
  getInsertionIndex(keys){const key=path.at(-1);const i=typeof key==='string'?keys.findIndex(k=>k>key):-1;return i<0?keys.length:i;}
}));
const children=(v:Fields):Fields[]=>Array.isArray(v.children)?v.children:[];
const safePath=(p:unknown):p is string=>typeof p==='string'&&!!p&&!p.startsWith('/')&&!p.includes('\\')&&!p.includes(':')&&p.split('/').every(v=>v&&v!=='.'&&v!=='..');
const nativeDefault=(field:unknown,numeric:number,name:string)=>field===numeric||field===name;

function isFastestAllTargets(texture:Fields,configs:Map<string,Fields>){
  const refs=texture.exportConfigurations;
  if(!Array.isArray(refs)||refs.length!==3)return false;
  const targets=new Set<number>();
  for(const ref of refs){
    const c=configs.get(ref);
    if(!c||!nativeDefault(c.method,0,'fastest')||c.active===false||c.includeAlphaChannel===false||
       (c.maxResolution??0)!==0||(c.compressionFormat??0)!==0||c.useDithering===true)return false;
    targets.add(c.targetFormat??0);
  }
  return targets.size===3&&[0,1,2].every(n=>targets.has(n));
}

function pngRecord(t:Fields,data:Uint8Array){
  // Each accepted source/device pair in the original corpus has this sampler.
  if(!nativeDefault(t.filter,1,'bilinear')||!nativeDefault(t.uWrapMode,0,'clamp')||!nativeDefault(t.vWrapMode,0,'clamp')||
     !nativeDefault(t.coordMapping,0,'none')||!nativeDefault(t.colorEncoding,0,'linear')||
     !nativeDefault(t.alphaPremultiplicationMode,2,'should_premultiply')||!nativeDefault(t.targetSize,4,'largest')||
     t.hasOfflineMipmaps===true||t.excludeFromPackage===true||t.excludeDuringExport===true||typeof t.externalSourceLocator==='string')
    throw Error('Native PNG export requires the original linear, clamped, bilinear image settings for '+t.name+'.');
  const magic=[137,80,78,71,13,10,26,10];
  if(data.length<45||!magic.every((n,i)=>data[i]===n))throw Error('Invalid source PNG for '+t.name+'.');
  const dv=new DataView(data.buffer,data.byteOffset,data.byteLength);
  let idat=false,end=false;
  for(let i=8;i+12<=data.length;){
    const length=dv.getUint32(i),type=dv.getUint32(i+4),next=i+12+length;
    if(next>data.length||i===8&&(type!==0x49484452||length!==13))throw Error('Invalid PNG chunk in '+t.name+'.');
    if(type===0x49444154)idat=true;
    if(type===0x49454e44){end=length===0&&next===data.length;break;}
    i=next;
  }
  const width=dv.getUint32(16),height=dv.getUint32(20);
  if(!idat||!end||!width||!height||t.width!==width||t.height!==height)throw Error('The stored PNG dimensions or data differ from '+t.name+'.');
  const digest=bytesToHex(md5(data));
  if(t.assetDataHash&&String(t.assetDataHash).toLowerCase()!==digest)throw Error('The stored PNG hash differs from '+t.name+'.');
  return {fileName:digest+'.png',identifier:t.identifier,modelName:'texture',name:t.name,originalHeight:height,originalWidth:width};
}

/** Preserve the whole editable archive while the existing compiler processes
 * the other resources. Paired original exports retain the PNG under its MD5
 * name when fastest is explicitly selected for basic, PVR and ETC. */
export function preparePngExport(saved:NativeSparkExport){
  if(saved.extension!=='arprojpkg')return;
  const files=unzipSync(saved.bytes);
  const roots=Object.keys(files).filter(k=>/\.arproj$/i.test(k));
  if(roots.length!==1)return;
  const rootName=roots[0],original=files[rootName],inside=zip(original)?unzipSync(original):undefined;
  const doc=(name:string,bytes:Uint8Array):FileDocument=>{
    const text=decoder.decode(bytes);return {name,text,root:JSON.parse(text)};
  };
  const root=doc(rootName,inside?.['main.json']??original);
  if(![171,178,181].includes(root.root.version?.prod))return;
  const documents=new Map([[rootName,root]]);
  function member(file:FileDocument,rel:string){
    if(!safePath(rel))throw Error('Invalid Spark section path.');
    const prefix=file.name.slice(0,file.name.lastIndexOf('/')+1);
    const choices=[...new Set([prefix+rel,rel])].filter(name=>Object.hasOwn(files,name));
    if(choices.length!==1)throw Error('Open the project folder with the referenced asset '+rel+'.');
    return choices[0];
  }
  function resource(file:FileDocument,fields:Fields,path:JSONPath):Resource{
    if(typeof fields.sectionFileLocation!=='string')return {file,fields,path};
    const target=member(file,fields.sectionFileLocation);
    let child=documents.get(target);
    if(!child){child=doc(target,files[target]);documents.set(target,child);}
    return {file:child,fields:child.root,path:[],section:target};
  }
  function group(name:string){
    const i=children(root.root).findIndex(c=>c.modelName===name);
    if(i<0)return;
    const group=root.root.children[i],path:JSONPath=['children',i,'children'];
    return {path,rows:children(group).map((c,j)=>resource(root,c,[...path,j]))};
  }
  const textures=group('textures'),materials=group('materials');
  if(!textures||!materials)return;
  const targets=textures.rows.map((row,index)=>({row,index})).filter(({row})=>row.fields.modelName==='texture'&&row.fields.isExternalAsset===true);
  if(!targets.length)return;
  const definitions=group('exportConfig')?.rows??[];
  const configs=new Map(definitions.map(({fields})=>[fields.identifier,fields]));
  const native=new Map<string,ReturnType<typeof pngRecord>>(),names=new Map<string,string>();
  const assets:Record<string,ImageMember>={},bindings=new Map<string,string>(),removedFiles=new Set<string>();
  for(const {row} of targets){
    const t=row.fields,id=t.identifier;
    if(typeof t.assetLocator==='string'&&/\.jpe?g$/i.test(t.assetLocator))
      throw Error('This photo needs native JPEG texture transcoding. Use File → Save to keep the original photo in an .arprojpkg that plays in the web Viewer.');
    if(typeof id!=='string'||typeof t.name!=='string'||native.has(id)||!safePath(t.assetLocator)||
       !/\.png$/i.test(t.assetLocator)||!isFastestAllTargets(t,configs))throw Error('Native PNG export needs explicit fastest compression for all three targets on '+t.name+'.');
    const locator=member(root,t.assetLocator),data=files[locator],record=pngRecord(t,data);
    native.set(id,record);names.set(id,id);
    if(row.section){names.set(row.section,id);removedFiles.add(row.section);}
    const existing=assets[record.fileName];
    if(existing&&(existing.data.length!==data.length||!existing.data.every((v,i)=>v===data[i])))throw Error('Conflicting native PNG resource names.');
    assets[record.fileName]={data,locator};removedFiles.add(locator);
  }
  for(const row of materials.rows){
    const m=row.fields;
    const id=names.get(m.diffuseTextureName);
    if(!id)continue;
    if(m.modelName!=='defaultMaterial'||m.isDiffuseTextureIdentifierEnabled!==true||typeof m.identifier!=='string'||bindings.has(m.identifier))
      throw Error('Unverified native image binding on '+m.name+'.');
    bindings.set(m.identifier,id);
    const file=row.file;
    file.text=edit(file.text,[...row.path,'diffuseTextureName'],undefined);
    file.text=edit(file.text,[...row.path,'isDiffuseTextureIdentifierEnabled'],false);
  }
  const used=new Set(bindings.values());
  if([...native.keys()].some(id=>!used.has(id)))throw Error('This native image writer requires a verified diffuse material binding for each image.');
  // Remove source rows back to front so sibling indices retain their meaning.
  for(const {index} of targets.reverse())root.text=edit(root.text,[...textures.path,index],undefined);
  for(const file of documents.values()){
    if(removedFiles.has(file.name))continue;
    const bytes=encoder.encode(file.text);
    if(file===root&&inside){inside['main.json']=bytes;files[rootName]=zipSync(inside,stored);}
    else files[file.name]=bytes;
  }
  for(const name of removedFiles)delete files[name];
  const order=textures.rows.map(r=>r.fields.identifier);
  function playback(bytes:Uint8Array){
    let text=decoder.decode(bytes);
    const doc=JSON.parse(text),groups=children(doc),tm=groups.findIndex(g=>g.modelName==='textures'),mm=groups.findIndex(g=>g.modelName==='materials');
    if(tm<0||mm<0)throw Error('The compiled scene has no native resource groups.');
    const rows=children(groups[tm]),ids=rows.map(r=>r.identifier),path:JSONPath=['children',tm,'children'];
    if(!groups[tm].children)text=edit(text,path,[]);
    for(const [id,record] of native){
      if(ids.includes(id))throw Error('Duplicate compiled PNG identifier.');
      const sourcePos=order.indexOf(id),next=ids.findIndex(key=>order.indexOf(key)>sourcePos),index=next<0?ids.length:next;
      text=applyEdits(text,modify(text,[...path,index],record,{isArrayInsertion:true}));ids.splice(index,0,id);
    }
    const restored=new Set<string>();
    for(const [i,m] of children(groups[mm]).entries()){
      const id=bindings.get(m.identifier);
      if(!id)continue;
      if(m.modelName!=='defaultMaterial'||m.diffuseTextureIdentifier||restored.has(m.identifier))throw Error('Unexpected compiled texture slot.');
      text=edit(text,['children',mm,'children',i,'diffuseTextureIdentifier'],id);restored.add(m.identifier);
    }
    if(restored.size!==bindings.size)throw Error('Compiled material lost its source texture slot.');
    return encoder.encode(text);
  }
  return {input:zipSync(files,stored),assets,playback};
}
