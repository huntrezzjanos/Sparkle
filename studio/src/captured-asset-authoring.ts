import {zipSync} from 'fflate';
import {md5} from '@noble/hashes/legacy';
import {bytesToHex} from '@noble/hashes/utils';
import type {CompatibilityCore, Project} from './core';
import {mainSourceScene} from './source-scene';
import {applyAssetPackage} from './native-asset-package';
import defaults from './captured-asset-defaults.json';

export type AssetPreset = keyof typeof defaults;
type RecordNode={modelName:string;identifier:string;name?:string;assetLocator?:string;assetDataHash?:string;children?:RecordNode[]};
const encoder=new TextEncoder();
const nodeId=/[a-zA-Z_][a-zA-Z_0-9]*:\d+-[0-9a-f-]{36}/gi;
export function createCapturedAsset(core:CompatibilityCore, project:Project, kind:AssetPreset) {
  const owner=mainSourceScene(project)?.owner;
  if(!owner)throw Error('Open an editable Spark project first.');
  const preset=defaults[kind];
  const ids=new Map<string,string>();
  const raw=preset.node.replace(nodeId, old=>{
    if(!ids.has(old))ids.set(old,old.slice(0,old.indexOf(':')+1)+'1-'+crypto.randomUUID());
    return ids.get(old)!;
  });
  const record: RecordNode=JSON.parse(raw);
  const rootNodes=project.nodes.filter(n=>n.document===owner.document);
  const section=rootNodes.find(n=>n.parent===owner.id&&n.model===preset.parent);
  const taken=new Set(rootNodes.map(n=>n.name.toLowerCase()));
  const paths=new Set([...project.asset_candidates,...rootNodes.flatMap(n=>{
    const locator=JSON.parse(n.properties_json).assetLocator;
    return typeof locator==='string'?[locator]:[];
  })].map(path=>path.toLowerCase().replaceAll('\\','/')));
  let index=0,filename='',label='';
  const stem=kind==='javascript'||kind==='typescript'?'script':(record.name||kind).replace(/\d+$/,'');
  do{
    label=kind==='shader'?(index?stem+index:stem):stem+index;
    if(kind==='block') filename='blocks/'+label+'/'+label+'.arblock';
    else if(kind==='shader') filename='shaders/'+label+'.sca';
    else if(kind==='javascript'||kind==='typescript')filename='scripts/script'+(index?'('+index+')':'')+(kind==='javascript'?'.js':'.ts');
    if(!taken.has(label.toLowerCase())&&(!filename||!paths.has(filename.toLowerCase())))break;
    index++;
  }while(true);
  record.name=label;
  let payload:Uint8Array|undefined;
  if(kind==='block'){
    const native=defaults.block.source;
    const old=/document:\d+-([a-f\d-]{36})/i.exec(native)?.[1];
    if(!old)throw Error('Invalid stock block document.');
    const fresh=crypto.randomUUID();
    const document=encoder.encode(native.replaceAll(old,fresh).replaceAll(old.replaceAll('-',''),fresh.replaceAll('-','')));
    payload=zipSync({'main.json':document},{level:6});
    record.assetDataHash=bytesToHex(md5(document));
  } else if(kind==='shader'||kind==='javascript'||kind==='typescript')payload=encoder.encode(defaults[kind].source);
  if(payload){
    record.assetLocator=filename;
    if(kind!=='block')record.assetDataHash=bytesToHex(md5(payload));
  }
  let child=JSON.stringify(record);
  // The shader's native 64-bit compiler hash must cross the JS boundary as text.
  const hash=raw.match(/"wordsHash":-?\d+/)?.[0];
  if(hash)child=child.replace(/"wordsHash":-?\d+/,hash);
  const children=section?'['+child+']':'[{"modelName":'+JSON.stringify(preset.parent)+',"identifier":'+JSON.stringify(preset.parent+':1-'+crypto.randomUUID())+',"children":['+child+']}]';
  const parent=section||owner;
  const change={document:parent.document,pointer:parent.pointer,properties_json:'{}',append_children_json:children};
  const edits=[change as import('./core').ProjectEdit];
  const flags:Partial<Record<AssetPreset,string[]>>={block:['effectUsesBlocks'],shader:['effectUsesShaderCode'],animation:['effectUsesAnimationPlaybackController'],
    javascript:['effectUsesJavaScript','effectUsesJavaScriptScripting'],typescript:['effectUsesJavaScript','effectUsesJavaScriptScripting','effectUsesTypeScript']};
  const manifest=mainSourceScene(project)?.manifest;
  if(manifest&&flags[kind])edits.push({document:manifest.document,pointer:manifest.pointer,properties_json:JSON.stringify(Object.fromEntries(flags[kind]!.map(key=>[key,true])))});
  return applyAssetPackage(core,project,edits,payload?{[filename]:payload}:{},record.identifier);
}

