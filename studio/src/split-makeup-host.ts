import {strFromU8,strToU8} from 'fflate';
import {bytesToHex} from '@noble/hashes/utils';
import {md5} from '@noble/hashes/legacy';
import {particleControlValue,particleNumberControls} from './particle-authoring';
import {restoreSplitPointRange} from './point-light-range';

type Row=Record<string,any>;
type Files=Record<string,Uint8Array>;
type Profile='basic'|'etc'|'pvr';
const digest=(b:Uint8Array)=>bytesToHex(md5(b));
const decode=(b:Uint8Array):Row=>JSON.parse(strFromU8(b));
const encode=(n:Row)=>strToU8(JSON.stringify(n));
const kids=(n:Row):Row[]=>n.children??[];
function* tree(n:Row):Generator<Row>{yield n;for(const c of kids(n))yield*tree(c);}
function one<T>(list:T[],what:string){
  if(list.length!==1)throw Error('Missing or ambiguous '+what+' in split host.');
  return list[0];
}
const section=(n:Row,key:string)=>one(kids(n).filter(c=>c.modelName===key),key);
const pathOK=(k:unknown):k is string=>typeof k==='string'&&k.split('/').every(x=>x&&x!=='.'&&x!=='..'&&!/[\\:\0]/.test(x));
function file(files:Files,k:unknown){
  if(!pathOK(k)||!Object.hasOwn(files,k))throw Error('Missing or invalid split scene file.');
  return files[k];
}
const identity=(x:Row)=>x&&x.offsetU===0&&x.offsetV===0&&x.rotation===0&&x.scaleU===1&&x.scaleV===1;
const builtinSkin='ffec9e2cbaea4890e9ce435a81e8b146';
// The existing public v181 compiler texture cache contains this exact
// source-matched 64px basic variant. The mobile profiles keep the 128px PNG.
const basicSkin='iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAMAAACdt4HsAAAAS1BMVEVMaXH/AAD/AAD/AAD/AAD+AAD9AAD9AAD9AAD9AAD9AAD9AAD9AAD9AAD9AAD9AAD9AAD9AAD7AQL9AADqFQCzTgCbZgCTbQDkATxfYjIwAAAAE3RSTlMAAwkUIjNIV2d2ip2twdTf6/T83+5yvQAAAkhJREFUeAHtlwGL6zgQg6Vxenf//9cudGtdO9bg52IupA84WJ5CwOtUnzVTnHXxv4vnj/UJgO9PNEGnAIIFoL0GCDoFECTmNaR5mbEH2D1up5irS4Jkxh7A0uqfhKkdgAgyGMNd+QmZocHo6guiwSIjorUWTw1OLHkKHgyzVwBfgKNFKzvX7qQKih0g17ef2MpJZmsNWPyTv1UiNiU4f9nPECC0AoLttb7tJyKoLEEFqAKClzegATEKCOACwdvr8FdIxgSrS+AEonfh108wFCFSExBB2v14SgLidhsdetzvHSDbU3SEUPQERDbl1/bfv+46breD31/fGICvb75m9HwEixmITrAQ4u8IZhA1z/zDXFq9wyIYHS7Be690IMXjgFUjtiQOMSUECEQyLokEs/xI1uJXwa39XLmiXkRTwWgtGHifa4y3DFXxGl/dfTqZA90yJu3kVc/d3kaWQHh4TXIR8bv/0gKf6w/gJwEECdelAozhdQR9Ugjj9FEGwYDfK+GzHpQvPPzQngCpSxuErP96CBwQ8y/iTfoLU/cdoQPCMYYh4Q3Bu987IrYBuhNkDZ1cARbz3ki992pi0nryzjXtblyrEyq94rkEFQAJWMVze/ofvQsFKJtOEbY7gAHrgXhF7MKn1CWsACiZee8YgqCX89EfbuAK0GDkB1dGuYf9MdILK2AiEmNGQjSzv+yyfQOAXEki7FP1zZ03HSXuD9SMefAxpxfs7GunIall5zn7GSARiYEB6UVel343ErOES78bSwWw+efqX+GjpgI7rxZ8AAAAAElFTkSuQmCC';
function skinImage(files:Files,doc:Row,t:Row){
  const source=file(files,t.assetLocator),id=digest(source);
  const configs=kids(section(doc,'exportConfig')).filter(n=>t.exportConfigurations?.includes(n.identifier));
  if(t.modelName!=='texture'||t.isExternalAsset!==true||t.excludeDuringExport||t.excludeFromPackage||
    id!==builtinSkin||t.assetDataHash!==id||t.width!==128||t.height!==128||t.hasOfflineMipmaps||
    t.filter!=='bilinear'||t.colorEncoding!=='linear'||t.uWrapMode!=='clamp'||t.vWrapMode!=='clamp'||
    t.alphaPremultiplicationMode!=='should_premultiply'||t.coordMapping!=='none'||t.compressionQuality!=='high'||
    t.targetSize!=='largest'||t.exportConfigurations?.length!==2||configs.length!==2||
    ![1,2].every(v=>configs.some(c=>c.targetFormat===v&&c.accuracy==='best'&&c.active!==false)))
    throw Error('Unsupported smoothing texture settings on '+t.name+'.');
  const basic=Uint8Array.from(atob(basicSkin),c=>c.charCodeAt(0));
  if(digest(basic)!=='43b19d269891a9b1458e90ffe542f38b')throw Error('Invalid smoothing texture cache.');
  return (target:Profile,members:Files)=>{
    const pixels=target==='basic'?basic:source,fileName=digest(pixels)+'.png';
    if(members[fileName]&&digest(members[fileName])!==digest(pixels))throw Error('Conflicting smoothing texture.');
    members[fileName]=pixels;
    return {modelName:'texture',identifier:t.identifier,name:t.name,originalWidth:t.width,originalHeight:t.height,fileName};
  };
}

function skinMaterial(m:Row){
  if(!m.isDiffuseTextureIdentifierEnabled||!identity(m.diffuseTextureTransform)||m.alphaTestEnabled||
     m.cullMode!=='back'||m.doubleSided||m.transparency!==1||
     !['Alpha','Red','Green','Blue'].every(c=>m['writesToColorBuffer'+c]===true)||
     !Number.isFinite(m.smoothingFactor)||m.smoothingFactor<0||m.smoothingFactor>1)
    throw Error('Unsupported retouch material '+m.name+'.');
  return {modelName:m.modelName,identifier:m.identifier,name:m.name,depthTestEnabled:m.readDepth,
    depthWriteEnabled:m.writeDepth,diffuseTextureIdentifier:m.diffuseTextureName,
    diffuseTextureTransform:{modelName:'textureTransform'},fullScreen:m.fullFrameSmoothing,
    shadingParams:{modelName:'materialLightingParams'},skinSmoothingFactor:m.smoothingFactor};
}

function particle(n:Row,stars:Map<string,string>){
  const v=(key:string)=>{
    const x=n['emitter.'+key];
    if(!Number.isFinite(Math.fround(x))||typeof x!=='number')throw Error('Invalid emitter field '+key+'.');
    return x;
  };
  if(n['emitter.emissionType']!=='point'||n['emitter.spaceType']!=='world_space'||n.isWarmupActive||
    typeof n['emitter.billboarding']!=='boolean'||!n.isMaterialIdentifierEnabled||!n.materialIdentifier||
    !stars.has(n.particlePrefabIdentifier)||stars.get(n.particlePrefabIdentifier)!==n.particlePrefabHash||
    v('innerRadius')||v('outerRadius')||v('opticalFlowSensitivity')||
    ['min','max'].some(prefix=>['X','Y','Z','W'].some((axis,i)=>v(prefix+'Color'+axis)!==[1,0,1,1][i]))||
    ['X','Y','Z'].some(a=>v('minPosition'+a)||v('maxPosition'+a)))throw Error('Unsupported point emitter '+n.name+'.');
  const config:Row={modelName:'sceneParticleEmitterConfig',particleTypeDescriptions:[],
    colorModulationHSVA:{modelName:'Vector4'},colorModulationHSVADelta:{modelName:'Vector4'},
    position:{modelName:'Vector3'},positionDelta:{modelName:'Vector3'},gravity:{modelName:'Vector3'}};
  for(const field of particleNumberControls){
    const value=particleControlValue(field,n[field.source]);
    if(field.axis){
      const vector=config[field.runtime]??={modelName:'Vector3'};
      // The default z spread in the reconstructed native reader is nonzero.
      if(value!==0||field.source==='emitter.velocityAngleDeltaZ')vector[field.axis]=value;
    }else if(value!==0||!field.source.endsWith('Delta')||field.source==='emitter.velocityDelta'){
      if(!['innerRadius','outerRadius'].includes(field.runtime))config[field.runtime]=value;
    }
  }
  if(n.isForceActive)for(const a of ['X','Y','Z']){
    const value=Math.fround(v('gravity'+a));if(value)config.gravity[a.toLowerCase()]=value;
  }
  if(n.isDragActive)for(const k of ['linearDamping','rotationalDamping']){
    const base=v(k),delta=v(k+'Delta');
    if(base<0||delta<0||delta>base)throw Error('Invalid damping range on '+n.name+'.');
    if(base)config[k]=Math.fround(base);
    if(delta)config[k+'PercentageDelta']=Math.fround(delta/base);
  }
  return {modelName:'particleSystem',config,billboarding:n['emitter.billboarding'],
    materialIdentifier:n.materialIdentifier,particlePrefabIdentifier:n.particlePrefabIdentifier};
}

/** Operate only on a temporary split-project copy. Keep the original graph
 * in the editable package. The caller compiles its patch records separately. */
export function prepareSplitHost(doc:Row,files:Files){
  if(doc.version?.prod!==178)return;
  const scenePaths=kids(doc).map(n=>n.sectionFileLocation).filter(s=>typeof s==='string'&&s.endsWith('.scene'));
  const patches=doc.visual_programming?.sectionFileLocation;
  if(scenePaths.length!==1||typeof patches!=='string'||!patches.endsWith('.patches'))return;
  const scenePath=scenePaths[0],scene=decode(file(files,scenePath)),program=decode(file(files,patches));
  const graph=program.visual_programming??program;
  if(scene.modelName!=='scene'||!Array.isArray(graph.patches))return;
  const pointLights=Array.from(tree(scene)).filter(n=>n.modelName==='point_light_source_model');
  const expand=(r:Row):Row=>r.sectionFileLocation?decode(file(files,r.sectionFileLocation)):r;
  const materials=section(doc,'materials'),textures=section(doc,'textures');
  const sources=kids(materials).map(ref=>({ref,mat:expand(ref)}));
  const images=kids(textures).map(expand);
  const retouch=sources.filter(({mat})=>mat.modelName==='retouchingMaterial');
  const retouchTextureIds=new Set<string>(),smoothing=new Map<string,ReturnType<typeof skinImage>>();
  const restored=new Map<string,Row>();
  for(const {mat} of retouch){
    const image=one(images.filter(t=>t.identifier===mat.diffuseTextureName),'retouch texture');
    retouchTextureIds.add(image.identifier);
    smoothing.set(image.identifier,skinImage(files,doc,image));
    restored.set(mat.identifier,skinMaterial(mat));
  }
  const flags=new Map<string,Row>(),stars=new Map<string,string>(),particles=new Map<string,Row>();
  const bindings=new Map<string,string>();
  function finish(){
    const manifest=section(doc,'manifest');
    manifest.effectUsesSkinSmoothing=false;manifest.effectUsesParticleSystem=false;
    delete doc.visual_programming;
    for(const k of Object.keys(graph))if(Array.isArray(graph[k]))graph[k]=[];
    files[patches]=encode(program);
    for(const prefab of kids(section(doc,'prefabs'))){
      if(prefab.modelName!=='star_shape_model')continue;
      const path=prefab.assetLocator;
      if(!pathOK(path)||!path.endsWith('.glb')||prefab.isExternalAsset!==false||stars.has(prefab.identifier))
        throw Error('Invalid star geometry binding.');
      stars.set(prefab.identifier,digest(file(files,'internal/'+path)));
      prefab.modelName='gltf';delete prefab.innerRadius;delete prefab.outerRadius;
    }
    for(const {ref,mat} of sources){
      if(restored.has(mat.identifier))continue;
      const extra:Row={};
      if(mat.cullMode==='front'){extra.cullMode='front';mat.cullMode='back';}
      // The split inspector retains disabled color swatches. Native v178 PBR
      // still writes black for disabled emission and sheen, but preserves a
      // stored nonzero alpha threshold even when the toggle is off.
      if(mat.modelName==='metallicRoughnessPbrMaterial'){
        if(mat.emissiveEnabled===false)extra.emissiveFactor=0xff000000;
        if(mat.sheenEnabled===false)extra.sheenColorFactor=0xff000000;
        if(mat.alphaTestEnabled===false&&mat.alphaTestThreshold){
          if(!Number.isFinite(mat.alphaTestThreshold)||mat.alphaTestThreshold<0||mat.alphaTestThreshold>1)
            throw Error('Invalid material alpha threshold.');
          extra.alphaTestThreshold=mat.alphaTestThreshold;
        }
      }
      if(mat.reflectiveTextureName){
        if(mat.modelName!=='defaultMaterial'||!mat.isReflectiveTextureIdentifierEnabled||
           !identity(mat.reflectiveTextureTransform)||!images.some(t=>t.identifier===mat.reflectiveTextureName))
          throw Error('Unverified reflection binding on '+mat.name+'.');
        extra.environmentTextureIdentifier=mat.reflectiveTextureName;
        extra.environmentTextureTransform={modelName:'textureTransform'};
        delete mat.reflectiveTextureName;mat.isReflectiveTextureIdentifierEnabled=false;
      }
      if(Object.keys(extra).length){
        flags.set(mat.identifier,extra);
        if(ref.sectionFileLocation)files[ref.sectionFileLocation]=encode(mat);
      }
    }
    materials.children=kids(materials).filter(ref=>!retouch.some(r=>r.ref===ref));
    textures.children=kids(textures).filter(ref=>!retouchTextureIds.has(expand(ref).identifier));
    for(const node of tree(scene)){
      if(node.modelName==='emitter'){
        if(particles.has(node.identifier))throw Error('Duplicate emitter in split host.');
        particles.set(node.identifier,particle(node,stars));
        // The ordinary scene compiler owns transforms, visibility and layers.
        // Use a temporary object in the original position to retain all three.
        for(const k of Object.keys(node))if(k.startsWith('emitter.')||['isDragActive','isForceActive','isWarmupActive',
          'isMaterialIdentifierEnabled','particlePrefabIdentifier','particlePrefabHash','materialIdentifier'].includes(k))delete node[k];
        node.modelName='sceneObject';node.shapeColor='0xff808080';node.shapeType=0;
      }
      if(restored.has(node.materialIdentifier)){
        if(node.modelName!=='facehigh'||bindings.has(node.identifier))throw Error('Unsupported retouch binding.');
        const carrier=sources.find(({mat})=>mat.modelName==='defaultMaterial');
        if(!carrier)throw Error('Missing retouch carrier.');
        bindings.set(node.identifier,node.materialIdentifier);node.materialIdentifier=carrier.mat.identifier;
      }
    }
    files[scenePath]=encode(scene);
  }

  function restore(out:Row,members:Files,target:Profile){
    for(const [id,hash] of stars){
      const prefab=one(kids(section(out,'prefabs')).filter(p=>p.identifier===id),'compiled star');
      if(prefab.modelName!=='gltf'||prefab.fileName!==hash+'.glb'||digest(file(members,prefab.fileName))!==hash)
        throw Error('Changed particle geometry in '+target+'.');
    }
    const nodes=Array.from(tree(section(out,'scene')));
    for(const light of pointLights){
      const compiled=nodes.find(n=>n.modelName==='pointLightSource'&&n.identifier===light.identifier);
      if(compiled)restoreSplitPointRange(light,compiled);
    }
    for(const [id,fields] of particles){
      const current=one(nodes.filter(n=>n.identifier===id),'emitter');
      if(current.modelName!=='sceneObject')throw Error('Missing particle carrier.');
      Object.assign(current,fields);
    }
    for(const [id,mat] of bindings)one(nodes.filter(n=>n.identifier===id),'retouch face').materialIdentifier=mat;
    const table=section(out,'materials'),compiled=kids(table);
    for(const [id,fields] of flags)Object.assign(one(compiled.filter(n=>n.identifier===id),'surface material'),fields);
    table.children=sources.map(({mat})=>restored.get(mat.identifier)??one(compiled.filter(n=>n.identifier===mat.identifier),'material'));
    const textures=section(out,'textures');
    for(const make of smoothing.values())(textures.children??=[]).push(make(target,members));
  }
  return {scene,finish,restore,retouchTextureIds};
}
