import {strFromU8,strToU8,unzipSync,zipSync} from 'fflate';
import {md5} from '@noble/hashes/legacy';
import {bytesToHex} from '@noble/hashes/utils';
import type {CompatibilityCore,Project,NativeSparkExport} from './core';
import {compileSavedProject} from './compile-saved-project';
import {writeEffectProfiles} from './spark-export-zip.mjs';
import {legacyMakeupComponents} from './legacy-makeup-components';
import {compileLegacyBlockScene,previewLegacyBlockScene} from './legacy-eyelash-scene';
import {removeDetached} from './detached-shader-export';
import {makeupHostComponents} from './makeup-host-graph';
import {encodeLegacyMobileImages} from './legacy-device-images';
import {prepareMakeupSlots} from './makeup-material-slots';
import {prepareSplitHost} from './split-makeup-host';

type Row=Record<string,any>;
type Files=Record<string,Uint8Array>;
const targets=['basic','etc','pvr'] as const;
const decode=(bytes:Uint8Array):Row=>JSON.parse(strFromU8(bytes));
const encode=(object:Row)=>strToU8(JSON.stringify(object));
const digest=(bytes:Uint8Array)=>bytesToHex(md5(bytes));
const children=(n:Row):Row[]=>n.children??[];
const section=(doc:Row,kind:string)=>children(doc).find(c=>c.modelName===kind);
function required(doc:Row,kind:string){
  const part=section(doc,kind);
  if(!part)throw Error('Missing '+kind+' in the block host.');
  return part;
}
function* tree(n:Row):Generator<Row>{yield n;for(const child of children(n))yield*tree(child);}
function checked(files:Files,n:Row,hashDocument=false){
  const path=n.assetLocator;
  if(!n.isExternalAsset||n.excludeFromPackage||typeof path!=='string'||path.split('/').some(p=>!p||p==='.'||p==='..'||/[\\:\0]/.test(p))||
     !Object.hasOwn(files,path))
    throw Error('Missing or changed block project asset '+n.name+'.');
  // Split projects hash the uncompressed block document. Earlier versions
  // hash the entire .arblock envelope, including compressed geometry.
  const payload=hashDocument?unzipSync(files[path],{filter:f=>f.name==='main.json'})['main.json']:files[path];
  if(!payload||digest(payload)!==n.assetDataHash?.toLowerCase())
    throw Error('Missing or changed block project asset '+n.name+'.');
  return files[path];
}

async function hostImage(core:CompatibilityCore,files:Files,n:Row){
  const bytes=checked(files,n);
  if(!/\.(png|jpe?g)$/i.test(n.assetLocator)||n.excludeDuringExport||n.exportConfigurations?.length||
     ![0,'none'].includes(n.coordMapping)||![0,'linear'].includes(n.colorEncoding)||![1,'bilinear'].includes(n.filter)||
     ![0,'clamp'].includes(n.uWrapMode)||![0,'clamp'].includes(n.vWrapMode)||
     ![0,'high'].includes(n.compressionQuality)||![2,'should_premultiply'].includes(n.alphaPremultiplicationMode)||
     ![4,'largest'].includes(n.targetSize)||n.hasOfflineMipmaps||
     n.width>1024||n.height>1024||n.width<8||n.height<8||[n.width,n.height].some(v=>!Number.isInteger(Math.log2(v))))
    throw Error('Unsupported graph texture settings on '+n.name+'.');
  if(/\.jpe?g$/i.test(n.assetLocator)){
    if(bytes[0]!==255||bytes[1]!==216)throw Error('Invalid JPEG on '+n.name+'.');
    const bitmap=await createImageBitmap(new Blob([bytes.slice()],{type:'image/jpeg'}),{colorSpaceConversion:'none',imageOrientation:'none'});
    try{
      const {width,height}=bitmap;
      if(width!==n.width||height!==n.height)throw Error('Changed image dimensions on '+n.name+'.');
      const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
      const context=canvas.getContext('2d');if(!context)throw Error('Cannot decode '+n.name+'.');
      context.drawImage(bitmap,0,0);
      const png=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Could not encode '+n.name+'.')),'image/png'));
      return {bytes:new Uint8Array(await png.arrayBuffer()),mime:'image/png' as const,width,height,alpha:false,pvrSize:Math.max(width,height)};
    }finally{bitmap.close();}
  }
  const {width,height,rgba}=core.png(bytes);
  if(width!==n.width||height!==n.height)throw Error('Changed image dimensions on '+n.name+'.');
  return {bytes,mime:'image/png' as const,width,height,alpha:rgba.some((v,i)=>i%4===3&&v!==255),pvrSize:Math.max(width,height)};
}

function blockInstance(n:Row,prototypeIdentifier:string):Row{
  if(![3,'back|front'].includes(n.cameraVisibility)||![3,'preview|capture'].includes(n.outputVisibility)||n.physicsEnabled||children(n).length||n.renderPassIdentifiers?.length||
     n.tags?.length||Object.values(n.animationMask??{}).some(Boolean))throw Error('Unsupported block instance settings on '+n.name+'.');
  const transform:Row={modelName:'transform'};
  for(const a of ['x','y','z']){
    const axis=a.toUpperCase();
    for(const [field,device,initial] of [[a,a,0],['r'+a,'rotation'+axis,0],['s'+a,'scale'+axis,1]] as const){
      const value=n.transform?.[field];
      if(!Number.isFinite(value))throw Error('Invalid block transform on '+n.name+'.');
      if(value!==initial)transform[device]=value;
    }
  }
  return {modelName:'blockSceneRoot',identifier:n.identifier,name:n.name,layerIdentifier:n.layerIdentifier,children:[],
    prototypeIdentifier,transform,animationMask:{modelName:'animationMask'},outputVisibility:{modelName:'outputVisibility'},
    renderPassIdentifiers:[],tags:[],visibility:{modelName:'visibility'},...(n.hidden?{hidden:true}:{})};
}

function detachInstances(scene:Row,definitions:Row[]){
  const ids=new Map<string,string>();
  for(const def of definitions)for(const id of def.instances){
    if(!id||ids.has(id))throw Error('Duplicate or empty block instance binding.');
    ids.set(id,def.identifier);
  }
  const insertions:{parent:string;row:Row;index:number}[]=[];
  for(const parent of tree(scene)){
    if(!parent.children)continue;
    parent.children=children(parent).filter((n,index)=>{
      if(n.modelName!=='block_scene_model')return true;
      const definition=ids.get(n.identifier);
      if(!definition)throw Error('Missing definition for '+n.name+'.');
      ids.delete(n.identifier);
      insertions.push({parent:parent.identifier,row:blockInstance(n,definition),index});
      return false;
    });
  }
  if(ids.size||!insertions.length)throw Error('Unresolved block instances in the scene.');
  return (device:Row)=>{
    const parents=new Map([...tree(required(device,'scene'))].map(p=>[p.identifier,p]));
    const layers=children(required(device,'layers'));
    for(const {parent,row,index} of insertions){
      const target=parents.get(parent);
      if(!target||index>children(target).length)throw Error('Missing parent for '+row.name+'.');
      const matches=layers.filter(n=>n.identifier===row.layerIdentifier||n.name===row.layerIdentifier);
      if(matches.length!==1)throw Error('Unknown or ambiguous layer on '+row.name+'.');
      (target.children??=[]).splice(index,0,{...row,layerIdentifier:matches[0].identifier});
    }
  };
}

const hostFlags=['FaceTracker96','VariadicMath','SyncDomApis','JavaScriptScripting','JavaScript','VisualShaders',
  'Blocks','ComponentEvaluation','FaceExtraction','Instruction','AutomaticInstructions','DeviceMotion'];
function hostManifest(base:Row,source:Row){
  const caps:Row[]=base.capabilities.filter((cap:Row)=>!['faceTracker3D','skinSmoothing','pbrMaterial','imageBasedLighting','particleSystem'].includes(cap.name));
  if(source.effectUsesInstruction){
    if(source.effectUsesDynamicInstructions||source.instructionTokens?.length)throw Error('Cannot yet emit dynamic instruction tokens.');
    const config:Row={dynamic:{tokens:[]}};
    for(const key of ['Face','Hand','Person','Body','Image']){
      const prefix='instructionFind'+(key==='Image'?'AnImage':key);
      config['find'+key]={frontCameraEnabled:source[prefix+'FrontCameraEnabled'],backCameraEnabled:source[prefix+'BackCameraEnabled']};
    }
    caps.push({name:'instruction',config});
  }
  const order=source.effectUsesDeviceMotion?
    ['DeviceMotion','FaceTracker96','SkinSmoothing','ComponentEvaluation','PBRMaterial','VisualShaders','ImageBasedLighting','ParticleSystem']:
    ['FaceTracker96','ComponentEvaluation','VisualShaders','ImageBasedLighting','ParticleSystem','PBRMaterial','SkinSmoothing'];
  for(const key of [...order,'JavaScriptScripting','FaceTracker3D','Blocks','SyncDomApis','VariadicMath']){
    const name=key==='FaceTracker96'?'exposeFaceTracker96':key==='PBRMaterial'?'pbrMaterial':key[0].toLowerCase()+key.slice(1);
    if(source['effectUses'+key])caps.push({name});
  }
  return {...base,capabilities:caps};
}

// Reuse the ordinary scene writer for the host. Only the compiler input is
// projected. The .arexport embeds the complete saved project, including the
// original port tags, shader editor history and packaged .arblock files.
export async function compileMakeupBlocks(core:CompatibilityCore,project:Project,preview=false):Promise<NativeSparkExport|undefined>{
  if(project.preview.compiled_document||project.source_extension==='arexport'||project.versions.length!==1||![171,178].includes(project.versions[0]))return;
  if(!project.nodes.some(n=>{
    if(n.model!=='consumer_patch_model')return false;
    const sink=JSON.parse(n.properties_json);
    return (sink.objectProperty===11||sink.objectProperty==='diffuse_texture_slot')&&typeof sink.object==='string';
  }))return;
  const saved=core.exportNative(project);
  if(saved.extension!=='arprojpkg')return;
  const files=unzipSync(saved.bytes),roots=Object.keys(files).filter(path=>/^[^/]+\.arproj$/i.test(path));
  if(roots.length!==1)return;
  const key=roots[0],packed=files[key][0]===80&&files[key][1]===75;
  const inner=packed?unzipSync(files[key]):{'main.json':files[key]};
  if(!inner['main.json'])return;
  const text=strFromU8(inner['main.json']);
  const clean=project.nodes.some(n=>n.model==='component_model')?removeDetached(text,files,packed?inner:undefined,key):undefined;
  const doc:Row=JSON.parse(clean??text);
  const blocks=section(doc,'block_documents_model'),defs=blocks&&children(blocks);
  if(doc.version?.prod!==project.versions[0]||!doc.visual_programming||!blocks||defs?.length!==2||
     defs.some(d=>d.modelName!=='block_model'||!d.instances?.length||!d.assetLocator?.endsWith('.arblock'))||
     section(doc,'components_model')?.children?.length)return;
  const split=prepareSplitHost(doc,files);
  if(!split&&(doc.version.prod===178||children(doc).some(c=>c.sectionFileLocation)))return;
  const scripts=required(doc,'scripts_model');
  const active=children(scripts).filter(n=>n.modelName!=='script_bridging_variables_model'||children(n).length);
  if(active.length>1||active.some(n=>n.modelName!=='script'||n.excludeDuringExport||!n.assetLocator?.endsWith('.js')))return;
  const script=active.length?checked(files,active[0]):undefined;
  // A license-only .js is inert. Don't drop or try to execute user scripts.
  if(script&&strFromU8(script).replace(/\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g,'').trim())return;
  const graph=makeupHostComponents(core,project);
  const internals=defs.map(def=>{
    const block=core.import(checked(files,def,!!split),'block.arprojpkg');
    return legacyMakeupComponents(block);
  });
  const restore=detachInstances(split?.scene??required(doc,'scene'),defs);
  const restoreSlots=split?undefined:prepareMakeupSlots(doc);
  if(!split)delete doc.visual_programming;
  delete blocks.children;
  delete scripts.children;
  const manifest=required(doc,'manifest'),source={...manifest};
  for(const flag of hostFlags)manifest['effectUses'+flag]=false;
  const smoothing=new Map<string,number>(),retouch=split?.retouchTextureIds??new Set<string>();
  if(!split)for(const m of children(required(doc,'materials')))if(m.modelName==='retouchingMaterial'){
    const value=m.smoothingFactor;
    if(!Number.isFinite(value)||value<0||value>1)throw Error('Invalid smoothing factor on '+m.name+'.');
    smoothing.set(m.identifier,value);retouch.add(m.diffuseTextureName);m.smoothingFactor=0;
  }
  const textures=required(doc,'textures'),refs=children(textures);
  const all=refs.map(t=>t.sectionFileLocation?decode(files[t.sectionFileLocation]):t);
  const extra=all.filter(t=>t.modelName==='texture'&&!retouch.has(t.identifier)&&(!split||!t.exportConfigurations?.length));
  const images=await Promise.all(extra.map(n=>hostImage(core,files,n)));
  textures.children=refs.filter((n,i)=>!extra.includes(all[i]));
  split?.finish();
  inner['main.json']=encode(doc);
  files[key]=packed?zipSync(inner,{level:1}):inner['main.json'];
  const shell=await compileSavedProject({...saved,bytes:zipSync(files,{level:1})},project.name);
  const archive=unzipSync(shell.bytes),header=JSON.parse(strFromU8(archive['export.json']));
  const profiles={} as Record<typeof targets[number],Files>;
  const mobile=preview?[]:await encodeLegacyMobileImages(images);
  const prototypes=[];
  for(const [i,def] of defs.entries()){
    const components=internals[i];
    const versions=preview?{basic:previewLegacyBlockScene(core,files,def.assetLocator,components)}:
      await compileLegacyBlockScene(core,files,def.assetLocator,components);
    prototypes.push({def,versions,shaders:components.some(c=>c.type.startsWith('builtin.shaders.'))});
  }
  for(const target of targets){
    if(preview&&target!=='basic')continue;
    const members:Files=profiles[target]=unzipSync(archive[header.files[target]]);
    const out=decode(members['main.json']),base=decode(members['manifest.json']);
    members['manifest.json']=encode(hostManifest(base,source));
    split?.restore(out,members,target);
    restore(out);
    required(out,'components').children=graph;
    required(out,'blockPrototypes').children=prototypes.map(({def,versions,shaders})=>{
      const {document,assets}=('pvr' in versions?versions[target]:versions.basic),data=encode(document),stem=digest(data);
      Object.assign(members,assets);
      members[stem+'.json']=data;
      const caps=['deviceMotion','componentEvaluation',...(shaders?['visualShaders']:[]),'blocks',...(shaders?['variadicMath']:[])];
      members[stem+'-manifest.json']=encode({version:1,requiredSdkVersion:'171.0',capabilities:caps.map(name=>({name})),additionalEnabledChanges:[]});
      return {modelName:'blockPrototype',name:def.name,identifier:def.identifier,fileName:stem+'.json'};
    });
    for(const m of children(required(out,'materials'))){
      const value=smoothing.get(m.identifier);
      if(value)m.skinSmoothingFactor=value;
    }
    const compiled=required(out,'textures');
    const byId=new Map(children(compiled).map(t=>[t.identifier,t]));
    for(const [i,t] of extra.entries()){
      const raw=target==='basic'?images[i].bytes:mobile[i][target],fileName=digest(raw)+(target==='basic'?'.png':'.ktx');
      members[fileName]=raw;
      byId.set(t.identifier,{modelName:'texture',identifier:t.identifier,name:t.name,fileName,originalWidth:t.width,originalHeight:t.height});
    }
    compiled.children=all.filter(t=>t.modelName!=='environment_texture_model').map(t=>{
      const row=byId.get(t.identifier);
      if(!row)throw Error('Unresolved block host texture '+t.name+'.');
      return row;
    });
    restoreSlots?.(out);
    if(script){
      const fileName=digest(script)+'.js';
      members[fileName]=script;
      required(out,'script').fileName=fileName;
    }
    for(const modelName of ['blockInputs','blockOutputs'])if(!section(out,modelName))
      out.children.splice(out.children.indexOf(required(out,'scene')),0,{modelName,children:[]});
    members['main.json']=encode(out);
  }
  const bytes=preview?zipSync({
    'export.json':encode({...header,files:{basic:header.files.basic}}),
    [header.files.basic]:zipSync(profiles.basic,{level:0})
  },{level:0}):writeEffectProfiles(header,saved.bytes,profiles,Date.now());
  if(bytes.byteLength>64*1024*1024)throw Error('Generated effect exceeds the 64 MiB Studio export limit.');
  return {extension:'arexport',bytes,sha256:bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))};
}
