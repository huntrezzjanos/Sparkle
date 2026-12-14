import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {unzipSync} from 'fflate';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const load=name=>server.ssrLoadModule('/src/'+name+'.ts');
const {CompatibilityCore}=await load('core');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const {sequenceSettings,editSequence}=await load('sequence-inspector');
const {newSparkDocument}=await load('spark-authoring');
const {createCapturedAsset}=await load('captured-asset-authoring');
globalThis.window={};
const {importTextureFrames}=await load('captured-file-imports');
delete globalThis.window;
const {loadSourceTextureSequences}=await load('source-file-textures');
const frames=[
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEUlEQVR4nGOQM2KQM2JggFAACUYBQUtaDbIAAAAASUVORK5CYII=',
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGN4ZsTwzIiBAUIBACJGBGHEHVVqAAAAAElFTkSuQmCC'
].map(data=>({png:Uint8Array.from(Buffer.from(data,'base64')),width:2,height:2,colors:1,alpha:false,entropy:0}));
const make=()=>importTextureFrames(core,newSparkDocument(core),'Dance',frames,25,true).project;
const first=p=>p.nodes.find(n=>n.model==='sequenceTexture');
const reopen=p=>core.import(core.exportNative(p).bytes,'Saved.arprojpkg');
const edit=(p,change)=>editSequence(core,p,first(p),change).project;

test('new Animation Sequence links an imported group, retains the frame order and survives native save',()=>{
  const p=make(),added=createCapturedAsset(core,p,'sequence');
  const seq=added.project.nodes.find(n=>n.id===added.select),group=p.nodes.find(n=>n.model==='textureGroup');
  const settings=sequenceSettings(added.project,seq);
  assert.equal(settings.source,'');
  assert.equal(settings.groups.get(group.identifier),'Dance');
  const linked=editSequence(core,added.project,seq,{source:group.identifier});
  const q=reopen(linked.project),copy=q.nodes.find(n=>n.identifier===seq.identifier);
  assert.equal(sequenceSettings(q,copy).source,group.identifier);
  assert.equal(q.nodes.find(n=>n.identifier===group.identifier).properties_json,group.properties_json);
  const disabled=editSequence(core,q,copy,{source:''}).project;
  const saved=reopen(disabled),again=saved.nodes.find(n=>n.identifier===seq.identifier);
  assert.equal(sequenceSettings(saved,again).source,'');
  assert.equal(JSON.parse(again.properties_json).isSourceTextureIdentifierEnabled,false);
  const assets=unzipSync(core.exportNative(saved).bytes);
  for(const [i,frame] of frames.entries())assert.deepEqual(assets['textures/0000'+i+'.png'],frame.png);
});

test('rate and loop edits drive the actual source texture clock after reopen',async t=>{
  const p=make(),q=reopen(edit(p,{frameRate:2}));
  const before=globalThis.createImageBitmap;
  t.after(()=>{if(before)globalThis.createImageBitmap=before;else delete globalThis.createImageBitmap;});
  let released=0;
  globalThis.createImageBitmap=async blob=>({bytes:new Uint8Array(await blob.arrayBuffer()),close(){released++;}});
  const play=async(q,indices)=>{
    const issues=[],controller=await loadSourceTextureSequences(q,core,issues);
    assert.deepEqual(issues,[]);
    const texture=controller.textures.get(first(q).identifier);
    assert.ok(texture);
    [0,499,500,1000,1500].forEach((ms,i)=>{
      controller.step(ms);
      assert.deepEqual(texture.image.bytes,frames[indices[i]].png);
    });
    controller.dispose();
  };
  await play(q,[0,0,1,0,1]);
  const held=reopen(edit(q,{loop:false}));
  await play(held,[0,0,1,1,1]);
  const randomized=reopen(edit(held,{randomizeStartFrame:true}));
  t.mock.method(Math,'random',()=>.99);
  await play(randomized,[1,1,1,1,1]);
  assert.equal(released,6);
  assert.equal(sequenceSettings(p,first(p)).frameRate,25);
  const unlinked=reopen(edit(q,{source:''}));
  const empty=await loadSourceTextureSequences(unlinked,core,[]);
  assert.equal(empty.textures.size,0);
  empty.dispose();
});

test('foreign and stale selections, invalid clocks and ambiguous sources cannot corrupt the project',()=>{
  const p=make(),q=reopen(p),seq=first(p);
  const before=core.exportNative(p).bytes;
  assert.throws(()=>editSequence(core,q,seq,{loop:false}));
  for(const frameRate of [NaN,Infinity,0,-1])assert.throws(()=>edit(p,{frameRate}));
  assert.throws(()=>edit(p,{source:'absent'}));
  assert.throws(()=>edit(p,{loop:'true'}));
  const dup={...p,nodes:[...p.nodes,p.nodes.find(n=>n.model==='texture')]};
  assert.equal(sequenceSettings(dup,seq).groups.size,0);
  assert.deepEqual(core.exportNative(p).bytes,before);
});
