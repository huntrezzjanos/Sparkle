import type {CompatibilityCore,NativeSparkExport,Project} from './core';
import {unzipSync,zipSync} from 'fflate';
import {applyEdits,modify,type JSONPath} from 'jsonc-parser';
import {bytesToHex} from '@noble/hashes/utils';
import {md5} from '@noble/hashes/legacy';
import {writeEffectProfiles} from './spark-export-zip.mjs';
import {preferCutout} from './sequence-cutout';

type Row=Record<string,any>;
type Compiler=(source:NativeSparkExport,name:string)=>Promise<NativeSparkExport>;
const decoder=new TextDecoder('utf-8',{fatal:true}),encoder=new TextEncoder();
const read=(v:Uint8Array)=>decoder.decode(v);
const hash=async(b:Uint8Array)=>bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(b))));
const patch=(s:string,key:JSONPath,v:unknown)=>applyEdits(s,modify(s,key,v,{}));
const children=(n:Row):Row[]=>Array.isArray(n.children)?n.children:[];
const one=(nodes:Row[],model:string)=>{
 const matches=nodes.filter(n=>n.modelName===model);
 return matches.length===1?matches[0]:undefined;
};
const paintKeys=new Set(['modelName','identifier','name','alphaTestEnabled','alphaTestThreshold','backgroundInfluence',
 'cullMode','diffuseTextureName','diffuseTextureTransform','doubleSided','importIssues','isDiffuseTextureIdentifierEnabled',
 'paintBrightness','readDepth','transparency','writeDepth','writesToColorBufferAlpha','writesToColorBufferBlue',
 'writesToColorBufferGreen','writesToColorBufferRed']);
const unit=(n:unknown)=>typeof n==='number'&&n>=0&&n<=1;
const identity=(t:Row)=>t&&Object.keys(t).length===5&&t.offsetU===0&&t.offsetV===0&&t.rotation===0&&t.scaleU===1&&t.scaleV===1;
function paintCarrier(m:Row){
 if(!Object.keys(m).every(k=>paintKeys.has(k))||m.alphaTestEnabled!==false||m.alphaTestThreshold!==0||
    m.backgroundInfluence!==1||m.cullMode!==0||m.doubleSided!==false||m.transparency!==1||
    !identity(m.diffuseTextureTransform)||m.isDiffuseTextureIdentifierEnabled!==true||
    !unit(m.paintBrightness)||typeof m.readDepth!=='boolean'||typeof m.writeDepth!=='boolean'||
    !['Alpha','Red','Green','Blue'].every(k=>m['writesToColorBuffer'+k]===true))return;
 const t=m.diffuseTextureTransform;
 // The Rust writer still resolves the texture and keeps its live material
 // references. The temporary default never enters the native source package.
 return {modelName:'defaultMaterial',identifier:m.identifier,name:m.name,alphaTestEnabled:false,alphaTestThreshold:0,
  blendMode:0,colorEncoding:0,cullMode:0,diffuseFactor:0xffffffff,diffuseTextureName:m.diffuseTextureName,
  diffuseTextureTransform:t,doubleSided:false,emissiveEnabled:false,emissiveFactor:0xff000000,emissiveTextureTransform:t,
  importIssues:m.importIssues,invertMultiply:false,isDiffuseTextureIdentifierEnabled:true,isEmissiveTextureIdentifierEnabled:false,
  isMultiplyTextureIdentifierEnabled:false,isNormalTextureIdentifierEnabled:false,isReflectiveTextureIdentifierEnabled:false,
  isSpecularTextureIdentifierEnabled:false,lightingEnabled:false,multiplyMode:2,multiplyTextureTransform:t,normalTextureScale:1,
  normalTextureTransform:t,readDepth:true,reflectiveTextureTransform:t,shininessFactor:1,specularTextureTransform:t,
  transparency:1,writeDepth:true,writesToColorBufferAlpha:true,writesToColorBufferBlue:true,writesToColorBufferGreen:true,writesToColorBufferRed:true};
}
function colorPaint(m:Row){
 return {modelName:'colorPaintMaterial',identifier:m.identifier,name:m.name,shadingParams:{modelName:'materialLightingParams'},
  diffuseTextureIdentifier:m.diffuseTextureName,diffuseTextureTransform:{modelName:'textureTransform'},
  ...(m.paintBrightness===1?{}:{paintBrightness:m.paintBrightness}),
  ...(m.readDepth?{depthTestEnabled:true}:{}),...(m.writeDepth?{depthWriteEnabled:true}:{})};
}
type Deferred={paint?:Row;specular?:string;front?:boolean;invert?:boolean;emissiveOff?:boolean};
type Plan={bytes:Uint8Array;dormant:Set<string>;materials:Map<string,Deferred>;rgba:Map<string,Row>};
const materialSlots=['diffuse','multiply','emissive','normal','specular','reflective'];

/** The 171 editor retains empty Animation Sequence assets and remembers
 * disabled material slot selections. The corresponding device file omits
 * both. An active frame source or any other use must still be compiled. */
export function prepareSequenceExport(saved:NativeSparkExport):Plan|undefined{
 if(saved.extension!=='arprojpkg')return;
 const files=unzipSync(saved.bytes),names=Object.keys(files).filter(k=>/\.arproj$/i.test(k));
 if(names.length!==1)return;
 const name=names[0],raw=files[name];
 if(raw[0]!==80||raw[1]!==75)return;
 const inner=unzipSync(raw);
 if(!inner['main.json'])return;
 let text=read(inner['main.json']);
 const doc:Row=JSON.parse(text),groups=children(doc);
 const textures=one(groups,'textures'),mats=one(groups,'materials');
 if(doc.version?.prod!==171||!textures||!mats||groups.some(g=>g.sectionFileLocation))return;
 const images=children(textures),dormant=new Set<string>(),materials=new Map<string,Deferred>();
 const image=(id:string)=>{const found=images.filter(t=>t.identifier===id);return found.length===1?found[0]:undefined;};
 for(const n of images.filter(n=>n.modelName==='sequenceTexture')){
  if(!n.identifier||image(n.identifier)!==n||n.isSourceTextureIdentifierEnabled!==false||
    n.sourceTextureIdentifier!==undefined||children(n).length||typeof n.identifier!=='string')return;
  dormant.add(n.identifier);
 }
 if(!dormant.size)return;
 const mg=groups.indexOf(mats),tg=groups.indexOf(textures);
 for(const [i,m]of children(mats).entries()){
  const path=['children',mg,'children',i];
  if(m.modelName!=='defaultMaterial'&&m.modelName!=='colorPaintMaterial')continue;
  if(!m.identifier||children(mats).filter(v=>v.identifier===m.identifier).length!==1)return;
  if(m.modelName==='colorPaintMaterial'){
   const carrier=paintCarrier(m);
   if(!carrier||!['texture','colorTexture'].includes(image(m.diffuseTextureName)?.modelName))return;
   text=patch(text,path,carrier);
   materials.set(m.identifier,{paint:colorPaint(m)});
   continue;
  }
  const d:Deferred={};
  for(const slot of materialSlots){
   const field=slot+'TextureName';
   if(!dormant.has(m[field]))continue;
   if(m['is'+slot[0].toUpperCase()+slot.slice(1)+'TextureIdentifierEnabled']!==false)return;
   text=patch(text,[...path,field],undefined);
  }
  if(m.isSpecularTextureIdentifierEnabled===true&&m.specularTextureName!==undefined){
   if(image(m.specularTextureName)?.modelName!=='colorTexture'||!identity(m.specularTextureTransform))return;
   d.specular=m.specularTextureName;
   text=patch(text,[...path,'specularTextureName'],undefined);
   text=patch(text,[...path,'isSpecularTextureIdentifierEnabled'],false);
  }
  if(m.cullMode===1&&!m.doubleSided){d.front=true;text=patch(text,[...path,'cullMode'],0);}
  if(m.invertMultiply===true&&m.multiplyMode===2){d.invert=true;text=patch(text,[...path,'invertMultiply'],false);}
  if(m.emissiveEnabled===false&&m.emissiveFactor!==0xff000000)d.emissiveOff=true;
  if(Object.keys(d).length)materials.set(m.identifier,d);
 }
 for(let i=images.length-1;i>=0;i--){
  if(dormant.has(images[i].identifier))text=patch(text,['children',tg,'children',i],undefined);
 }
 // Search the actual decoded values as well as object keys (escaped JSON).
 const rest=JSON.stringify(JSON.parse(text));
 if([...dormant].some(id=>rest.includes(id)))return;
 const bytes=zipSync({...files,[name]:zipSync({...inner,'main.json':encoder.encode(text)},{level:1})},{level:1});
 const config=one(groups,'exportConfig'),rgba=new Map<string,Row>();
 if(config?.globalCompressionDefaultOn===true&&config.useSmartCompressionGlobally===true&&
    config.globalSmartQuality===75&&config.globalSmartTextureTargetSizeLimit===0&&
    !config.useDitheringForPvr&&!config.useDitheringForEtc&&
    ['pvr','etc'].every(k=>config[k+'CompressionFormat']===0&&config[k+'SmartTextureTargetSizeLimit']===0)){
  for(const t of images){
   if(t.modelName!=='texture'||!t.identifier||t.exportConfigurations?.length||t.excludeDuringExport||
      t.width!==t.height||!Number.isInteger(t.width)||t.width<8||t.width>1024||(t.width&(t.width-1))||
      t.hasOfflineMipmaps||t.uWrapMode!==0||t.vWrapMode!==0||t.colorEncoding!==0||t.filter!==1||
      t.alphaPremultiplicationMode!==2||t.targetSize!==4||t.coordMapping!==0)continue;
   const meta=one(children(t),'data_texture_metadata_model');
   if(meta?.detectedOriginalFormat===0&&meta.detectedAlphaChannel===5&&meta.assetDataHash===t.assetDataHash&&
     meta.pixelsWide===t.width&&meta.pixelsHigh===t.height&&image(t.identifier)===t)rgba.set(t.identifier,t);
  }
 }
 return {bytes,dormant,materials,rgba};
}

export function bindSequenceProfile(raw:Uint8Array,plan:Plan){
 let text=read(raw);
 const doc=JSON.parse(text),groups=children(doc),materials=one(groups,'materials'),textures=one(groups,'textures');
 if(doc.format!=='fbfx'||doc.version!==30||!materials||!textures)throw Error('Unexpected sequence playback layout.');
 if([...plan.dormant].some(id=>text.includes(id)))throw Error('A dormant sequence is still in use.');
 const rows=children(materials),matches=(id:string)=>children(textures).filter(t=>t.identifier===id);
 for(const [identifier,d] of plan.materials){
  const found=rows.filter(row=>row.identifier===identifier);
  if(found.length!==1||found[0].modelName!=='defaultMaterial')throw Error('Expected one matching compiled material.');
  const row=found[0],path=['children',groups.indexOf(materials),'children',rows.indexOf(row)];
  if(d.paint){
   const id=d.paint.diffuseTextureIdentifier;
   if(row.diffuseTextureIdentifier!==id||matches(id).length!==1)throw Error('The paint texture was not compiled.');
   text=patch(text,path,d.paint);
   continue;
  }
  if(d.front){
   if(row.cullMode!==undefined)throw Error('Unexpected compiled culling mode.');
   text=patch(text,[...path,'cullMode'],'front');
  }
  if(d.invert){
   if(row.multiplyMode!=='alphaOnly')throw Error('Unexpected multiplier mode.');
   text=patch(text,[...path,'multiplyMode'],'invertAlphaOnly');
  }
  if(d.emissiveOff)text=patch(text,[...path,'shadingParams','emissiveFactor'],0xff000000);
  if(d.specular){
   if(row.specularTextureIdentifier!==undefined||matches(d.specular).length!==1||
      matches(d.specular)[0].modelName!=='colorTexture'||row.shadingParams?.specularFactor!==0xff000000)
    throw Error('Missing or ambiguous specular color binding.');
   text=patch(text,[...path,'specularTextureIdentifier'],d.specular);
   text=patch(text,[...path,'shadingParams','specularFactor'],0xffffffff);
  }
 }
 return encoder.encode(text);
}

type Profiles=Record<'basic'|'etc'|'pvr',Record<string,Uint8Array>>;
/** The standard writer retains PNG bytes in all three profiles. The original
 * 171 smart-compressed RGBA targets use ETC2 RGBA8 or PVRTC1 4bpp RGBA. */
async function encodeSequenceImages(core:CompatibilityCore,profiles:Profiles,plan:Plan){
 if(!plan.rgba.size)return;
 const basic=profiles.basic;
 const textures=one(children(JSON.parse(read(basic['main.json']))),'textures');
 if(!textures)throw Error('Missing texture table.');
 const entries=children(textures).filter(n=>plan.rgba.has(n.identifier));
 const batch=entries.map(r=>{
  const t=plan.rgba.get(r.identifier)!,bytes=basic[r.fileName];
  if(!bytes||r.modelName!=='texture'||r.originalWidth!==t.width||r.originalHeight!==t.height||
     r.fileName!==t.assetDataHash+'.png'||bytesToHex(md5(bytes))!==t.assetDataHash)
   throw Error('Unexpected PNG in the device profile.');
  return {bytes,mime:'image/png' as const,width:t.width,height:t.height,alpha:true};
 });
 if(!batch.length)return;
 const {encodeLegacyMobileImages}=await import('./legacy-device-images');
 const encoded=await encodeLegacyMobileImages(batch);
 for(const profile of ['etc','pvr'] as const){
  const assets=profiles[profile];
  let text=read(assets['main.json']);
  const groups=children(JSON.parse(text)),group=one(groups,'textures');
  if(!group)throw Error('Missing device texture table.');
  const rows=children(group),replaced=new Set<string>();
  for(const [index,r] of entries.entries()){
   const found=rows.filter(n=>n.identifier===r.identifier),row=found[0];
   if(found.length!==1||row.fileName!==r.fileName||!assets[r.fileName]||
      bytesToHex(md5(assets[r.fileName]))!==plan.rgba.get(r.identifier)!.assetDataHash)
    throw Error('The device texture does not match its source.');
   const raw=encoded[index][profile];
   const bytes=profile==='pvr'?preferCutout(core,batch[index].bytes,raw):raw;
   const key=bytesToHex(md5(bytes))+'.ktx';
   assets[key]=bytes;replaced.add(row.fileName);
   text=patch(text,['children',groups.indexOf(group),'children',rows.indexOf(row),'fileName'],key);
  }
  for(const filename of replaced)if(!text.includes(filename))delete assets[filename];
  assets['main.json']=encoder.encode(text);
 }
}

async function buildDeviceProfiles(core:CompatibilityCore,project:Project,compile?:Compiler){
 const saved=core.exportNative(project),plan=prepareSequenceExport(saved);
 if(!plan)return;
 const writer=compile??(await import('./compile-saved-project')).compileSavedProject;
 const result=await writer({extension:'arprojpkg',bytes:plan.bytes,sha256:await hash(plan.bytes)},project.name);
 if(result.extension!=='arexport')throw Error('Missing effect archive.');
 const outer=unzipSync(result.bytes),header=JSON.parse(read(outer['export.json'])),targets=['basic','etc','pvr'] as const;
 if(!header.files?.project||!outer[header.files.project]||Object.keys(outer).length!==5||
    new Set(Object.values(header.files)).size!==4||targets.some(p=>!outer[header.files[p]]))throw Error('Invalid device profile list.');
 return {saved,plan,outer,header,targets};
}

/** The device window only uses the uncompressed target. Compiling ETC2 and
 * PVRTC on each inspector change would stall editing for tens of seconds. */
export async function sequenceSimulator(core:CompatibilityCore,project:Project,compile?:Compiler){
 const result=await buildDeviceProfiles(core,project,compile);
 if(!result)return;
 const {outer,header,plan}=result,basic=header.files.basic;
 const inner=unzipSync(outer[basic]);
 inner['main.json']=bindSequenceProfile(inner['main.json'],plan);
 const container=zipSync({'export.json':encoder.encode(JSON.stringify({files:{basic}})),[basic]:zipSync(inner,{level:0})},{level:0});
 return new File([container as BlobPart],'simulation.arexport');
}
export async function compileSequenceExport(core:CompatibilityCore,project:Project,compile?:Compiler){
 const result=await buildDeviceProfiles(core,project,compile);
 if(!result)return;
 const {saved,plan,outer,header,targets}=result;
 const profiles={} as Profiles;
 for(const target of targets){
  const inner=unzipSync(outer[header.files[target]]);
  inner['main.json']=bindSequenceProfile(inner['main.json'],plan);
  profiles[target]=inner;
 }
 await encodeSequenceImages(core,profiles,plan);
 const bytes=writeEffectProfiles(header,saved.bytes,profiles,Date.now());
 if(bytes.length>64*1024*1024)throw Error('Generated effect exceeds the 64 MiB export limit.');
 return {extension:'arexport' as const,bytes,sha256:await hash(bytes)};
}
