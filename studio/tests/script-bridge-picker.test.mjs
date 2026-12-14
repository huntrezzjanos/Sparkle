import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test,after} from 'node:test';
import {createServer} from 'vite';
import {unzipSync,zipSync,strToU8,strFromU8} from 'fflate';
import {bytesToHex} from '@noble/hashes/utils';
import {md5} from '@noble/hashes/legacy';
import {Object3D,Matrix4} from 'three';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const {stickerPicker,scriptBridgePicker}=await server.ssrLoadModule('/src/script-bridge-picker.ts');
const {scriptVectorPatches,applyScriptVectors}=await server.ssrLoadModule('/src/script-vector-patches.ts');
async function template(which='2dstickers',edit){
 const bytes=new Uint8Array(await readFile('src/artwork/templates/'+which+'.arprojpkg'));
 const pkg=unzipSync(bytes),name=Object.keys(pkg).find(k=>k.endsWith('.arproj')),inner=unzipSync(pkg[name]);
 const root=JSON.parse(strFromU8(inner['main.json']));
 const key='scripts/script.js';
 if(edit){
  pkg[key]=strToU8(edit(strFromU8(pkg[key]),root)??strFromU8(pkg[key]));
  root.children.find(g=>g.modelName==='scripts_model').children.find(n=>n.modelName==='script').assetDataHash=bytesToHex(md5(pkg[key]));
  inner['main.json']=strToU8(JSON.stringify(root));
  pkg[name]=zipSync(inner,{level:0});
 }
 const p=core.import(edit?zipSync(pkg,{level:0}):bytes,which+'.arprojpkg');
 return {p,pkg,root,script:strFromU8(pkg[key])};
}
const boundNames=(p,config)=>config.targets.map(t=>p.nodes.find(n=>n.id===t.nodeId).name);
test('both native sticker templates retain all three choices and object bindings',async()=>{
 for(const key of ['2dstickers','3dstickers']){
  const {p,pkg}=await template(key);
  const issues=[];
  assert.deepEqual(scriptVectorPatches(p,core,new Map(),issues),[]);
  assert.deepEqual(issues,[]);
  const config=stickerPicker(p,core);
  assert(config);
  assert.equal(config.selectedIndex,0);
  assert.deepEqual(config.textures,['icon_1','icon_2','icon_3']);
  assert.deepEqual(boundNames(p,config),key==='2dstickers'?['designA','designB','designC']:['dragHere0','dragHere1','dragHere2']);
  assert.deepEqual(config.icons,config.textures.map(name=>pkg['textures/'+name+'.png']));
 }
});
test('follow the configured items instead of lookup order and serialize the edited graph',async()=>{
 const {p,pkg}=await template('2dstickers',s=>s.replace('const index = 0','const index = 1')
  .replace(/image_texture: texture(\d)/g,(_,key)=>'image_texture: texture'+[2,0,1][key]));
 const config=stickerPicker(p,core);
 assert.deepEqual(config?.textures,['icon_3','icon_1','icon_2']);
 assert.equal(config.selectedIndex,1);
 assert.deepEqual(config.icons[0],pkg['textures/icon_3.png']);
 const owner=p.nodes.find(n=>n.document===p.package.root_document&&n.pointer==='');
 const vp=JSON.parse(owner.properties_json).visual_programming;
 const sender=vp.patches.find(p=>p.templateId==='builtin.group.optionSender');
 for(const wire of vp.connections.filter(e=>e.fromPatch===sender.identifier)){
  if(wire.fromPort==='101'||wire.fromPort==='103')wire.fromPort=wire.fromPort==='101'?'103':'101';
 }
 const edited=core.edit(p,owner.id,JSON.stringify({visual_programming:vp}));
 const saved=core.exportNative(edited);
 for(const state of [edited,core.import(saved.bytes,'renamed.arprojpkg')]){
  const updated=stickerPicker(state,core);
  assert.deepEqual(boundNames(state,updated),['designC','designB','designA']);
  assert.deepEqual(updated.textures,config.textures);
 }
});
test('vector connections still bind the Neck Decoration attachment without an extra picker',async()=>{
 const {p}=await template('neckdecoration');
 const groups=new Map(p.preview.nodes.map(n=>{
  const object=new Object3D();object.matrix.fromArray(n.local_matrix);
  return [n.id,object];
 }));
 const issues=[];
 const bindings=scriptVectorPatches(p,core,groups,issues);
 assert.deepEqual(issues,[]);
 assert.equal(bindings.length,1);
 assert.equal(stickerPicker(p,core),undefined);
 const face=new Matrix4().makeTranslation(.12,.08,-.6);
 const expected=face.clone();
 for(const name of ['bustA','bustB','bustC']){
  const joints=p.preview.nodes.filter(n=>n.name===name);
  assert.equal(joints.length,1);
  expected.multiply(groups.get(joints[0].id).matrix);
 }
 applyScriptVectors(bindings,face,0);
 const [x,y,z]=bindings[0].object.matrix.elements.slice(12,15);
 const [a,b,c]=expected.elements.slice(12,15);
 assert(Math.abs(x-a)<1e-5&&Math.abs(y-b)<1e-5&&Math.abs(z-c-.535)<1e-5);
});
test('a shortened menu follows its configured defaults and hides unselected outputs',async()=>{
 const {p}=await template('3dstickers',s=>s.replace('{image_texture: texture2}',''));
 const config=stickerPicker(p,core);
 assert.deepEqual(config?.textures,['icon_1','icon_2']);
 assert.deepEqual(boundNames(p,config),['dragHere0','dragHere1','dragHere2']);
});
test('ambiguous or disabled script output and duplicate consumers cannot drive object visibility',async()=>{
 for(const change of ['gate','ambiguous','reader']){
  const {p}=await template('2dstickers',(s,root)=>{
   const vp=root.visual_programming;
   const sender=vp.patches.find(p=>p.templateId==='builtin.group.optionSender');
   if(change==='gate')sender.values[0].value.v=false;
   if(change==='ambiguous')vp.connections.push({...vp.connections.find(e=>e.fromPatch===sender.identifier),identifier:'extra'});
   if(change==='reader')vp.patches.find(p=>p.modelName==='script_read_variable_patch_model').variables='wrong-bridge';
  });
  assert.equal(stickerPicker(p,core),undefined);
 }
});
test('decline unrelated or dynamic script writes without executing author code',async()=>{
 const {script}=await template();
 assert.equal(scriptBridgePicker(script.replace('index.newValue','index.oldValue')),undefined);
 assert.equal(scriptBridgePicker(script.replace('texture0 = assets[0]','texture0 = assets[globalThis.scriptExecuted = true]')),undefined);
 assert.equal(globalThis.scriptExecuted,undefined);
 assert.equal(scriptBridgePicker(script.replace('const index = 0','const index = 3')),undefined);
 assert.equal(scriptBridgePicker((await template('neckdecoration')).script),undefined);
});
