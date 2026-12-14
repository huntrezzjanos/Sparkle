import {md5} from '@noble/hashes/legacy';
import {bytesToHex} from '@noble/hashes/utils';
import {unzipSync,type Unzipped as Files} from 'fflate';
import {readLegacyBlock} from './legacy-block-scale';

type Row=Record<string,any>;
const text=(value:Uint8Array)=>new TextDecoder('utf-8',{fatal:true}).decode(value);
const children=(n:Row):Row[]=>n.children??[];
const all=(n:Row):Row[]=>[n,...children(n).flatMap(all)];
function check(test:unknown,what:string):asserts test{
 if(!test)throw Error('Unsupported camera block: '+what+'.');
}
function one(list:Row[],what:string){check(list.length===1,'expected one '+what);return list[0];}
const section=(node:Row,kind:string)=>one(children(node).filter(n=>n.modelName===kind),kind);
const group=(node:Row,kind:string)=>children(section(node,kind));
const internal=(node:Row)=>group(node,'patches_model');
const pins=(node:Row,output=false)=>group(node,output?'patch_output_ports_model':'patch_input_ports_model');
const socket=(node:Row,tag:string,output=false)=>one(pins(node,output).filter(p=>p.portTag===tag),'port '+tag);
const graph=(doc:Row)=>one(group(doc,'patch_graphs_model'),'patch graph');
const identity=(n:Row)=>Object.entries(n.transform??{}).every(([k,v])=>v===(k.startsWith('s')?1:0));
const enabled=(n:Row)=>!n.hidden&&identity(n)&&n.cameraVisibility===3&&n.outputVisibility===3&&
   Object.values(n.animationMask??{}).every(v=>v===false);

// Consume one complete comment at a time. A non-greedy regexp over repeated
// comments can backtrack past a closing delimiter and conceal active code.
export function commentsOnly(source:string){
 const token=/(?:\s+|\/\/[^\r\n\u2028\u2029]*|\/\*[\s\S]*?\*\/)/y;
 while(token.lastIndex<source.length)if(!token.test(source))return false;
 return true;
}

function circuit(owner:Row){
 const wires=new Set(group(owner,'connections_model'));
 function step(source:Row,pin:Row,target?:Row,output=false){
   const route=one([...wires].filter(w=>w.fromPatch===source.identifier&&w.fromPort===pin.identifier),'outgoing signal');
   const dest=target??one(internal(owner).filter(x=>x.identifier===route.toPatch),'destination');
   const socket=one(pins(dest,output).filter(p=>p.identifier===route.toPort),'destination port');
   check(route.modelName==='connection_model'&&route.toPatch===dest.identifier&&pin.defaultValue?.type===socket.defaultValue?.type,'incompatible signal');
   wires.delete(route);return {dest,pin:socket};
 }
 const complete=()=>check(!wires.size,'unhandled signal');
 return {step,complete};
}

// The visibility patch is a real group. Check its internal negation and
// sink so a rewired block never turns a live value into a fixed switch.
function visibility(patch:Row,face:Row){
 const {step,complete}=circuit(patch);
 const input=step(patch,socket(patch,'101')).dest;
 const invert=step(input,one(pins(input,true),'visibility output'));
 const sink=step(invert.dest,socket(invert.dest,'100',true));
 check(input.prototype==='builtin.group.input'&&invert.dest.prototype==='builtin.negation'&&invert.pin.portTag==='1'&&
   sink.dest.prototype==='builtin.sceneObjectHidden'&&sink.pin.portTag==='100'&&internal(patch).length===3&&
   [patch,input,invert.dest,sink.dest].every(n=>n.dataModelIdentifier===face.identifier),'visibility output');
 complete();
}

/** Fold only a closed graph of directly exposed native constants. The
 * complete source, including both graphs, stays in the editable package.
 * Every wire and every weight is consumed exactly once. Names are labels. */
export function bindWarpConstants(doc:Row,host:Row,block:Row,root:Row,warp:Row,retouch:Row){
 const source=graph(doc),definition=graph(block);
 const outer=one(children(source),'outside graph'),inner=one(children(definition),'inside graph');
 const overrides=group(host,'block_inputs_model'),ports=group(root,'block_inputs_model');
 const shapes=group(warp,'blend_shapes_model'),targets=new Set(shapes);
 check(overrides.length===ports.length&&overrides.length===shapes.length+1&&shapes.length>=1&&shapes.length<=64&&
   group(host,'block_outputs_model').length===0&&group(root,'block_outputs_model').length===0&&
   !group(outer,'connections_model').length&&internal(outer).length===ports.length,'non-constant host graph');
 const hub=one(internal(inner).filter(n=>!n.prototype&&n.dataModelIdentifier===root.identifier&&
   n.propertyIdentifier==='blockInputInside'),'input group');
 check(internal(hub).length===ports.length*2&&internal(inner).length===ports.length*2+1,'additional block patches');
 const links=circuit(inner),pass=circuit(hub);
 const members=all(definition);
 check(members.filter(n=>n.modelName==='connection_model').length===ports.length*5+3&&
   members.filter(n=>n.modelName==='patch_model').length===ports.length*4+5&&
   !all(source).some(n=>n.modelName==='connection_model')&&
   all(source).filter(n=>n.modelName==='patch_model').length===ports.length+1,'unaccounted patch paths');
 const consumed=new Set<Row>(),tags=new Set<string>();
 let visible:boolean|undefined;
 for(const override of overrides){
   const port=one(ports.filter(p=>p.identifier===override.sourceIdentifier),'input definition');
   const tag=port.portTag;
   check(typeof tag==='string'&&/^-?\d{1,20}$/.test(tag)&&!tags.has(tag)&&tag===override.portTag,'inconsistent input tag');
   tags.add(tag);
   const outside=one(internal(outer).filter(p=>p.prototype==='builtin.blockInputOutside'&&
     p.dataModelIdentifier===override.identifier),'host control');
   const inside=one(internal(inner).filter(p=>p.prototype==='builtin.blockInputInside'&&
     p.dataModelIdentifier===port.identifier),'input binding');
   const pin=socket(outside,'100');
   const value=override.customValue??override.defaultValue,signal=source.valuesMap?.[pin.identifier]??pin.defaultValue;
   check(value&&value.type===signal?.type&&value.value===signal.value&&value.type===port.defaultValue?.type&&
     source.valuesMap?.[socket(outside,'1').identifier]?.value===override.identifier&&
     definition.valuesMap?.[socket(inside,'1').identifier]?.value===port.identifier,'conflicting control values');
   const entry=links.step(inside,socket(inside,'100',true),hub).pin;
   const input=pass.step(hub,entry);
   const relay=pass.step(input.dest,one(pins(input.dest,true),'group input'));
   const exit=pass.step(relay.dest,one(pins(relay.dest,true),'group output'),hub,true).pin;
   check(input.dest.prototype==='builtin.group.input'&&relay.dest.prototype==='builtin.group.output'&&
     [entry,input.pin,relay.pin,exit].every(x=>x.portTag===tag&&x.defaultValue?.type===value.type),'non-identity input routing');
   const {dest,pin:to}=links.step(hub,exit);
   for(const node of [outside,inside,input.dest,relay.dest,dest]){
     check(!consumed.has(node),'reused graph socket');consumed.add(node);
   }
   if(value.type===4&&typeof value.value==='boolean'){
     check(visible===undefined&&dest.prototype==='builtin.group.sceneObjectVisible'&&to.portTag==='101','retouch control');
     visibility(dest,retouch);
     visible=value.value;
   }else{
     check(value.type===0&&typeof value.value==='number'&&Number.isFinite(Math.fround(value.value))&&
       dest.prototype==='builtin.blendshape.weight'&&to.portTag==='2','weight control');
     const shape=one(shapes.filter(s=>s.identifier===dest.dataModelIdentifier),'blend shape');
     check(targets.delete(shape),'duplicate weight binding');shape.weight=value.value;
   }
 }
 links.complete();pass.complete();
 check(!targets.size&&visible!==undefined,'unconnected face inputs');
 retouch.hidden=!visible;
}

function checkSections(doc:Row,accepted:string[]){
 for(const section of children(doc)){
   check(!section.sectionFileLocation&&(!children(section).length||accepted.includes(section.modelName)),section.modelName);
 }
 const nodes=all(doc);
 const ids=nodes.map(n=>n.identifier).filter(Boolean);
 check(ids.length===new Set(ids).size,'non-unique identifiers');
 check(nodes.filter(n=>n.modelName==='patch_model').every(n=>!n.disabled),'disabled patch');
}
const sections=['scene','layers','patch_graphs_model','scripts_model'];
const assets=['textures','materials','prefabs','3_d_objects_model','asset_collections_model','exportConfig'];
const scriptGroups=(d:Row)=>group(d,'scripts_model').filter(n=>n.modelName!=='script_bridging_variables_model'||children(n).length);
function safeAsset(path:unknown):path is string{
 return typeof path==='string'&&!!path&&!path.split('/').some(k=>!k||k==='.'||k==='..'||/[:\\\x00-\x1F]/.test(k));
}

/** A split SDK 135 host with an SDK 102 camera-effect block. Compile its
 * concrete instance as ordinary FBFX face passes, resolving relative assets
 * inside the block folder. The host remains untouched on disk and on Save. */
export function inlineWarpBlock(outer:Files,source:Files,projectPath:string){
 check(Object.keys(source).length===1,'unexpected host resources');
 const doc:Row=readLegacyBlock(text(source['main.json']));
 checkSections(doc,[...sections,'block_documents_model']);
 const asset=one(group(doc,'block_documents_model'),'block asset'),scene=section(doc,'scene');
 const host=section(scene,'block_scene_object_model'),path=asset.assetLocator;
 check(doc.version?.prod===135&&asset.modelName==='block_model'&&asset.isExternalAsset&&safeAsset(path)&&path.endsWith('.arblock')&&
   host.prototypeIdentifier===asset.identifier&&outer[path]&&enabled(host)&&children(scene).length===2,'block instance');
 const files:Files={[projectPath]:outer[projectPath]},consumed=new Set([projectPath,path]);
 const directory=path.slice(0,path.lastIndexOf('/')+1);
 let bytes=0;
 const names=new Set<string>();
 const nested=unzipSync(outer[path],{filter:file=>{
   bytes+=file.originalSize;
   check(bytes<=64*1024*1024&&safeAsset(file.name)&&/^(main\.json|[\w-]+\.glb)$/.test(file.name)&&
     !names.has(file.name)&&names.size<=64,'invalid block archive');
   names.add(file.name);
   return true;
 }});
 check(nested['main.json'],'missing block document');
 const block:Row=readLegacyBlock(text(nested['main.json']));
 checkSections(block,[...sections,...assets]);
 const root=section(section(block,'scene'),'block_root_object_model');
 check(block.version?.prod===102&&block.measurementUnit===doc.measurementUnit&&block.isBlockDocument&&
   enabled(root)&&!scriptGroups(block).length&&children(root).length===4,'block layout');
 const layer=one(group(block,'layers'),'block layer');
 check(!layer.hidden&&group(doc,'layers').filter(l=>l.identifier===host.layerIdentifier&&!l.hidden).length===1,'inactive layer');
 const tracker=section(root,'facetracker'),faces=children(tracker);
 const face=(pass:number)=>one(faces.filter(n=>n.modelName==='facehigh'&&n.renderPass===pass),'face pass '+pass);
 const warp=face(8),retouch=face(5);
 check(faces.length===2&&enabled(tracker)&&enabled(warp)&&identity(retouch),'face pass transform');
 bindWarpConstants(doc,host,block,root,warp,retouch);
 for(const node of [tracker,...faces]){
   check(node.layerIdentifier===layer.identifier,'mixed block layers');
   node.layerIdentifier=host.layerIdentifier;
 }
 for(const kind of assets)section(doc,kind).children=group(block,kind);
 for(const row of [...group(doc,'textures'),...group(doc,'asset_collections_model')]){
   const name=row.assetLocator;
   check(safeAsset(name)&&!Object.hasOwn(files,name),'relative asset path');
   const raw=outer[directory+name];
   check(raw,'missing resource '+name);
   if(row.modelName==='texture'){
     const meta=section(row,'data_texture_metadata_model');
     check(bytesToHex(md5(raw))===meta.assetDataHash&&meta.pixelsWide===row.width&&meta.pixelsHigh===row.height,'mask metadata');
   }
   files[name]=raw;consumed.add(directory+name);
 }
 const meshes=group(doc,'3_d_objects_model').flatMap(children);
 for(const shape of group(warp,'blend_shapes_model')){
   const mesh=one(meshes.filter(m=>m.prefabIdentifier===shape.prefabIdentifier),'mesh target');
   check(!shape.nodeName||shape.nodeName===mesh.nodeName,'mesh node name');
   // A single mesh with one primitive is fully addressed by the prefab.
   shape.nodeName='';
 }
 // Authoring license comments are kept verbatim in the original package.
 for(const script of scriptGroups(doc)){
   const path=script.assetLocator;
   check(script.modelName==='script'&&safeAsset(path)&&outer[path]&&commentsOnly(text(outer[path])),'active script');
   consumed.add(path);
 }
 check(Object.keys(outer).every(k=>k.endsWith('/')||consumed.has(k)),'unexpected external resources');
 scene.children=[section(scene,'device'),tracker];
 for(const n of all(scene))if(['ambient_light_source_model','directional_light_source_model'].includes(n.modelName)){
   check(Number.isInteger(n.color)&&n.color>=0xff000000&&n.color<=0xffffffff,'light color');n.color&=0xffffff;
 }
 for(const kind of ['scripts_model','block_documents_model','patch_graphs_model'])section(doc,kind).children=[];
 const manifest=section(doc,'manifest');
 check(manifest.effectUsesBlocks&&manifest.effectUsesWarpPreProcessor&&section(block,'manifest').effectUsesSkinSmoothing,'camera capabilities');
 manifest.effectUsesSkinSmoothing=true;
 manifest.effectUsesJavaScriptScripting=manifest.effectUsesBlocks=manifest.effectUsesComponentEvaluation=false;
 return {root:doc,source:nested,outer:files};
}
