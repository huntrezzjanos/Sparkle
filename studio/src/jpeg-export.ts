import type {NativeSparkExport} from './core';
import {unzipSync,zipSync} from 'fflate';
import {modify,applyEdits,parseTree,findNodeAtLocation,type JSONPath} from 'jsonc-parser';
import {bytesToHex} from '@noble/hashes/utils';
import {md5} from '@noble/hashes/legacy';
import {writeEffectProfiles} from './spark-export-zip.mjs';
import {etcTexture,pvrTexture} from './jpeg-export-ktx';
import {dependentImage,verifyEmbeddedRgb} from './dependent-texture-source';

const profiles=['basic','etc','pvr'] as const;
type Profile=typeof profiles[number];
type Fields=Record<string,any>;
type Compiler=(saved:NativeSparkExport,name:string)=>Promise<NativeSparkExport>;
type Document={name:string;fields:Fields;text:string};
type Texture={row:Fields;locator:string;bytes:Uint8Array};
type Binding={material:string;model:string;slot:string;texture:string};
const decode=(bytes:Uint8Array)=>new TextDecoder('utf-8',{fatal:true}).decode(bytes);
const encode=(s:string)=>new TextEncoder().encode(s);
const digest=(bytes:Uint8Array)=>bytesToHex(md5(bytes));
const same=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((n,i)=>n===b[i]);
const edit=(text:string,path:JSONPath,value:unknown)=>applyEdits(text,modify(text,path,value,{}));
const children=(t:Fields)=>Array.isArray(t.children)?t.children as Fields[]:[];
const choice=(v:unknown,n:number,s:string)=>v===n||v===s;

function inheritSmart(version:number,c:Fields){
 if(![171,178,181].includes(version)||c.modelName!=='exportConfig')return false;
 // v178's split documents elide fields set to their defaults. The explicit
 // v171 equivalents are present in the original inline sources.
 return (c.globalCompressionDefaultOn??true)===true&&(c.globalSmartQuality??75)===75&&
  (c.globalSmartTextureTargetSizeLimit??0)===0&&(c.useSmartCompressionGlobally??true)===true&&
  (c.basicCompressionMethod??0)===0&&!c.useDitheringForPvr&&!c.useDitheringForEtc&&
  profiles.every(key=>(c[key+'CompressionFormat']??0)===0&&(c[key+'SmartQuality']??100)===100&&
   (c[key+'SmartTextureTargetSizeLimit']??0)===0);
}
function validateSource(t:Fields,data:Uint8Array){
 const m=children(t)[0],id=digest(data);
 if(!choice(t.filter,1,'bilinear')||!choice(t.uWrapMode,0,'clamp')||!choice(t.vWrapMode,0,'clamp')||
    !choice(t.colorEncoding,0,'linear')||!choice(t.coordMapping,0,'none')||!choice(t.targetSize,4,'largest')||
    !choice(t.alphaPremultiplicationMode,2,'should_premultiply')||t.hasOfflineMipmaps||t.excludeFromPackage||
    t.excludeDuringExport||t.externalSourceLocator||t.exportConfigurations?.length||
    !choice(t.smartTextureTargetSizeLimit??4,4,'largest')||!choice(t.compressionQuality??0,0,'high')||
    ![t.width,t.height].every(v=>Number.isSafeInteger(v)&&v>0&&v<=1024))
  throw Error('Unsupported JPEG sampling or compression settings on '+t.name+'.');
 if(children(t).length!==1||m.modelName!=='data_texture_metadata_model'||!choice(m.detectedAlphaChannel,0,'no_alpha')||
    m.assetDataHash!==id||t.assetDataHash!==id||m.pixelsHigh!==t.height||m.pixelsWide!==t.width)
  throw Error('Image differs from the texture metadata on '+t.name+'.');
 if(t.modelName==='dependent_texture_model')return verifyEmbeddedRgb(data,t.width,t.height);
 if(!choice(m.detectedOriginalFormat,1,'jpeg')||data.length<20||data[0]!==255||data[1]!==216||data.at(-2)!==255||data.at(-1)!==217)
  throw Error('Source JPEG data differs from the texture metadata on '+t.name+'.');
 // Reject inconsistent dimensions and unsupported color spaces before decode.
 const view=new DataView(data.buffer,data.byteOffset,data.byteLength);
 let frame=false,p=2;
 while(p+3<data.length&&data[p++]===255){
  while(p<data.length&&data[p]===255)p++;
  if(p+3>data.length)break;
  const marker=data[p++],length=view.getUint16(p);
  if(length<2||p+length>data.length)break;
  if(marker===218&&frame&&length>=6)return;
  if(marker>=192&&marker<=207&&![196,200,204].includes(marker)){
   if(frame||![192,194].includes(marker)||length!==17||data[p+2]!==8||data[p+7]!==3||
      view.getUint16(p+3)!==t.height||view.getUint16(p+5)!==t.width)break;
   frame=true;
  }
  p+=length;
 }
 throw Error('Unsupported or malformed JPEG frame on '+t.name+'.');
}

/** Resolve assets and bindings before the supplied compiler sees a temporary
 * copy without those slots. All modifications preserve unrelated JSON tokens. */
export function prepareJpegSource(saved:NativeSparkExport){
 if(saved.extension!=='arprojpkg')return;
 const files=unzipSync(saved.bytes);
 const roots=Object.keys(files).filter(n=>/\.arproj$/i.test(n));
 if(roots.length!==1)return;
 const rootName=roots[0],original=files[rootName],inner=original[0]===80&&original[1]===75?unzipSync(original):undefined;
 const doc=(name:string,bytes:Uint8Array):Document=>{const text=decode(bytes);return {name,text,fields:JSON.parse(text)};};
 const root=doc(rootName,inner?.['main.json']??original),version=root.fields.version?.prod;
 const groups=children(root.fields);
 const cfg=groups.find(m=>m.modelName==='exportConfig');
 if(!cfg||!inheritSmart(version,cfg))return;
 const tg=groups.findIndex(m=>m.modelName==='textures'),mg=groups.findIndex(m=>m.modelName==='materials');
 if(tg<0||mg<0)return;
 const prefix=rootName.slice(0,rootName.lastIndexOf('/')+1);
 function member(path:string){
  if(!path||/[\\:\0]/.test(path)||path.split('/').some(s=>!s||s==='.'||s==='..'))throw Error('Invalid JPEG asset path.');
  const names=[...new Set([prefix+path,path])].filter(s=>Object.hasOwn(files,s));
  if(names.length!==1)throw Error('Expected one source file for '+path+'.');
  return names[0];
 }
 const docs=new Map<string,Document>();
 function resource(group:number,index:number){
  const row=children(groups[group])[index];
  if(typeof row.sectionFileLocation!=='string')return {file:root,row,path:['children',group,'children',index] as JSONPath};
  const name=member(row.sectionFileLocation);
  let file=docs.get(name);
  if(!file){file=doc(name,files[name]);docs.set(name,file);}
  return {file,row:file.fields,path:[] as JSONPath};
 }
 const textures=new Map<string,Texture>(),names=new Map<string,string>(),order:string[]=[],indices:number[]=[];
 const remove=new Set<string>(),bindings:Binding[]=[];
 const retained=new Set<string>(),solidColors=new Set<string>(),smoothing=new Map<string,number>();
 const cg=groups.findIndex(g=>g.modelName==='asset_collections_model'),collections=cg<0?[]:children(groups[cg]);
 const embedded=new Map<Fields,Set<string>>();
 const pbrDefaults=new Map<string,{emissive:boolean;sheen:boolean}>();
 let pixels=0;
 for(let i=0;i<children(groups[tg]).length;i++){
  const {file,row:original}=resource(tg,i);
  const section=children(groups[tg])[i].sectionFileLocation;
  const dependent=version===178&&original.modelName==='dependent_texture_model'
   ?dependentImage(original,section,collections):undefined;
  const t=dependent?.row??original;
  order.push(t.identifier);
  if(t.modelName==='colorTexture'&&Number.isInteger(t.color)&&typeof t.identifier==='string')solidColors.add(t.identifier);
  if(!dependent&&(t.modelName!=='texture'||t.isExternalAsset!==true||typeof t.assetLocator!=='string'||!/\.jpe?g$/i.test(t.assetLocator)||t.exportConfigurations?.length)){
   if(typeof t.assetLocator==='string')retained.add(t.assetLocator);
   continue;
  }
  if(dependent){
   const refs=embedded.get(dependent.owner)??new Set<string>();
   refs.add(section);
   embedded.set(dependent.owner,refs);
  }
  const locator=member(dependent?.locator??t.assetLocator),bytes=files[locator];
  validateSource(t,bytes);
  pixels+=t.width*t.height;
  if(pixels>16*1024*1024||textures.size>=64)throw Error('The JPEG export exceeds the per-project texture budget.');
  if(typeof t.identifier!=='string'||!t.identifier||typeof t.name!=='string'||names.has(t.identifier))throw Error('Missing or duplicate JPEG identifier.');
  textures.set(t.identifier,{row:t,locator,bytes});
  names.set(t.identifier,t.identifier);
  indices.push(i);
  remove.add(locator);
  if(file!==root){names.set(file.name,t.identifier);remove.add(file.name);}
 }
 if(!textures.size)return;
 for(const [owner,refs] of embedded){
  const kept=owner.textures.filter((s:string)=>!refs.has(s));
  root.text=edit(root.text,['children',cg,'children',collections.indexOf(owner),'textures'],kept);
 }
 for(const {row} of textures.values())if(retained.has(row.assetLocator))throw Error('A JPEG shares an asset with an unsupported texture profile.');
 const used=new Set<string>();
 for(let i=0;i<children(groups[mg]).length;i++){
  const {file,row:m,path}=resource(mg,i);
  // The v178 device writer zeros disabled PBR channels, even if a texture
  // identifier and a dormant authoring color both survive in the source.
  if(version===178&&['metallicRoughnessPbrMaterial','dependent_metallic_roughness_p_b_r_material_model'].includes(m.modelName)){
   const emissive=m.emissiveEnabled===false&&m.emissiveFactor!==undefined;
   const sheen=m.sheenEnabled===false&&m.sheenColorFactor!==undefined;
   if(emissive||sheen)pbrDefaults.set(m.identifier,{emissive,sheen});
  }
  // The original v171 material writer accepts zero smoothing only. In the
  // matching nonzero exports it writes this field in the material itself.
  if(version===171&&m.modelName==='retouchingMaterial'&&m.fullFrameSmoothing===true&&
     Number.isFinite(m.smoothingFactor)&&m.smoothingFactor>0&&m.smoothingFactor<=1){
   smoothing.set(m.identifier,m.smoothingFactor);
   file.text=edit(file.text,[...path,'smoothingFactor'],0);
  }
  // A specular color sampler multiplies white, whereas a material with no
  // specular slot compiles to black. Retain both the sampler and the factor.
  if(version===171&&m.modelName==='defaultMaterial'&&m.isSpecularTextureIdentifierEnabled===true&&
     m.lightingEnabled===true&&solidColors.has(m.specularTextureName)&&m.specularFactor===undefined){
   bindings.push({material:m.identifier,model:'defaultMaterial',slot:'specular',texture:m.specularTextureName});
   file.text=edit(edit(file.text,[...path,'specularTextureName'],undefined),[...path,'isSpecularTextureIdentifierEnabled'],false);
  }
  for(const slot of ['diffuse','emissive','baseColor']){
   const key=slot+'TextureName',toggle='is'+slot[0].toUpperCase()+slot.slice(1)+'TextureIdentifierEnabled';
   const texture=names.get(m[key]);
   if(!texture)continue;
   const pbr=m.modelName==='metallicRoughnessPbrMaterial';
   if(!pbr&&!['defaultMaterial','dependent_material_model'].includes(m.modelName)||
      !pbr&&slot==='baseColor'||m[toggle]!==true||typeof m.identifier!=='string')throw Error('Unsupported JPEG material slot on '+m.name+'.');
   file.text=edit(edit(file.text,[...path,key],undefined),[...path,toggle],false);
   bindings.push({material:m.identifier,model:pbr?m.modelName:'defaultMaterial',slot,texture});
   used.add(texture);
  }
 }
 if(used.size!==textures.size)throw Error('A JPEG is referenced outside the verified material slots.');
 // Retain original token spans, including long integers and formatting in
 // each retained row. Separating with commas also handles the last child.
 const tree=parseTree(root.text),list=tree&&findNodeAtLocation(tree,['children',tg,'children']);
 if(!list?.children||list.children.length!==order.length)throw Error('Invalid JPEG texture section.');
 const kept=list.children.filter((_,i)=>!indices.includes(i)).map(n=>root.text.slice(n.offset,n.offset+n.length));
 root.text=root.text.slice(0,list.offset)+'['+kept.join(',')+']'+root.text.slice(list.offset+list.length);
 for(const file of docs.values())if(!remove.has(file.name))files[file.name]=encode(file.text);
 for(const name of remove)delete files[name];
 if(inner){inner['main.json']=encode(root.text);files[rootName]=zipSync(inner,{level:0});}
 else files[rootName]=encode(root.text);
 return {input:zipSync(files,{level:0}),textures,bindings,order,version,smoothing,pbrDefaults};
}

export async function jpegVariants(texture:Texture,version:number){
 const {bytes,row}=texture;
 const dependent=row.modelName==='dependent_texture_model';
 const bitmap=await createImageBitmap(new Blob([new Uint8Array(bytes)],{type:dependent?'image/png':'image/jpeg'}),{colorSpaceConversion:'none'});
 try{
  const {width:w,height:h}=bitmap;
  if(w!==row.width||h!==row.height)throw Error('JPEG dimensions changed during decode.');
  const canvas=new OffscreenCanvas(w,h),ctx=canvas.getContext('2d',{willReadFrequently:true,alpha:false});
  if(!ctx)throw Error('JPEG export needs an image canvas.');
  function sample(width:number,height:number){
   canvas.width=width;canvas.height=height;
   ctx!.imageSmoothingEnabled=true;ctx!.imageSmoothingQuality='high';
   ctx!.drawImage(bitmap,0,0,width,height);
   return ctx!.getImageData(0,0,width,height);
  }
  const rgb=sample(w,h);
  let gray=true;
  for(let i=0;i<rgb.data.length;i+=4)if(rgb.data[i]!==rgb.data[i+1]||rgb.data[i]!==rgb.data[i+2]){gray=false;break;}
  // In the v171 default smart profile a monochrome mask is encoded as a
  // half-size PNG above 512, while the ETC2 texture keeps source dimensions.
  if(gray&&Math.max(w,h)>512)sample(Math.max(1,w>>1),Math.max(1,h>>1));
  const type=gray?'image/png':'image/jpeg';
  const basic=await canvas.convertToBlob({type,quality:.75});
  if(basic.type!==type)throw Error('JPEG profile encoding is unavailable.');
  const twoBpp=!dependent&&version===178&&Math.max(w,h)>=1024&&w!==h;
  const size=2**Math.ceil(Math.log2(Math.max(twoBpp?16:8,w,h)));
  const square=w===size&&h===size?rgb:sample(size,size);
  return {basic:{data:new Uint8Array(await basic.arrayBuffer()),extension:gray?'png':'jpeg'},
   etc:{data:etcTexture(dependent?square:rgb),extension:'ktx'},pvr:{data:pvrTexture(square,twoBpp),extension:'ktx'}};
 }finally{bitmap.close();}
}
type Prepared=NonNullable<ReturnType<typeof prepareJpegSource>>;
type Variants=Awaited<ReturnType<typeof jpegVariants>>;
export function bindJpegProfile(files:Record<string,Uint8Array>,plan:Prepared,variants:Map<string,Variants>,profile:Profile){
 let text=decode(files['main.json']);
 const groups=children(JSON.parse(text));
 const tg=groups.findIndex(g=>g.modelName==='textures'),mg=groups.findIndex(g=>g.modelName==='materials');
 if(tg<0||mg<0)throw Error('Compiled scene has no texture or material group.');
 const ids=children(groups[tg]).map(t=>t.identifier);
 if(!groups[tg].children)text=edit(text,['children',tg,'children'],[]);
 for(const [identifier,{row:t}] of plan.textures){
  const item=variants.get(t.assetDataHash)?.[profile];
  if(!item||ids.includes(identifier))throw Error('Invalid JPEG profile output.');
  const fileName=digest(item.data)+'.'+item.extension;
  if(files[fileName]&&!same(files[fileName],item.data))throw Error('Conflicting device texture bytes.');
  files[fileName]=item.data;
  const i=ids.findIndex(id=>plan.order.indexOf(id)>plan.order.indexOf(identifier)),index=i<0?ids.length:i;
  ids.splice(index,0,identifier);
  const row={fileName,identifier,modelName:'texture',name:t.name,originalHeight:t.height,originalWidth:t.width};
  text=applyEdits(text,modify(text,['children',tg,'children',index],row,{isArrayInsertion:true}));
 }
 const materials=children(groups[mg]);
 for(const [identifier,{emissive,sheen}] of plan.pbrDefaults){
  const i=materials.findIndex(m=>m.identifier===identifier);
  if(i<0)continue; // Unused authoring materials may be pruned by the compiler.
  if(materials[i].modelName!=='metallicRoughnessPbrMaterial')throw Error('Unexpected device PBR material.');
  if(emissive)text=edit(text,['children',mg,'children',i,'emissiveFactor'],0xff000000);
  if(sheen)text=edit(text,['children',mg,'children',i,'sheenColorFactor'],0xff000000);
 }
 for(const [identifier,value] of plan.smoothing){
  const i=materials.findIndex(m=>m.identifier===identifier);
  if(i<0||materials[i].modelName!=='retouchingMaterial'||materials[i].fullScreen!==true||materials[i].skinSmoothingFactor)
   throw Error('The compiled retouching slot changed.');
  text=edit(text,['children',mg,'children',i,'skinSmoothingFactor'],value);
 }
 for(const {material,model,slot,texture} of plan.bindings){
  const i=materials.findIndex(m=>m.identifier===material),key=slot+'TextureIdentifier';
  if(i<0||materials[i].modelName!==model||materials[i][key]!==undefined||!ids.includes(texture))throw Error('The compiled material lost an image slot.');
  if(slot==='specular'){
   if(materials[i].shadingParams?.specularFactor!==0xff000000)throw Error('Conflicting specular factor.');
   text=edit(text,['children',mg,'children',i,'shadingParams','specularFactor'],0xffffffff);
  }
  text=edit(text,['children',mg,'children',i,key],texture);
 }
 files['main.json']=encode(text);
}

/** Use the saved-project compiler for all non-JPEG data. Its errors are
 * authoritative. Never publish a partially bound material or reduced source. */
export async function compileJpegProfiles(saved:NativeSparkExport,name:string,compile:Compiler,reason:Error):Promise<NativeSparkExport>{
 const plan=prepareJpegSource(saved);
 if(!plan)throw reason;
 const sha=async(b:Uint8Array)=>bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(b))));
 const reduced=await compile({extension:'arprojpkg',bytes:plan.input,sha256:await sha(plan.input)},name);
 if(reduced.extension!=='arexport')throw reason;
 const outer=unzipSync(reduced.bytes),header=JSON.parse(decode(outer['export.json']));
 const files=header.files;
 if(Object.keys(outer).length!==5||!files?.project||!outer[files.project]||profiles.some(p=>!files[p]||!outer[files[p]]))
  throw Error('Unexpected JPEG profile layout.');
 const variants=new Map<string,Variants>();
 for(const t of plan.textures.values()){
  if(!variants.has(t.row.assetDataHash))variants.set(t.row.assetDataHash,await jpegVariants(t,plan.version));
 }
 const targets={} as Record<Profile,Record<string,Uint8Array>>;
 for(const profile of profiles){
  const entries=unzipSync(outer[files[profile]]);
  bindJpegProfile(entries,plan,variants,profile);
  targets[profile]=entries;
 }
 const bytes=writeEffectProfiles(header,saved.bytes,targets,Date.now());
 if(bytes.length>64*1024*1024)throw Error('Generated effect exceeds the 64 MiB Studio export limit.');
 return {extension:'arexport',bytes,sha256:await sha(bytes)};
}
