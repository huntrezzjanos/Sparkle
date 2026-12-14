import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {unzipSync,zipSync,strFromU8,strToU8} from 'fflate';
import {createServer} from 'vite';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const load=name=>server.ssrLoadModule('/src/'+name+'.ts');
const {CompatibilityCore}=await load('core');
const {newSparkDocument,insertSceneObject}=await load('spark-authoring');
const {importBlock,placeBlock,packBlock}=await load('block-authoring');
const {editSceneObject,pasteSceneObject,copySceneObject,reparentSceneObject}=await load('scene-edit');
const {modernInputs,editModernInput}=await load('modern-block-inputs');
const {normalizeStaticBlock}=await load('passive-block-export');
const {openViewerFile}=await load('export-playback');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const fixture=async label=>unzipSync(await readFile('src/artwork/templates/'+label+'.arprojpkg'))['blocks/block0/block0.arblock'];
const bowtie=await fixture('neckdecoration'),makeup=await fixture('makeup');
const data=n=>JSON.parse(n.properties_json);
const select=r=>r.project.nodes.find(n=>n.id===r.select);
const asset=p=>p.nodes.find(n=>n.model==='block_model'&&n.name==='Scarf');
const instances=p=>p.nodes.filter(n=>n.model==='block_scene_model'&&n.name.startsWith('Scarf'));
const reopen=p=>core.import(core.exportNative(p).bytes,'Saved.arprojpkg');
function check(p,count){
 const ids=instances(p).map(x=>x.identifier);
 assert.equal(ids.length,count);
 assert.equal(new Set(ids).size,count);
 assert.deepEqual(data(asset(p)).instances.sort(),ids.sort());
 for(const node of instances(p))assert.ok(p.preview.nodes.some(n=>n.id===node.id));
}
for(const version of [171,181]){
 test('block import, hierarchy, duplicate, cut, paste and portable export in v'+version,{skip:version===181&&!process.env.SPARKLE_SPLIT_PROJECT},async()=>{
  const blank=version===171?newSparkDocument(core):core.import(await readFile(process.env.SPARKLE_SPLIT_PROJECT),'Native split.arprojpkg');
  const added=importBlock(core,blank,'Scarf.arblock',bowtie);
  assert.equal(data(select(added)).assetDataHash,createHash('md5').update(version===171?bowtie:unzipSync(bowtie)['main.json']).digest('hex'));
  const placed=placeBlock(core,added.project,select(added));
  assert.equal(select(placed).model,'block_scene_model');
  check(placed.project,1);
  const tracker=insertSceneObject(core,placed.project,'','Face Tracker');
  const moved=reparentSceneObject(core,tracker.project,instances(tracker.project)[0],select(tracker));
  check(moved.project,1);
  const clone=editSceneObject(core,moved.project,instances(moved.project)[0],'duplicate');
  check(clone.project,2);
  const cut=copySceneObject(core,clone.project,select(clone),true);
  const removed=editSceneObject(core,clone.project,select(clone),'delete');
  check(removed.project,1);
  const pasted=pasteSceneObject(core,removed.project,cut);
  check(pasted.project,2);
  assert.equal(select(pasted).identifier,select(clone).identifier);
  const saved=reopen(pasted.project);
  check(saved,2);
  assert.deepEqual(packBlock(core,saved,asset(saved)).bytes,bowtie);
  assert.ok(!blank.nodes.some(n=>n.name==='Scarf'));
 });
}
test('two independent Makeup instances preserve overrides and block companions',()=>{
 const extra=strToU8('optional file');
 const pkg=zipSync({'folder/Scarf.arblock':makeup,'folder/assets/note.txt':extra});
 const added=importBlock(core,newSparkDocument(core),'Test.arblockpkg',pkg);
 const p=placeBlock(core,added.project,select(added)).project;
 const q=placeBlock(core,p,asset(p)).project;
 check(q,2);
 const rows=modernInputs(core,q,instances(q)[1]);
 assert.equal(rows.length,15);
 const slot=rows.find(r=>r.name==='Eyeshadow Opacity');
 const saved=reopen(editModernInput(core,q,slot,.245).project);
 assert.deepEqual(data(instances(saved)[0]).customPortValues,{});
 assert.equal(data(instances(saved)[1]).customPortValues[slot.key].v,.245);
 const packed=packBlock(core,saved,asset(saved));
 assert.equal(packed.name,'Scarf.arblockpkg');
 assert.deepEqual(unzipSync(packed.bytes),{'Scarf.arblock':makeup,'assets/note.txt':extra});
 assert.throws(()=>placeBlock(core,saved,asset(p)));
});
test('unsafe and ambiguous block imports are rejected without altering the project',()=>{
 const p=newSparkDocument(core);
 for(const files of [{'../Scarf.arblock':bowtie},{'One.arblock':bowtie,'Two.arblock':makeup},{'One.arblock':strToU8('{"modelName":"document"}')},{'Scarf.arblock':bowtie,'extra.ini':bowtie,'EXTRA.ini':makeup}])
   assert.throws(()=>importBlock(core,p,'example.arblockpkg',zipSync(files)));
 assert.equal(instances(p).length,0);
});
test('active scripts, inputs, patches, shadow flags or unrecognized preview objects disallow passive migration',()=>{
 const source=JSON.parse(strFromU8(unzipSync(bowtie)['main.json']));
 const flatten=n=>[n,...(n.children??[]).flatMap(flatten)];
 for(const model of ['block_inputs_model','patches_model','scripts_model','focalDistance','defaultMaterial','block_outputs_model']){
   const copy=structuredClone(source),row=flatten(copy).find(n=>n.modelName===model);
   if(model==='defaultMaterial')row.castsShadow=true;
   else (row.children??=[]).push({modelName:'nonempty'});
   assert.equal(normalizeStaticBlock(copy),false,model);
 }
 assert.equal(normalizeStaticBlock(source),true);
});
test('fresh passive block profiles retain the authored source and load one or two mounted mesh instances',async t=>{
 t.mock.method(globalThis,'fetch',async url=>new Response(await readFile('.'+new URL(url,'http://localhost').pathname)));
 const added=importBlock(core,newSparkDocument(core),'Scarf.arblock',bowtie);
 let p=added.project;
 for(const count of [1,2]){
  p=placeBlock(core,p,asset(p)).project;
  const input=core.exportNative(p);
  const compiled=await core.compileEffect(p);
  const exported=unzipSync(compiled.bytes);
  const files=JSON.parse(strFromU8(exported['export.json'])).files;
  assert.deepEqual(exported[files.project],input.bytes);
  assert.deepEqual(unzipSync(exported[files.project])['blocks/Scarf/Scarf.arblock'],bowtie);
  for(const type of ['basic','pvr','etc']){
    const items=unzipSync(exported[files[type]]);
    assert.ok(Object.keys(items).some(k=>k.endsWith('.glb')));
  }
  const loaded=(await openViewerFile(core,new File([compiled.bytes],'sample.arexport'),()=>{})).project;
  assert.equal(loaded.compiled_instance_preview.nodes.filter(n=>n.asset_locator).length,count);
  const material=Object.values(loaded.compiled_instance_preview.materials).find(m=>m.name==='Bowtie_Mat');
  assert.deepEqual(material.emissive.slice(0,3),[0,0,0]);
 }
});
