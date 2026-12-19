import {modify,applyEdits} from 'jsonc-parser';
import {bytesToHex} from '@noble/hashes/utils';
import {md5} from '@noble/hashes/legacy';
import {unzipSync,zipSync} from 'fflate';
import type {CompatibilityCore,Project} from './core';
import {nativeSideEffectModule} from './native-script-module';
import {readScriptSource,saveScriptSource} from './script-source-authoring';
import {writeSparkExport} from './spark-export-zip.mjs';
import {editMember} from './scene-edit';
import type {SceneNode} from './core';
import type {faceMotionGraph} from './landmark-export';

const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
// Native manifest names from manifest_property_rules.rs. Preserve the
// project's declared flags, even when its current source no longer imports
// the module. Newly edited imports need the same flags in each device.
const scriptCapabilities:Record<string,string>={
  effectUsesJavaScriptScripting:'javaScriptScripting',
  effectUsesDiagnosticsScriptingModule:'diagnosticsScriptingModule',
  effectUsesSceneScriptingModule:'sceneScriptingModule',
  effectUsesTexturesScriptingModule:'texturesScriptingModule',
  effectUsesReactiveScriptingModule:'reactiveScriptingModule',
  effectUsesJavascriptToPatchesBridging:'javascriptToVisualProgrammingBridging',
  effectUsesSyncDomApis:'syncDomApis',
};

type VectorGraph=NonNullable<ReturnType<typeof faceMotionGraph>>;
async function vectorBase(core:CompatibilityCore,project:Project,source:string,program:Uint8Array,locator:string,flags:string[],variables:SceneNode[]){
  if(!variables.length||variables.some(v=>JSON.parse(v.properties_json).type!==4)||
    !flags.includes('effectUsesJavascriptToPatchesBridging'))return;
  const {vectorOutputNames,vectorTargets}=await import('./script-vector-patches');
  const {faceMotionGraph}=await import('./landmark-export');
  const outputs=vectorOutputNames(project,source,program);
  if(!outputs||outputs.size!==variables.length||!variables.every(v=>outputs.has(v.name)))return;
  const graph=faceMotionGraph(project,outputs);
  if(!graph||!graph.scriptTargets.size)return;
  const targets=vectorTargets(graph.rows);
  if(targets.size!==graph.scriptTargets.size||[...graph.scriptTargets].some(([id,name])=>targets.get(id)!==name)||
    new Set(targets.values()).size!==outputs.size)return;
  const saved=core.exportNative(project);
  const outer=unzipSync(saved.bytes),files=Object.keys(outer).filter(file=>/^[^/]+\.arproj$/i.test(file));
  if(files.length!==1||!Object.hasOwn(outer,locator)||!/^scripts\/[^/]+\.js$/i.test(locator))return;
  const inner=unzipSync(outer[files[0]]),text=decoder.decode(inner['main.json']),doc=JSON.parse(text);
  if(!doc.usingPatchesV2||!Array.isArray(doc.visual_programming?.patches)||!Array.isArray(doc.children))return;
  const slots=(model:string)=>doc.children.map((n:{modelName:string},i:number)=>n.modelName===model?i:-1).filter((i:number)=>i>=0);
  const scripts=slots('scripts_model'),manifest=slots('manifest');
  if(scripts.length!==1||manifest.length!==1)return;
  const items=doc.children[scripts[0]].children;
  const declarations=items.filter((n:SceneNode&{modelName:string})=>n.modelName==='script_bridging_variables_model');
  if(items.length!==2||declarations.length!==1||items.find((i:{modelName:string})=>i.modelName==='script')?.assetLocator!==locator)return;
  // Compile geometry independently. Only this temporary package omits the
  // script and graph. All three profiles get their verified executable,
  // components and flags, and the outer archive embeds the original bytes.
  let copy=text;
  const update=(path:(string|number)[],v:unknown)=>{copy=applyEdits(copy,modify(copy,path,v,{}));};
  update(['visual_programming'],{graphs:[],patches:[],connections:[]});
  update(['children',scripts[0],'children'],[{identifier:declarations[0].identifier,modelName:'script_bridging_variables_model'}]);
  for(const key of ['effectUsesJavaScript',...flags,'effectUsesVariadicMath','effectUsesComponentEvaluation','effectUsesFacialGestureRecognition'])
    if(doc.children[manifest[0]][key])update(['children',manifest[0],key],false);
  inner['main.json']=encoder.encode(copy);outer[files[0]]=zipSync(inner,{level:1});delete outer[locator];
  const base=core.import(zipSync(outer,{level:1}),project.name+'.arprojpkg');
  if(base.nodes.some(n=>n.model==='script'||n.model==='script_read_variable_patch_model'))return;
  return {graph,base};
}

function removeUnusedDeclarations(core:CompatibilityCore,project:Project,bridge:SceneNode,variables:SceneNode[]){
  if(!variables.length)return project;
  const references=new Map<string,number>();
  for(const node of [bridge,...variables]){
    if(!node.identifier||references.has(node.identifier))return;
    references.set(node.identifier,0);
  }
  function count(value:unknown){
    if(typeof value==='string'&&references.has(value))references.set(value,references.get(value)!+1);
    else if(value&&typeof value==='object')for(const child of Object.values(value))count(child);
  }
  for(const doc of Object.values(project.source_documents))count(JSON.parse(doc.original_json));
  if([...references.values()].some(hits=>hits!==1))return;
  const source=core.exportNative(project);
  const pointer=bridge.pointer.slice(1).split('/').map(part=>/^\d+$/.test(part)?Number(part):part);
  const bytes=editMember(source,project,bridge.document,raw=>{
    const text=decoder.decode(raw);
    const row=pointer.reduce<any>((current,key)=>current?.[key],JSON.parse(text));
    if(row?.identifier!==bridge.identifier||row.modelName!=='script_bridging_variables_model'||
      Object.keys(row).some(k=>!['modelName','identifier','children'].includes(k))||
      !Array.isArray(row.children)||row.children.length!==variables.length||
      row.children.some((record:Record<string,unknown>)=>record.modelName!=='script_patch_read_variable_model'||
        typeof record.name!=='string'||![4,5].includes(Number(record.type))||
        !references.has(String(record.identifier))||Object.keys(record).some(k=>!['modelName','identifier','name','type'].includes(k))))
      throw Error('Unverified script bridge declaration.');
    return encoder.encode(applyEdits(text,modify(text,[...pointer,'children'],undefined,{})));
  });
  const normalized=core.import(bytes,project.name+'.arprojpkg');
  normalized.name=project.name;
  return normalized;
}

/** Preserve the complete editable project and put the native executable and
 * any verified script-to-scene signal connections in each device profile. */
export async function compileNativeScriptEffect(core:CompatibilityCore,project:Project){
  if(project.preview.compiled_document||project.source_extension!=='arprojpkg'||!project.package||
    project.versions.length!==1||![171,178,181].includes(project.versions[0]))return;
  const root=project.package.root_document;
  const scripts=project.nodes.filter(n=>n.model==='script');
  const sections=project.nodes.filter(n=>n.model==='scripts_model'&&n.document===root);
  if(scripts.length!==1||sections.length!==1||scripts[0].parent!==sections[0].id)return;
  const bridge=project.nodes.filter(n=>n.parent===sections[0].id&&n.model==='script_bridging_variables_model');
  if(bridge.length!==1||project.nodes.some(n=>n.model==='script_write_variable_patch_model'))return;
  const connected=project.nodes.some(n=>n.model==='script_read_variable_patch_model');
  const variables=project.nodes.filter(n=>n.parent===bridge[0].id);
  if(variables.some(n=>n.model!=='script_patch_read_variable_model'))return;
  const manifest=project.nodes.find(n=>n.document===root&&n.model==='manifest');
  if(!manifest)return;
  const flags=JSON.parse(manifest.properties_json);
  if(flags.effectUsesJavaScript!==true||flags.effectUsesJavaScriptScripting!==true||
    Object.entries(flags).some(([name,value])=>value===true&&/(scrip|nativeui)/i.test(name)&&
      name!=='effectUsesJavaScript'&&!Object.hasOwn(scriptCapabilities,name)))return;
  const node=scripts[0],properties=JSON.parse(node.properties_json);
  if(properties.excludeDuringExport||properties.excludeFromPackage||typeof properties.assetDataHash!=='string')return;
  const location=readScriptSource(core,project,node);
  if(!/\.js$/i.test(location.locator)||location.source.startsWith('\uFEFF')||
    bytesToHex(md5(encoder.encode(location.source)))!==properties.assetDataHash.toLowerCase())return;
  const program=nativeSideEffectModule(location.source);
  const moduleFlags=program.modules.filter(name=>!connected||!['FaceTracking','Patches'].includes(name)).map(name=>'effectUses'+name+'ScriptingModule');
  if(moduleFlags.some(key=>!Object.hasOwn(scriptCapabilities,key)))return;
  const flagsToEmit=Object.keys(scriptCapabilities).filter(key=>flags[key]===true);
  let normalized:Project,graph:VectorGraph|undefined;
  if(connected){
    if(program.modules.includes('FaceTracking')&&!flags.effectUsesFaceTracker)return;
    const result=await vectorBase(core,project,location.source,program.bytes,location.locator,flagsToEmit,variables);
    if(!result)return;
    normalized=result.base;graph=result.graph;
  }else{
    const shell=saveScriptSource(core,project,node,'// Executable is compiled separately.');
    const base=removeUnusedDeclarations(core,shell,bridge[0],variables);
    if(!base)return;
    normalized=core.edit(base,manifest.id,JSON.stringify(Object.fromEntries(
      ['effectUsesJavaScript',...flagsToEmit].map(key=>[key,false])
    )));
  }
  const compiled=await core.compileEffect(normalized);
  const filename=bytesToHex(md5(program.bytes))+'.js';
  const source=core.exportNative(project),now=new Date();
  const stamp=[now.getFullYear(),now.getMonth()+1,now.getDate(),now.getHours(),now.getMinutes(),now.getSeconds()];
  const additions=[...new Set([...flagsToEmit,...moduleFlags].map(key=>scriptCapabilities[key]).concat([...(graph?.capabilities??[])]))];
  const bytes=writeSparkExport(compiled.bytes,{},stamp,stamp,undefined,false,{
    source,assets:{[filename]:{data:program.bytes,locator:location.locator}},
    capabilities:(current:string[])=>[...new Set([...current,...additions])],
    manifest:(raw:Uint8Array)=>{
      const text=decoder.decode(raw),doc=JSON.parse(text);
      if(!Array.isArray(doc.capabilities))throw Error('The native profile lacks capability metadata.');
      let result=text;
      for(const name of additions)if(!doc.capabilities.some((c:{name:string})=>c.name===name))
        result=applyEdits(result,modify(result,['capabilities',-1],{name},{}));
      return encoder.encode(result);
    },
    playback:(raw:Uint8Array)=>{
      const text=decoder.decode(raw),doc=JSON.parse(text);
      const slots=doc.children.filter((child:{modelName:string})=>child.modelName==='script');
      if(slots.length!==1||Object.keys(slots[0]).length!==1)throw Error('The native profile has no unique empty script slot.');
      if(graph){
        const components=doc.children.filter((c:{modelName:string})=>c.modelName==='components');
        if(components.length!==1||components[0].children?.length)throw Error('The script has a conflicting device patch graph.');
        const pending=doc.children.filter((c:{modelName:string})=>c.modelName==='scene'),seen=new Set<string>();
        while(pending.length){
          const n=pending.pop();
          if(graph.objects.has(n.identifier)){
            if(seen.has(n.identifier))throw Error('Ambiguous device patch target.');
            seen.add(n.identifier);
          }
          if(n.children)pending.push(...n.children);
        }
        if(seen.size!==graph.objects.size)throw Error('A script or patch target is missing from the device scene.');
        slots[0].fileName=filename;components[0].children=graph.rows;
        return encoder.encode(JSON.stringify(doc));
      }
      return encoder.encode(applyEdits(text,modify(text,['children',doc.children.indexOf(slots[0]),'fileName'],filename,{})));
    }
  });
  return {extension:'arexport' as const,bytes,sha256:bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))};
}
