import type {CompatibilityCore,Project} from './core';
import {assetBytes} from './compiled-values';
import {publicAsset} from './public-asset';
import {resolveEnvironmentBindings} from './environment-bindings.mjs';
import {environmentSourceDocuments,type EnvironmentAssets,type EnvironmentBinding,type EnvironmentPixels} from './environment-library.mjs';

// These two content-addressed Spark default images are independently present
// in a preserved v174 source package, while v187's stock FaceMask omits them.
const stockBuiltinImages={
 '87798819e923aa7a1df352c412d6cf13.png':{sha256:'7be6784316d437ddfcbdf73c39732ae2ac78eaa0997efcbb10a8353b2c6411f2',width:64,height:32},
 'd0ad2eb085ec23eaae4044c7d47a2ad4.png':{sha256:'ef8fb8ae4c62cf295da41653b3a6e51e0cc26532afaa423c566d3f2b3b1d1f68',width:512,height:256},
} as const;
// v160 stores the environment graph in the root document without a
// projectFormatType. Its diffuse and specular samplers use numeric enums.
const legacyInlineVersions=[68,73,160];

// These source layouts store texture, material and light records inline.
function inlineEnvironmentDocuments(project:Project,version:number):Record<string,{content:unknown}> {
 const scoped=version===161||legacyInlineVersions.includes(version);
 const numericSampler=[...legacyInlineVersions,135,161,171,174].includes(version);
 const records=project.nodes.filter(node=>!scoped||node.document===project.package?.root_document)
  .map(node=>({node,props:JSON.parse(node.properties_json)}));
 const lights=records.filter(({props})=>props.modelName==='environment_light_source_model'&&props.isEnvironmentTextureIdentifierEnabled===true);
 const sceneLight=lights.length===1?lights[0].props:undefined;
 const docs:Record<string,{content:unknown}>={};
 const environments=[];
 for(const {node,props} of records){
  if(props.modelName==='environment_texture_model')environments.push(props);
  if(props.modelName==='texture'){
   if(numericSampler){
    // v161 source/export pairs and the installed v171 Face Mask both use these numeric samplers.
    if(props.colorEncoding!==2||props.alphaPremultiplicationMode!==1||props.coordMapping!==1||
       props.uWrapMode!==1||props.vWrapMode!==0||![1,3].includes(props.filter))continue;
    docs[props.identifier+'.texture']={content:{...props,colorEncoding:'rgbd',alphaPremultiplicationMode:'none',
     coordMapping:'equirectangular',uWrapMode:'repeat',vWrapMode:'clamp',filter:props.filter===3?'trilinear':'bilinear',
     hasOfflineMipmaps:props.hasOfflineMipmaps??false}};
   }else if(version===181){
    // Prayer/Vellum saves the same inline graph with named sampler values.
    if(props.colorEncoding!=='rgbd'||props.alphaPremultiplicationMode!=='none'||
       props.coordMapping!=='equirectangular'||props.uWrapMode!=='repeat'||props.vWrapMode!=='clamp'||
       !['bilinear','trilinear'].includes(props.filter)||props.hasOfflineMipmaps!==false)continue;
    docs[props.identifier+'.texture']={content:{...props}};
   }
  }
  if(props.modelName==='metallicRoughnessPbrMaterial'&&props.environmentEnabled){
   const material={...props};
   if(!material.environmentTextureName&&sceneLight){
    material.environmentTextureName=sceneLight.environmentTextureName;
    if(version===174){
     material.diffuseEnvironmentTextureTransform??=sceneLight.environmentTextureTransform;
     material.specularEnvironmentTextureTransform??=sceneLight.environmentTextureTransform;
    }else material.diffuseEnvironmentTextureTransform=material.specularEnvironmentTextureTransform=sceneLight.environmentTextureTransform;
   }
   docs[node.id+'.material']={content:material};
  }
 }
 docs['inline.arproj']={content:environments.map(env=>({...env,
  diffuseEnvironmentTextureIdentifier:env.diffuseEnvironmentTextureIdentifier+'.texture',
  specularEnvironmentTextureIdentifier:env.specularEnvironmentTextureIdentifier+'.texture'}))};
 return docs;
}

/** Resolve the original authored environment graph within its preserved ZIP.
 * Core verifies ZIP identity and exact asset paths. Every original source
 * document used here is checked against its archived bytes before applying
 * edits; paths never become network URLs. PNG pixels remain encoded/straight.
 */
export async function bindPackagedEnvironmentAssets(project:Project,core:CompatibilityCore):Promise<EnvironmentAssets> {
 const packageData=project.package;
 if(!packageData||project.source_sha256!==packageData.sha256||project.preview.compiled_document||
    project.versions.length!==1||![...legacyInlineVersions,135,161,171,174,178,181].includes(project.versions[0])||!project.source_documents[packageData.root_document])
  throw new Error('Packaged authored environments require a supported preserved source project.');
 const sourceHashes:Record<string,string>={};
 for(const [name,doc]of Object.entries(project.source_documents)){
  if(!doc.original_sha256||! /^[a-f0-9]{64}$/.test(doc.original_sha256))throw new Error('Missing packaged environment source identity.');
  sourceHashes[name]=doc.original_sha256;
 }
 const version=project.versions[0];
 const format=version===161||version===171||version===174||version===181
  ?JSON.parse(project.source_documents[packageData.root_document].original_json).projectFormatType:null;
 if((version===161||version===171)&&format!==0)throw new Error('Unsupported preserved inline project format.');
 if(version===174&&format!=='separated_files'&&format!==0)
  throw new Error('Unsupported preserved v174 project format.');
 if(version===181&&!['single_file','separated_files'].includes(format))
  throw new Error('Unsupported preserved v181 project format.');
 const separated=version===178||((version===174||version===181)&&format==='separated_files');
 const resolved=resolveEnvironmentBindings(separated?environmentSourceDocuments(project,sourceHashes):inlineEnvironmentDocuments(project,version),
  {fallbackSceneEnvironment:version===174});
 const locators=[...new Set(resolved.materials.flatMap(m=>Object.values(m.bindings).map(b=>b.assetLocator)))];
 // Nested .arproj documents have a virtual `member!/path` identity in the
 // importer, while the asset API addresses the actual inner ZIP member.
 const sourceLocators=new Map<string,string>();
 for(const path of Object.keys(sourceHashes)){
  const delimiter=path.indexOf('!/');
  const locator=delimiter<0?path:path.slice(delimiter+2);
  if([...sourceLocators.values()].includes(locator))throw new Error('Ambiguous packaged environment document locator: '+locator);
  sourceLocators.set(path,locator);
 }
 const missingBuiltins=new Set<string>();
 if(version===174&&format===0){
  const candidates=new Set(project.asset_candidates);
  for(const locator of locators){
   if(Object.hasOwn(stockBuiltinImages,locator)&&!candidates.has(locator)&&!candidates.has('internal/'+locator))
    missingBuiltins.add(locator);
  }
 }
 const assets=core.packageAssets(packageData,[...sourceLocators.values(),...locators.filter(locator=>!missingBuiltins.has(locator))]);
 const decoder=new TextDecoder('utf-8',{fatal:true});
 for(const [path,digest]of Object.entries(sourceHashes)){
  const asset=assets[sourceLocators.get(path)!];
  if(!asset||asset.sha256!==digest||decoder.decode(assetBytes(asset.data_hex))!==project.source_documents[path].original_json)
   throw new Error('Packaged environment source differs from its archive: '+path);
 }
 const pixels=new Map<string,EnvironmentPixels>();
 const fetchedBuiltinImages=new Map<string,Uint8Array>();
 const materials:EnvironmentAssets['materials']=new Map();
 for(const material of resolved.materials){
  const bindings:Partial<Record<'diffuse'|'specular',EnvironmentBinding>>={};
  for(const [role,binding]of Object.entries(material.bindings)){
   const asset=assets[binding.assetLocator];
   let source:Uint8Array,sourceSha:string;
   if(asset){source=assetBytes(asset.data_hex);sourceSha=asset.sha256;}
   else{
    const builtin=missingBuiltins.has(binding.assetLocator)
     ?stockBuiltinImages[binding.assetLocator as keyof typeof stockBuiltinImages]:undefined;
    if(!builtin||binding.width!==builtin.width||binding.height!==builtin.height)
     throw new Error('Missing packaged environment image: '+binding.assetLocator);
    let bytes=fetchedBuiltinImages.get(binding.assetLocator);
    if(!bytes){
     const response=await fetch(publicAsset('/assets/studio/builtin-env/'+binding.assetLocator));
     if(!response.ok)throw new Error('Missing preserved Spark built-in environment image: '+binding.assetLocator);
     bytes=new Uint8Array(await response.arrayBuffer());
     fetchedBuiltinImages.set(binding.assetLocator,bytes);
    }
    source=bytes;sourceSha=builtin.sha256;
   }
   const key=sourceSha+':'+binding.colorEncoding;
   let decoded=pixels.get(key);
   if(!decoded){
    const image=core.png(source);
    if(image.source_sha256!==sourceSha||image.width!==binding.width||image.height!==binding.height)
     throw new Error('Packaged environment image identity or dimensions differ.');
    decoded={width:image.width,height:image.height,colorEncoding:binding.colorEncoding,
      layout:'rgba8-top-down-straight-encoded',data:Uint8Array.from(image.rgba)};
    pixels.set(key,decoded);
   }
   if(decoded.width!==binding.width||decoded.height!==binding.height)throw new Error('Shared environment dimensions differ.');
   bindings[role as 'diffuse'|'specular']={...binding,pixels:decoded};
  }
  materials.set(material.document,{...material,bindings});
 }
 return {materials,issues:resolved.issues,uniqueTextures:pixels.size};
}
