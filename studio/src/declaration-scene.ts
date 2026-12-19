import {unzipSync,zipSync} from 'fflate';
import {md5} from '@noble/hashes/legacy';
import {bytesToHex} from '@noble/hashes/utils';
import type {CompatibilityCore,NativeSparkExport,Project} from './core';
import {writeEffectProfiles} from './spark-export-zip.mjs';

type Row=Record<string,any>;
type Files=Record<string,Uint8Array>;
const read=(b:Uint8Array):Row=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b));
const encode=(v:unknown)=>new TextEncoder().encode(JSON.stringify(v));
const children=(n:Row):Row[]=>n.children??[];
const group=(n:Row,k:string)=>children(n).filter(r=>r.modelName===k);
const one=<T>(a:T[])=>a.length===1?a[0]:undefined;
function* walk(n:Row):Generator<Row>{
  yield n;
  for(const c of children(n))yield*walk(c);
}
const safe=(s:unknown):s is string=>typeof s==='string'&&!/[\\:\x00-\x1f]/.test(s)&&s.split('/').every(p=>p&&p!=='.'&&p!=='..');
function emptyLegacyGraph(n:Row){
  const g=one(children(n)),p=g&&one(children(g));
  if(g?.modelName!=='patch_graph_model'||Object.keys(g.valuesMap??{}).length||
    p?.modelName!=='patch_model'||p.name!=='kRootPatchName')return false;
  const expected=new Set(['patches_model','connections_model','patch_input_ports_model','patch_output_ports_model','patch_metadata_model']);
  for(const item of children(p))if(!expected.delete(item.modelName)||children(item).length)return false;
  return !expected.size;
}

interface Image {material:string;record:Row;file:Uint8Array}
function jpeg(texture:Row,material:Row,file:Uint8Array):Image|undefined{
  const m=one(children(texture));
  if(texture.modelName!=='texture'||texture.excludeDuringExport||texture.isExternalAsset!==true||
    texture.coordMapping!==0||texture.filter!==1||texture.colorEncoding!==0||texture.alphaPremultiplicationMode!==2||
    texture.uWrapMode!==0||texture.vWrapMode!==0||texture.compressionType!==0||texture.compressionQuality!==0||
    m?.modelName!=='data_texture_metadata_model'||m.pixelsWide!==texture.width||m.pixelsHigh!==texture.height||
    m.detectedAlphaChannel!==0||file?.[0]!==255||file[1]!==216||file[2]!==255||m.assetDataHash!==bytesToHex(md5(file))||
    material.diffuseTextureName!==texture.identifier||material.isDiffuseTextureIdentifierEnabled!==true)return;
  return {material:material.identifier,file,record:{modelName:'texture',identifier:texture.identifier,name:texture.name,
    originalWidth:texture.width,originalHeight:texture.height,fileName:m.assetDataHash+'.jpeg'}};
}

// Lower the geometry half of a graph-driven scene. The caller separately
// validates and emits the graph. Never accept an executable script, a wired
// script port, or an interactive block as a static decoration.
function prepare(core:CompatibilityCore,project:Project){
  if(project.preview.compiled_document||project.source_extension==='arexport'||!project.versions.includes(171)||
    !project.nodes.some(n=>n.model==='block_model'))return;
  const saved=core.exportNative(project);
  if(saved.extension!=='arprojpkg')return;
  const outer=unzipSync(saved.bytes),key=one(Object.keys(outer).filter(k=>/\.arproj$/i.test(k)));
  if(!key||key.includes('/')||outer[key][0]!==80)return;
  const inner=unzipSync(outer[key]),root=read(inner['main.json']);
  if(root.version?.prod!==171||root.usingPatchesV2!==true||!root.visual_programming?.patches?.length||
    children(root).some(n=>n.sectionFileLocation)||Object.keys(outer).some(k=>/\.[cm]?[jt]sx?$/i.test(k)))return;
  const scripts=one(group(root,'scripts_model')),blocks=one(group(root,'block_documents_model'));
  const bridge=scripts&&one(children(scripts)),definition=blocks&&one(children(blocks));
  if(!blocks||bridge?.modelName!=='script_bridging_variables_model'||definition?.modelName!=='block_model'||
    definition.downloadable||definition.excludeFromPackage||!definition.isExternalAsset||
    !Array.isArray(definition.instances)||definition.instances.length>1)return;
  const declarations=new Set<string>();
  for(const v of children(bridge)){
    if(v.modelName!=='script_patch_read_variable_model'||v.type!==4||typeof v.identifier!=='string'||children(v).length)return;
    declarations.add(v.identifier);
  }
  if(!declarations.size||declarations.size!==children(bridge).length)return;
  const refs=JSON.stringify(root);
  for(const id of [bridge.identifier,...declarations])if(!id||refs.split(JSON.stringify(id)).length!==2)return;
  const path=definition.assetLocator;
  if(!safe(path)||!/^blocks\/[^/]+\/[^/]+\.arblock$/i.test(path)||!outer[path])return;
  const folder=path.slice(0,path.lastIndexOf('/')+1),block=unzipSync(outer[path]),doc=read(block['main.json']);
  if(doc.version?.prod!==95||doc.visual_programming?.patches?.length||doc.visual_programming?.connections?.length)return;
  for(const g of children(doc)){
    if(g.sectionFileLocation)return;
    if(!children(g).length)continue;
    if(g.modelName==='patch_graphs_model'&&emptyLegacyGraph(g))continue;
    if(g.modelName==='scripts_model'&&children(g).every(c=>c.modelName==='script_bridging_variables_model'&&!children(c).length))continue;
    if(!['scene','layers','textures','materials','prefabs','asset_collections_model','3_d_objects_model'].includes(g.modelName))return;
  }
  const all=[...walk(root)],nodes=[...walk(doc)],hosts=all.filter(n=>n.modelName==='block_scene_model');
  if(hosts.length!==definition.instances.length)return;
  const finish=(image?:Image)=>{
    delete blocks.children;delete bridge.children;
    root.visual_programming={graphs:[],patches:[],connections:[]};
    const manifest=one(group(root,'manifest'));
    if(!manifest)return;
    for(const key of ['effectUsesBlocks','effectUsesFacialGestureRecognition','effectUsesVariadicMath','effectUsesComponentEvaluation'])manifest[key]=false;
    // Previously imported OBJ files may have a disabled PBR switch on a
    // Phong material. Omit that redundant default only on the device copy.
    for(const n of all)if(n.modelName==='dependent_material_model'&&n.vertexColorEnabled===false)delete n.vertexColorEnabled;
    inner['main.json']=encode(root);outer[key]=zipSync(inner,{level:0});
    return {copy:core.import(zipSync(outer,{level:0}),project.name+'.arprojpkg'),image,saved};
  };
  if(!hosts.length){
    // Following the template's guide removes the placeholder from the
    // scene, but keeps its definition and sources in the editable library.
    // An uninstantiated block must not reappear alongside the new model.
    if(!definition.identifier||refs.split(JSON.stringify(definition.identifier)).length!==2||
      !all.some(n=>n.modelName==='3_d_object_instance_model')||
      all.some(n=>n!==definition&&typeof n.assetLocator==='string'&&n.assetLocator.startsWith(folder)))return;
    for(const file of Object.keys(outer))if(file.startsWith(folder))delete outer[file];
    return finish();
  }
  const host=one(hosts);
  const mount=one(nodes.filter(n=>n.modelName==='block_root_object_model'));
  if(!host||definition.instances[0]!==host.identifier||children(host).length||Object.keys(host.customPortValues??{}).length||
    !mount||mount.hidden||mount.cameraVisibility!==3||mount.outputVisibility!==3||
    !['sx','sy','sz','x','y','z','rx','ry','rz'].every(k=>mount.transform?.[k]===(k.startsWith('s')?1:0)))return;
  const layer=one(nodes.filter(n=>n.modelName==='layer'));
  if(!layer||layer.hidden||nodes.some(n=>n.layerIdentifier&&n.layerIdentifier!==layer.identifier))return;
  const branch=one(group(mount,'3_d_object_instance_model'));
  if(!branch||children(mount).some(n=>n!==branch&&(!['block_inputs_model','block_outputs_model','block_metadata_model'].includes(n.modelName)||children(n).length)))return;
  const ids=new Set(all.map(n=>n.identifier));
  for(const n of nodes){
    if(n.identifier&&ids.has(n.identifier))return;
    ids.add(n.identifier);
    if(n.layerIdentifier)n.layerIdentifier=host.layerIdentifier;
  }
  const materials=one(group(doc,'materials')),material=materials&&one(children(materials));
  if(!material||!['defaultMaterial','dependent_material_model'].includes(material.modelName)||material.castsShadow!==false||
    material.receivesShadow!==false||material.writesToColorBuffer!==15||material.isNormalTextureIdentifierEnabled)return;
  delete material.castsShadow;delete material.receivesShadow;delete material.writesToColorBuffer;
  for(const c of ['Red','Green','Blue','Alpha'])material['writesToColorBuffer'+c]=true;
  // v95 block Phong materials supply three diffuse components. Their
  // transparency is separate. When flattening into an ARGB scene, leaving
  // the high byte zero multiplies that opacity by zero in the Player.
  if(!Number.isInteger(material.diffuseFactor)||material.diffuseFactor<0||material.diffuseFactor>0xffffffff)return;
  if(material.lightingEnabled&&material.diffuseFactor<=0xffffff)material.diffuseFactor+=0xff000000;
  material.normalTextureScale=1;
  const assets=new Set([path]);
  const textures=nodes.filter(n=>n.modelName==='texture');
  let image:Image|undefined;
  if(textures.length){
    const t=one(textures);
    if(!t||!safe(t.assetLocator)||!/^textures\/[^/]+\.jpe?g$/i.test(t.assetLocator))return;
    const location=folder+t.assetLocator;
    image=jpeg(t,material,outer[location]);
    if(!image)return;
    assets.add(location);
    delete material.diffuseTextureName;material.isDiffuseTextureIdentifierEnabled=false;
  }else if(material.diffuseTextureName||material.isDiffuseTextureIdentifierEnabled)return;
  for(const section of ['materials','prefabs','asset_collections_model','3_d_objects_model']){
    const to=one(group(root,section)),from=one(group(doc,section));
    if(!to||!from||children(from).length!==1)return;
    (to.children??=[]).push(...children(from));
  }
  const prefab=one(nodes.filter(n=>n.modelName==='gltf')),collection=one(nodes.filter(n=>n.modelName==='asset_collection_model'));
  const glb=prefab?.assetLocator,fbx=collection?.assetLocator;
  if(!safe(glb)||!/^[\w-]+\.glb$/i.test(glb)||!block[glb]||inner[glb]||Object.keys(block).length!==2||
    !safe(fbx)||!/^objects\/.+\.fbx$/i.test(fbx)||outer[fbx]||!outer[folder+fbx])return;
  assets.add(folder+fbx);inner[glb]=block[glb];outer[fbx]=outer[folder+fbx];
  for(const k of Object.keys(outer))if(k.startsWith('blocks/')){
    if(!k.endsWith('/')&&!assets.has(k))return;
    delete outer[k];
  }
  host.modelName='sceneObject';host.children=[branch];delete host.customPortValues;
  return finish(image);
}

// Only for the intermediate device scene. Final output must include the
// original dynamic graph and editable package, never the flattened copy.
export async function compileDeclarationScene(core:CompatibilityCore,project:Project):Promise<NativeSparkExport|undefined>{
  const prepared=prepare(core,project);
  if(!prepared)return;
  const {copy,image,saved}=prepared,compiled=await core.compileEffect(copy);
  const outer=unzipSync(compiled.bytes),header=JSON.parse(new TextDecoder().decode(outer['export.json']));
  const profiles={} as Record<'basic'|'pvr'|'etc',Files>;
  for(const profile of ['basic','pvr','etc'] as const){
    const files:Files=unzipSync(outer[header.files[profile]]);
    if(image){
      const doc=read(files['main.json']);
      const textures=one(group(doc,'textures')),material=one([...walk(doc)].filter(n=>n.modelName==='defaultMaterial'&&n.identifier===image.material));
      if(!textures||!material||material.diffuseTextureIdentifier||children(textures).some(n=>n.identifier===image.record.identifier))return;
      (textures.children??=[]).push(image.record);
      material.diffuseTextureIdentifier=image.record.identifier;
      files[image.record.fileName]=image.file;files['main.json']=encode(doc);
    }
    profiles[profile]=files;
  }
  const bytes=writeEffectProfiles(header,saved.bytes,profiles,Date.now());
  return {extension:'arexport',bytes,sha256:bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))};
}
