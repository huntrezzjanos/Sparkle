import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {unzipSync,strFromU8,zipSync,strToU8} from 'fflate';
import {createServer} from 'vite';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
const originalFetch=globalThis.fetch;
globalThis.fetch=async url=>{
  const path=new URL(String(url),'http://localhost/').pathname;
  if(!/^\/src\/v181-compiler\/[a-z-]+\.wasm$/.test(path))throw Error('Unexpected compiler resource');
  return new Response(await readFile('.'+path),{headers:{'content-type':'application/wasm'}});
};
after(()=>{globalThis.fetch=originalFetch;return server.close();});
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const {newSparkDocument,insertSceneObject,createMaterial}=await server.ssrLoadModule('/src/spark-authoring.ts');
const {compileHandScene}=await server.ssrLoadModule('/src/hand-export.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const read=b=>JSON.parse(strFromU8(b));
function* walk(n){yield n;for(const c of n.children??[])yield*walk(c);}
const find=(root,model)=>[...walk(root)].find(n=>n.modelName===model);
const handConfig={name:'handTracker',config:{maxHands:2,minVersion:3,minNMLMLVersion:'3000'}};
const colors=[0xff00ff00,0xffff00ff];

function author(project,count){
  const slots=[];
  for(let i=0;i<count;i++){
    const tracker=insertSceneObject(core,project,'','Hand Tracker');
    const prop=insertSceneObject(core,tracker.project,tracker.select,'Plane');
    const plane=prop.project.nodes.find(n=>n.id===prop.select);
    project=createMaterial(core,prop.project,plane).project;
    const fields=JSON.parse(project.nodes.find(n=>n.id===plane.id).properties_json);
    const mat=project.nodes.find(n=>n.identifier===fields.materialIdentifier);
    const holder=project.nodes.find(n=>n.id===tracker.select);
    const base=JSON.parse(holder.properties_json).transform;
    project=core.edit(project,holder.id,JSON.stringify({name:'Slot '+i,transform:{...base,x:.013*(i+1)}}));
    project=core.edit(project,plane.id,JSON.stringify({name:'Diamond '+i,transform:{...fields.transform,rz:Math.PI/4,sx:.35,sy:.35}}));
    project=core.edit(project,mat.id,JSON.stringify({name:i?'Orchid':'Lime',lightingEnabled:false,diffuseFactor:colors[i]}));
    slots.push({id:holder.identifier,plane:plane.identifier,material:mat.identifier});
  }
  return {project,slots};
}

async function check(project,slots){
  const before=core.exportNative(project);
  const result=await core.compileEffect(project);
  assert.equal(result.extension,'arexport');
  assert.equal(result.sha256,createHash('sha256').update(result.bytes).digest('hex'));
  const outer=unzipSync(result.bytes),header=read(outer['export.json']);
  const stored=outer[header.files.project];
  if(before.extension==='arprojpkg')assert.deepEqual(stored,before.bytes);
  else assert.deepEqual(Object.entries(unzipSync(stored)).find(([k])=>k.endsWith('.arproj'))[1],before.bytes);
  assert.deepEqual(core.exportNative(project).bytes,before.bytes);
  assert.deepEqual(header.capabilities.filter(c=>c==='handTracker'),['handTracker']);
  const saved=core.import(stored,header.files.project);
  assert.deepEqual(saved.nodes.filter(n=>n.model==='handtracker').map(n=>n.identifier),slots.map(s=>s.id));
  for(const key of ['basic','etc','pvr']){
    const member=outer[header.files[key]],device=unzipSync(member);
    const scene=read(device['main.json']),manifest=read(device['manifest.json']);
    assert.deepEqual(manifest.capabilities.filter(c=>c.name==='handTracker'),[handConfig]);
    const hands=find(scene,'focalDistance').children.filter(n=>n.modelName==='handtracker');
    assert.deepEqual(hands.map(n=>n.identifier),slots.map(s=>s.id));
    const preview=core.import(member,header.files[key]).preview.nodes;
    for(const [i,slot] of slots.entries()){
      const hand=hands[i],plane=hand.children[0];
      assert.equal(hand.transform.x,.013*(i+1));
      assert.equal(plane.modelName,'plane');
      assert.equal(plane.identifier,slot.plane);
      assert.equal(plane.materialIdentifier,slot.material);
      assert.equal(plane.transform.scaleX,.35);
      assert.equal(plane.transform.rotationZ,Math.PI/4);
      const material=[...walk(scene)].find(n=>n.identifier===slot.material);
      assert.equal(material.shadingParams.diffuseFactor,colors[i]);
      const parent=preview.find(n=>n.name==='Slot '+i);
      assert.equal(parent.model,'handtracker');
      assert.equal(preview.find(n=>n.name==='Diamond '+i).parent,parent.id);
    }
  }
}

test('fresh v171 two-hand export preserves authored child planes, transforms and materials',async()=>{
  const {project,slots}=author(newSparkDocument(core),2);
  await check(project,slots);
});
test('v171 saved and reopened single hand still emits the authored tracker',async()=>{
  const {project,slots}=author(newSparkDocument(core),1);
  const saved=core.exportNative(project);
  await check(core.import(saved.bytes,'Saved.'+saved.extension),slots);
});
test('v181 split project preserves both hands and unrelated package sections',{skip:!process.env.SPARKLE_SPLIT_PROJECT},async()=>{
  const {project,slots}=author(core.import(await readFile(process.env.SPARKLE_SPLIT_PROJECT),'Split.arprojpkg'),2);
  await check(project,slots);
});
test('reject unverified hand profiles, new fields, invalid parents and duplicate slots',async()=>{
  assert.equal(await compileHandScene(core,newSparkDocument(core)),undefined);
  const {project}=author(newSparkDocument(core),2);
  const manifest=project.nodes.find(n=>n.model==='manifest');
  for(const change of [{effectUsesHandTracker:false},{effectUsesSpatialHandTracking:true},{effectUsesHandGestureKeypoints:true},
      {handTrackerMinVersion:4},{handTrackerMaxHands:1}]){
    const different=core.edit(project,manifest.id,JSON.stringify(change));
    assert.equal(await compileHandScene(core,different),undefined);
  }
  const source=core.exportNative(project);
  const files=unzipSync(source.bytes);
  for(const change of [
    (focus,hands)=>{hands[0].handId=7;},
    (focus,hands)=>{hands[0].identifier=hands[1].identifier;},
    (focus,hands)=>{focus.children.push({...hands[0],identifier:'handtracker:3',children:[]});},
    (focus,hands)=>{focus.children=focus.children.filter(n=>n!==hands[1]);hands[0].children.push(hands[1]);}
  ]){
    const doc=read(files['main.json']),focus=find(doc,'focalDistance');
    change(focus,focus.children.filter(n=>n.modelName==='handtracker'));
    const modified=zipSync({...files,'main.json':strToU8(JSON.stringify(doc))});
    assert.equal(await compileHandScene(core,core.import(modified,'Changed.arproj')),undefined);
  }
});
test('original v181 device profile independently confirms the tracker shape and capability',{skip:!process.env.SPARKLE_HAND_REFERENCE},async()=>{
  const device=unzipSync(await readFile(process.env.SPARKLE_HAND_REFERENCE));
  const scene=read(device['main.json']),manifest=read(device['manifest.json']);
  assert.deepEqual(manifest.capabilities.filter(c=>c.name==='handTracker'),[handConfig]);
  const hand=find(scene,'focalDistance').children.find(n=>n.modelName==='handtracker');
  assert.equal(hand.children[0].modelName,'plane');
  assert.deepEqual(Object.keys(hand).sort(),['animationMask','children','identifier','layerIdentifier','modelName',
    'name','outputVisibility','renderPassIdentifiers','tags','transform','visibility'].sort());
});
