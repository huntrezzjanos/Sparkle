import {strFromU8,strToU8,zipSync} from 'fflate';
import {modify,applyEdits} from 'jsonc-parser';
import {bytesToHex} from '@noble/hashes/utils';
import {md5} from '@noble/hashes/legacy';
import type {CompatibilityCore,Project} from './core';
import {compileSavedProject} from './compile-saved-project';
import {wrapUpdatedProfiles} from './recovered-profiles';
import {recoveryMembers} from './export-playback';

interface Row {modelName:string;children?:Row[];[k:string]:any}
const kids=(n:Row)=>n.children??[];
const single=(n:Row,name:string)=>{
  const matches=kids(n).filter(c=>c.modelName===name);
  return matches.length===1?matches[0]:undefined;
};
function* walk(n:Row,path:(number|string)[]=[]):Generator<{row:Row;path:(number|string)[]}>{
  yield {row:n,path};
  for(const [i,child] of kids(n).entries())yield*walk(child,[...path,'children',i]);
}
const empty=(v:unknown)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&!Object.keys(v).length;
const unpack=(bytes:Uint8Array)=>recoveryMembers(new Blob([bytes as BlobPart]));
const passive=new Set(['block_root_object_model','block_inputs_model','block_outputs_model','block_metadata_model',
 '3_d_object_instance_model','sceneObject','mesh','surfaces','surface','blend_shapes_model']);

/** Version 95 saved the block editing camera and an empty patch editor alongside
 * the object tree. Only normalize this exact inert shape for the compiler. */
export function normalizeStaticBlock(doc:Row){
  if(!doc.isBlockDocument||doc.version?.prod!==95||doc.visual_programming)return false;
  const scene=single(doc,'scene'),graphs=single(doc,'patch_graphs_model'),manifest=single(doc,'manifest');
  if(!scene||!graphs||!manifest||kids(scene).length!==2||kids(graphs).length!==1)return false;
  const root=single(scene,'block_root_object_model'),device=single(scene,'device');
  const camera=device&&single(device,'camera'),focus=camera&&single(camera,'focalDistance');
  if(!root||!device||!camera||!focus||kids(device).length!==1||kids(camera).length!==1||
    kids(focus).some(c=>!['ambient_light_source_model','directional_light_source_model'].includes(c.modelName)||kids(c).length))return false;
  const graph=single(graphs,'patch_graph_model'),patch=graph&&single(graph,'patch_model');
  if(!graph||kids(graph).length!==1||!empty(graph.valuesMap)||!patch||patch.name!=='kRootPatchName'||patch.prototype||
    kids(patch).length!==5||kids(patch).some(c=>kids(c).length)||
    !['patches_model','connections_model','patch_input_ports_model','patch_output_ports_model','patch_metadata_model'].every(k=>single(patch,k)))return false;
  if(root.inputPorts||root.outputPorts||!single(root,'block_inputs_model')||!single(root,'block_outputs_model'))return false;
  const branch=Array.from(walk(root),item=>item.row);
  if(!branch.some(n=>n.modelName==='mesh')||branch.some(n=>!passive.has(n.modelName)||
    n!==root&&n.modelName.startsWith('block_')&&kids(n).length))return false;
  if(kids(doc).some(c=>kids(c).length&&!['materials','prefabs','3_d_objects_model','scene','layers','asset_collections_model','patch_graphs_model','scripts_model'].includes(c.modelName)))return false;
  if(kids(doc).some(c=>c.modelName==='scripts_model'&&kids(c).some(n=>n.modelName!=='script_bridging_variables_model'||kids(n).length)))return false;
  if(Object.keys(manifest).some(k=>k.startsWith('effectUses')&&manifest[k]&&!['effectUsesDeviceMotion','effectUsesAutomaticInstructions','effectUsesWarpSmoothing'].includes(k)))return false;
  const materials=single(doc,'materials');
  if(!materials||kids(materials).some(m=>!['defaultMaterial','dependent_material_model'].includes(m.modelName)||
    m.castsShadow!==false||m.receivesShadow!==false||m.writesToColorBuffer!==15))return false;
  for(const material of kids(materials)){
    // The 95 inspector retains its last swatch when emission is switched off.
    // Device profiles only have the factor, without the inspector's enable flag.
    if(material.emissiveEnabled===false)material.emissiveFactor=0xff000000;
    delete material.castsShadow;delete material.receivesShadow;delete material.writesToColorBuffer;
  }
  scene.children=[root];
  root.modelName='block_root_model';root.inputPorts=[];root.outputPorts=[];
  root.children=kids(root).filter(c=>!c.modelName.startsWith('block_'));
  manifest.effectUsesDeviceMotion=false;
  delete graphs.children;
  return true;
}

export async function compilePassiveBlocks(core:CompatibilityCore,project:Project){
  // A static mesh inside a block can still belong to a live face graph.
  // The static writer rejects the host's script declarations before the
  // landmark writer can verify their references and emit the live signals.
  if(project.nodes.some(n=>n.model==='script_patch_read_variable_model'))return;
  const saved=core.exportNative(project);
  if(saved.extension!=='arprojpkg')return;
  const files=await unpack(saved.bytes);
  const roots=Object.keys(files).filter(p=>/^[^/]+\.arproj$/i.test(p));
  if(roots.length!==1)return;
  const main=await unpack(files[roots[0]]);
  if(!main['main.json'])return;
  let text=strFromU8(main['main.json']);
  const projectDoc=JSON.parse(text);
  if(projectDoc.version?.prod!==171)return;
  const rows=Array.from(walk(projectDoc));
  const instances=new Set<string>(),claimed=new Set<string>(),paths=new Set<string>();
  const update=(path:(string|number)[],value:unknown)=>{text=applyEdits(text,modify(text,path,value,{}))};
  for(const {row,path} of rows){
    if(row.modelName!=='block_scene_model')continue;
    if(!row.identifier||instances.has(row.identifier))return;
    instances.add(row.identifier);
    if(row.customPortValues===undefined)update([...path,'customPortValues'],{});
    else if(!empty(row.customPortValues))return;
  }
  if(!instances.size){
    // A guide can leave its excluded sample in the library after the last
    // instance is deleted. Do not compile that sample's legacy patch editor
    // as part of the user's new model. Its complete source stays in saved.
    const definitions=rows.filter(({row})=>row.modelName==='block_model');
    const group=rows.find(({row})=>row.modelName==='block_documents_model');
    const manifest=rows.find(({row})=>row.modelName==='manifest');
    if(!manifest||!group||!definitions.length||kids(group.row).length!==definitions.length||
      rows.some(({row})=>row.sectionFileLocation))return;
    const refs=JSON.stringify(projectDoc);
    for(const {row} of definitions){
      const file=row.assetLocator;
      if(!row.identifier||refs.split(JSON.stringify(row.identifier)).length!==2||
        row.excludeDuringExport!==true||row.downloadable||!Array.isArray(row.instances)||row.instances.length||
        !/^blocks\/[^/]+\/[^/]+\.arblock$/i.test(file)||!Object.hasOwn(files,file))return;
      const folder=file.slice(0,file.lastIndexOf('/')+1);
      if(rows.some(other=>other.row!==row&&typeof other.row.assetLocator==='string'&&other.row.assetLocator.startsWith(folder)))return;
      for(const entry of Object.keys(files))if(entry.startsWith(folder))delete files[entry];
    }
    update([...group.path,'children'],undefined);
    update([...manifest.path,'effectUsesBlocks'],false);
    main['main.json']=strToU8(text);files[roots[0]]=zipSync(main,{level:1});
    const copy=core.import(zipSync(files,{level:1}),project.name+'.arprojpkg');
    if(copy.nodes.some(n=>n.model==='block_model'||n.model==='block_scene_model'))return;
    return wrapUpdatedProfiles(await core.compileEffect(copy),saved);
  }
  for(const {row,path} of rows){
    if(row.modelName!=='block_model')continue;
    const file=row.assetLocator;
    if(typeof file!=='string'||!file.endsWith('.arblock')||!files[file]||paths.has(file)||!Array.isArray(row.instances))return;
    paths.add(file);
    for(const id of row.instances){
      if(!instances.has(id)||claimed.has(id))return;
      claimed.add(id);
    }
    const inner=await unpack(files[file]);
    if(!inner['main.json'])return;
    let safe=true;
    const block=JSON.parse(strFromU8(inner['main.json']),(_,v)=>{
      if(typeof v==='number'&&(!Number.isFinite(v)||Number.isInteger(v)&&!Number.isSafeInteger(v)))safe=false;
      return v;
    });
    if(!safe||!normalizeStaticBlock(block))return;
    inner['main.json']=strToU8(JSON.stringify(block));
    files[file]=zipSync(inner,{level:1});
    update([...path,'assetDataHash'],bytesToHex(md5(files[file])));
  }
  if(claimed.size!==instances.size)return;
  main['main.json']=strToU8(text);
  files[roots[0]]=zipSync(main,{level:1});
  const bytes=zipSync(files,{level:1});
  const compiled=await compileSavedProject({...saved,bytes,sha256:bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))},project.name);
  // Keep all original block bytes, including the author's private editing setup.
  return wrapUpdatedProfiles(compiled,saved);
}
