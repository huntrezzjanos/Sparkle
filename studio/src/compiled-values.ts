import type {CompatibilityCore,CompiledManifestFields,CompiledMaterialDefaultField,Project,SceneNode} from './core';

/** Native inheritance is flattened in fbfx JSON. Omitted leaves use captured
 * constructor values. Explicit malformed values never become defaults. */
export class CompiledFields {
 constructor(private value:unknown,readonly fields:Record<string,CompiledMaterialDefaultField>){}
 get(key:string):unknown {
  const field=this.fields[key];if(!field)throw new Error('Uncaptured compiled field: '+key);
  let value=this.value;
  for(const part of key.replace(/^base\./,'').split('.')){
   if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Invalid compiled object: '+key);
   if(!Object.hasOwn(value,part))return field.value;
   value=(value as Record<string,unknown>)[part];
  }
  return value;
 }
 number(key:string):number {const v=this.get(key);if(typeof v!=='number'||!Number.isFinite(v)||!Number.isFinite(Math.fround(v)))throw new Error('Invalid compiled number: '+key);return v;}
 integer(key:string):number {const v=this.number(key);if(!Number.isSafeInteger(v))throw new Error('Invalid compiled integer: '+key);return v;}
 color(key:string):number {const v=this.integer(key);if(v<0||v>0xffffffff)throw new Error('Invalid compiled ARGB: '+key);return v;}
 boolean(key:string):boolean {const v=this.get(key);if(typeof v!=='boolean')throw new Error('Invalid compiled boolean: '+key);return v;}
 text(key:string):string {const v=this.get(key);if(typeof v!=='string')throw new Error('Invalid compiled string: '+key);return v;}
 enumeration(key:string):{value:number;name:string}{
  const v=this.get(key),entry=this.fields[key].enum_values?.find(e=>e.name===v||e.value===v);
  if(!entry)throw new Error('Invalid compiled enum: '+key);return entry;
 }
}
export function compiledNode(project:Project,pointer:string):SceneNode {
 const doc=project.preview.compiled_document,nodes=project.nodes.filter(n=>n.document===doc&&n.pointer===pointer);
 if(!doc||nodes.length!==1)throw new Error('Missing or ambiguous compiled node: '+pointer);return nodes[0];
}
export function assetBytes(hex:string):Uint8Array {
 if(hex.length%2||!/^[0-9a-f]*$/i.test(hex))throw new Error('Invalid packaged bytes');
 return Uint8Array.from(hex.match(/../g)??[],v=>parseInt(v,16));
}
export interface CompiledRuntimeProfile {
 name:string;
 manifest_sha256:string;
 requiredSdkVersion:string;
 manifest_fields?:CompiledManifestFields;
 unimplemented_features?:string[];
 /** Classic PBR with narrowly validated defaults alongside it. */
 pbrOnly?:boolean;
}

function compiledPbrOnlyProfile(project:Project,documentJson:string,manifestSha256:string):CompiledRuntimeProfile|null {
 const materials=Object.values(project.preview.materials).filter(material=>material.kind==='pbr');
 if(!materials.length)return null;
 for(const material of materials){
  if(project.nodes.find(node=>node.id===material.source_node_id)?.model!=='metallicRoughnessPbrMaterial')return null;
 }
 let manifest:unknown;
 try{manifest=JSON.parse(documentJson);}catch{return null;}
 if(!manifest||typeof manifest!=='object'||Array.isArray(manifest))return null;
 const value=manifest as Record<string,unknown>,version=value.requiredSdkVersion;
 if(typeof version!=='string'||!/^\d{3}\.0$/.test(version))return null;
 const major=Number(version.slice(0,3));if(major<148||major>181)return null;
 const capabilities=Array.isArray(value.capabilities)?value.capabilities.map(entry=>
  entry&&typeof entry==='object'&&!Array.isArray(entry)&&typeof (entry as Record<string,unknown>).name==='string'
   ?(entry as Record<string,unknown>).name as string:null):[];
 if(!capabilities.includes('pbrMaterial')||capabilities.includes('gltfPbrShader'))return null;
 const modeValues:unknown[]=[];
 const visit=(item:unknown)=>{
  if(Array.isArray(item)){for(const child of item)visit(child);return;}
  if(!item||typeof item!=='object')return;
  for(const [key,child]of Object.entries(item as Record<string,unknown>)){
   if(key==='effectUsesGltfPbrShader')modeValues.push(child);
   visit(child);
  }
 };
 visit(manifest);
 if(modeValues.length>1||modeValues.some(mode=>typeof mode!=='boolean'||mode===true))return null;
 // The v181 ManifestModel reader registers this as a bool; its native
 // completion path writes zero when no explicit default provider is present.
 // Missing selects the saved legacy mode here, but runtime overrides and
 // rendered parity remain unverified.
 return {name:'compiled-classic-pbr-material-only',manifest_sha256:manifestSha256,
  requiredSdkVersion:version,pbrOnly:true};
}

// A scene edit changes the playback ZIP. Its original rendering configuration
// lives in manifest.json and remains available in every saved device profile.
function preservedHologramMaterialProfile(documentJson:string,manifestSha256:string):CompiledRuntimeProfile|null {
 if(manifestSha256!=='f31436e956b95ffd578e13a725f64c55eea3b5a8445756f1656f249c08d3e1e2')return null;
 let manifest:unknown;
 try{manifest=JSON.parse(documentJson);}catch{return null;}
 if(!manifest||typeof manifest!=='object'||Array.isArray(manifest))return null;
 const value=manifest as Record<string,unknown>,capabilities=value.capabilities;
 if(value.requiredSdkVersion!=='171.0'||!Array.isArray(capabilities)||
    !Array.isArray(value.additionalEnabledChanges)||value.additionalEnabledChanges.length!==0)return null;
 const names=capabilities.map(capability=>capability&&typeof capability==='object'&&!Array.isArray(capability)&&
   typeof (capability as Record<string,unknown>).name==='string'?(capability as Record<string,unknown>).name as string:null).sort();
 const expected=['componentEvaluation','faceTracker','faceTracker3D','faceWarp','instruction','pbrMaterial','shaderCode','skinSmoothing'].sort();
 if(names.length!==expected.length||names.some((name,index)=>name!==expected[index]))return null;
 // This exact preserved export has three capabilities outside the Gaze manifest
 // reader. They remain unresolved and are not enabled by this material profile.
 return {name:'hologram-sdk171-known-materials',manifest_sha256:manifestSha256,
  requiredSdkVersion:'171.0',unimplemented_features:['skinSmoothing','faceWarp','shaderCode']};
}
function preservedCoronetMaterialProfile(documentJson:string,manifestSha256:string):CompiledRuntimeProfile|null {
 if(manifestSha256!=='694f167f2872d31a097176a47e8376bd061c28af836b4946c598ba7308c2f4b2')return null;
 let manifest:unknown;
 try{manifest=JSON.parse(documentJson);}catch{return null;}
 if(!manifest||typeof manifest!=='object'||Array.isArray(manifest))return null;
 const value=manifest as Record<string,unknown>,capabilities=value.capabilities;
 if(value.requiredSdkVersion!=='171.0'||!Array.isArray(capabilities)||
    !Array.isArray(value.additionalEnabledChanges)||value.additionalEnabledChanges.length!==0||
    (value.optionalCapabilities??null)!==null)return null;
 const names=capabilities.map(capability=>capability&&typeof capability==='object'&&!Array.isArray(capability)&&
   typeof (capability as Record<string,unknown>).name==='string'?(capability as Record<string,unknown>).name as string:null).sort();
 const expected=['faceTracker','faceTracker3D','faceWarp','instruction','pbrMaterial','skinSmoothing'].sort();
 if(names.length!==expected.length||names.some((name,index)=>name!==expected[index]))return null;
 // The exact package may enter the material path, but unrelated tracking,
 // skin, and face-warp behavior is not enabled by this profile. Emissive
 // texture remains gated per material by CompiledSceneRuntime.
 return {name:'coronet-crocodylia-sdk171-known-materials',manifest_sha256:manifestSha256,
  requiredSdkVersion:'171.0',unimplemented_features:['skinSmoothing','faceWarp',
   'defaultMaterial.emissiveTextureIdentifier']};
}
/** Explicit reconstruction profile. SDK context comes from the retained
 * manifest, never from the unrelated numeric fbfx format version. The
 * PBR-only fallback is independent of unrelated manifest features: it admits
 * classic PBR materials only when their individual inputs pass strict gates. */
export function compiledProfile(project:Project,core:CompatibilityCore,options:{allowPbrOnly?:boolean}={}):CompiledRuntimeProfile {
 const doc=project.preview.compiled_document,graph=doc&&project.compiled_scenes?.[doc];
 if(!graph||graph.format_version!==30||!project.package||project.package.root_document!==doc)
  throw new Error('Recovered compiled lighting requires its retained fbfx30 package.');
 const manifest=core.packageAssets(project.package,['manifest.json'])['manifest.json'];
 if(!manifest)throw new Error('Compiled package manifest is missing.');
 const documentJson=new TextDecoder('utf-8',{fatal:true}).decode(assetBytes(manifest.data_hex));
 // The same restricted default-lighting profiles as Viewer. Individual
 // materials, extraction geometry and light fields are checked at binding.
 const saved=JSON.parse(documentJson);
 if(saved?.version===1){
  const lights=graph.objects.filter(o=>o.model.endsWith('LightSource'));
  const simple=lights.every(o=>o.model==='ambientLightSource'||o.model==='directionalLightSource');
  if(saved.requiredSdkVersion==='170.0'&&simple&&graph.materials.every(m=>m.model!=='metallicRoughnessPbrMaterial')&&
     Object.values(project.preview.materials).some(m=>m.kind==='phong'&&m.image_textures?.diffuse))
   return {name:'sdk170-textured-standard',requiredSdkVersion:'170.0',manifest_sha256:manifest.sha256};
  if(saved.requiredSdkVersion==='148.0'&&simple&&
     Object.values(project.preview.materials).some(m=>m.diffuse_texture_id?.startsWith('image_sourced_texture_model:')))
   return {name:'sdk148-extracted-face-specular',requiredSdkVersion:'148.0',manifest_sha256:manifest.sha256};
  // SDK 133 combines standard lit meshes, mesh particles and PBR in a single
  // scene. The standard path still validates each material independently and
  // never assigns a standard shader to PBR or particle-only texture bindings.
  if(saved.requiredSdkVersion==='133.0'&&lights.length&&lights.every(o=>o.model==='directionalLightSource')&&
     Array.isArray(saved.additionalEnabledChanges)&&saved.additionalEnabledChanges.length===0&&
     Array.isArray(saved.capabilities)&&saved.capabilities.every((c:{name?:string})=>
       ['faceTracker','skinSmoothing','faceWarp','faceTracker3D','particleSystem','pbrMaterial'].includes(c?.name??'')))
   return {name:'sdk133-standard-directional',requiredSdkVersion:'133.0',manifest_sha256:manifest.sha256};
 }
 const coronetProfile=preservedCoronetMaterialProfile(documentJson,manifest.sha256);
 if(coronetProfile)return coronetProfile;
 const hologramProfile=preservedHologramMaterialProfile(documentJson,manifest.sha256);
 if(hologramProfile)return hologramProfile;
 const pbrFallback=()=>options.allowPbrOnly?compiledPbrOnlyProfile(project,documentJson,manifest.sha256):null;
 let fields:CompiledManifestFields;
 try{fields=core.inspectCompiledManifest({studio_version:181,document_json:documentJson});}
 catch(error){const fallback=pbrFallback();if(fallback)return fallback;throw error;}
 const enabledFeatures=Array.isArray(fields.enabled_features)?fields.enabled_features:[];
 const optionalCapabilities=Array.isArray(fields.optional_capabilities)?fields.optional_capabilities:[];
 const additionalEnabledChanges=Array.isArray(fields.additional_enabled_changes)?fields.additional_enabled_changes:[];
 if(enabledFeatures.includes('gltfPbrShader')||
    optionalCapabilities.some(capability=>capability.name==='gltfPbrShader'&&capability.allowed))
  throw new Error('The glTF-conformant PBR shader mode is not admitted by this renderer.');
 if(manifest.sha256==='1b475c8ca7cd85e67a606ef3c244c239bc086ba4ee9c633cef1d0eef101a7087'&&fields.required_sdk_version.major===171)
  return {name:'anime-sdk171-default',manifest_sha256:manifest.sha256,requiredSdkVersion:'171.0',manifest_fields:fields};
 if(fields.required_sdk_version.major!==178||fields.required_sdk_version.mode!==0||additionalEnabledChanges.length||optionalCapabilities.length||enabledFeatures.includes('componentEvaluation')||
    !['imageBasedLighting','pbrMaterial'].every(name=>enabledFeatures.includes(name))){
  const fallback=pbrFallback();if(fallback)return fallback;
  throw new Error('Compiled manifest is outside the recovered SDK 178 lighting profile.');
 }
 return {name:'compiled-fbfx30-sdk178-classic-reconstruction-v1',manifest_sha256:manifest.sha256,requiredSdkVersion:'178.0',manifest_fields:fields};
}
