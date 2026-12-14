import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const {preferredMotion,motionMovie,motionVideos}=await server.ssrLoadModule('/src/simulation-motion.ts');
const {simulationImages,imageTimeline,isPhoto,firstWorldImage}=await server.ssrLoadModule('/src/simulation-images.ts');
const {mainSourceScene}=await server.ssrLoadModule('/src/source-scene.ts');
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
