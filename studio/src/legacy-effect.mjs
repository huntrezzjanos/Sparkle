import {unzipSync,zipSync} from 'fflate';
import {md5} from '@noble/hashes/legacy';
import {bytesToHex} from '@noble/hashes/utils';
import {writeSparkProject,writeIdenticalEffectProfiles} from './spark-export-zip.mjs';
import {lowerV161Geometry,projectV161GeometryBindings} from './legacy-geometry.mjs';
import {compileV161Appearance} from './legacy-appearance.mjs';
import {compileLegacyResources} from './legacy-resources.mjs';

const decoder=new TextDecoder('utf-8',{fatal:true});
const encoder=new TextEncoder();
const digest=bytes=>bytesToHex(md5(bytes));
const json=value=>encoder.encode(JSON.stringify(value));
const rows=node=>node.children??[];
const empty=(modelName)=>({modelName,children:[]});
const section=(root,name)=>root.children.find(n=>n.modelName===name);

// These are editor collections or groups lowered by a dedicated stage below.
const sourceGroups=new Set(['prefabs','materials','scene','layers','textures','3_d_objects_model',
  'asset_collections_model','scripts_model','patch_graphs_model','exportConfig','manifest',
  'asset_attributions_model','licenses_model','target']);
function checkSource(root){
  if(root.modelName!=='document'||root.version?.prod!==161||root.projectFormatType!==0)
    throw Error('Expected a single-file v161 Spark project.');
  for(const group of rows(root)){
    if(group.sectionFileLocation)throw Error('The v161 writer needs the referenced section '+group.sectionFileLocation+'.');
    if(rows(group).length&&!sourceGroups.has(group.modelName))
      throw Error('The v161 writer still needs support for '+group.modelName+'.');
  }
  for(const script of rows(section(root,'scripts_model')??{}))
    if(script.modelName!=='script_bridging_variables_model'||rows(script).length)throw Error('The v161 script compiler is unavailable for this project.');
  const graphTypes=new Set(['patch_graphs_model','patch_graph_model','patch_model','patches_model','connections_model',
    'patch_input_ports_model','patch_output_ports_model','patch_metadata_model']);
  function inspectGraph(node){
    if(!graphTypes.has(node.modelName)||(node.modelName==='patch_model'&&node.name!=='kRootPatchName')
      ||(['patches_model','connections_model','patch_input_ports_model','patch_output_ports_model'].includes(node.modelName)&&rows(node).length))
      throw Error('This v161 project uses a patch graph that still needs compilation.');
    rows(node).forEach(inspectGraph);
  }
  if(section(root,'patch_graphs_model'))inspectGraph(section(root,'patch_graphs_model'));
  if(root.measurementUnit!==0||root.documentType!==0||!Number.isFinite(root.cameraNear)||!Number.isFinite(root.cameraFar))
    throw Error('Unrecognized v161 camera or document settings.');
}

function effectDocument(root,geometry,appearance,resources){
  const cameras=[];
  function inspect(node){if(node.modelName==='camera')cameras.push(node.identifier);rows(node).forEach(inspect);}
  inspect(appearance.scene);
  if(cameras.length!==1)throw Error('This v161 scene needs exactly one active camera.');
  const config=section(root,'manifest');
  if(!config||config.effectUsesWarpPreProcessor||config.effectUsesWarpPostProcessor||config.effectUsesRenderPasses)
    throw Error('This project requires additional render passes.');
  return {format:'fbfx',modelName:'document',version:30,allowYogaMigration:root.allowYogaMigration,
    cameraIdentifier:cameras[0],cameraNear:root.cameraNear,cameraFar:root.cameraFar,
    finalRenderPassIdentifier:'',scriptingWorldUnit:'m',useWarpPreProcessor:false,useWarpPostProcessor:false,
    children:[empty('animations'),empty('assets'),empty('blockPrototypes'),{modelName:'prefabs',children:geometry.prefabs},
      {modelName:'textures',children:resources.textures},empty('shaders'),empty('shaderCodes'),
      {modelName:'materials',children:appearance.materials},{modelName:'layers',children:appearance.layers},
      empty('sounds'),empty('playbackControllers'),empty('components'),empty('animationConfigs'),{modelName:'script'},
      empty('renderPasses'),appearance.scene]};
}

function libraryAssets(root){
  const library=Object.create(null);
  for(const item of rows(section(root,'textures'))){
    if(!item.externalSourceLocator)continue;
    const m=/^sparkarstudio:\/\/arlibrary\/([a-z]+)\/([a-z]+)\/(\d+)$/.exec(item.externalSourceLocator);
    if(!m)throw Error('Unrecognized external texture location for '+item.name+'.');
    const group=library[m[1]]??=Object.create(null), ids=group[m[2]]??=[];
    if(!ids.includes(m[3]))ids.push(m[3]);
  }
  return Object.keys(library).length?{arlibraryAssetIds:library}:{};
}

/** Runtime records and images for material preview on existing editable meshes.
 * The editable viewport owns geometry, so no GLB is decompressed here. */
export function projectLegacyShading(saved){
  const outer=saved.extension==='arprojpkg'
    ?unzipSync(saved.bytes,{filter:entry=>/\.arproj$/i.test(entry.name)})
    :{'source.arproj':saved.bytes};
  const sources=Object.values(outer);
  if(sources.length!==1)throw Error('Expected one editable Spark document.');
  const inner=unzipSync(sources[0],{filter:entry=>entry.name==='main.json'||/\.png$/i.test(entry.name)});
  const root=JSON.parse(decoder.decode(inner['main.json']));
  checkSource(root);
  const geometry=projectV161GeometryBindings(root);
  const appearance=compileV161Appearance(root,geometry);
  const resources=compileLegacyResources(root,path=>Object.hasOwn(inner,path)?inner[path]:undefined,digest,geometry);
  const document=effectDocument(root,{prefabs:[]},appearance,resources);
  return zipSync({...Object.fromEntries(resources.files),'main.json':json(document),
    'manifest.json':json(resources.manifest)},{level:0});
}

/** Compile the author's current saved bytes. The editable and device archives
 * come from this invocation. The input contains no original device profile. */
export async function compileLegacyEffect(saved,projectName,now=new Date()){
  if(saved.extension!=='arproj'&&saved.extension!=='arprojpkg')throw Error('Export requires an editable Spark project.');
  const packaged=saved.extension==='arprojpkg';
  const name=String(projectName??'').trim().replace(/\.(arprojpkg|arproj|arexport)$/i,'');
  if(!name||/[\\/:*?"<>|\x00-\x1f]/.test(name)||name==='.'||name==='..')throw Error('Choose a project name valid for export.');
  const editable=packaged?saved.bytes:writeSparkProject({[name+'.arproj']:saved.bytes},new Map(),now.getTime());
  const outer=unzipSync(editable),sources=Object.keys(outer).filter(k=>/\.arproj$/i.test(k));
  if(sources.length!==1)throw Error('Expected one editable .arproj inside the Spark project.');
  const inner=unzipSync(outer[sources[0]]);
  if(!inner['main.json'])throw Error('This v161 source archive has no main.json.');
  const root=JSON.parse(decoder.decode(inner['main.json']));
  checkSource(root);
  const getAsset=path=>Object.hasOwn(inner,path)?inner[path]:undefined;
  const geometry=lowerV161Geometry(root,getAsset,digest);
  const appearance=compileV161Appearance(root,geometry);
  const resources=compileLegacyResources(root,getAsset,digest,geometry);
  const doc=effectDocument(root,geometry,appearance,resources);
  const members=Object.fromEntries([...geometry.files,...resources.files]);
  members['main.json']=json(doc);
  members['manifest.json']=json(resources.manifest);
  if(resources.attribution)members['attribution.json']=json(resources.attribution);
  const sdk=root.version.prod,targets=section(root,'target')?.targetPlatforms;
  if(!Array.isArray(targets)||!targets.length||targets.some(t=>typeof t!=='string'))throw Error('Missing source targeting platforms.');
  // The embedded authoring document retains its actual version. The producer
  // is Sparkle and the runtime profile declares the SDK it was generated for.
  const header={creatorIdentifier:'Sparkle',creatorPlatform:'web',projectFormatType:'single_file',
    projectName:name,exportUnixTimestamp:Math.floor(now.getTime()/1000),exportDate:now.toISOString().slice(0,19)+'+0000',
    projectFileVersion:{mode:'prod',major:sdk,minor:0,patch:root.version.patch,prod:sdk,dev:root.version.dev},
    targetingPlatforms:targets,capabilities:resources.capabilities,customMetadata:libraryAssets(root),
    editorVersion:{codename:'Sparkle',version:'0.5.22',environment:'Release'},
    files:{project:name+'.arprojpkg',basic:name+'@uncompressed.arfx',pvr:name+'@pvr.arfx',etc:name+'@etc.arfx'}};
  const bytes=writeIdenticalEffectProfiles(header,editable,members,now.getTime());
  if(bytes.length>64*1024*1024)throw Error('Generated effect exceeds the 64 MiB Studio export limit.');
  return {extension:'arexport',bytes,sha256:bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))};
}
