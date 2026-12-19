import type {Project} from './core';
import {sha256} from '@noble/hashes/sha2';
import {hexToBytes,bytesToHex} from '@noble/hashes/utils';
import {unzipSync} from 'fflate';

type RecordRow=Record<string,any>;
type Antialias={sharpness:number;threshold:number};
const modules=new Map([
  ['sparkShaderCode11347050244107763963','c53990cfc5fd6d6fbd65cef724ad0f4fe8f455347d40256d1d2332faca47be83'],
  ['sparkShaderCode3095884152807579636','6388ff43b06f694518a6a3fe72ee3678b84cd37e0d7524bc665490e9e7d05738']
]);
const cache=new WeakMap<Project,Antialias|undefined>();

function unique<T>(rows:T[],matches:(row:T)=>boolean){
  const found=rows.filter(matches);
  return found.length===1?found[0]:undefined;
}
function knownBytecode(project:Project,module:string){
  const digest=modules.get(module),pkg=project.package;
  if(!digest||!pkg)return false;
  const name=module+'.spv',replacement=pkg.added_files?.[name];
  let bytes:Uint8Array|undefined;
  if(replacement!==undefined){
    if(replacement.length!==5992*2)return false;
    bytes=hexToBytes(replacement);
  }else{
    let archive=hexToBytes(pkg.archive_hex);
    if(pkg.source_member){
      const member=pkg.source_member;
      archive=unzipSync(archive,{filter:f=>f.name===member&&f.originalSize<=256*1024*1024})[member];
      if(!archive)return false;
    }
    bytes=unzipSync(archive,{filter:f=>f.name===name&&f.originalSize===5992})[name];
  }
  return !!bytes&&bytesToHex(sha256(bytes))===digest;
}
function resolve(project:Project):Antialias|undefined{
  const doc=project.preview.compiled_document;
  if(!doc)return;
  const nodes=project.nodes.filter(n=>n.document===doc);
  const root=unique(nodes,n=>n.pointer==='');
  if(!root)return;
  const fields=JSON.parse(root.properties_json);
  if(!fields.finalRenderPassIdentifier)return;
  function section(name:string):RecordRow[]{
    const group=unique(nodes,n=>n.parent===root!.id&&n.model===name);
    return group?nodes.filter(n=>n.parent===group.id).map(n=>JSON.parse(n.properties_json)):[];
  }
  const passes=section('renderPasses');
  const final=unique(passes,r=>r.identifier===fields.finalRenderPassIdentifier);
  if(final?.modelName!=='processorRenderPass'||final.sizingMode!=='screen'||final.width!==1||final.height!==1)return;
  const material=unique(section('materials'),m=>m.identifier===final.materialIdentifier);
  if(material?.modelName!=='composedMaterial'||material.blendMode!=='replace')return;
  const components=section('components');
  const params=(c:RecordRow)=>JSON.parse(c.parameters);
  const sink=unique(components,c=>c.type==='builtin.shaders.processorColorSlot'&&
    params(c).materialId===material.identifier&&params(c).textureSlotName==='color');
  function connected(node:RecordRow|undefined,input:string,type:string,output:string){
    if(!Array.isArray(node?.inputs))return;
    const port=unique<RecordRow>(node.inputs,p=>p?.name===input);
    const link=port?.connection;
    if(link?.modelName!=='connection'||link.portName!==output)return;
    const source=unique(components,c=>c.identifier===link.componentIdentifier);
    return source?.type===type?source:undefined;
  }
  const call=connected(sink,'in0','builtin.shaders.code','0');
  if(!call||call.inputs.length!==3||sink?.inputs.length!==1)return;
  const shader=params(call),module=shader.moduleName;
  if(!modules.has(module)||JSON.stringify(shader.inputsType)!=='[18,0,0]'||JSON.stringify(shader.outputsType)!=='[15]')return;
  const asset=unique(section('shaderCodes'),s=>s.identifier===shader.dataModelIdentifier);
  const port=asset?.interfaces?.[0];
  if(asset?.fileName!==module+'.spv'||asset.interfaces?.length!==1||port?.functionName!==module||
    JSON.stringify(port.inputNames)!=='["Texture","EdgeSharpness","EdgeThreshold"]')return;
  const texture=connected(call,'0','builtin.renderPass.texture','out0');
  if(!texture)return;
  const textureId=params(texture).textureId;
  const scene=unique(passes,r=>r.textureOutputIdentifier===textureId);
  if(scene?.modelName!=='sceneRenderPass'||scene.width!==1||scene.height!==1||scene.sizingMode!=='screen'||
    scene.colorTextures?.length!==1||scene.colorTextures[0].outputTextureIdentifier!==textureId||scene.tags?.length)return;
  if(!section('scene').some(n=>n.identifier===scene.sceneNodeIdentifier)||
    !unique(section('textures'),n=>n.identifier===scene.backgroundIdentifier&&n.modelName==='cameraTexture'))return;
  function constant(input:string){
    const source=connected(call,input,'builtin.constantScalarSignal','signal');
    if(source&&!source.inputs?.length)return params(source).value;
  }
  const sharpness=constant('1'),threshold=constant('2');
  if(!Number.isFinite(sharpness)||!Number.isFinite(threshold)||!knownBytecode(project,module))return;
  return {sharpness,threshold};
}

export function compiledAntialias(project:Project):Antialias|undefined{
  if(cache.has(project))return cache.get(project);
  let result:Antialias|undefined;
  try{result=resolve(project);}catch{/* An incomplete archive cannot establish the active shader. */}
  cache.set(project,result);
  return result;
}
