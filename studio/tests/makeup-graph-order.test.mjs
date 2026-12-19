import {after,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {unzipSync,zipSync,strFromU8,strToU8} from 'fflate';
import {graphSignature} from '../src/source-makeup-graph.mjs';
const stock=JSON.parse(await readFile('src/source-makeup-stock.json','utf8'));
const template=unzipSync(await readFile('src/artwork/templates/makeup.arprojpkg'));
const key=Object.keys(template).find(k=>k.endsWith('.arproj'));
const inner=unzipSync(template[key]);
const doc=JSON.parse(strFromU8(inner['main.json']));
function main(vp=doc.visual_programming){
  const sink=vp.patches.find(p=>p.modelName==='consumer_patch_model'&&p.objectProperty===11);
  const edge=vp.connections.find(w=>w.toPatch===sink.identifier&&w.toPort==='1');
  const group=vp.patches.find(p=>p.identifier===edge.fromPatch);
  return {sink,group};
}
const hash=async vp=>(await graphSignature(main(vp).group,vp.patches,vp.ports,vp.connections))?.hash;

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const {authoredStockMakeup}=await server.ssrLoadModule('/src/authored-stock-makeup.mjs');
const {setPatchGroupValue}=await server.ssrLoadModule('/src/variadic-patch-authoring.ts');
const {compiledMakeupInputs}=await server.ssrLoadModule('/src/compiled-makeup-inputs.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));

test('stock makeup recognizes the wired graph across reordered and renumbered Studio saves',async()=>{
  const vp=structuredClone(doc.visual_programming);
  assert.equal(await hash(vp),stock.graph);
  for(const p of vp.patches){
    if(p.subpatches)p.subpatches.reverse();
    p.name='new name';
  }
  vp.connections.reverse();
  vp.patches.reverse();
  vp.ports.reverse();
  const index=new Map([...vp.patches,...vp.ports].map((n,i)=>[n.identifier,'regenerated:'+i]));
  const renumbered=JSON.parse(JSON.stringify(vp,(k,v)=>index.get(v)??v));
  assert.equal(await hash(renumbered),stock.graph);
});

test('an altered operation, constant, wire, extra member or a new external input is not treated as the stock shader',async()=>{
  for(const change of ['operation','value','wire','extra','external','duplicate']){
    const vp=structuredClone(doc.visual_programming),{group}=main(vp);
    const root=vp.patches.find(p=>p.templateId==='builtin.mathSqrt');
    const edge=vp.connections.find(w=>w.toPatch===root.identifier);
    if(change==='operation')root.templateId='builtin.mathAbs';
    if(change==='value')vp.patches.find(p=>p.templateId==='builtin.mathDot').values[0].value.v[0]=.1;
    if(change==='wire')edge.fromPort='101';
    if(change==='extra'){
      vp.patches.push({...root,identifier:'disconnected'});
      group.subpatches.push('disconnected');
    }
    if(change==='external')edge.fromPatch=main(vp).sink.identifier;
    if(change==='duplicate')vp.connections.push({...edge,identifier:'second-wire'});
    assert.notEqual(await hash(vp),stock.graph,change);
  }
});

test('a reordered graph honors a local color after its block wire is removed and survives save and fresh playback',async t=>{
  t.mock.method(globalThis,'fetch',async url=>new Response(await readFile('.'+new URL(url,'http://localhost').pathname)));
  const changed=structuredClone(doc),vp=changed.visual_programming,{sink,group}=main(vp);
  for(const p of vp.patches)if(p.subpatches)p.subpatches.reverse();
  const port=Object.keys(stock.ports).find(k=>stock.ports[k].control==='Lips Color');
  vp.connections=vp.connections.filter(c=>c.toPatch!==group.identifier||c.toPort!==port);
  const src=zipSync({...template,[key]:zipSync({...inner,'main.json':strToU8(JSON.stringify(changed))})});
  const project=core.import(src,'Reordered.arprojpkg');
  const node=project.nodes.find(n=>n.identifier===group.identifier);
  const rgba=[8/255,218/255,1,1];
  const edited=setPatchGroupValue(core,project,node.document,vp.graphs[0].identifier,group.identifier,port,{t:'vec4',v:rgba});
  const saved=core.exportNative(edited);
  const reopened=core.import(saved.bytes,'Edited.arprojpkg');
  for(const p of [edited,reopened]){
    const resolved=await authoredStockMakeup(p,[sink.object],core);
    assert.equal(resolved.inputs.size,12);
    assert.deepEqual(resolved.inputs.get('Lips Color'),rgba);
  }
  const {compileMakeupBlocks}=await server.ssrLoadModule('/src/makeup-export.ts');
  const files=unzipSync((await compileMakeupBlocks(core,reopened,true)).bytes);
  const meta=JSON.parse(strFromU8(files['export.json']));
  const compiled=core.import(files[meta.files.basic],'Fresh.arfx');
  assert.deepEqual(compiledMakeupInputs(compiled,[sink.object]).get('Lips Color'),rgba);
});
