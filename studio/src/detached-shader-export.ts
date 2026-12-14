import type {CompatibilityCore,Project,NativeSparkExport} from './core';
import {strToU8,zipSync} from 'fflate';
import {modify,applyEdits} from 'jsonc-parser';
import {recoveryMembers} from './export-playback';
import {wrapUpdatedProfiles} from './recovered-profiles';
import {suggestedStem} from './studio-save';
import {bytesToHex} from '@noble/hashes/utils';
import {md5} from '@noble/hashes/legacy';

type Row={modelName:string;identifier:string;children?:Row[];[key:string]:any};
const read=new TextDecoder('utf-8',{fatal:true});
const members=(b:Uint8Array)=>recoveryMembers(new Blob([b as BlobPart]));
const constants=new Set(['builtin.constantScalarSignal','builtin.constantVec2Signal','builtin.constantVec3Signal',
  'builtin.constantVec4Signal','builtin.constantStringSignal','builtin.shaders.texture']);
const operators=new Set([
  '2DPointPack','pointPack','matrixPack3','binaryScalarAddOperator','binaryScalarAtanOperatorV2',
  'binaryScalarDivOperator','binaryScalarMulOperator','binaryScalarSubOperator','mathArcCos','mathClamp',
  'mathDot','mathFromRange','mathMax','mathMin','mathMix','mathNormalize','mathPow','mathSmoothStep',
  'mathSqrt','mathStep','mathToRange','shaderAttribute','shaderUniform','shaders.blend','shaders.fallback',
  'shaders.fragmentStage','shaders.textureSampler','shaders.vectorSwizzler'
].map(k=>'builtin.'+k));

// The old editor retained component graphs for deleted shader assets alongside
// the actual visual_programming graph. In native device profiles the detached
// color sink and all its component IDs disappear. Never discard a live graph,
// an unknown (possibly stateful) operator, or an unresolved edge.
function detachedIds(section:Row){
  const ids=new Set<string>(),references=new Set<string>(),owners=new Set<string>(),sinks=new Set<string>();
  const outputs=new Map<string,string>(),edges:[string,string][]=[];
  const take=(n:Row)=>{
    if(typeof n.identifier!=='string'||!n.identifier||ids.has(n.identifier))return false;
    ids.add(n.identifier);references.add(n.identifier);return true;
  };
  if(!take(section)||!Array.isArray(section.children)||!section.children.length)return;
  for(const n of section.children){
    if(n.modelName!=='component_model'||!take(n)||!Array.isArray(n.children)||n.children.length!==2)return;
    const inputs=n.children.find(c=>c.modelName==='input_ports_model');
    const ports=n.children.find(c=>c.modelName==='output_ports_model');
    if(!inputs||!ports||!take(inputs)||!take(ports))return;
    const ins=inputs.children??[],outs=ports.children??[];
    if(!Array.isArray(ins)||!Array.isArray(outs))return;
    if(typeof n.canvasIdentifier!=='string'||!n.canvasIdentifier||typeof n.name!=='string'||!n.name)return;
    references.add(n.canvasIdentifier);references.add(n.name);
    if(!n.dataModelIdentifier){
      if(n.propertyIdentifier||!constants.has(n.type)||ins.length||outs.length!==1)return;
    }else{
      const owner=n.dataModelIdentifier;
      if(typeof owner!=='string'||!/^composedMaterial:[A-Za-z0-9_-]+$/.test(owner))return;
      owners.add(owner);references.add(owner);
      if(n.type==='builtin.shaders.colorSlot'){
        if(n.propertyIdentifier!=='shaderColorSlot'||ins.length!==1||outs.length)return;
        sinks.add(owner);
      }else if(n.propertyIdentifier!=='shaderAssetPatch'||!operators.has(n.type)||outs.length!==1)return;
    }
    for(const port of outs){
      if(port.modelName!=='output_port_model'||!take(port)||port.children?.length)return;
      outputs.set(port.identifier,n.identifier);
    }
    for(const port of ins){
      if(port.modelName!=='input_port_model'||!take(port)||port.children?.length)return;
      edges.push([port.connectedOutputPortIdentifier,n.identifier]);
    }
  }
  if(!owners.size||owners.size!==sinks.size)return;
  // Require a closed, acyclic graph. Isolated constants and unused outputs
  // occur in the editor even when all material sinks have been deleted.
  const deps=new Map<string,number>(),users=new Map<string,string[]>();
  for(const [output,consumer] of edges){
    const producer=outputs.get(output);if(!producer)return;
    const list=users.get(producer)??[];list.push(consumer);users.set(producer,list);
    deps.set(consumer,(deps.get(consumer)??0)+1);
  }
  const ready=section.children.map(c=>c.identifier).filter(id=>!deps.has(id));
  for(let i=0;i<ready.length;i++)for(const id of users.get(ready[i])??[]){
    const left=deps.get(id)!-1;deps.set(id,left);if(!left)ready.push(id);
  }
  if(ready.length===section.children.length)return references;
}

/** Edit only the component array. In particular, JSON.stringify on the entire
 * document would truncate integer port tags larger than Number.MAX_SAFE_INTEGER. */
export function withoutDetachedShader(text:string,otherDocuments:Iterable<string>){
  const root=JSON.parse(text);
  if(root?.modelName!=='document'||![171,178].includes(root.version?.prod)||!Array.isArray(root.children))return;
  const sections:Row[]=root.children.filter((c:Row)=>c.modelName==='components_model');
  if(sections.length!==1)return;
  const section=sections[0],references=detachedIds(section);
  if(!references)return;
  const outside=JSON.stringify({...root,children:root.children.filter((c:Row)=>c!==section)});
  const used=(s:string)=>{
    for(const id of references)if(s.includes(id))return true;
    return false;
  };
  if(used(outside))return;
  for(const document of otherDocuments)if(used(document))return;
  const index=root.children.indexOf(section);
  const clean=applyEdits(text,modify(text,['children',index,'children'],undefined,{}));
  if(!Object.hasOwn(JSON.parse(clean).children[index],'children'))return clean;
}

type Files=Record<string,Uint8Array>;
type Projection=(text:string,files:Files,inner:Files|undefined,root:string)=>string|undefined;
async function compileCopy(core:CompatibilityCore,project:Project,projectSource:Projection){
  if(project.preview.compiled_document||project.source_extension==='arexport'||project.versions.length!==1||
     ![171,178,181].includes(project.versions[0]))return;
  const saved=core.exportNative(project);
  if(saved.extension!=='arprojpkg'&&saved.extension!=='arproj')return;
  const files=saved.extension==='arprojpkg'?await members(saved.bytes):{[suggestedStem(project.name)+'.arproj']:saved.bytes};
  const roots=Object.keys(files).filter(k=>/^[^/]+\.arproj$/i.test(k));
  if(roots.length!==1)return;
  const key=roots[0],packed=files[key][0]===80&&files[key][1]===75;
  const inner=packed?await members(files[key]):undefined;
  const main=inner?inner['main.json']:files[key];if(!main)return;
  // Keep the artist's full saved package, including the original patch assets
  // and detached graphs, as the recoverable project in the finished .arexport.
  let original:NativeSparkExport=saved;
  if(saved.extension==='arproj'){
    const bytes=zipSync(files,{level:1});
    const sha256=bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)));
    original={extension:'arprojpkg',bytes,sha256};
  }
  const clean=projectSource(read.decode(main),files,inner,key);
  if(!clean)return;
  if(inner){inner['main.json']=strToU8(clean);files[key]=zipSync(inner,{level:1});}
  else files[key]=strToU8(clean);
  const projectCopy=core.import(zipSync(files,{level:1}),project.name+'.arprojpkg');
  projectCopy.name=project.name;
  const compiled=await core.compileEffect(projectCopy);
  return wrapUpdatedProfiles(compiled,original);
}

export function removeDetached(text:string,files:Files,inner:Files|undefined,key:string){
  function* others(){
    for(const group of [files,inner??{}])for(const [path,bytes] of Object.entries(group)){
      if(group===inner&&path==='main.json'||path===key||!(/\.(?:material|patches|scene|json|js|ts|arp|arshader|arshadercode)$/i.test(path)))continue;
      if(bytes[0]===80&&bytes[1]===75)continue;
      const raw=read.decode(bytes);
      yield raw;
      if(/^\s*[\[{]/.test(raw)&&!/\.(?:js|ts)$/i.test(path))yield JSON.stringify(JSON.parse(raw));
    }
  }
  const clean=withoutDetachedShader(text,others());
  // Normalize any verified JSON libraries in the same compiler pass. Loading
  // a large scene a second time just to check a library is expensive.
  if(clean)return wrapJsonPatchLibraries(clean,files,inner)??clean;
}

export async function compileDetachedShaderExport(core:CompatibilityCore,project:Project){
  if(!project.nodes.some(n=>n.model==='component_model'))return;
  return compileCopy(core,project,removeDetached);
}

function validPatchLibrary(bytes:Uint8Array){
  let doc;
  try{doc=JSON.parse(read.decode(bytes));}catch{return false;}
  const vp=doc?.visual_programming;
  if(doc?.usingPatchesV2!==true||![171,178,181].includes(doc.version?.prod)||!Array.isArray(doc.objects)||
     doc.objects.length||!Array.isArray(vp?.patches)||!Array.isArray(vp.ports)||!Array.isArray(vp.connections))return false;
  const ids=new Set<string>();
  for(const patch of vp.patches){
    if(!patch||typeof patch.identifier!=='string'||!patch.identifier||ids.has(patch.identifier))return false;
    ids.add(patch.identifier);
  }
  return vp.patches.some((p:Row)=>p.modelName==='patch_group_model')&&
    vp.connections.every((c:Row)=>c?.modelName==='patch_connection_model'&&ids.has(c.fromPatch)&&ids.has(c.toPatch))&&
    vp.ports.every((p:Row)=>p&&ids.has(p.forwardingPatch));
}

// The existing writer validates an editor-only .arp as both MD5-matched
// and ZIP-wrapped, returning the same error for either failure. A V2 .arp
// may be plain JSON. Check the actual digest before wrapping it in the
// older single-member container. Instantiated patches stay in the host.
export function wrapJsonPatchLibraries(text:string,files:Files,inner?:Files){
  const root=JSON.parse(text);
  if(!Array.isArray(root?.children))return;
  const sections:Row[]=root.children.filter((n:Row)=>n.modelName==='patch_assets_model');
  if(sections.length!==1||!Array.isArray(sections[0].children))return;
  const changes=new Map<string,Uint8Array>();
  for(const [i,asset] of sections[0].children.entries()){
    const path=asset.assetLocator;
    if(asset.modelName!=='patch_data_base_model'||typeof path!=='string'||!path.endsWith('.arp')||
       path.split('/').some(part=>!part||part==='.'||part==='..'||/[\\:\0]/.test(part))||
       typeof asset.assetDataHash!=='string'||changes.has(path))return;
    const bytes=files[path];
    if(!bytes||inner?.[path]||files['internal/'+path]||inner?.['internal/'+path]||
       bytesToHex(md5(bytes))!==asset.assetDataHash.toLowerCase())return;
    if(bytes[0]===80&&bytes[1]===75)continue;
    if(!validPatchLibrary(bytes))return;
    const zip=zipSync({[path.split('/').at(-1)!]:bytes},{level:1});
    changes.set(path,zip);
    text=applyEdits(text,modify(text,['children',root.children.indexOf(sections[0]),'children',i,'assetDataHash'],bytesToHex(md5(zip)),{}));
  }
  if(!changes.size)return;
  for(const [path,bytes] of changes)files[path]=bytes;
  return text;
}

export async function compileJsonPatchExport(core:CompatibilityCore,project:Project){
  if(!project.nodes.some(n=>n.model==='patch_data_base_model'))return;
  return compileCopy(core,project,wrapJsonPatchLibraries);
}
