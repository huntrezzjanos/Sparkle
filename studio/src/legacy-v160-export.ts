import {unzipSync,zipSync} from 'fflate';
import {md5} from '@noble/hashes/legacy';
import {bytesToHex} from '@noble/hashes/utils';
import type {NativeSparkExport} from './core';
import {getCompiler} from './compile-saved-project';
import sceneCompilerUrl from './v181-compiler/legacy-scene.wasm?url';
import {lowerLegacyComponents} from './legacy-transform-graph';
import {restorePatchIdentities,matchDeviceFields} from './legacy-v160-fields';
import {mobileNormals,type NormalImage} from './legacy-device-images';
import {writeSparkProject} from './spark-export-zip.mjs';

type Row=Record<string,any>;
type Membership=Record<string,Uint8Array>;
type Profile='basic'|'etc'|'pvr';
interface Texture {record:Row;files:Partial<Record<Profile,{name:string;bytes:Uint8Array}>>;normal?:NormalImage}
const read=(bytes:Uint8Array)=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
const write=(value:unknown)=>new TextEncoder().encode(JSON.stringify(value));
const entry=(raw:Uint8Array,ext:string)=>({name:bytesToHex(md5(raw))+'.'+ext,bytes:raw});
function group(root:Row,key:string):Row{
  const matches=root.children.filter((r:Row)=>r.modelName===key);
  if(matches.length!==1)throw Error('Expected one '+key+' section.');
  return matches[0];
}
function assets(name:string,inner:Membership,outer:Membership,source:string){
  if(!name||/[\\:]/.test(name)||name.split('/').some(part=>!part||part==='.'||part==='..'))throw Error('Invalid image path in project.');
  const folder=source.slice(0,source.lastIndexOf('/')+1);
  const raw=inner[name]??outer[folder+name];
  if(!raw)throw Error('Open the project folder to include '+name+'.');
  return raw;
}
function image(t:Row,configs:Row[],normalIds:Set<string>,get:(path:string)=>Uint8Array):Texture{
  const fail=()=>{throw Error('Unverified v160 image settings for '+t.name+'.');};
  if(t.targetSize!==4||t.hasOfflineMipmaps!==false||t.excludeFromPackage!==false||t.vWrapMode!==0||
    !Number.isInteger(t.width)||!Number.isInteger(t.height)||t.width<=0||t.height<=0||t.compressionQuality!==0)fail();
  const record:Row={identifier:t.identifier,name:t.name,modelName:'texture',originalWidth:t.width,originalHeight:t.height};
  const files:Texture['files']={};
  if(t.coordMapping===1){
    if(t.isExternalAsset!==false||t.alphaPremultiplicationMode!==1||![1,3].includes(t.filter)||t.uWrapMode!==1||
      ![0,2].includes(t.colorEncoding)||!Array.isArray(t.exportConfigurations)||t.exportConfigurations.length!==3)fail();
    const formats=new Set();
    for(const id of t.exportConfigurations){
      const found=configs.filter(c=>c.identifier===id),c=found[0];
      if(found.length!==1||c.modelName!=='textureExportConfig'||c.accuracy!==1||c.active!==true||
        c.compressionFormat!==0||c.maxResolution!==0||c.method!==2||c.smartQuality!==100||
        c.useDithering!==false||![0,1,2].includes(c.targetFormat))fail();
      formats.add(c.targetFormat);
    }
    if(formats.size!==3)fail();
    Object.assign(record,{alphaPremultiplicationMode:'none',coordMapping:'equirectangular',sWrapMode:'repeat'});
    if(t.filter===3)record.filter='trilinear';
    if(t.colorEncoding===2)record.colorEncoding='RGBD';
    if(t.excludeDuringExport===true)return {record,files};
    const raw=get(t.assetLocator);
    if(![137,80,78,71,13,10,26,10].every((n,i)=>raw[i]===n))fail();
    files.basic=files.etc=files.pvr=entry(raw,'png');
    return {record,files};
  }
  if(t.coordMapping!==0||t.isExternalAsset!==true||t.alphaPremultiplicationMode!==2||t.filter!==1||
    t.uWrapMode!==0||t.colorEncoding!==0||t.excludeDuringExport!==false||t.exportConfigurations?.length||
    !normalIds.has(t.identifier)||t.width!==t.height||t.width<8||t.width>512||(t.width&(t.width-1))!==0)fail();
  const jpeg=get(t.assetLocator);
  if(jpeg[0]!==255||jpeg[1]!==216||jpeg[2]!==255||t.assetDataHash!==bytesToHex(md5(jpeg)))fail();
  files.basic=entry(jpeg,'jpeg');
  return {record,files,normal:{jpeg,width:t.width,height:t.height}};
}

export async function compileV160(saved:NativeSparkExport,name:string):Promise<NativeSparkExport>{
  const now=new Date();
  if(!name||/[\\/:*?"<>|\x00-\x1f]/.test(name)||name==='.'||name==='..')throw Error('Choose a valid effect name.');
  const editable=saved.extension==='arprojpkg'?saved.bytes:writeSparkProject({[name+'.arproj']:saved.bytes},new Map(),now.getTime());
  const outer=unzipSync(editable),sources=Object.keys(outer).filter(n=>/\.arproj$/i.test(n));
  if(sources.length!==1)throw Error('Expected one editable project in the package.');
  const inner=unzipSync(outer[sources[0]]),root=read(inner['main.json']);
  if(root.modelName!=='document'||root.version?.prod!==160||root.documentType!==0||root.visual_programming||
    root.children.some((n:Row)=>n.sectionFileLocation))throw Error('Unverified v160 source document layout.');
  const components=restorePatchIdentities(root,await lowerLegacyComponents(root));
  root.children=root.children.filter((n:Row)=>n.modelName!=='patch_graphs_model');
  const normalIds=new Set<string>((group(root,'materials').children??[]).filter((m:Row)=>m.isNormalTextureIdentifierEnabled===true)
    .map((m:Row)=>m.normalTextureName));
  const settings=group(root,'exportConfig'), originalSettings=settings.children??[];
  const placeholders=[0,1,2].map(targetFormat=>({targetFormat,modelName:'textureExportConfig',
    identifier:'sparkle:temporary-texture-profile-'+targetFormat,accuracy:'best'}));
  if(originalSettings.some((c:Row)=>placeholders.some(p=>p.identifier===c.identifier)))throw Error('Duplicate texture profile identifier.');
  settings.children=[...originalSettings,...placeholders];
  const images=new Map<string,Texture>();
  for(const t of group(root,'textures').children??[]){
    if(t.modelName!=='texture')continue;
    if(images.has(t.identifier))throw Error('Duplicate v160 texture identifier.');
    images.set(t.identifier,image(t,originalSettings,normalIds,path=>assets(path,inner,outer,sources[0])));
    // Reserve the exact texture identities for materials and scene compilation.
    // The per-target writer below supplies every image record and its payload.
    Object.assign(t,{excludeDuringExport:true,coordMapping:'equirectangular',targetSize:'largest',isExternalAsset:false,
      uWrapMode:'clamp',vWrapMode:'clamp',filter:'bilinear',colorEncoding:'linear',alphaPremultiplicationMode:'none',
      exportConfigurations:placeholders.map(c=>c.identifier)});
  }
  function normalizeFace(node:Row){
    if(node.modelName==='facehigh'){
      for(const key of ['eyesMode','mouthMode'])if(node[key]===1)node[key]='patched';
      if(node.renderPass===2)delete node.renderPass;
    }
    node.children?.forEach(normalizeFace);
  }
  normalizeFace(root);
  inner['main.json']=write(root);
  outer[sources[0]]=zipSync(inner,{level:0});
  const compile=await getCompiler(sceneCompilerUrl);
  const geometry=await compile(zipSync(outer,{level:1}),name+'.arprojpkg',name);
  const output:Membership=unzipSync(geometry.bytes),header=read(output['export.json']);
  const normals=[...images.values()].filter((i):i is Texture&{normal:NormalImage}=>!!i.normal);
  const compressed=await mobileNormals(normals.map(t=>t.normal));
  normals.forEach((texture,i)=>{
    texture.files.etc=entry(compressed[i].etc,'ktx');texture.files.pvr=entry(compressed[i].pvr,'ktx');
  });
  for(const profile of ['basic','etc','pvr'] as const){
    const key=header.files[profile],members:Membership=unzipSync(output[key]),doc=read(members['main.json']);
    const table=group(doc,'components');
    if(table.children?.length)throw Error('Unexpected precompiled component graph.');
    table.children=components;
    matchDeviceFields(doc);
    const used=new Set<string>();
    group(doc,'textures').children=group(doc,'textures').children.map((row:Row)=>{
      const img=images.get(row.identifier);
      if(!img)return row;
      if(used.has(row.identifier))throw Error('Duplicate compiled image.');
      used.add(row.identifier);
      const data=img.files[profile];
      if(!data)return img.record;
      members[data.name]=data.bytes;
      return {...img.record,fileName:data.name};
    });
    if(used.size!==images.size)throw Error('The scene compiler omitted an authored texture.');
    members['main.json']=write(doc);output[key]=zipSync(members,{level:6});
  }
  output[header.files.project]=editable;
  header.projectFileVersion={...header.projectFileVersion,patch:0,prod:160,dev:0};
  header.creatorIdentifier='Sparkle';header.creatorPlatform='web';
  header.editorVersion={codename:'Sparkle',version:'0.5.22',environment:'Release'};
  output['export.json']=write(header);
  const bytes=zipSync(output,{level:0});
  if(bytes.length>64*1024*1024)throw Error('Generated effect exceeds the 64 MiB Studio export limit.');
  return {extension:'arexport',bytes,sha256:bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))};
}
