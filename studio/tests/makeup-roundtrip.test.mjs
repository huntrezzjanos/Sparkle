import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {unzipSync,zipSync,strFromU8,strToU8} from 'fflate';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const load=name=>server.ssrLoadModule('/src/'+name+'.ts');
const {CompatibilityCore}=await load('core');
const {compileMakeupBlocks}=await load('makeup-export');
const {compiledMakeupInputs}=await load('compiled-makeup-inputs');
const {editModernInput,modernInputs}=await load('modern-block-inputs');
const bytes=await readFile('src/artwork/templates/makeup.arprojpkg');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const decode=b=>JSON.parse(strFromU8(b));
const section=(root,m)=>root.children.find(n=>n.modelName===m);
function* walk(n){yield n;for(const child of n.children??[])yield*walk(child);}
function localCompiler(t){
  t.mock.method(globalThis,'fetch',async url=>{
    const path=new URL(url,'http://local').pathname;
    assert.match(path,/^\/src\/v181-compiler\/[a-z-]+\.wasm$/);
    return new Response(await readFile('.'+path));
  });
}
test('the stock Makeup project drives a fresh simulator profile after a color edit with no original export or mobile worker',async t=>{
  localCompiler(t);
  const p=core.import(bytes,'other-name.arprojpkg');
  const find=q=>q.nodes.filter(n=>n.model==='block_scene_model').flatMap(n=>modernInputs(core,q,n)).find(c=>c.name==='Lips Color');
  const color=[0,1,64/255,1];
  const saved=core.exportNative(editModernInput(core,p,find(p),color).project);
  const edited=core.import(saved.bytes,'saved.arprojpkg');
  assert.deepEqual(find(edited).current.value,color);
  const output=await compileMakeupBlocks(core,edited,true);
  const archive=unzipSync(output.bytes),files=decode(archive['export.json']).files;
  assert.deepEqual(Object.keys(files),['basic']);
  const scene=unzipSync(archive[files.basic]),doc=decode(scene['main.json']);
  const entries=section(doc,'blockPrototypes').children;
  assert.equal(entries.length,2);
  const layers=new Set(section(doc,'layers').children.map(n=>n.identifier));
  const instances=[...walk(section(doc,'scene'))].filter(n=>n.modelName==='blockSceneRoot');
  assert.equal(instances.length,2);
  for(const n of instances){
    assert(layers.has(n.layerIdentifier));
    const entry=entries.find(d=>d.identifier===n.prototypeIdentifier);
    const data=decode(scene[entry.fileName]);
    assert(section(data,'components').children.length>=30);
    assert(scene[entry.fileName.slice(0,-5)+'-manifest.json']);
  }
  const compiled=core.import(archive[files.basic],'simulation.arfx');
  const id=section(doc,'materials').children.find(n=>n.modelName==='defaultMaterial').identifier;
  assert.deepEqual(compiledMakeupInputs(compiled,[id]).get('Lips Color'),color);
  assert.notDeepEqual(find(p).current.value,color);
});
test('a modified block cannot keep its original hash to borrow the preview path',async()=>{
  const files=unzipSync(bytes);
  const k=Object.keys(files).find(x=>x.endsWith('.arblock'));
  const block=unzipSync(files[k]);
  block['main.json']=strToU8(strFromU8(block['main.json'])+'\n');
  files[k]=zipSync(block);
  const p=core.import(zipSync(files),'changed.arprojpkg');
  await assert.rejects(()=>compileMakeupBlocks(core,p,true),/Missing or changed|hash|invalid|incomplete|graph|block/i);
});
