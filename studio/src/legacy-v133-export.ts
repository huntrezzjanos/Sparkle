import {unzipSync,zipSync} from 'fflate';
import {md5} from '@noble/hashes/legacy';
import {bytesToHex} from '@noble/hashes/utils';
import type {CompatibilityCore,NativeSparkExport} from './core';
import {writeEffectProfiles,writeSparkProject} from './spark-export-zip.mjs';
import {glbPrimitiveMaterials} from './glb-surfaces.mjs';
import {encodeLegacyMobileImages} from './legacy-device-images';
import {inlineBasicETC} from './legacy-inline';
import {scene133,rows133,section133,finite133} from './legacy-v133-scene';

type Row=Record<string,any>;
type Files=Record<string,Uint8Array>;
const encode=(v:unknown)=>new TextEncoder().encode(JSON.stringify(v));
function table(root:Row,name:string){
  const list=rows133(root,name);
  const ids=new Set(list.map(n=>n.identifier));
  if(ids.size!==list.length||list.some(n=>typeof n.identifier!=='string'||!n.identifier))
    throw Error('Missing or ambiguous v133 '+name+' identifier.');
  return list.slice().sort((a,b)=>a.identifier<b.identifier?-1:1);
}
function color(v:number){
  if(!Number.isInteger(v)||v<0||v>0xffffffff)throw Error('Expected a v133 ARGB color.');
  return v;
}
function material(source:Row,textures:Set<string>):Row{
  const {identifier,name}=source;
  const modelName=new Map(Object.entries({dependent_material_model:'defaultMaterial',defaultMaterial:'defaultMaterial',
    metallicRoughnessPbrMaterial:'metallicRoughnessPbrMaterial',colorPaintMaterial:'colorPaintMaterial',
    blend_shape_to_warp_map_material_model:'blendShapeToWarpMapMaterial',retouchingMaterial:'retouchingMaterial'})).get(source.modelName);
  if(!modelName||source.alphaTestEnabled||![0,1].includes(source.cullMode)||
     ['Red','Green','Blue','Alpha'].some(k=>!source['writesToColorBuffer'+k])||
     source.transparency<0||source.transparency>1)throw Error('Unsupported v133 material settings on '+name+'.');
  const result:Row={modelName,name,identifier,shadingParams:{modelName:'materialLightingParams'}};
  if(source.doubleSided)result.doubleSided=true;
  if(source.readDepth)result.depthTestEnabled=true;
  if(source.writeDepth)result.depthWriteEnabled=true;
  if(source.cullMode===1)result.cullMode='front';
  if(finite133(source.transparency)!==1)result.opacity=source.transparency;
  function texture(key:string,dest=key){
    const uv=source[key+'TextureTransform'];
    if(!uv||uv.scaleU!==1||uv.scaleV!==1||uv.offsetU!==0||uv.offsetV!==0||uv.rotation)
      throw Error('Unverified v133 texture transform on '+name+'.');
    result[dest+'TextureTransform']={modelName:'textureTransform'};
    const id=source[key+'TextureName'],enabled=source['is'+key[0].toUpperCase()+key.slice(1)+'TextureIdentifierEnabled'];
    if(enabled&&id){
      if(!textures.has(id))throw Error('Missing v133 '+key+' texture for '+name+'.');
      result[dest+'TextureIdentifier']=id;
    }
  }
  texture('diffuse');
  if(modelName==='defaultMaterial'||modelName==='metallicRoughnessPbrMaterial'){
    const blendMode=new Map([[3,'screen'],[4,'replace'],[5,'alpha']]).get(source.blendMode);
    if(!blendMode)throw Error('Unsupported v133 blend mode on '+name+'.');
    result.blendMode=blendMode;
    texture('normal');texture('emissive');
    const emissiveFactor=source.emissiveEnabled?color(source.emissiveFactor):0xff000000;
    if(modelName==='defaultMaterial'){
      if(source.multiplyMode!==2||source.colorEncoding!==0)throw Error('Unsupported v133 shading on '+name+'.');
      texture('multiply');texture('specular');texture('reflective','environment');
      result.multiplyMode=source.invertMultiply?'invertAlphaOnly':'alphaOnly';
      if(source.lightingEnabled)result.lightingEnabled=true;
      const diffuseFactor=color(source.diffuseFactor);
      Object.assign(result.shadingParams,{ambientFactor:diffuseFactor,diffuseFactor,emissiveFactor,
        specularFactor:source.isSpecularTextureIdentifierEnabled?0xffffffff:0xff000000});
      if(finite133(source.shininessFactor)!==1)result.shadingParams.shininessFactor=source.shininessFactor;
    }else{
      if(source.colorEncoding!==1||source.environmentEnabled||source.vertexColorEnabled||
        source.isDiffuseEnvironmentTextureIdentifierEnabled||source.isSpecularEnvironmentTextureIdentifierEnabled)
        throw Error('Unsupported v133 environment on '+name+'.');
      texture('baseColor');texture('metallicRoughness');
      Object.assign(result,{emissiveFactor,metallicFactor:finite133(source.metallicFactor),
        roughnessFactor:finite133(source.roughnessFactor),occlusionStrength:finite133(source.occlusionStrength),
        staticEnvironmentTextureRotation:{modelName:'rotation3D'}});
      if(color(source.baseColorFactor)!==0xffffffff)result.baseColorFactor=source.baseColorFactor;
    }
  }else{
    if(!result.diffuseTextureIdentifier)throw Error('Missing v133 face texture on '+name+'.');
    if(modelName==='colorPaintMaterial'){
      for(const key of ['paintBrightness','backgroundInfluence'])if(finite133(source[key])!==1)result[key]=source[key];
    }
    if(modelName==='retouchingMaterial'){
      if(source.fullFrameSmoothing)result.fullScreen=true;
      if(finite133(source.smoothingFactor)!==0)result.skinSmoothingFactor=source.smoothingFactor;
    }
  }
  return result;
}

function validate(root:Row){
  if(root.modelName!=='document'||root.version?.prod!==133||root.isBlockDocument||root.visual_programming||
    root.measurementUnit!==0||root.children.some((n:Row)=>n.sectionFileLocation))throw Error('Expected an inline v133 source document.');
  const supported=new Set(['textures','materials','prefabs','3_d_objects_model','scene','layers','asset_collections_model',
    'patch_graphs_model','scripts_model','exportConfig']);
  for(const group of root.children)if(group.children?.length&&!supported.has(group.modelName))
    throw Error('Unsupported v133 asset group '+group.modelName+'.');
  if(rows133(root,'scripts_model').some(n=>n.modelName!=='script_bridging_variables_model'||n.children?.length))
    throw Error('The v133 compiler cannot lower active scripts.');
  function graph(node:Row){
    if(node.modelName==='patch_model'&&node.name!=='kRootPatchName'||
      ['patches_model','connections_model','patch_input_ports_model','patch_output_ports_model'].includes(node.modelName)&&node.children?.length)
      throw Error('The v133 compiler cannot lower active patch graphs.');
    node.children?.forEach(graph);
  }
  graph(section133(root,'patch_graphs_model'));
  const m=section133(root,'manifest');
  const flags=new Set(['effectUsesAutomaticInstructions','effectUsesFaceDistortion','effectUsesFaceTracker','effectUsesFaceTracker3D',
    'effectUsesSkinSmoothing','effectUsesWarpPreProcessor','effectUsesWarpSmoothing','effectUsesPBRMaterial','effectUsesParticleSystem']);
  for(const key of Object.keys(m))if(key.startsWith('effectUses')&&m[key]&&!flags.has(key))throw Error('Unsupported v133 capability '+key+'.');
  if(!m.effectUsesFaceTracker||!m.effectUsesFaceTracker3D||!m.effectUsesWarpSmoothing||!m.effectUsesWarpPreProcessor||
    !m.effectUsesFaceDistortion||m.additionalEnabledChanges?.length||!Number.isInteger(m.faceTrackerMaxFaces)||
    m.faceTrackerMaxFaces<1||m.faceTrackerMaxFaces>5||m.faceTrackerMinVersion!==10)
    throw Error('Unsupported v133 tracking settings.');
  const capabilities:Row[]=[{name:'faceTracker',config:{maxFaces:m.faceTrackerMaxFaces,minVersion:m.faceTrackerMinVersion}}];
  if(m.effectUsesSkinSmoothing)capabilities.push({name:'skinSmoothing'});
  capabilities.push({name:'faceWarp',config:{usesFaceWarp:true}});
  if(m.effectUsesParticleSystem)capabilities.push({name:'particleSystem'});
  if(m.effectUsesPBRMaterial)capabilities.push({name:'pbrMaterial'});
  capabilities.push({name:'faceTracker3D'});
  return {version:1,requiredSdkVersion:'133.0',capabilities,additionalEnabledChanges:[]};
}

function image133(core:CompatibilityCore,t:Row,configs:Row[],outer:Files,warpMasks:Set<string>){
  const raw=outer[t.assetLocator];
  if(t.modelName!=='texture'||!/^textures\/[^:\\]+\.png$/i.test(t.assetLocator)||/(^|\/)\.\.?($|\/)/.test(t.assetLocator)||!raw||
    !t.isExternalAsset||t.excludeDuringExport||t.excludeFromPackage||t.coordMapping!==0||t.colorEncoding!==0||t.filter!==1||
    t.compressionQuality!==0||t.alphaPremultiplicationMode!==2||t.targetSize!==4||t.uWrapMode!==0||t.vWrapMode!==0||
    t.width!==t.height||t.width<8||t.width>1024)throw Error('Unsupported v133 image settings on '+t.name+'.');
  const passThrough=new Set<number>();
  for(const id of t.exportConfigurations??[]){
    const cfg=configs.find(c=>c.identifier===id);
    if(!cfg||cfg.modelName!=='textureExportConfig'||!cfg.active||cfg.method!==2||![1,2].includes(cfg.targetFormat)||
       cfg.compressionFormat!==0||cfg.maxResolution||cfg.useDithering)throw Error('Unsupported v133 mobile image profile on '+t.name+'.');
    passThrough.add(cfg.targetFormat);
  }
  const decoded=core.png(raw),{width,height}=decoded;
  if(width!==t.width||height!==t.height)throw Error('PNG dimensions differ from the project on '+t.name+'.');
  const alpha=decoded.rgba.some((v,i)=>i%4===3&&v!==255);
  const side=2**Math.ceil(Math.log2(width));
  const warp=warpMasks.has(t.identifier);
  if(warp&&(width!==128||alpha))throw Error('Expected an opaque 128-pixel warp mask.');
  const mobile={bytes:raw,mime:'image/png' as const,width,height,alpha,etcSize:warp?64:side,pvrSize:side};
  return {mobile,passThrough,raw};
}

/** Compile the saved source itself. GLB primitive order and per-surface
 * assignments are independent. Never substitute a nearby master material. */
export async function compileV133(core:CompatibilityCore,saved:NativeSparkExport,name:string):Promise<NativeSparkExport>{
  return buildV133(core,saved,name,false);
}

/** A phone preview reads just the basic device member. Skip compressing
 * lossless alpha textures for phones and embedding a second source copy. */
export async function simulateV133(core:CompatibilityCore,saved:NativeSparkExport):Promise<File>{
  const playback=await buildV133(core,saved,'Preview',true);
  return new File([playback.bytes as BlobPart],'simulation.arexport');
}
async function buildV133(core:CompatibilityCore,saved:NativeSparkExport,name:string,preview:boolean):Promise<NativeSparkExport>{
  if(!name||/[\\/:*?"<>|\x00-\x1f]/.test(name)||name==='.'||name==='..')throw Error('Choose a valid effect name.');
  const now=new Date(),editable=saved.extension==='arprojpkg'?saved.bytes:writeSparkProject({[name+'.arproj']:saved.bytes},new Map(),now.getTime());
  const outer=unzipSync(editable),sources=Object.keys(outer).filter(k=>/\.arproj$/i.test(k));
  if(sources.length!==1||sources[0].includes('/'))throw Error('Expected one root editable project.');
  const inner=unzipSync(outer[sources[0]]);
  const root=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(inner['main.json']));
  const manifest=validate(root);
  const shared:Files={'manifest.json':encode(manifest)};
  const primitives=new Map<string,number>();
  const prefabs=table(root,'prefabs').map(t=>{
    const {identifier,name,assetLocator}=t,raw=inner[assetLocator];
    if(!['gltf','torus_shape_model','sphere_shape_model','tetrahedron_shape_model'].includes(t.modelName)||
      !/^[\w-]+\.glb$/i.test(assetLocator)||!raw||t.isExternalAsset||t.excludeDuringExport)throw Error('Missing or unsupported v133 geometry on '+name+'.');
    primitives.set(identifier,glbPrimitiveMaterials(raw).length);
    const fileName=bytesToHex(md5(raw))+'.glb';
    shared[fileName]=raw;
    return {modelName:'gltf',identifier,name,fileName,descriptor:{modelName:'externalAssetDescriptor'}};
  });
  const textures=table(root,'textures'),ids=new Set<string>(textures.map(t=>t.identifier));
  const materials=table(root,'materials').map(m=>material(m,ids));
  const layers=rows133(root,'layers').map(({modelName,identifier,hidden,name},renderingOrder)=>{
    if(modelName!=='layer'||!identifier||typeof hidden!=='boolean')throw Error('Invalid v133 layer.');
    return {modelName,identifier,hidden,name,renderingOrder};
  });
  const {scene,cameraIdentifier}=scene133(root,primitives,new Map(materials.map(m=>[m.identifier,m.modelName])),new Set(layers.map(l=>l.identifier)));
  const runtime={modelName:'document',format:'fbfx',version:30,scriptingWorldUnit:'m',cameraIdentifier,
    allowYogaMigration:root.allowYogaMigration,cameraNear:finite133(root.cameraNear),cameraFar:finite133(root.cameraFar),
    useWarpPreProcessor:true,useWarpPostProcessor:false,finalRenderPassIdentifier:''};
  const masks=new Set<string>(materials.filter(m=>m.modelName==='blendShapeToWarpMapMaterial').map(m=>m.diffuseTextureIdentifier));
  const configs=table(root,'exportConfig');
  const images=textures.filter(t=>t.modelName!=='colorTexture').map(t=>image133(core,t,configs,outer,masks));
  const active=images.filter(img=>!preview||!img.mobile.alpha);
  const encoded=await encodeLegacyMobileImages(active.map(img=>img.mobile));
  const mobile=new Map(active.map((img,i)=>[img,encoded[i]]));
  const profiles={basic:{...shared},pvr:{...shared},etc:{...shared}};
  const group=(modelName:string,children:unknown[]=[])=>({modelName,children});
  for(const kind of ['basic','pvr','etc'] as const){
    if(preview&&kind!=='basic')continue;
    const files:Files=profiles[kind];
    let index=0;
    const compiledTextures=textures.map(t=>{
      const {name,identifier,modelName}=t;
      if(modelName==='colorTexture')return {modelName,name,identifier,color:color(t.color)};
      const i=index++,img=images[i];
      // Alpha textures stay lossless in the basic package. Mobile targets
      // honor explicit uncompressed overrides saved in exportConfig.
      const png=kind==='basic'?img.mobile.alpha:img.passThrough.has(kind==='etc'?1:2);
      const raw=png?img.raw:kind==='basic'?inlineBasicETC(mobile.get(img)!.etc):mobile.get(img)![kind];
      const fileName=bytesToHex(md5(raw))+(png?'.png':'.ktx');
      files[fileName]=raw;
      return {name,identifier,modelName,fileName,originalWidth:t.width,originalHeight:t.height};
    });
    files['main.json']=encode({...runtime,children:[group('animations'),group('blockPrototypes'),group('prefabs',prefabs),
      group('textures',compiledTextures),group('shaders'),group('shaderCodes'),group('materials',materials),group('layers',layers),
      group('sounds'),group('playbackControllers'),group('components'),group('animationConfigs'),{modelName:'script'},group('renderPasses'),scene]});
  }
  const files={project:name+'.arprojpkg',basic:name+'@uncompressed.arfx',etc:name+'@etc.arfx',pvr:name+'@pvr.arfx'};
  const header={files,projectName:name,projectFileVersion:root.version,targetingPlatforms:section133(root,'target').targetPlatforms,
    creatorIdentifier:'Sparkle',creatorPlatform:'web',editorVersion:{codename:'Sparkle',version:'0.5.22',environment:'Release'},
    exportUnixTimestamp:Math.floor(now.getTime()/1000),exportDate:now.toISOString().slice(0,19)+'+0000'};
  const bytes=preview?zipSync({
    'export.json':encode({...header,files:{basic:files.basic}}),
    [files.basic]:zipSync(profiles.basic,{level:0})
  },{level:0}):writeEffectProfiles(header,editable,profiles,now.getTime());
  if(bytes.byteLength>64*1024*1024)throw Error('Generated effect exceeds the 64 MiB Studio export limit.');
  return {extension:'arexport',bytes,sha256:bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))};
}
