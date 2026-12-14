import {unzipSync} from 'fflate';
import {md5} from '@noble/hashes/legacy';
import {bytesToHex} from '@noble/hashes/utils';
import type {CompatibilityCore,NativeSparkExport} from './core';
import {warpMaterials} from './legacy-warp-profile';
import {legacyNativeComponents} from './legacy-screen-program';
import {legacyPointBinding} from './source-particles';
import {glbPrimitiveMaterials} from './glb-surfaces.mjs';
import {nativeUiPreview} from './native-ui-preview';
import {scriptTextureCycle} from './script-texture-cycle';
import {writeEffectProfiles,writeSparkProject,omitProjectFiles} from './spark-export-zip.mjs';
import {unreferencedMedia} from './project-media';
import {legacyRectangle,earlyScreenVersions} from './legacy-rectangle';
import {inlineEnvironment,inlineTextBridge,inlineImageSettings,inlineBasicETC,validLegacyFaceCopy} from './legacy-inline';

type Row=Record<string,any>;
const children=(node:Row):Row[]=>node.children??[];
const encode=(value:unknown)=>new TextEncoder().encode(JSON.stringify(value));
const group=(modelName:string,children:unknown[]=[])=>({modelName,children});
const signature=(modelName:string)=>({modelName,parameters:[],passBuffers:[],passTargets:[]});
const section=(root:Row,modelName:string)=>{
  const found=children(root).filter(node=>node.modelName===modelName);
  if(found.length!==1)throw Error('Expected one '+modelName+' section.');
  return found[0];
};
function argb(value:unknown){
  if(typeof value!=='number'||!Number.isInteger(value)||value<0||value>0xffffff)throw Error('Expected an RGB24 source color.');
  return (value|0xff000000)>>>0;
}
function transform(values:Row={}){
  const result:Row={modelName:'transform'};
  const names:Record<string,string>={x:'X',y:'Y',z:'Z',rx:'rotationX',ry:'rotationY',rz:'rotationZ',sx:'scaleX',sy:'scaleY',sz:'scaleZ'};
  for(const [key,name] of Object.entries(names)){
    const fallback=key.startsWith('s')?1:0,value=values[key]??fallback;
    if(!Number.isFinite(value))throw Error('Invalid scene transform.');
    if(value!==fallback)result[name]=value;
  }
  return result;
}
function textureTransform(uv:Row={},allowTiling=false){
  const out:Row={modelName:'textureTransform'};
  for(const [source,target,fallback] of [['scaleU','scaleX',1],['scaleV','scaleY',1],['offsetU','offsetX',0],['offsetV','offsetY',0],['rotation','rotation',0]] as const){
    const value=uv[source]??fallback;
    if(!Number.isFinite(value)||(value!==fallback&&(!allowTiling||!['scaleU','scaleV'].includes(source))))
      throw Error('Unsupported legacy texture transform.');
    if(value!==fallback)out[target]=value;
  }
  return out;
}
function lowerScene(node:Row,version:number,cameras:string[],tracker?:Row):Row{
  const models:Record<string,string>={device:'sceneObject',microphone_model:'sceneObject',camera:'camera',
    focalDistance:'focalDistance',ambient_light_source_model:'ambientLightSource',directional_light_source_model:'directionalLightSource',
    composition_model:'canvas',rectangle_model:'image',facetracker:'facetracker',emitter:'particleSystem',
    ...(version===74||version===135?{facehigh:'facehigh'}:{}),
    ...([67,73].includes(version)?{sceneObject:'sceneObject',plane:'plane',facehigh:'facehigh'}:{}),
    ...([68,73].includes(version)?{sceneObject:'sceneObject','3_d_object_instance_model':'sceneObject',mesh:'mesh',facehigh:'facehigh'}:{})};
  const modelName=models[node.modelName];
  const facePass=[68,74,135].includes(version)&&modelName==='facehigh'?({5:'retouchingProcessor',8:'preProcessorWarp'} as Record<number,string>)[node.renderPass]:undefined;
  const implicit2d=version===66&&modelName==='image';
  const implicitOutput=implicit2d||version===66&&['camera','focalDistance'].includes(modelName);
  const animationMask={modelName:'animationMask',...Object.fromEntries(Object.entries(node.animationMask??{}).filter(([,value])=>value===true))};
  const maskSupported=Object.entries(node.animationMask??{}).every(([field,value])=>
    !value||version===67&&value===true&&['position','rotation','scale'].includes(field));
  if(!modelName||(node.cameraVisibility??(implicit2d?3:0))!==3||(node.outputVisibility??(implicitOutput?3:0))!==3||node.renderPassIdentifiers?.length||
    !([undefined,2,'main_scene'].includes(node.renderPass)||facePass)||!maskSupported)
    throw Error('Unverified legacy scene settings on '+node.name+'.');
  const out:Row={modelName,identifier:node.identifier,name:node.name,animationMask,
    outputVisibility:{modelName:'outputVisibility',overlay:true},renderPass:'mainScene',renderPassIdentifiers:[],
    visibility:{modelName:'visibility'}};
  if(node.hidden)out.hidden=true;
  if(node.layerIdentifier)out.layerIdentifier=node.layerIdentifier;
  if(modelName==='camera'){
    if(![0,undefined].includes(node.updateSource))throw Error('Unsupported camera mode.');
    cameras.push(node.identifier);out.updateSource='gyro';
  }
  if(modelName.endsWith('LightSource')){
    Object.assign(out,{color:argb(node.color),layers:[],uses_layers:true});
    if(![67,73].includes(version)||node.intensity!==1)out.intensity=Math.fround(node.intensity);
  }
  if(modelName==='facetracker'){
    if(![66,67,68,73,74,135].includes(version)||!Number.isInteger(node.faceId)||node.faceId<0||node.faceId>(version===68?4:0))throw Error('Unsupported legacy face tracker.');
    out.materialIdentifier='';
    if(node.faceId!==0)out.faceId=node.faceId;
  }
  if(modelName==='particleSystem'){
    const binding=[66,67,73].includes(version)&&node.isMaterialIdentifierEnabled&&legacyPointBinding(node,node.name);
    if(!binding||!binding.compiled.billboarding)throw Error('Unsupported legacy particle settings on '+node.name+'.');
    const config=Object.fromEntries(Object.entries(binding.compiled.config).filter(([key,value])=>key!=='worldSpace'&&value!==0));
    const vec=(modelName:string,values:Row)=>({modelName,...values});
    const zero=vec('Vector3',{x:0,y:0,z:0});
    Object.assign(config,{position:zero,positionDelta:zero,gravity:zero,
      colorModulationHSVA:vec('Vector4',{x:1,y:0,z:1,w:1}),colorModulationHSVADelta:vec('Vector4',{x:0,y:0,z:0,w:0}),
      particleTypeDescriptions:[{modelName:'sceneParticleTypeDescription',frameEndForDiffuseTexture:-1}]});
    if(version===67)config.modelName='sceneParticleEmitterConfig';
    Object.assign(out,{config,materialIdentifier:node.materialIdentifier});
  }
  if(modelName==='plane'){
    if(node.castShadow||node.receiveShadow||node.horizontalAlignment!==1||node.verticalAlignment!==1||
      node.horizontalSpacing!==0||node.verticalSpacing!==0||!node.isMaterialIdentifierEnabled||
      ![node.textureWidth,node.textureHeight].every(value=>Number.isFinite(value)&&value>0))
      throw Error('Unsupported legacy plane settings on '+node.name+'.');
    Object.assign(out,{materialIdentifier:node.materialIdentifier,textureWidth:node.textureWidth,textureHeight:node.textureHeight});
  }
  if(modelName==='facehigh'){
    if(facePass){
      const blend=section(node,'blend_shapes_model'),slot=node.faceId??tracker?.faceId;
      const shapes=children(blend);
      if(tracker?.identifier!==node.drivingTrackerIdentifier||slot!==tracker?.faceId||!node.isMaterialIdentifierEnabled||
        typeof node.materialIdentifier!=='string'||!node.materialIdentifier||node.drawHalo!==true||
        node.faceDistortionMode!==1||node.faceMeshResolution!==2||
        ![node.eyesMode,node.mouthMode].every(mode=>mode===2||version===74&&mode===3||version===135&&mode===1)||
        children(node).length!==1||shapes.length>64||facePass==='retouchingProcessor'&&shapes.length)
        throw Error('Unsupported legacy camera face pass on '+node.name+'.');
      const targets=shapes.map(shape=>{
        if(shape.modelName!=='blendShape'||typeof shape.identifier!=='string'||typeof shape.prefabIdentifier!=='string'||
          (shape.surfaceIndex??0)!==0||(shape.nodeName??'')!==''||!Number.isFinite(Math.fround(shape.weight??0)))
          throw Error('Unsupported legacy face blend shape.');
        return {modelName:'blendShape',identifier:shape.identifier,nodeName:'',prefabIdentifier:shape.prefabIdentifier,
          ...(shape.weight?{weight:shape.weight}:{})};
      });
      if(slot!==0)out.faceId=slot;
      const indices=(mode:number)=>mode===1?'patched':mode===3?'empty':'filled';
      return {...out,materialIdentifier:node.materialIdentifier,renderPass:facePass,faceDistortionMode:'vertex',
        faceDistortionStrength:1,indicesType:{modelName:'faceIndices',eyes:indices(node.eyesMode),mouth:indices(node.mouthMode),halo:'on'},
        children:[group('blendShapes',targets),transform(node.transform)]};
    }
    if(version===73){
      // A material-free extraction mesh supplies the face texture but the
      // device scene hides its geometry. A painted mesh remains visible.
      const extracted=node.extractedTextureIdentifiers??[];
      const eyes=node.eyesMode===2?'filled':node.eyesMode===3?'empty':node.eyesMode===1&&extracted.length?'patched':undefined;
      const mouth=node.mouthMode===2?'filled':node.mouthMode===3?'empty':node.mouthMode===1&&extracted.length?'patched':undefined;
      if(!eyes||!mouth||node.drawHalo||node.faceDistortionMode!==1||node.faceMeshResolution!==2||
         !tracker||tracker.identifier!==node.drivingTrackerIdentifier||!node.isMaterialIdentifierEnabled||
         !Array.isArray(extracted)||extracted.length>1||Boolean(node.materialIdentifier)===!!extracted.length||
         children(node).length!==1||children(section(node,'blend_shapes_model')).length)
        throw Error('Unsupported face extraction or paint settings on '+node.name+'.');
      return {...out,...(extracted.length?{hidden:true}:{}),materialIdentifier:node.materialIdentifier??'',
        faceDistortionMode:'vertex',faceDistortionStrength:1,indicesType:{modelName:'faceIndices',eyes,mouth,halo:'off'},
        children:[group('blendShapes'),transform(node.transform)]};
    }
    if(version!==67)throw Error('Unsupported SDK 68 face mesh pass.');
    if(!node.hidden||node.drawHalo||node.eyesMode!==3||node.mouthMode!==3||
      node.faceDistortionMode!==1||node.faceMeshResolution!==2||node.materialIdentifier||
      children(node).length!==1||children(node)[0].modelName!=='blend_shapes_model'||children(children(node)[0]).length)
      throw Error('Unsupported legacy face mesh settings on '+node.name+'.');
    return {...out,materialIdentifier:'',faceDistortionMode:'vertex',faceDistortionStrength:1,
      indicesType:{modelName:'faceIndices',eyes:'empty',mouth:'empty',halo:'off'},
      children:[group('blendShapes'),transform(node.transform)]};
  }
  if(modelName==='canvas'){
    if(node.spaceMode!==0||node.sizingMode!==0||!Number.isFinite(node.width)||!Number.isFinite(node.height))throw Error('Expected a full-screen camera canvas.');
    Object.assign(out,{renderMode:'screenSpace',width:node.width,height:node.height});
  }
  let pose=node.transform;
  if(modelName==='image'){
    const layout=legacyRectangle(node,version);
    Object.assign(out,layout.fields);
    pose=layout.pose;
  }
  if(modelName==='mesh'){
    const surfaces=section(node,'surfaces');
    if(children(node).some(child=>child!==surfaces&&(child.modelName!=='blend_shapes_model'||children(child).length))||
      typeof node.prefabIdentifier!=='string'||!node.prefabIdentifier||
      node.castShadow||node.receiveShadow||!children(surfaces).length)throw Error('Unsupported legacy mesh settings.');
    out.prefabIdentifier=node.prefabIdentifier;
    out.children=[group('surfaces',children(surfaces).map(surface=>{
      if(surface.modelName!=='surface'||!surface.isMaterialIdentifierEnabled||!surface.materialIdentifier||
         surface.joints?.length||children(surface).length)throw Error('Unsupported legacy mesh surface.');
      const {identifier,name,materialIdentifier}=surface;
      return {modelName:'surface',identifier,name,materialIdentifier,joints:[]};
    })),...children(node).filter(child=>child.modelName==='blend_shapes_model').map(()=>group('blendShapes')),transform(node.transform)];
  }else out.children=[...children(node).map(child=>lowerScene(child,version,cameras,modelName==='facetracker'?node:tracker)),transform(pose)];
  return out;
}
function lowerMaterial(node:Row,diffuseTextures:Set<string>,matteTextures:Set<string>,version:number){
  const matte=node.isMultiplyTextureIdentifierEnabled&&matteTextures.has(node.multiplyTextureName);
  const blendMode=({0:'add',1:'subtract',2:'multiply',4:'replace',5:'alpha'} as Record<number,string>)[node.blendMode];
  if(node.modelName!=='defaultMaterial'||node.cullMode!==0||node.doubleSided||node.alphaTestEnabled||node.emissiveEnabled||
    (!matte&&(node.invertMultiply||node.isMultiplyTextureIdentifierEnabled))||node.multiplyMode!==2||node.colorEncoding!==0||node.writesToColorBuffer!==15||
    (!blendMode||node.blendMode===1&&!(version===68&&matte||version===73&&!matte)||node.blendMode===2&&version!==73||node.blendMode===0&&![67,68].includes(version))||
    ['Emissive','Normal','Reflective','Specular'].some(role=>node['is'+role+'TextureIdentifierEnabled']))
    throw Error('Unsupported legacy screen material '+node.name+'.');
  const out:Row={modelName:'defaultMaterial',name:node.name,identifier:node.identifier,blendMode,
    cullMode:'back',multiplyMode:'alphaOnly',lightingParams:{modelName:'materialLightingParams',
      ambientReflectance:argb(node.diffuseFactor),diffuseReflectance:argb(node.diffuseFactor),
      emissionIntensity:argb(node.emissiveFactor??0),specularReflectance:argb(0)}};
  for(const flag of ['lightingEnabled','readDepth','writeDepth'])if(node[flag])out[flag]=true;
  if(node.transparency!==1&&Number.isFinite(node.transparency))out.transparency=Math.fround(node.transparency);
  if(node.isDiffuseTextureIdentifierEnabled){
    if(!diffuseTextures.has(node.diffuseTextureName))throw Error('Unsupported diffuse texture on '+node.name+'.');
    out.diffuseTextureName=node.diffuseTextureName;
  }
  if(matte){
    out.multiplyTextureName=node.multiplyTextureName;
    if(node.invertMultiply)out.multiplyMode='invertAlphaOnly';
  }
  for(const slot of ['diffuse','emissive','multiply','normal','reflective','specular']){
    const key=slot+'TextureTransform';
    out[key]=textureTransform(node[key],version===68&&node.blendMode===0);
  }
  return out;
}

function lowerLegacyFacePassMaterial(node:Row,textures:Set<string>){
  const retouch=node.modelName==='retouchingMaterial';
  if(node.cullMode!==0||node.doubleSided||node.alphaTestEnabled||node.transparency!==1||node.writesToColorBuffer!==15||
    !node.readDepth||!node.writeDepth||!node.isDiffuseTextureIdentifierEnabled||!textures.has(node.diffuseTextureName)||
    retouch&&(!Number.isFinite(node.smoothingFactor)||node.smoothingFactor<0||node.smoothingFactor>1||
      typeof node.fullFrameSmoothing!=='boolean'))throw Error('Unsupported camera face-pass material '+node.name+'.');
  return {modelName:retouch?'retouchingMaterial':'blendShapeToWarpMapMaterial',identifier:node.identifier,name:node.name,cullMode:'back',
    readDepth:true,writeDepth:true,diffuseTextureName:node.diffuseTextureName,diffuseTextureTransform:textureTransform(node.diffuseTextureTransform),
    lightingParams:{modelName:'materialLightingParams'},
    ...(retouch?{skinSmoothingFactor:node.smoothingFactor,fullScreen:node.fullFrameSmoothing}:{})};
}

function lowerLegacyPbr(node:Row,environments:Row[],textures:Set<string>,patchMaterials:Set<string>,version:number,diffuseTextures:Set<string>){
  const pair=environments.filter(env=>env.identifier===node.environmentTextureName);
  const plain=version===73&&!node.environmentEnabled&&!node.isEnvironmentTextureIdentifierEnabled&&!node.environmentTextureName;
  if((!plain&&(pair.length!==1||!node.environmentEnabled||!node.isEnvironmentTextureIdentifierEnabled))||
    node.isDiffuseEnvironmentTextureIdentifierEnabled||node.isSpecularEnvironmentTextureIdentifierEnabled||
    node.occlusionStrength!==0||(plain?(!Number.isFinite(node.roughnessFactor)||node.roughnessFactor<0||node.roughnessFactor>1):node.roughnessFactor!==0)||
    node.alphaTestEnabled||node.doubleSided||node.cullMode!==0||
    ![4,5].includes(node.blendMode)||node.colorEncoding!==1||node.writesToColorBuffer!==15||node.transparency!==1||
    node.vertexColorEnabled||node.emissiveEnabled||['Diffuse','Emissive','MetallicRoughness','Normal'].some(role=>node['is'+role+'TextureIdentifierEnabled'])||
    (node.isBaseColorTextureIdentifierEnabled&&!patchMaterials.has(node.identifier)&&!node.baseColorTextureName)||
    (node.baseColorTextureName&&(!node.isBaseColorTextureIdentifierEnabled||version!==73||!diffuseTextures.has(node.baseColorTextureName))))
    throw Error('Unsupported legacy PBR settings on '+node.name+'.');
  const {diffuseEnvironmentTextureIdentifier:diffuse,specularEnvironmentTextureIdentifier:specular}=pair[0]??{};
  if(!plain&&(!textures.has(diffuse)||!textures.has(specular)||!pair[0].isDiffuseEnvironmentTextureIdentifierEnabled||
    !pair[0].isSpecularEnvironmentTextureIdentifierEnabled))throw Error('Legacy PBR environment pair is incomplete.');
  for(const role of ['diffuse','specular'])if(Object.values(node[role+'EnvironmentTextureTransform']??{}).some(value=>value!==0))
    throw Error('Unsupported legacy environment rotation.');
  if(!Number.isInteger(node.baseColorFactor)||node.baseColorFactor<0||node.baseColorFactor>0xffffffff||!Number.isFinite(node.metallicFactor))
    throw Error('Invalid legacy PBR color or metalness.');
  const out:Row={modelName:node.modelName,name:node.name,identifier:node.identifier,
    blendMode:node.blendMode===5?'alpha':'replace',cullMode:'back',lightingParams:{modelName:'materialLightingParams'},
    ...(version===73?{diffuseEnvironmentTextureTransform:{modelName:'rotation3D'},specularEnvironmentTextureTransform:{modelName:'rotation3D'}}:{}),
    ...(plain?{roughnessFactor:Math.fround(node.roughnessFactor)}:{diffuseEnvironmentTextureName:diffuse,specularEnvironmentTextureName:specular}),
    emissiveFactor:argb(node.emissiveFactor),metallicFactor:Math.fround(node.metallicFactor)};
  if(node.baseColorFactor!==0xffffffff)out.baseColorFactor=node.baseColorFactor;
  if(node.baseColorTextureName)out.baseColorTextureName=node.baseColorTextureName;
  for(const flag of ['readDepth','writeDepth'])if(node[flag])out[flag]=true;
  for(const slot of ['baseColor','diffuse','emissive','metallicRoughness','normal']){
    const key=slot+'TextureTransform';out[key]=textureTransform(node[key]);
  }
  return out;
}

/** Write the early screen-shader FBFX profiles from current editable bytes. */
export async function compileLegacyScreenExport(core:CompatibilityCore,saved:NativeSparkExport,name:string):Promise<NativeSparkExport>{
  if(!name||/[\\/:*?"<>|\x00-\x1f]/.test(name)||name==='.'||name==='..')throw Error('Choose a valid effect name.');
  const now=new Date(),editable=saved.extension==='arprojpkg'?saved.bytes:writeSparkProject({[name+'.arproj']:saved.bytes},new Map(),now.getTime());
  let outer=unzipSync(editable),entries=Object.keys(outer).filter(path=>!path.endsWith('/'));
  const projects=entries.filter(path=>path.endsWith('.arproj'));
  if(projects.length!==1||projects[0].includes('/'))throw Error('Expected one root editable project.');
  let source=unzipSync(outer[projects[0]]);
  if(!source['main.json'])throw Error('This legacy export profile needs an inline document.');
  let root=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(source['main.json']));
  const version=root.version?.prod;
  const blockWarp=version===135;
  if(blockWarp){
    const {inlineWarpBlock}=await import('./legacy-warp-block');
    ({root,source,outer}=inlineWarpBlock(outer,source,projects[0]));
    entries=Object.keys(outer);
  }
  if((!earlyScreenVersions.has(version)&&version!==74&&!blockWarp)||root.modelName!=='document'||root.isBlockDocument||root.measurementUnit!==0||
    !Number.isFinite(root.cameraNear)||!Number.isFinite(root.cameraFar))throw Error('Unsupported legacy screen document.');
  const sections=new Set(['textures','materials','scene','layers','patch_graphs_model','scripts_model']);
  const meshProfile=version===73&&children(root).some(n=>n.modelName==='prefabs'&&children(n).length);
  const inline=inlineEnvironment(root);
  const hasAssets=version===68||version===74||blockWarp||meshProfile||inline;
  if(hasAssets)for(const section of ['prefabs','3_d_objects_model','asset_collections_model',...(meshProfile&&!inline?[]:['exportConfig','patch_assets_model'])])sections.add(section);
  else{
    if(version>=96)sections.add('exportConfig');
    if(Object.keys(source).length!==1)throw Error('Unexpected legacy inline resources.');
  }
  const project=core.import(editable,name+'.arprojpkg');
  const scripts=children(section(root,'scripts_model'));
  const scripted=scripts.some(child=>child.modelName!=='script_bridging_variables_model'||children(child).length);
  const controls=scripted?nativeUiPreview(project,core):undefined;
  const textureCycle=scripted&&!controls?scriptTextureCycle(project,core):undefined;
  const bridge=inline&&scripted?inlineTextBridge(scripts,section(root,'manifest')):undefined;
  const supportedScript=controls||textureCycle||bridge;
  if(textureCycle)sections.add('exportConfig');
  for(const child of children(root))if(child.sectionFileLocation||(!sections.has(child.modelName)&&children(child).length))
    throw Error('Legacy export does not yet support '+child.modelName+'.');
  if((scripted||version>=96&&!blockWarp)&&!supportedScript)throw Error('This legacy export profile requires a supported effect script and patch ports.');
  const script=scripts.find(child=>child.modelName==='script');
  if(supportedScript&&(!script||scripts.filter(child=>child.modelName==='script').length!==1||
    scripts.some(child=>!['script','script_bridging_variables_model'].includes(child.modelName))))
    throw Error('Expected one preserved effect script.');
  const graphs=project.nodes.filter(node=>node.model==='patch_graph_model');
  if(graphs.length!==1)throw Error('Expected one inline patch graph.');
  const components=blockWarp?[]:legacyNativeComponents(project,graphs[0],bridge?.output??new Set(controls?.names),
    bridge?.triggers??new Set(textureCycle?[textureCycle.pulse]:[]),bridge?.bools,bridge?.inputs);
  const cameras:string[]=[],textures=children(section(root,'textures'));
  const environments=version===68||inline?textures.filter(node=>node.modelName==='environment_texture_model'):[];
  const environmentImages=version===68||inline?textures.filter(node=>node.modelName==='texture'&&node.coordMapping===1):[];
  const cameraRows=textures.filter(node=>node.modelName==='cameraTexture');
  const preservedNames=new Set(controls?.icons.map(icon=>icon.name)??textureCycle?.names);
  const retained=inline?inlineImageSettings(textures,children(section(root,'exportConfig'))):new Set<string>();
  const preservedImages=textures.filter(node=>node.modelName==='texture'&&(preservedNames.has(node.name)||retained.has(node.identifier)));
  if(textureCycle){
    const config=children(section(root,'exportConfig'));
    for(const image of preservedImages){
      const records=config.filter(row=>row.textureName===image.identifier);
      if(records.length!==3||!([0,1,2].every(mode=>records.filter(row=>row.targetFormat===mode).length===1))||
        records.some(row=>row.modelName!=='textureExportConfig'||row.active!==true||row.method!==0||
          row.maxResolution!==0||row.compressionFormat!==0||row.useDithering))
        throw Error('Unsupported texture-cycle export settings.');
    }
    if(config.length!==preservedImages.length*3)throw Error('The texture cycle has additional export settings.');
  }
  const imageRows=textures.filter(node=>node.modelName==='texture'&&!environmentImages.includes(node)&&!preservedImages.includes(node));
  const matteRows=textures.filter(node=>node.modelName==='personSegmentationTexture');
  const faceTextures=version===73?textures.filter(node=>node.modelName==='image_sourced_texture_model'):[];
  if(cameraRows.length+imageRows.length+preservedImages.length+matteRows.length+environmentImages.length+environments.length+faceTextures.length!==textures.length||
    (imageRows.length&&![66,67,68,73,74,135].includes(version))||
    (matteRows.length&&![67,68,73].includes(version)))
    throw Error('Unsupported legacy texture source.');
  const diffuseTextures=new Set<string>([...cameraRows,...imageRows,...faceTextures,...(inline?preservedImages:[])].map(node=>node.identifier));
  const scene=section(root,'scene');
  const loweredScene=children(scene).map(node=>lowerScene(node,version,cameras));
  if(cameras.length!==1||cameraRows.some(node=>node.sourceSceneObjectIdentifier!==cameras[0]))throw Error('Expected one camera source.');
  const patchMaterials=new Set<string>();
  for(const sink of project.nodes.filter(node=>node.model==='patch_model'&&node.properties_json.includes('builtin.shaders.baseColorTextureSlot'))){
    const fields=JSON.parse(sink.properties_json);
    if(fields.prototype==='builtin.shaders.baseColorTextureSlot')patchMaterials.add(fields.dataModelIdentifier);
  }
  const hdrTextures=new Set<string>(environmentImages.filter(node=>node.colorEncoding===2&&!node.excludeDuringExport).map(node=>node.identifier));
  const matteTextures=new Set<string>([...matteRows,...(inline?imageRows:[])].map(row=>row.identifier));
  const availableMaterials=version===74||blockWarp?warpMaterials(root,outer):children(section(root,'materials'));
  const materialRows=availableMaterials.map(node=>hasAssets&&node.modelName==='metallicRoughnessPbrMaterial'
    ?lowerLegacyPbr(node,environments,hdrTextures,patchMaterials,version,diffuseTextures):[68,74,135].includes(version)&&
      ['blend_shape_to_warp_map_material_model','retouchingMaterial'].includes(node.modelName)
      ?lowerLegacyFacePassMaterial(node,new Set(imageRows.map(row=>row.identifier))):lowerMaterial(node,diffuseTextures,matteTextures,version));
  const sceneNodes=loweredScene.flatMap(function descendants(node):Row[]{return [node,...children(node).flatMap(descendants)];});
  const cameraFaces=sceneNodes.filter(node=>node.modelName==='facehigh'&&node.renderPass!=='mainScene');
  const warp=cameraFaces.some(node=>node.renderPass==='preProcessorWarp'),retouch=cameraFaces.some(node=>node.renderPass==='retouchingProcessor');
  if(cameraFaces.some(face=>!materialRows.some(material=>material.identifier===face.materialIdentifier&&
    material.modelName===(face.renderPass==='preProcessorWarp'?'blendShapeToWarpMapMaterial':'retouchingMaterial'))))
    throw Error('A legacy camera face pass has no matching material.');
  const facePrefabs=new Set(cameraFaces.flatMap(face=>children(section(face,'blendShapes')).map(shape=>shape.prefabIdentifier)));
  const particleNodes=sceneNodes.filter(node=>node.modelName==='particleSystem');
  const trackers=sceneNodes.filter(node=>node.modelName==='facetracker');
  if(version===73){
    const faces=project.nodes.filter(n=>n.model==='facehigh').map(n=>JSON.parse(n.properties_json));
    for(const face of faces){
      for(const id of face.extractedTextureIdentifiers??[]){
        if(faceTextures.filter(t=>t.identifier===id&&t.sourceSceneObjectIdentifier===face.identifier).length!==1)
          throw Error('Missing or misbound face extraction texture.');
      }
    }
    for(const t of faceTextures){
      const sources=faces.filter(f=>f.identifier===t.sourceSceneObjectIdentifier&&f.extractedTextureIdentifiers?.includes(t.identifier));
      if(sources.length!==1||!validLegacyFaceCopy(t,sources[0]))
        throw Error('Missing or misbound face texture source.');
    }
    if(sceneNodes.some(n=>['plane','facehigh'].includes(n.modelName)&&n.materialIdentifier&&!materialRows.some(m=>m.identifier===n.materialIdentifier)))
      throw Error('Missing legacy face or plane material.');
  }
  if(particleNodes.some(node=>!materialRows.some(material=>material.identifier===node.materialIdentifier)))
    throw Error('Missing authored particle material.');
  const nestedFiles=new Set(['main.json']),preservedAssets:Record<string,Uint8Array>={};
  const expectedFiles=new Set(projects);
  if(hasAssets){
    for(const group of children(root).filter(row=>row.modelName==='patch_assets_model'||row.modelName==='asset_collections_model')){
      for(const row of children(group)){
        const path=row.assetLocator;
        if(row.modelName==='patch_data_base_model'&&row.isExternalAsset===true&&
          typeof path==='string'&&/^patches\/[\w .-]+\.arp$/i.test(path)&&outer[path]){
          expectedFiles.add(path);
          if(!row.excludeDuringExport)preservedAssets[bytesToHex(md5(outer[path]))+'.arp']=outer[path];
        }else if(row.modelName==='asset_collection_model'&&row.excludeDuringExport===true&&
          typeof path==='string'&&/^objects\/(?:[^/]+\/)+[^/]+\.(fbx|dae)$/i.test(path)&&
          !/(?:^|\/)\.\.?($|\/)|[:\\]/.test(path)&&outer[path]){
          expectedFiles.add(path);
        }
      }
    }
  }
  let scriptFile:string|undefined;
  if(supportedScript&&script){
    const path=script.assetLocator,raw=outer[path];
    if(!raw||typeof path!=='string'||!/^scripts\/[\w.-]+\.js$/i.test(path)||script.excludeDuringExport)
      throw Error('Unsupported effect script file.');
    const body=new TextDecoder('utf-8',{fatal:true}).decode(raw);
    const compiled=new TextEncoder().encode('"use strict";\n'+body);
    scriptFile=bytesToHex(md5(compiled))+'_compiled.js';preservedAssets[scriptFile]=compiled;expectedFiles.add(path);
    if(outer['scripts/tsconfig.json'])expectedFiles.add('scripts/tsconfig.json');
  }
  const prefabs=hasAssets?children(section(root,'prefabs')).map(node=>{
    const raw=source[node.assetLocator],meshes=sceneNodes.filter(mesh=>mesh.modelName==='mesh'&&mesh.prefabIdentifier===node.identifier);
    if(node.modelName!=='gltf'||!raw||!/^[\w-]+\.glb$/i.test(node.assetLocator)||node.isExternalAsset||node.excludeDuringExport||(!meshes.length&&!facePrefabs.has(node.identifier)))
      throw Error('Unsupported compiled mesh prefab.');
    const count=glbPrimitiveMaterials(raw).length;
    if(facePrefabs.has(node.identifier)&&count!==1||meshes.some(mesh=>children(section(mesh,'surfaces')).length!==count||
      children(section(mesh,'surfaces')).some(surface=>!materialRows.some(material=>material.identifier===surface.materialIdentifier))))
      throw Error('Legacy prefab surfaces and material bindings disagree.');
    nestedFiles.add(node.assetLocator);
    const fileName=bytesToHex(md5(raw))+'.glb';
    preservedAssets[fileName]=raw;
    return {modelName:'gltf',name:node.name,identifier:node.identifier,fileName};
  }):[];
  if(sceneNodes.some(node=>node.modelName==='mesh'&&!prefabs.some(prefab=>prefab.identifier===node.prefabIdentifier)))
    throw Error('Missing authored prefab.');
  if([...facePrefabs].some(id=>!prefabs.some(prefab=>prefab.identifier===id)))throw Error('Missing authored face blend-shape prefab.');
  const texturesForPlayback:Row[]=[...cameraRows,...matteRows,...faceTextures].map(node=>{
    const {identifier,name}=node;
    // The missing 'r' is the spelling in SDK 73 device records.
    if(node.modelName==='image_sourced_texture_model')return {modelName:'souceImageRegionTexture',identifier,name,sourceIdentifier:node.sourceSceneObjectIdentifier,...(node.copyMode===1?{copyMode:'boundingBox2d'}:{})};
    if(node.modelName==='cameraTexture')return {modelName:'cameraTexture',identifier,name};
    if((node.modelType??0)!==0||node.sourceIdentifier||!Number.isFinite(node.dilationKernelWidth)||node.dilationKernelWidth<0||
      !Number.isFinite(node.edgeSoftness)||node.edgeSoftness<0||node.edgeSoftness>1)
      throw Error('Unsupported legacy person matte settings.');
    return {modelName:'segmentationTexture',identifier,name,
      ...([67,68].includes(version)?{sourceIdentifier:'',dilationKernelWidth:Math.fround(node.dilationKernelWidth),edgeSoftness:Math.fround(node.edgeSoftness)}:
        {dilationKernelWidth:node.dilationKernelWidth,edgeSoftness:node.edgeSoftness})};
  });
  for(const node of preservedImages){
    const path=node.assetLocator,raw=outer[path];
    if(!raw||typeof path!=='string'||!/^textures\/[\w.-]+\.(png|jpe?g)$/i.test(path)||node.excludeDuringExport||
      node.coordMapping!==0||node.colorEncoding!==0||node.alphaPremultiplicationMode!==2||node.compressionType!==2||
      node.filter!==1||node.uWrapMode!==0||node.vWrapMode!==0||node.hasOfflineMipmaps)
      throw Error('Unsupported preserved script texture settings.');
    const png=/\.png$/i.test(path),bitmap=await createImageBitmap(new Blob([Uint8Array.from(raw)],{type:png?'image/png':'image/jpeg'}));
    try{
      const metadata=textureCycle?section(node,'data_texture_metadata_model'):undefined;
      const width=metadata?.pixelsWide??node.width,height=metadata?.pixelsHigh??node.height;
      if(bitmap.width!==width||bitmap.height!==height||bitmap.width>2048||bitmap.height>2048||
        !Number.isInteger(node.width)||!Number.isInteger(node.height)||node.width<=0||node.height<=0)
        throw Error('Preserved script texture dimensions differ from the source.');
    }finally{bitmap.close();}
    const fileName=bytesToHex(md5(raw))+(png?'.png':'.jpg');preservedAssets[fileName]=raw;expectedFiles.add(path);
    texturesForPlayback.push({modelName:'texture',name:node.name,identifier:node.identifier,fileName,
      originalWidth:node.width,originalHeight:node.height,...(controls?{colorEncoding:'linear',filter:'bilinear'}:{})});
  }
  const environmentFiles=environmentImages.map(node=>{
    const path=node.assetLocator,raw=source[path];
    if(!raw||!/^[\w-]+\.png$/i.test(path)||node.isExternalAsset||node.alphaPremultiplicationMode!==1||
      node.uWrapMode!==1||node.vWrapMode!==0||![1,3].includes(node.filter)||![0,2].includes(node.colorEncoding)||
      node.hasOfflineMipmaps||node.compressionType!==2||node.compressionQuality!==0)
      throw Error('Unsupported legacy environment image settings.');
    const image=core.png(raw);
    if(image.width!==node.width||image.height!==node.height)throw Error('Legacy environment dimensions differ.');
    nestedFiles.add(path);
    return {node,raw,fileName:bytesToHex(md5(raw))+'.png'};
  });
  for(const {node,raw,fileName} of environmentFiles)if(!node.excludeDuringExport)preservedAssets[fileName]=raw;
  for(const {node,fileName} of environmentFiles){
    if(!preservedAssets[fileName])throw Error('Excluded environment preview lacks its shared runtime image.');
    texturesForPlayback.push({modelName:'texture',name:node.name,identifier:node.identifier,fileName,
      originalWidth:node.width,originalHeight:node.height,
      ...(inline&&node.colorEncoding===0?{}:{colorEncoding:node.colorEncoding===2?'RGBD':'linear'}),
      alphaPremultiplicationMode:'none',coordMapping:'equirectangular',
      ...(inline&&node.filter===1?{}:{filter:node.filter===3?'trilinear':'bilinear'}),
      sWrapMode:'repeat',...(inline?{}:{tWrapMode:'clamp'})});
  }
  if(Object.keys(source).some(path=>!nestedFiles.has(path)))throw Error('Unsupported embedded legacy resource.');
  const layers=children(section(root,'layers')).map((node,index,all)=>({
    modelName:'layer',name:node.name,identifier:node.identifier,hidden:!!node.hidden,renderingOrder:all.length-1-index
  }));
  const ordered:Row[]=[
    group('neuralNetworks'),group('playbackControllers'),group('prefabs',prefabs),group('blockInstances'),signature('preprocessor'),group('animations'),
    group('textures',texturesForPlayback),
    ...(version>=73?[group('shaderCodes')]:[]),group('shaders'),signature('postprocessor'),group('components',components),
    group('materials',materialRows),group('renderPasses'),group('layers',layers),group('sounds'),group('animationConfigs'),
    {...group('scene',[...loweredScene,transform(scene.transform)]),visibility:{modelName:'visibility'}},
    {modelName:'script',...(scriptFile?{fileName:scriptFile}:{})},group('blockPrototypes'),...(version>=73?[group('stateMachines')]:[]),
  ];
  const manifest=section(root,'manifest');
  const flags=new Set(['effectUsesAutomaticInstructions','effectUsesComponentEvaluation','effectUsesTouchGestures',
    'effectUsesVisualShaders','effectUsesVisualShadersSdf','effectUsesWarpSmoothing','effectUsesInstruction','effectUsesDynamicInstructions',
    'effectUsesSegmentation','effectUsesFaceTracker','effectUsesFaceTracker3D','effectUsesParticleSystem',
    'effectUsesImageBasedLighting','effectUsesPBRMaterial']);
  if(warp)for(const flag of ['effectUsesFaceDistortion','effectUsesWarpPreProcessor'])flags.add(flag);
  if(retouch)flags.add('effectUsesSkinSmoothing');
  if(warp!==!!manifest.effectUsesWarpPreProcessor||retouch!==!!manifest.effectUsesSkinSmoothing)
    throw Error('Legacy camera passes disagree with declared capabilities.');
  if(controls)for(const flag of ['effectUsesJavaScriptScripting','effectUsesJavascriptToPatchesBridging',
    'effectUsesNativeUIControl','effectUsesNativeUIControlPicker','effectUsesNativeUIControlSlider','effectUsesPersistence'])flags.add(flag);
  if(textureCycle)for(const flag of ['effectUsesJavaScriptScripting','effectUsesJavascriptToPatchesBridging'])flags.add(flag);
  if(bridge)for(const flag of ['effectUsesNativeUIControl','effectUsesNativeUIControlEditableText','effectUsesJavascriptToPatchesBridging'])flags.add(flag);
  if(Object.entries(manifest).some(([key,value])=>key.startsWith('effectUses')&&value===true&&!flags.has(key))||
     manifest.touchGesturesSupportsRawTouch||manifest.touchGesturesSupportsLongPress||manifest.touchGesturesSupportsRotate)
    throw Error('Unsupported legacy effect capabilities.');
  const capabilities:Row[]=[];
  if(trackers.length){
    if(!manifest.effectUsesFaceTracker||!manifest.effectUsesFaceTracker3D||manifest.faceTrackerMinVersion!==10||
       (version!==68?(trackers.length!==1||manifest.faceTrackerMaxFaces!==1):
         !Number.isInteger(manifest.faceTrackerMaxFaces)||manifest.faceTrackerMaxFaces<1||manifest.faceTrackerMaxFaces>5||
         trackers.some(tracker=>(tracker.faceId??0)>=manifest.faceTrackerMaxFaces)))throw Error('Unsupported face tracker capability.');
    capabilities.push({name:'faceTracker',config:{maxFaces:manifest.faceTrackerMaxFaces,minVersion:10}});
    if(!hasAssets&&!(version<=67&&particleNodes.length))capabilities.push({name:'faceTracker3D'});
  }else if(manifest.effectUsesFaceTracker||manifest.effectUsesFaceTracker3D)throw Error('The face tracker capability needs a tracker.');
  const touch=version<73?{name:'touchGestures',config:{tapGesture:!!manifest.touchGesturesSupportsTap}}:{name:'touchGestures'};
  if(version===67&&manifest.effectUsesTouchGestures)capabilities.push(touch);
  if(manifest.effectUsesInstruction){
    if(!manifest.effectUsesDynamicInstructions||!Array.isArray(manifest.instructionTokens)||
      !manifest.instructionTokens.every((token:unknown)=>typeof token==='string'&&token.length>0))
      throw Error('Unsupported legacy instruction settings.');
    const enabled=(kind:string,side:string)=>!!(manifest.effectUsesAutomaticInstructions&&manifest['instructionFind'+kind+side+'CameraEnabled']);
    const find=(kind:string)=>({frontCameraEnabled:enabled(kind,'Front'),backCameraEnabled:enabled(kind,'Back')});
    capabilities.push({name:'instruction',config:{dynamic:{tokens:manifest.instructionTokens},findFace:find('Face'),findHand:find('Hand'),findPerson:find('Person')}});
  }
  if(manifest.touchGesturesSupportsPinch)capabilities.push({name:'pinchGestures'});
  if(version!==67&&manifest.effectUsesTouchGestures)capabilities.push(touch);
  if(!manifest.effectUsesWarpSmoothing)capabilities.push({name:'sharpWarp'});
  if(manifest.effectUsesSegmentation){
    if(!matteRows.length||manifest.segmentationMinVersion!==2)throw Error('Unsupported legacy segmentation capability.');
    capabilities.push({name:'segmentation',config:{minVersion:manifest.segmentationMinVersion}});
  }else if(matteRows.length)throw Error('The person matte requires its segmentation capability.');
  if(!!particleNodes.length!==!!manifest.effectUsesParticleSystem)throw Error('The particle system capability must match the scene.');
  if(particleNodes.length&&version>=68)capabilities.push({name:'particleSystem'});
  if(retouch)capabilities.push({name:'skinSmoothing'});
  if(warp)capabilities.push({name:'faceWarp',config:{usesFaceWarp:true}});
  for(const [enabled,capability] of [[manifest.effectUsesComponentEvaluation,'componentEvaluation'],
    [manifest.touchGesturesSupportsTap,'tapGestures'],[manifest.effectUsesVisualShadersSdf,'visualShadersSdf'],
    [manifest.touchGesturesSupportsPan,'panGestures'],[manifest.effectUsesVisualShaders,'visualShaders']]){
    if(capability==='visualShaders'&&version===67&&particleNodes.length)capabilities.push({name:'particleSystem'});
    if(enabled&&!(bridge&&capability==='visualShaders'))capabilities.push({name:capability});
  }
  if(version===67&&particleNodes.length&&trackers.length)capabilities.push({name:'faceTracker3D'});
  if(version===66&&particleNodes.length){
    capabilities.push({name:'particleSystem'});
    if(trackers.length)capabilities.push({name:'faceTracker3D'});
  }
  if(bridge)capabilities.push({name:'nativeUIControl'},{name:'nativeUIControlEditableText'});
  if(hasAssets){
    if(manifest.effectUsesImageBasedLighting)capabilities.push({name:'imageBasedLighting'});
    if(manifest.effectUsesPBRMaterial)capabilities.push({name:'pbrMaterial'});
    if(bridge){
      if(manifest.effectUsesVisualShaders)capabilities.push({name:'visualShaders'});
      capabilities.push({name:'javascriptToVisualProgrammingBridging'});
    }
    if(trackers.length)capabilities.push({name:'faceTracker3D'});
  }else if(manifest.effectUsesImageBasedLighting||manifest.effectUsesPBRMaterial)throw Error('Unsupported legacy lighting capability.');
  if(controls){
    for(const capability of ['javaScriptScripting','javascriptToVisualProgrammingBridging','nativeUIControl','nativeUIControlPicker',
      ...(controls.slider?['nativeUIControlSlider','persistence']:[])]){
      capabilities.push({name:capability});
    }
  }
  if(textureCycle){
    if(manifest.effectUsesJavaScriptScripting)capabilities.push({name:'javaScriptScripting'});
    capabilities.push({name:'javascriptToVisualProgrammingBridging'});
  }
  const files={project:name+'.arprojpkg',basic:name+'@uncompressed.arfx',etc:name+'@etc.arfx',pvr:name+'@pvr.arfx'};
  const target=section(root,'target').targetPlatforms;
  const header={files,projectName:files.project,projectFileVersion:root.version,
    targetingPlatforms:(controls||inline||blockWarp)&&Array.isArray(target)&&target.length&&target.every(value=>
      ['facebook','instagram'].includes(value)||blockWarp&&['instagram_rtc','messenger_rtc'].includes(value))?target:['facebook','instagram'],
    creatorIdentifier:'Sparkle',creatorPlatform:'web',editorVersion:{codename:'Sparkle',version:'0.5.22',environment:'Release'},
    exportUnixTimestamp:Math.floor(now.getTime()/1000),exportDate:now.toISOString().slice(0,19)+'+0000'};
  const runtime={format:'fbfx',modelName:'document',version:30,scriptingWorldUnit:'m',cameraIdentifier:cameras[0],
    cameraNear:root.cameraNear,cameraFar:root.cameraFar,...(warp?{useWarpPreProcessor:true}:{}),finalRenderPassIdentifier:'',fonts:group('fonts'),svgs:group('svgs'),children:ordered};
  const manifestBytes=encode({version:1,requiredSdkVersion:version+'.0',capabilities,useHighPolyFace:false,
    framerate:manifest.effectFramerate,additionalEnabledChanges:[]});
  const images=imageRows.map(node=>{
    const locator=node.assetLocator,raw=outer[locator];
    const earlyBilinear=version===66&&node.filter===1;
    if(typeof locator!=='string'||!/^textures\/(?:[^/]+\/)*[^/]+\.png$/i.test(locator)||
      /(?:^|\/)\.\.?($|\/)|[:\\]/.test(locator)||!raw||node.colorEncoding!==0||node.coordMapping!==0||
      node.isExternalAsset!==true||node.alphaPremultiplicationMode!==2||
      ![0,1,2,3].includes(node.filter)||node.targetSize!==4||
      node.compressionType!==0||node.compressionQuality!==0||node.excludeDuringExport||node.hasOfflineMipmaps||
      ![0,1,2].includes(node.uWrapMode)||![0,1,2].includes(node.vWrapMode))throw Error('Unsupported legacy file image settings.');
    const image=core.png(raw);
    if((version===74||blockWarp)&&(image.width!==node.width||image.height!==node.height))
      throw Error('The face warp PNG dimensions differ from the source.');
    const alpha=image.rgba.some((value,index)=>index%4===3&&value!==255);
    if(version===67||meshProfile||inline?(Math.max(image.width,image.height)>1024):
      image.width!==image.height||image.width<8||image.width>1024||
      (!earlyBilinear&&(image.width&(image.width-1))!==0)||
      (alpha&&version!==73&&!([68,74,135].includes(version)&&cameraFaces.length)&&!earlyBilinear))throw Error('Unsupported legacy image dimensions or alpha.');
    if(!Number.isInteger(node.width)||!Number.isInteger(node.height)||node.width<=0||node.height<=0)
      throw Error('Invalid authored texture dimensions.');
    expectedFiles.add(locator);
    const mobileSize=earlyBilinear||version===67||meshProfile||inline?Math.max(8,2**Math.ceil(Math.log2(Math.max(image.width,image.height)))):undefined;
    const mipmaps=node.filter===2||node.filter===3;
    const etcPunchThrough=version===67&&alpha&&image.rgba.every((value,index)=>index%4!==3||value===0||value===255);
    return {node,raw,width:image.width,height:image.height,earlyBilinear,mobileSize,alpha:version===73&&!inline||alpha,mipmaps,etcPunchThrough};
  });
  const extra=entries.filter(path=>!expectedFiles.has(path)&&!(version===68&&/^objects\/(?:[^/]+\/)+[^/]+\.(dae|png|jpe?g)$/i.test(path)&&
    !/(?:^|\/)\.\.?($|\/)|[:\\]/.test(path)));
  const omitted=unreferencedMedia(scripted&&!bridge?[]:extra,outer,
    bridge&&script?[root,new TextDecoder().decode(outer[script.assetLocator])]:root,true);
  if(version===74&&!scripted){
    // A repository README beside the project is documentation, not a device asset.
    for(const path of extra)if(/^readme\.md$/i.test(path)&&!JSON.stringify(root).toLowerCase().includes(path.toLowerCase()))omitted.add(path);
  }
  if(meshProfile&&!scripted){
    // SDK 73 kept the .dae and its embedded GLB but did not publish an
    // unrelated SketchUp working file sitting beside the project. Never
    // remove it from Save. Only skip an unreferenced, matching companion.
    const references=JSON.stringify(root).normalize('NFC').toLowerCase();
    const signature=[255,254,255,14,...Array.from('SketchUp Model').flatMap(c=>[c.charCodeAt(0),0])];
    for(const path of extra){
      const base=path.normalize('NFC').toLowerCase();
      if(!/^[^./\\:\x00-\x1f][^/\\:\x00-\x1f]*\.skp$/.test(base)||
         references.includes(base)||references.includes(encodeURIComponent(base).toLowerCase())||
         !signature.every((b,i)=>outer[path][i]===b))continue;
      const dae='/'+base.slice(0,-4)+'.dae';
      if([...expectedFiles].some(f=>f.startsWith('objects/')&&f.normalize('NFC').toLowerCase().endsWith(dae)))omitted.add(path);
    }
  }
  if(extra.some(path=>!omitted.has(path)))throw Error('Unexpected packaged legacy asset.');
  const base={...preservedAssets,'main.json':encode(runtime),'manifest.json':manifestBytes};
  let profiles:Record<'basic'|'etc'|'pvr',Record<string,Uint8Array>>={basic:base,etc:base,pvr:base};
  if(images.length){
    const {encodeLegacyMobileImages}=await import('./legacy-device-images');
    // Source dimensions need not match metadata (for example a 16x16
    // texture may contain an 8x8 image). Preserve the authored dimensions
    // in FBFX, and encode the actual pixel extent for mobile.
    const side=(img:typeof images[number])=>img.width===img.height?img.width:Math.min(128,img.mobileSize!);
    const encoded=await encodeLegacyMobileImages(images.map(img=>({bytes:img.raw,mime:'image/png',width:img.width,height:img.height,
      alpha:img.alpha,etcSize:inline?side(img):version===73&&img.width===img.height?Math.min(64,img.width):img.mobileSize,
      pvrSize:inline?Math.max(8,side(img)):img.mobileSize,
      mipmaps:img.mipmaps,etcPunchThrough:img.etcPunchThrough})));
    profiles={basic:{...preservedAssets},etc:{...preservedAssets},pvr:{...preservedAssets}};
    for(const kind of ['basic','etc','pvr'] as const){
      const files=profiles[kind];
      const fields=images.map(({node,raw,earlyBilinear,alpha},index)=>{
        const compressed=inline&&!alpha;
        const payload=kind==='basic'?(compressed?inlineBasicETC(encoded[index].etc):raw):encoded[index][kind];
        const fileName=bytesToHex(md5(payload))+(kind==='basic'&&!compressed?'.png':'.ktx');
        files[fileName]=payload;
        return {modelName:'texture',name:node.name,identifier:node.identifier,fileName,originalWidth:node.width,originalHeight:node.height,
          ...(version!==73?{colorEncoding:'linear',alphaPremultiplicationMode:'shouldPremultiply'}:{}),
          ...(version!==73||node.filter!==1?{filter:['nearest','bilinear','bilinear+mipmap','trilinear'][node.filter]}:{}),
          ...(node.uWrapMode>0?{sWrapMode:node.uWrapMode===1?'repeat':'mirror'}:earlyBilinear||version===67||[68,74,135].includes(version)&&cameraFaces.length?{sWrapMode:'clamp'}:{}),
          ...(node.vWrapMode>0?{tWrapMode:node.vWrapMode===1?'repeat':'mirror'}:earlyBilinear||version===67||[68,74,135].includes(version)&&cameraFaces.length?{tWrapMode:'clamp'}:{})};
      });
      const playback=[...texturesForPlayback,...fields];
      if(inline){
        const order=new Map(textures.map((t,i)=>[t.identifier,i]));
        playback.sort((a,b)=>order.get(a.identifier)!-order.get(b.identifier)!);
      }
      files['main.json']=encode({...runtime,children:ordered.map(row=>row.modelName==='textures'?group('textures',playback):row)});
      files['manifest.json']=manifestBytes;
    }
  }
  const bytes=writeEffectProfiles(header,omitted.size?omitProjectFiles(editable,omitted):editable,profiles,now.getTime());
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return {extension:'arexport',bytes,sha256:Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')};
}
