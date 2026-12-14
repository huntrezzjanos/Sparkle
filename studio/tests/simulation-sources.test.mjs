import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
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
