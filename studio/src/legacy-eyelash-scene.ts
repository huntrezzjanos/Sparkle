/** Legacy embedded blocks. A scene instance, its skin palette and
 * the port graph use the same authored IDs even when the GLB is shared. */
import {unzipSync} from 'fflate';
import {md5} from '@noble/hashes/legacy';
import {bytesToHex} from '@noble/hashes/utils';
import type {CompatibilityCore} from './core';
import {glbPrimitiveMaterials} from './glb-surfaces.mjs';
import {encodeLegacyMobileImages} from './legacy-device-images';

type Row=Record<string,any>;
type Files=Record<string,Uint8Array>;
type Profile='basic'|'etc'|'pvr';
type BlockProfile={document:Row;assets:Files};
function finite(value:unknown):number{
  if(typeof value!=='number'||!Number.isFinite(value))throw Error('Invalid numeric block value.');
  return value;
}
function children(n:Row):Row[]{return n.children??[];}
function one(n:Row,model:string):Row{
  const matches=children(n).filter(v=>v.modelName===model);
  if(matches.length!==1)throw Error('Expected one '+model+' in block.');
  return matches[0];
}
function rows(n:Row,model:string):Row[]{
  const list=children(one(n,model));
  if(list.some(v=>!v.identifier)||new Set(list.map(v=>v.identifier)).size!==list.length)
    throw Error('Missing or duplicate identifier in block '+model+'.');
  return list;
}
// The same v80 block appears in v148 and v170 projects. The host SDK owns
// the FBFX group order and port IDs, independently of the saved block SDK.
function blockLayout(outer:Files,version:number){
  if(version!==80&&version!==95)return {splitIds:true,assets:true};
  const hosts=Object.keys(outer).filter(k=>/^[^/]+\.arproj$/i.test(k));
  if(hosts.length>1)throw Error('Ambiguous block project.');
  if(!hosts.length)return {splitIds:version!==80,assets:true};
  const host=outer[hosts[0]];
  const bytes=host[0]===80?unzipSync(host,{filter:f=>f.name==='main.json'})['main.json']:host;
  const sdk=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)).version?.prod;
  if(!Number.isInteger(sdk))throw Error('Missing project version for legacy block.');
  return {splitIds:sdk>=171,assets:sdk!==148};
}
function ports(n:Row,kind:'input'|'output',splitIds:boolean){
  return rows(n,'block_'+kind+'s_model').map(port=>{
    const {identifier,name}=port,info=one(port,'port_value_type_info_model'),{type,value}=port.defaultValue;
    if(port.modelName!=='block_port_model'||!identifier.startsWith('block_port_model:')||info.type!==type||![0,2,3,4].includes(type))
      throw Error('Unsupported block port '+name+'.');
    const modelName=(type===0?'scalar':type===4?'boolean':'vec'+(type+1))+(kind==='input'?'Input':'Output');
    const result:Row={modelName,identifier:splitIds?identifier.replace(/^block_port_model:/,'block_'+kind+'_port_model:'):identifier,name};
    if(type===4){
      if(typeof value!=='boolean'||info.minimumValue||info.maximumValue)throw Error('Invalid Boolean on block port '+name+'.');
      if(value)result.defaultValue=true;
    }else if(type===0){
      if(finite(value)!==0)result.defaultValue=value;
      if(info.minimumValue)result.minValue=finite(info.minimumValue.value);
      if(info.maximumValue)result.maxValue=finite(info.maximumValue.value);
    }else{
      if(!Array.isArray(value)||value.length!==type+1)throw Error('Invalid vector on block port '+name+'.');
      const vector:Row={modelName:'Vector'+value.length};
      value.forEach((v,i)=>{if(finite(v)!==0)vector['xyzw'[i]]=v;});
      result.defaultValue=vector;
    }
    return result;
  });
}

function transform(source:Row){
  const result:Row={modelName:'transform'};
  for(const axis of ['x','y','z']){
    const upper=axis.toUpperCase();
    if(finite(source[axis])!==0)result[axis]=source[axis];
    if(finite(source['r'+axis])!==0)result['rotation'+upper]=source['r'+axis];
    if(finite(source['s'+axis])!==1)result['scale'+upper]=source['s'+axis];
  }
  return result;
}

// The source uses 1-based keys, the compiled mat4 has 0-based identity defaults.
function bindMatrix(source:Row){
  const result:Row={modelName:'mat4'};
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const value=finite(source['m'+(i+1)+(j+1)]);
    if(value!==(i===j?1:0))result['m'+i+j]=value;
  }
  return result;
}

function blockScene(source:Row,primitives:Map<string,number>,materials:Set<string>,layers:Set<string>,splitIds:boolean){
  const root=one(source,'block_root_object_model'),seen=new Set<string>();
  const skeletons=new Map<string,string[]>(),meshes:Row[]=[];
  const kinds=new Map(Object.entries({scene:'scene',block_root_object_model:'sceneObject',sceneObject:'sceneObject',
    '3_d_object_instance_model':'master3_d_object_model',joint:'joint',skeleton:'skeleton',mesh:'mesh'}));
  function scene(n:Row):Row{
    const modelName=kinds.get(n.modelName),id=n.identifier;
    if(!modelName||!id||seen.has(id)||n.cameraVisibility!==3||n.outputVisibility!==3||
       n.castShadow||n.receiveShadow||n.tags?.length||n.renderPassIdentifiers?.length||
       ![undefined,2].includes(n.renderPass)||Object.values(n.animationMask??{}).some(Boolean))
      throw Error('Unsupported block scene object '+(n.name??n.modelName)+'.');
    seen.add(id);
    const out:Row={modelName,identifier:id,transform:transform(n.transform),tags:[],renderPassIdentifiers:[],
      visibility:{modelName:'visibility'},outputVisibility:{modelName:'outputVisibility'},animationMask:{modelName:'animationMask'}};
    let nested=children(n);
    if(n.hidden)out.hidden=true;
    if(n.name!==undefined)out.name=n.name;
    if(n===source){
      // The device tree exists only in the block author's preview.
      nested=nested.filter(v=>v.modelName!=='device');
      if(nested.length!==1)throw Error('Expected a single block root.');
    }else if(n!==root||n.layerIdentifier!==undefined){
      // Early source blocks and their device profiles both omit the root layer.
      if(!layers.has(n.layerIdentifier))throw Error('Unknown block layer on '+n.name+'.');
      out.layerIdentifier=n.layerIdentifier;
    }
    if(n===root){
      if(!id.startsWith('block_root_object_model:'))throw Error('Invalid block root identifier.');
      if(splitIds)out.identifier=id.replace(/^block_root_object_model:/,'block_root_model:');
      nested=nested.filter(v=>!['block_inputs_model','block_outputs_model','block_metadata_model'].includes(v.modelName));
    }
    if(modelName==='skeleton'){
      const joints=n.jointIdentifiers,matrices=n.inverseBindMatrices;
      const jointIds=new Set(nested.filter(v=>v.modelName==='joint').map(v=>v.identifier));
      if(!Array.isArray(joints)||!joints.length||new Set(joints).size!==joints.length||joints.length!==jointIds.size||
         !matrices||Object.keys(matrices).length!==joints.length||joints.some((j,i)=>!jointIds.has(j)||!matrices[i]))
        throw Error('Invalid skeleton or inverse bind matrix in block.');
      // Palette order may be the reverse of scene order.
      out.joints=joints;
      out.inverseBindMatrices=joints.map((_,i)=>bindMatrix(matrices[i]));
      skeletons.set(id,joints);
    }
    if(modelName==='mesh'){
      const surfaces=rows(n,'surfaces');
      if(!surfaces.length||surfaces.length!==primitives.get(n.prefabIdentifier)||rows(n,'blend_shapes_model').length)
        throw Error('Invalid or unsupported block mesh '+n.name+'.');
      out.prefabIdentifier=n.prefabIdentifier;
      out.skeletonIdentifier=n.skeletonIdentifier;
      out.blendShapes=[];
      out.surfaces=surfaces.map(v=>{
        const {modelName,identifier,name,materialIdentifier,joints}=v;
        if(modelName!=='surface'||!v.isMaterialIdentifierEnabled||!materials.has(materialIdentifier)||!Array.isArray(joints))
          throw Error('Invalid block mesh surface '+name+'.');
        return {modelName,identifier,name,materialIdentifier,joints};
      });
      meshes.push(out);
      nested=nested.filter(v=>v.modelName!=='surfaces'&&v.modelName!=='blend_shapes_model');
    }
    out.children=nested.map(scene);
    return out;
  }
  const result=scene(source);
  for(const mesh of meshes){
    const joints=skeletons.get(mesh.skeletonIdentifier);
    if(!joints||mesh.surfaces.some((s:Row)=>!s.joints.length||s.joints.some((j:string)=>!joints.includes(j))))
      throw Error('Unresolved skeleton binding on '+mesh.name+'.');
  }
  return {scene:result,blockInputs:ports(root,'input',splitIds),blockOutputs:ports(root,'output',splitIds)};
}

function material(n:Row,textures:Set<string>){
  const {modelName,identifier,name,diffuseFactor}=n;
  if(modelName!=='defaultMaterial'||n.cullMode!==0||n.writesToColorBuffer!==15||n.castsShadow||n.receivesShadow||
    n.alphaTestEnabled||n.lightingEnabled||n.emissiveEnabled||n.colorEncoding!==0||n.blendMode!==5||n.multiplyMode!==2||
    !Number.isInteger(diffuseFactor)||diffuseFactor<0||diffuseFactor>0xffffff||finite(n.transparency)<0||n.transparency>1)
    throw Error('Unsupported legacy block material '+name+'.');
  // These versions stored RGB24, while the mobile profile uses opaque ARGB.
  const diffuse=0xff000000+diffuseFactor;
  const result:Row={modelName,identifier,name,blendMode:'alpha',multiplyMode:n.invertMultiply?'invertAlphaOnly':'alphaOnly',
    shadingParams:{modelName:'materialLightingParams',ambientFactor:diffuse,diffuseFactor:diffuse,emissiveFactor:0xff000000,specularFactor:0xff000000}};
  if(n.doubleSided)result.doubleSided=true;
  if(n.readDepth)result.depthTestEnabled=true;
  if(n.writeDepth)result.depthWriteEnabled=true;
  if(n.transparency!==1)result.opacity=n.transparency;
  for(const key of ['diffuse','multiply','normal','emissive','specular','reflective']){
    const uv=n[key+'TextureTransform'],prefix=key==='reflective'?'environment':key;
    if(!uv||uv.scaleU!==1||uv.scaleV!==1||uv.offsetU!==0||uv.offsetV!==0||uv.rotation)
      throw Error('Unsupported texture transform in block material '+name+'.');
    result[prefix+'TextureTransform']={modelName:'textureTransform'};
    if(n['is'+key[0].toUpperCase()+key.slice(1)+'TextureIdentifierEnabled']){
      const texture=n[key+'TextureName'];
      if(!['multiply','diffuse'].includes(key)||!textures.has(texture))throw Error('Unsupported or missing '+key+' texture in block.');
      result[prefix+'TextureIdentifier']=texture;
    }
  }
  return result;
}

function image(core:CompatibilityCore,outer:Files,base:string,n:Row){
  const {assetLocator,width,height}=n;
  if(n.modelName!=='texture'||!n.isExternalAsset||n.excludeDuringExport||n.excludeFromPackage||
     !/^textures\/[^:\\]+\.png$/i.test(assetLocator)||/(^|\/)\.\.?($|\/)/.test(assetLocator)||
     n.filter!==3||n.colorEncoding!==0||n.coordMapping!==0||n.alphaPremultiplicationMode!==2||
     n.compressionType!==0||n.compressionQuality!==0||n.targetSize!==4||n.uWrapMode!==0||n.vWrapMode!==0||
     width!==height||!Number.isInteger(Math.log2(width))||width<8||width>1024)
    throw Error('Unsupported block texture settings on '+n.name+'.');
  const bytes=outer[base+assetLocator];
  if(!bytes)throw Error('Missing block image '+n.name+'.');
  const decoded=core.png(bytes);
  if(decoded.width!==width||decoded.height!==height)throw Error('Unexpected block texture dimensions on '+n.name+'.');
  return {bytes,width,height,mime:'image/png' as const,alpha:true,mipmaps:true};
}

function asset(files:Files,raw:Uint8Array,extension:string){
  const fileName=bytesToHex(md5(raw))+extension;
  files[fileName]=raw;
  return fileName;
}

function prepareLegacyBlockScene(core:CompatibilityCore,outer:Files,locator:string,components:unknown[]){
  if(!/\.arblock$/i.test(locator)||/(^|\/)\.\.?($|\/)|[\\:]|^\//.test(locator)||!outer[locator])throw Error('Missing or invalid .arblock location.');
  const inner=unzipSync(outer[locator]),base=locator.slice(0,locator.lastIndexOf('/')+1);
  const root:Row=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(inner['main.json']));
  if(!root.isBlockDocument||root.modelName!=='document'||![72,80,82,95,102].includes(root.version?.prod)||root.measurementUnit!==0)
    throw Error('Expected a legacy block document.');
  const groups=new Set(['textures','materials','prefabs','3_d_objects_model','scene','layers','asset_collections_model','patch_graphs_model','scripts_model']);
  for(const v of children(root))if(v.sectionFileLocation||children(v).length&&!groups.has(v.modelName))
    throw Error('Unsupported block section '+v.modelName+'.');
  if(rows(root,'scripts_model').some(n=>n.modelName!=='script_bridging_variables_model'||children(n).length))
    throw Error('Active scripts in a block cannot be compiled yet.');
  const layers=rows(root,'layers').map(({identifier,modelName,name,hidden},renderingOrder)=>{
    if(modelName!=='layer')throw Error('Unsupported legacy block layer.');
    return {identifier,modelName,name,hidden,renderingOrder};
  });
  const shared:Files={},primitives=new Map<string,number>();
  const prefabs=rows(root,'prefabs').map(({identifier,modelName,name,assetLocator,isExternalAsset,excludeDuringExport})=>{
    const raw=inner[assetLocator];
    if(modelName!=='gltf'||!/^[\w-]+\.glb$/i.test(assetLocator)||!raw||isExternalAsset||excludeDuringExport)
      throw Error('Missing or unsupported legacy block prefab '+name+'.');
    primitives.set(identifier,glbPrimitiveMaterials(raw).length);
    return {modelName,identifier,name,fileName:asset(shared,raw,'.glb'),descriptor:{modelName:'externalAssetDescriptor'}};
  });
  const sources=rows(root,'textures'),ids=new Set<string>(sources.map(n=>n.identifier));
  const materials=rows(root,'materials').map(n=>material(n,ids));
  const layout=blockLayout(outer,root.version.prod);
  const {scene,blockInputs,blockOutputs}=blockScene(one(root,'scene'),primitives,new Set(materials.map(n=>n.identifier)),new Set(layers.map(n=>n.identifier)),layout.splitIds);
  const images=sources.map(n=>image(core,outer,base,n));
  const section=(modelName:string,children:unknown[]=[])=>({modelName,children});
  function profile(key:Profile,encoded:Awaited<ReturnType<typeof encodeLegacyMobileImages>>=[]):BlockProfile{
    const assets={...shared};
    const textures=sources.map(({modelName,identifier,name,width,height},i)=>{
      const fileName=key==='basic'?asset(assets,images[i].bytes,'.png'):asset(assets,encoded[i][key],'.ktx');
      return {modelName,identifier,name,originalWidth:width,originalHeight:height,filter:'trilinear',fileName};
    });
    const document={modelName:'document',version:30,format:'fbfx',cameraIdentifier:'',finalRenderPassIdentifier:'',
      cameraFar:finite(root.cameraFar),cameraNear:finite(root.cameraNear),scriptingWorldUnit:'m',
      allowYogaMigration:root.allowYogaMigration??true,useWarpPostProcessor:false,useWarpPreProcessor:false,
      children:[section('animations'),...(layout.assets?[section('assets')]:[]),section('blockPrototypes'),section('prefabs',prefabs),
        section('textures',textures),section('shaders'),section('shaderCodes'),section('materials',materials),
        section('layers',layers),section('sounds'),section('playbackControllers'),section('components',components),
        section('animationConfigs'),{modelName:'script'},section('renderPasses'),section('blockInputs',blockInputs),
        section('blockOutputs',blockOutputs),scene]};
    return {document,assets};
  }
  return {images,profile};
}

// Studio only needs the authored GLB and original alpha texture. Compress
// mobile images on export, never on a live edit or playback restart.
export function previewLegacyBlockScene(core:CompatibilityCore,outer:Files,locator:string,components:unknown[]):BlockProfile{
  return prepareLegacyBlockScene(core,outer,locator,components).profile('basic');
}
export async function compileLegacyBlockScene(core:CompatibilityCore,outer:Files,locator:string,components:unknown[]):Promise<Record<Profile,BlockProfile>>{
  const {images,profile}=prepareLegacyBlockScene(core,outer,locator,components);
  const encoded=await encodeLegacyMobileImages(images);
  return {basic:profile('basic'),etc:profile('etc',encoded),pvr:profile('pvr',encoded)};
}
