import {unzipSync,zipSync} from 'fflate';
import {applyEdits,findNodeAtLocation,parseTree,type Node,type ParseError,type Edit} from 'jsonc-parser';
import type {CompatibilityCore,NativeSparkExport,Project,SceneNode} from './core';
import type {AuthoredChange} from './spark-authoring';
import {mainSourceScene} from './source-scene';
import {patchProgramOwner} from './patch-program-owner';

const utf8=new TextDecoder('utf-8',{fatal:true}),encode=new TextEncoder();
const sceneModels=new Set(['plane','sceneObject','facetracker','facehigh','rectangle_model','composition_model','block_scene_model',
  'mesh','3_d_object_instance_model','ambient_light_source_model','directional_light_source_model','point_light_source_model',
  'spot_light_source_model','environment_light_source_model','particle_system_model','particle_emitter_model','emitter',
  'text_model','text_extrusion_model','2_d_text_model','two_d_stack_model','vector_object_model','audiosource']);
const nativeZip=(b:Uint8Array)=>b[0]===80&&b[1]===75;
const property=(n:Node,key:string)=>findNodeAtLocation(n,[key]);
const named=(n:Node,key:string):string|undefined=>{const p=property(n,key);return p?.type==='string'?p.value:undefined;};

export function canEditSceneObject(project:Project,node?:SceneNode,action?:'delete'|'duplicate'):node is SceneNode{
  const scope=mainSourceScene(project);
  return !!node?.identifier&&!!scope&&node.document===scope.scene.document&&sceneModels.has(node.model)
    &&/^.*\/children\/\d+$/.test(node.pointer)&&['arproj','arprojpkg'].includes(project.source_extension??'');
}

// Read the current native project, including unsaved edits. Only the one
// editable document changes. Compressed companions keep all their file bytes.
export function editMember(source:NativeSparkExport,project:Project,member:string,edit:(b:Uint8Array)=>Uint8Array):Uint8Array{
  const packed={level:1} as const,root=mainSourceScene(project)!.owner.document;
  function inner(bytes:Uint8Array,main:string){
    if(!nativeZip(bytes)){
      if(member!==main)throw Error('Open the project folder to edit its separate scene file.');
      return edit(bytes);
    }
    const parts:Record<string,Uint8Array>=unzipSync(bytes),key=Object.hasOwn(parts,member)?member:member===main?'main.json':'';
    if(!key||!parts[key])throw Error('The selected scene file is missing from the project.');
    const original=parts[key];parts[key]=edit(original);
    return original===parts[key]?bytes:zipSync(parts,packed);
  }
  if(source.extension==='arproj')return inner(source.bytes,root);
  if(source.extension!=='arprojpkg')throw Error('Open an editable Spark project to change its scene.');
  const files:Record<string,Uint8Array>=unzipSync(source.bytes);
  const nested=member.indexOf('!/');
  if(nested>=0){
    const file=member.slice(0,nested),part=member.slice(nested+2);
    if(!Object.hasOwn(files,file)||!nativeZip(files[file]))throw Error('The embedded scene document is missing from the project.');
    const members:Record<string,Uint8Array>=unzipSync(files[file]);
    if(!Object.hasOwn(members,part))throw Error('The embedded project is missing '+part+'.');
    const original=members[part];members[part]=edit(original);
    if(members[part]===original)return source.bytes;
    files[file]=zipSync(members,packed);
  }else if(member!==root&&Object.hasOwn(files,member)){
    const bytes=files[member];files[member]=edit(bytes);if(files[member]===bytes)return source.bytes;
  }else if(Object.hasOwn(files,root)){
    const bytes=files[root];files[root]=inner(bytes,root);if(files[root]===bytes)return source.bytes;
  }
  else if(member===root&&root==='main.json'){
    const candidates=Object.keys(files).filter(name=>/\.arproj$/i.test(name));
    if(candidates.length!==1)throw Error('The project contains more than one possible main document.');
    const name=candidates[0],bytes=files[name];files[name]=inner(bytes,root);if(bytes===files[name])return source.bytes;
  }
  else throw Error('The project archive is missing its editable document.');
  return zipSync(files,packed);
}

function parse(text:string):Node{
  const errors:ParseError[]=[],root=parseTree(text,errors,{allowTrailingComma:false,disallowComments:true});
  if(!root||errors.length)throw Error('The selected Spark document contains invalid JSON.');
  return root;
}

function nativeRecord(root:Node,node:SceneNode):Node{
  const parts=node.pointer.slice(1).split('/').map(p=>/^\d+$/.test(p)?Number(p):p.replace(/~1/g,'/').replace(/~0/g,'~'));
  const record=findNodeAtLocation(root,parts);
  if(!record||record.type!=='object'||named(record,'identifier')!==node.identifier)
    throw Error('The scene selection changed. Select the object again.');
  return record;
}

function removal(record:Node):Edit{
  const siblings=record.parent?.children;
  if(!siblings||(record.parent?.type!=='array'&&record.parent?.type!=='object'))throw Error('The selected object is outside the scene hierarchy.');
  const index=siblings.indexOf(record),prev=siblings[index-1],next=siblings[index+1];
  const start=!next&&prev?prev.offset+prev.length:record.offset;
  return {offset:start,length:(next?.offset??record.offset+record.length)-start,content:''};
}

/** Remove the identified native array member, including only its separating comma.
 * Other records keep their original bytes and integer literals in compact or formatted files. */
export function removeNativeRecord(raw:Uint8Array,node:SceneNode):Uint8Array{
  const bom=raw[0]===0xef&&raw[1]===0xbb&&raw[2]===0xbf?'\uFEFF':'';
  const text=utf8.decode(raw),record=nativeRecord(parse(text),node),list=record.parent,property=list?.parent;
  const lastChild=list?.children?.length===1&&property?.type==='property'&&property.children?.[0]?.value==='children';
  return encode.encode(bom+applyEdits(text,[removal(lastChild?property:record)]));
}

export function canMoveSceneLayer(project:Project,node?:SceneNode):node is SceneNode{
  const group=mainSourceScene(project)?.layers;
  return !!node?.identifier&&!!group&&node.parent===group.id&&node.model==='layer';
}

/** Reorder only the layer records. Their IDs, formatting, and the scene's
 * references stay intact; unrecognized records between layers keep their slots. */
export function moveSceneLayer(core:CompatibilityCore,project:Project,from:SceneNode,to:SceneNode,after:boolean):AuthoredChange{
  if(!canMoveSceneLayer(project,from)||!canMoveSceneLayer(project,to))throw Error('Choose layers in the main project.');
  const layers=project.nodes.filter(n=>n.parent===from.parent&&n.model==='layer');
  const next=layers.filter(n=>n.id!==from.id);
  if(from.id===to.id)return {project,select:from.id};
  next.splice(next.findIndex(n=>n.id===to.id)+(after?1:0),0,from);
  if(next.every((n,i)=>n.id===layers[i].id))return {project,select:from.id};
  const source=core.exportNative(project);
  const bytes=editMember(source,project,from.document,original=>{
    const bom=original[0]===0xef&&original[1]===0xbb&&original[2]===0xbf?'\uFEFF':'';
    const text=utf8.decode(original),root=parse(text);
    const records=layers.map(n=>nativeRecord(root,n));
    const raw=new Map(records.map((record,i)=>[layers[i].id,text.slice(record.offset,record.offset+record.length)]));
    const edits=records.flatMap((record,i)=>next[i].id===layers[i].id?[]:[
      {offset:record.offset,length:record.length,content:raw.get(next[i].id)!}]);
    return encode.encode(bom+applyEdits(text,edits));
  });
  const updated=core.import(bytes,project.name+'.'+source.extension);updated.name=project.name;
  const group=mainSourceScene(updated)?.layers;
  const moved=group&&updated.nodes.find(n=>n.parent===group.id&&n.identifier===from.identifier);
  if(!moved)throw Error('The reordered layer could not be reopened.');
  return {project:updated,select:moved.id};
}

const spatialParents=new Set(['focalDistance','camera','facetracker','sceneObject','plane','facehigh','mesh','master3dobject','3_d_object_instance','3_d_object_instance_model','planeTracker','movingTargetTracker','block_scene_model']);
export function canReparentSceneObject(project:Project,child?:SceneNode,parent?:SceneNode):boolean{
  if(!canEditSceneObject(project,child)||!parent?.identifier||child.document!==parent.document
      ||parent.pointer===child.pointer||parent.pointer.startsWith(child.pointer+'/')||child.parent===parent.id)return false;
  const scene=mainSourceScene(project)!.scene;
  if(!parent.pointer.startsWith(scene.pointer+'/children/'))return false;
  if(['rectangle_model','2_d_text_model','two_d_stack_model'].includes(child.model))
    return ['composition_model','rectangle_model','two_d_stack_model'].includes(parent.model);
  return spatialParents.has(parent.model);
}

/** Reparent the native record verbatim. This keeps its local transform, IDs,
 * animation references, and integer literals, including inside embedded projects. */
export function reparentSceneObject(core:CompatibilityCore,project:Project,child:SceneNode,parent:SceneNode):AuthoredChange{
  if(!canReparentSceneObject(project,child,parent))throw Error('Choose a different parent in the same scene.');
  const source=core.exportNative(project);
  const bytes=editMember(source,project,child.document,original=>{
    const bom=original[0]===0xef&&original[1]===0xbb&&original[2]===0xbf?'\uFEFF':'';
    const text=utf8.decode(original),root=parse(text),record=nativeRecord(root,child),target=nativeRecord(root,parent);
    const raw=text.slice(record.offset,record.offset+record.length),list=property(target,'children');
    if(list&&list.type!=='array')throw Error('The selected parent has an invalid children list.');
    const insert:Edit=list
      ?{offset:list.offset+list.length-1,length:0,content:(list.children?.length?',':'')+raw}
      :{offset:target.offset+target.length-1,length:0,content:',"children":['+raw+']'};
    return encode.encode(bom+applyEdits(text,[removal(record),insert]));
  });
  const updated=core.import(bytes,project.name+'.'+source.extension);updated.name=project.name;
  const doc=mainSourceScene(updated)?.scene.document;
  const moved=updated.nodes.find(n=>n.document===doc&&n.identifier===child.identifier);
  const destination=updated.nodes.find(n=>n.document===doc&&n.identifier===parent.identifier);
  if(!moved||!destination||moved.parent!==destination.id)throw Error('The moved object could not be reopened in the selected group.');
  return {project:updated,select:moved.id};
}

function records(node:Node):Node[]{
  return [node,...(property(node,'children')?.children??[]).flatMap(records)];
}
function copiedName(name:string,used:Set<string>){
  const suffix=/^(.*?)(\d+)$/.exec(name),stem=suffix?suffix[1]:name;
  let n=suffix?Number(suffix[2])+1:0;
  if(!Number.isSafeInteger(n))n=0;
  while(used.has(stem+n))n++;
  const next=stem+n;used.add(next);return next;
}

function cloneRecord(text:string,source:Node,project:Project,selected:SceneNode){
  const identifiers=new Map<string,string>(),renames=new Map<Node,string>();
  const names=new Set(project.nodes.filter(n=>n.document===selected.document).map(n=>n.name));
  for(const row of records(source)){
    const id=named(row,'identifier'),model=named(row,'modelName'),name=property(row,'name');
    if(!id||!model||property(row,'sectionFileLocation'))throw Error('Open the referenced object before duplicating its contents.');
    if(identifiers.has(id))throw Error('The selected objects share a saved identifier.');
    identifiers.set(id,model+':1-'+crypto.randomUUID());
    if(name?.type==='string'&&name.value)renames.set(name,copiedName(name.value,names));
  }
  const changes:Edit[]=[];
  function visit(node:Node,key=''){
    const value=node.type==='string'?node.value:undefined;
    const renamed=renames.get(node);
    const id=typeof value==='string'&&(/identifier|^object$|^target$|^source$|^joints$|^fromPort$|^toPort$/i.test(key))
      ?identifiers.get(value):undefined;
    if(renamed||id)changes.push({offset:node.offset-source.offset,length:node.length,content:JSON.stringify(renamed??id)});
    if(node.type==='object'){
      for(const prop of node.children??[])visit(prop.children![1],prop.children![0].value);
    }else if(node.type==='array')for(const child of node.children??[])visit(child,key);
  }
  visit(source);
  return {text:applyEdits(text.slice(source.offset,source.offset+source.length),changes),id:identifiers.get(selected.identifier!)!,identifiers};
}

// Definitions live in the outer document even when an instance belongs to
// a separate .scene. Carry the reverse relationship through cut and paste.
function blockOwners(project:Project,record:Node){
  const members=records(record).filter(r=>named(r,'modelName')==='block_scene_model');
  const result=new Map<string,string>();
  if(!members.length)return result;
  const root=mainSourceScene(project)!.owner.document;
  const assets=project.nodes.filter(n=>n.document===root&&n.model==='block_model');
  for(const member of members){
    const id=named(member,'identifier');
    const owners=assets.filter(n=>{
      const ids=JSON.parse(n.properties_json).instances;
      return Array.isArray(ids)&&ids.includes(id);
    });
    if(!id||owners.length!==1||!owners[0].identifier||result.has(id))throw Error('The block has no unique definition.');
    result.set(id,owners[0].identifier);
  }
  return result;
}
function registerBlocks(project:Project,source:NativeSparkExport,bytes:Uint8Array,blocks:Map<string,string>,ids?:Map<string,string>){
  if(!blocks.size)return bytes;
  const owner=mainSourceScene(project)!.owner.document;
  return editMember({...source,bytes},project,owner,original=>{
    const text=utf8.decode(original),doc=parse(text);
    const definitions=records(doc).filter(n=>named(n,'modelName')==='block_model');
    const changes=new Map<Node,string[]>();
    for(const [old,definition] of blocks){
      const matching=definitions.filter(n=>named(n,'identifier')===definition);
      const id=ids?ids.get(old):old;
      if(!id||matching.length!==1)throw Error('The original block definition is missing.');
      const list=property(matching[0],'instances');
      if(list?.type!=='array'||list.children?.some(n=>n.value===id))throw Error('Invalid block instance list.');
      const group=changes.get(list)??[];group.push(JSON.stringify(id));changes.set(list,group);
    }
    const edits=Array.from(changes,([list,items])=>({offset:list.offset+list.length-1,length:0,content:(list.children?.length?',':'')+items.join(',')}));
    const bom=original[0]===0xef&&original[1]===0xbb&&original[2]===0xbf?'\uFEFF':'';
    return encode.encode(bom+applyEdits(text,edits));
  });
}

interface CutPatchLinks {
  document:string;
  patches:{id:string;raw:string}[];
  connections:{id:string;from:string;raw:string}[];
  memberships:{owner:string;ids:string[]}[];
}

// A Cut followed by Paste moves the original identifiers. Retain the exact
// removed sink and connection records, including unknown fields and literals.
function collectCutLinks(text:string,document:string,objects:Set<string>):CutPatchLinks|undefined{
  const program=property(parse(text),'visual_programming');
  if(!program)return;
  const patches=property(program,'patches')?.children??[];
  const raw=(n:Node)=>text.slice(n.offset,n.offset+n.length);
  const sinks=patches.filter(n=>named(n,'modelName')==='consumer_patch_model'&&objects.has(named(n,'object')??''))
    .map(n=>({id:named(n,'identifier')!,raw:raw(n)}));
  if(!sinks.length)return;
  const ids=new Set(sinks.map(n=>n.id));
  const connections=(property(program,'connections')?.children??[]).filter(n=>
    named(n,'modelName')==='patch_connection_model'&&ids.has(named(n,'toPatch')??''))
    .map(n=>({id:named(n,'identifier')!,from:named(n,'fromPatch')!,raw:raw(n)}));
  const groups=[...(property(program,'graphs')?.children??[]),...patches];
  const memberships=groups.flatMap(group=>{
    const members=(property(group,'subpatches')?.children??[]).map(n=>n.value).filter(id=>ids.has(id));
    return members.length?[{owner:named(group,'identifier')!,ids:members}]:[];
  });
  return {document,patches:sinks,connections,memberships};
}
function restoreCutLinks(original:Uint8Array,links:CutPatchLinks){
  const text=utf8.decode(original),program=property(parse(text),'visual_programming');
  if(!program)throw Error('The original patch graph is missing.');
  const patches=property(program,'patches'),connections=property(program,'connections');
  const groups=[...(property(program,'graphs')?.children??[]),...(patches?.children??[])];
  const ids=new Set([...groups,...(connections?.children??[])].map(n=>named(n,'identifier')));
  const edits:Edit[]=[];
  function append(list:Node|undefined,rows:string[]){
    if(!rows.length)return;
    if(list?.type!=='array')throw Error('The original patch list is missing.');
    edits.push({offset:list.offset+list.length-1,length:0,content:(list.children?.length?',':'')+rows.join(',')});
  }
  for(const item of [...links.patches,...links.connections]){
    if(!item.id||ids.has(item.id))throw Error('A cut patch identifier is already in use.');
    ids.add(item.id);
  }
  if(links.connections.some(wire=>!groups.some(n=>named(n,'identifier')===wire.from)))
    throw Error('The source patch for this object was removed after Cut.');
  append(patches,links.patches.map(n=>n.raw));
  append(connections,links.connections.map(n=>n.raw));
  for(const membership of links.memberships){
    const matches=groups.filter(n=>named(n,'identifier')===membership.owner);
    if(matches.length!==1)throw Error('The original patch group is missing.');
    append(property(matches[0],'subpatches'),membership.ids.map(id=>JSON.stringify(id)));
  }
  const bom=original[0]===0xef&&original[1]===0xbb&&original[2]===0xbf?'\uFEFF':'';
  return encode.encode(bom+applyEdits(text,edits));
}

export interface SceneClipboardItem {raw:string;node:SceneNode;documentId:string;parentId:string|null;cut:boolean;blocks?:Map<string,string>;links?:CutPatchLinks}

export function copySceneObject(core:CompatibilityCore,project:Project,selection:SceneNode,cut:boolean):SceneClipboardItem{
  if(!canEditSceneObject(project,selection))throw Error('Select an editable scene object.');
  const scope=mainSourceScene(project)!;
  let raw='';
  const source=core.exportNative(project);
  editMember(source,project,selection.document,bytes=>{
    const text=utf8.decode(bytes),record=nativeRecord(parse(text),selection);
    if(records(record).some(node=>property(node,'sectionFileLocation')))throw Error('Open the referenced objects before copying their contents.');
    raw=text.slice(record.offset,record.offset+record.length);
    return bytes;
  });
  if(!scope.owner.identifier||!raw)throw Error('The selected project has no source record.');
  const record=parse(raw);
  let links:CutPatchLinks|undefined;
  if(cut){
    const scopeGraph=patchProgramOwner(project,scope.owner);
    if(scopeGraph?.objectDocuments.has(selection.document)){
      const ids=new Set(records(record).map(n=>named(n,'identifier')??''));
      editMember(source,project,scopeGraph.document,bytes=>{
        links=collectCutLinks(utf8.decode(bytes),scopeGraph.document,ids);
        return bytes;
      });
    }
  }
  return {raw,links,node:selection,documentId:scope.owner.identifier,parentId:project.nodes.find(node=>node.id===selection.parent)?.identifier??null,cut,blocks:blockOwners(project,record)};
}

export function canPasteSceneObject(project:Project,item?:SceneClipboardItem):boolean{
  const scope=mainSourceScene(project);
  return !!item&&!!scope&&scope.owner.identifier===item.documentId&&scope.scene.document===item.node.document;
}

export function pasteSceneObject(core:CompatibilityCore,project:Project,item:SceneClipboardItem,selected?:SceneNode):AuthoredChange{
  if(!canPasteSceneObject(project,item))throw Error('Paste this object in its source project to keep its asset references.');
  const scope=mainSourceScene(project)!;
  const accepts=(n?:SceneNode):n is SceneNode=>{
    if(!n?.identifier||n.document!==scope.scene.document||!n.pointer.startsWith(scope.scene.pointer+'/children/'))return false;
    return ['rectangle_model','2_d_text_model','two_d_stack_model'].includes(item.node.model)?['rectangle_model','composition_model','two_d_stack_model'].includes(n.model):
      n.model!=='blend_shapes_model'&&Object.hasOwn(JSON.parse(n.properties_json),'transform');
  };
  const previousParent=project.nodes.find(n=>n.document===scope.scene.document&&n.identifier===item.parentId);
  const parent=accepts(selected)&&selected.identifier!==item.node.identifier?selected:accepts(previousParent)?previousParent:scope.focus;
  if(!accepts(parent))throw Error('Select a compatible scene parent.');
  const source=core.exportNative(project),record=parse(item.raw);
  const existing=new Set(project.nodes.map(n=>n.identifier));
  const reuse=item.cut&&records(record).every(row=>!existing.has(named(row,'identifier')??''));
  const copy=reuse?{text:item.raw,id:item.node.identifier!,identifiers:undefined}:cloneRecord(item.raw,record,project,item.node);
  const bytes=editMember(source,project,parent.document,original=>{
    const bom=original[0]===0xef&&original[1]===0xbb&&original[2]===0xbf?'\uFEFF':'';
    const text=utf8.decode(original),target=nativeRecord(parse(text),parent),list=property(target,'children');
    if(list&&list.type!=='array')throw Error('The selected parent has an invalid children list.');
    const insertion:Edit=list?{offset:list.offset+list.length-1,length:0,content:(list.children?.length?',':'')+copy.text}:
      {offset:target.offset+target.length-1,length:0,content:',"children":['+copy.text+']'};
    return encode.encode(bom+applyEdits(text,[insertion]));
  });
  let complete=registerBlocks(project,source,bytes,item.blocks??blockOwners(project,record),copy.identifiers);
  const links=item.links;
  if(reuse&&links)complete=editMember({...source,bytes:complete},project,links.document,original=>restoreCutLinks(original,links));
  const next=core.import(complete,project.name+'.'+source.extension);next.name=project.name;
  const pasted=next.nodes.find(n=>n.document===mainSourceScene(next)?.scene.document&&n.identifier===copy.id);
  if(!pasted)throw Error('The pasted scene object could not be reopened.');
  return {project:next,select:pasted.id};
}

function objectUses(value:unknown,ids:Set<string>):boolean{
  if(typeof value==='string')return ids.has(value);
  if(Array.isArray(value))return value.some(v=>objectUses(v,ids));
  return value!==null&&typeof value==='object'&&Object.entries(value).some(([k,v])=>ids.has(k)||objectUses(v,ids));
}

function checkReferences(project:Project,selected:SceneNode,ids:Set<string>){
  for(const row of project.nodes){
    if(objectUses(JSON.parse(row.properties_json),ids))throw Error('Remove the link from '+row.name+' before deleting '+selected.name+'.');
  }
  // Visual programs can live in a sidecar whose graphs are outside the
  // ordinary children hierarchy. Do not leave a patch producer pointing at a deleted object.
  for(const [name,document] of Object.entries(project.source_documents)){
    if(!/\.patches$/i.test(name))continue;
    if(objectUses(JSON.parse(document.original_json.replace(/^\uFEFF/,'')),ids))throw Error('Remove the reference in '+name+' before deleting '+selected.name+'.');
  }
}

// Apply one range per consecutive run so adjacent removals never share a comma.
function removeArrayMembers(array:Node|undefined,match:(member:Node)=>boolean):Edit[]{
  const rows=array?.children;
  if(array?.type!=='array'||!rows)return [];
  const edits:Edit[]=[];
  for(let i=0;i<rows.length;){
    if(!match(rows[i])){i++;continue;}
    const first=i++;
    while(i<rows.length&&match(rows[i]))i++;
    const start=i===rows.length&&first>0?rows[first-1].offset+rows[first-1].length:rows[first].offset;
    const end=i<rows.length?rows[i].offset:rows[i-1].offset+rows[i-1].length;
    edits.push({offset:start,length:end-start,content:''});
  }
  return edits;
}

function removeOwnedLinks(root:Node,sceneIds:Set<string>,removed:Set<string>):Edit[]{
  const edits:Edit[]=[];
  // A block definition owns a reverse index of its placed instances.
  for(const row of records(root).filter(n=>named(n,'modelName')==='block_model'))
    edits.push(...removeArrayMembers(property(row,'instances'),n=>n.type==='string'&&sceneIds.has(n.value)));
  const graph=property(root,'visual_programming');
  if(!graph)return edits;
  const patches=property(graph,'patches'),sinks=new Set<string>();
  for(const patch of patches?.children??[]){
    const id=named(patch,'identifier'),object=named(patch,'object');
    if(id&&object&&sceneIds.has(object)&&named(patch,'modelName')==='consumer_patch_model')sinks.add(id);
  }
  if(!sinks.size)return edits;
  const belongs=(n:Node)=>sinks.has(named(n,'identifier')??'');
  edits.push(...removeArrayMembers(patches,belongs));
  for(const id of sinks)removed.add(id);
  edits.push(...removeArrayMembers(property(graph,'connections'),n=>{
    if(named(n,'modelName')!=='patch_connection_model'||!sinks.has(named(n,'toPatch')??''))return false;
    const id=named(n,'identifier');if(id)removed.add(id);
    return true;
  }));
  for(const owner of [...(property(graph,'graphs')?.children??[]),...(patches?.children??[]).filter(n=>!belongs(n))]){
    edits.push(...removeArrayMembers(property(owner,'subpatches'),n=>n.type==='string'&&sinks.has(n.value)));
  }
  return edits;
}

export function editSceneObject(core:CompatibilityCore,project:Project,selected:SceneNode,action:'duplicate'|'delete'):AuthoredChange{
  if(!canEditSceneObject(project,selected,action))throw Error('Select an editable object in the Scene panel.');
  const source=core.exportNative(project);
  const removed=new Set<string>();
  let inserted:string|undefined;
  let blocks=new Map<string,string>(),copies:Map<string,string>|undefined;
  let bytes=editMember(source,project,selected.document,original=>{
    const bom=original[0]===0xef&&original[1]===0xbb&&original[2]===0xbf?'\uFEFF':'';
    const text=utf8.decode(original),root=parse(text);
    const node=nativeRecord(root,selected),end=node.offset+node.length;
    let change:Edit;
    if(action==='duplicate'){
      const copy=cloneRecord(text,node,project,selected);
      blocks=blockOwners(project,node);copies=copy.identifiers;
      inserted=copy.id;change={offset:end,length:0,content:','+copy.text};
    }else{
      const ids=new Set(records(node).map(r=>named(r,'identifier')).filter((id):id is string=>!!id));
      for(const id of ids)removed.add(id);
      return encode.encode(bom+applyEdits(text,[removal(node),...removeOwnedLinks(root,ids,removed)]));
    }
    return encode.encode(bom+applyEdits(text,[change]));
  });
  if(removed.size){
    const owner=mainSourceScene(project)!.owner;
    const patches=patchProgramOwner(project,owner);
    const companions=new Set([owner.document]);
    if(patches?.objectDocuments.has(selected.document))companions.add(patches.document);
    companions.delete(selected.document);
    const sceneIds=new Set(removed);
    for(const document of companions){
      bytes=editMember({...source,bytes},project,document,original=>{
        const text=utf8.decode(original);
        const edits=removeOwnedLinks(parse(text),sceneIds,removed);
        if(!edits.length)return original;
        const bom=original[0]===0xef&&original[1]===0xbb&&original[2]===0xbf?'\uFEFF':'';
        return encode.encode(bom+applyEdits(text,edits));
      });
    }
  }
  bytes=registerBlocks(project,source,bytes,blocks,copies);
  const next=core.import(bytes,project.name+'.'+source.extension);next.name=project.name;
  if(removed.size)checkReferences(next,selected,removed);
  const target=mainSourceScene(next)?.scene.document;
  const parent=project.nodes.find(n=>n.id===selected.parent);
  const chosen=inserted?next.nodes.find(n=>n.document===target&&n.identifier===inserted)
    :next.nodes.find(n=>n.document===target&&n.identifier===parent?.identifier);
  if(inserted&&!chosen)throw Error('The duplicated object could not be reopened.');
  return {project:next,select:chosen?.id??''};
}
