import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {strToU8,strFromU8,zipSync,unzipSync} from 'fflate';
import {makeDanceProject} from './fixtures/dance-project.mjs';
import {createServer} from 'vite';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const {preferredMotion,motionMovie,motionVideos}=await server.ssrLoadModule('/src/simulation-motion.ts');
const {simulationImages,imageTimeline,isPhoto,firstWorldImage}=await server.ssrLoadModule('/src/simulation-images.ts');
const {mainSourceScene}=await server.ssrLoadModule('/src/source-scene.ts');
const {insertSceneObject,newSparkDocument}=await server.ssrLoadModule('/src/spark-authoring.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const base=core.import(await readFile('src/artwork/templates/facemask.arprojpkg'),'camera.arprojpkg');

test('original sample images + distinct, frame-indexed movement sources',()=>{
  assert.equal(simulationImages.size,7);
  assert.equal(simulationImages.get(firstWorldImage).side,'back');
  assert.equal(motionVideos.size,6);
  for(const kind of ['hand','body'])assert.equal(motionVideos.get(motionMovie(kind)).kind,kind);
  for(const [url,{frames,cover}] of motionVideos){
    assert.match(url,/\.webm/);assert.ok(cover);
    assert.equal(frames[0],0);
    assert.ok(frames.length>100&&frames.slice(1).every((t,i)=>t>frames[i]));
  }
  assert.equal(imageTimeline[30],1000);
  assert.equal(isPhoto({name:'test.JPEG',type:''}),true);
  assert.equal(isPhoto({name:'demo.mp4',type:'video/mp4'}),false);
});

test('body and hand capabilities drive selection, instruction hints alone do not',()=>{
  assert.equal(preferredMotion(base),undefined);
  const m=mainSourceScene(base).manifest;
  const edit=fields=>core.import(new TextEncoder().encode(JSON.stringify({...base,edits:[
    {document:m.document,pointer:m.pointer,properties_json:JSON.stringify(fields)}]})));
  assert.equal(preferredMotion(edit({effectUsesBodyTracking:true})),'body');
  assert.equal(preferredMotion(edit({effectUsesBodyTracking2DKeyPoints:true})),'body');
  assert.equal(preferredMotion(edit({effectUsesHandTracker:true})),'hand');
  assert.equal(preferredMotion(edit({effectUsesHandGestureKeypoints:true})),'hand');
  assert.equal(preferredMotion(edit({effectUsesHandTracker:true,effectUsesBodyTracking:true})),'body');
});

test('legacy and compiled producers only select footage within the active scene',()=>{
  const document=mainSourceScene(base).owner.document;
  const patch={model:'patch_model',document,properties_json:JSON.stringify({prototype:'builtin.bodyFinder'})};
  assert.equal(preferredMotion({...base,nodes:[...base.nodes,patch]}),'body');
  assert.equal(preferredMotion({...base,nodes:[...base.nodes,{...patch,document:'unrelated.arblock'}]}),undefined);
  const compiled={...base,preview:{...base.preview,compiled_document:'main.json'},nodes:[
    patch,{document:'main.json',model:'component',properties_json:JSON.stringify({type:'builtin.handPicker'})}
  ]};
  assert.equal(preferredMotion(compiled),'hand');
});

test('all hand samples are indexed against the exact movie and clip frame count',async()=>{
  const data=JSON.parse(await readFile('src/simulation-hand-centers.json','utf8'));
  assert.equal(Object.keys(data).length,motionVideos.size);
  for(const [key,track] of Object.entries(data)){
    const bytes=await readFile('src/artwork/simulation/movement/'+key+'.webm');
    assert.equal(createHash('sha256').update(bytes).digest('hex'),track.sha256);
    const clip=[...motionVideos].find(([url])=>url.endsWith('/'+key+'.webm'))?.[1];
    assert.equal(track.centers.length,clip.frames.length*4);
    assert.deepEqual(clip.centers,track.centers);
    assert.ok(clip.centers.every(n=>Number.isInteger(n)&&n>=-1&&n<=4096));
    assert.ok(clip.centers.some(n=>n>0));
  }
  assert.deepEqual(data.counting.centers.slice(0,4),[-1,-1,-1,-1]);
  assert.ok(data.counting.centers[24*4]<2048&&data.counting.centers[94*4]>2048);
});

test('new hand tracker selects motion and takes a child without moving its saved transform',()=>{
  const a=insertSceneObject(core,newSparkDocument(core),'','Hand Tracker');
  assert.equal(preferredMotion(a.project),'hand');
  for(const kind of ['Plane','Null Object']){
    const b=insertSceneObject(core,a.project,a.select,kind);
    const node=b.project.preview.nodes.find(n=>n.id===b.select);
    assert.equal(node.parent,a.select);
    assert.deepEqual(node.transform.position,[0,0,0]);
    assert.deepEqual(b.project.preview.nodes.find(n=>n.id===a.select).transform.position,[0,0,0]);
  }
});


test('device manifest selects tracking footage even when the producer lives outside the main scene',async()=>{
  const json=value=>strToU8(JSON.stringify(value));
  const source=core.import(await makeDanceProject(server,core),'Dance.arproj');
  const output=await core.compileEffect(source);
  const archive=unzipSync(output.bytes);
  const profile=unzipSync(archive[JSON.parse(strFromU8(archive['export.json'])).files.basic]);
  const main=JSON.parse(strFromU8(profile['main.json']));
  main.children.find(n=>n.modelName==='components').children=[];
  for(const [capabilities,expected] of [
    [[{name:'handTracker',config:{maxHands:2}}],'hand'],
    [[{name:'bodyTracking',config:{minVersion:101}}],'body'],
    [[{name:'bodyTracking2DKeyPoints'},{name:'handTracker'}],'body'],
    [[{name:'instruction',config:{findBody:{frontCameraEnabled:true}}}],undefined],
  ]){
    const device=core.import(zipSync({'main.json':json(main),'manifest.json':json({version:1,capabilities})}),'effect.arfx');
    assert.equal(device.preview.compiled_document,'main.json');
    assert.equal(preferredMotion(device,core),expected);
  }
});

test('an older host can select a recording without meeting the newer scene authoring requirements',()=>{
  const original=JSON.parse(base.source_documents[mainSourceScene(base).owner.document].original_json);
  original.version.prod=153;
  const manifest=original.children.find(node=>node.modelName==='manifest');
  manifest.effectUsesHandTracker=true;
  const old=core.import(strToU8(JSON.stringify(original)),'custom.arproj');
  assert.equal(mainSourceScene(old),undefined);
  assert.equal(preferredMotion(old,core),'hand');
});

test('a rear-only hand attachment opens with hand footage on the rear camera after saving and reopening',async()=>{
  const {initialRecordedSide}=await server.ssrLoadModule('/src/source-camera-visibility.ts');
  const tracker=insertSceneObject(core,newSparkDocument(core),'','Hand Tracker');
  const added=insertSceneObject(core,tracker.project,tracker.select,'Plane');
  const original=added.project.nodes.find(n=>n.id===tracker.select);
  assert.equal(initialRecordedSide(added.project),'front');
  const restricted=core.edit(added.project,original.id,JSON.stringify({cameraVisibility:1}));
  const saved=core.exportNative(restricted);
  const reopened=core.import(saved.bytes,'hand.'+saved.extension);
  assert.equal(initialRecordedSide(reopened),'back');
  assert.equal(motionVideos.get(motionMovie(preferredMotion(reopened,core))).kind,'hand');
});
