import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const load=name=>server.ssrLoadModule('/src/'+name+'.ts');
const {CompatibilityCore}=await load('core');
const {wirePatches}=await load('spark-authoring');
const {collectGraphs}=await load('patch-graph-view');
const {disconnectLegacyWire,legacySignalName,sameLegacySignal}=await load('legacy-patch-wire');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const read=n=>JSON.parse(n.properties_json);
test('typed references require the same underlying kind',()=>{
 assert.equal(legacySignalName(9,3),'Face');
 assert.equal(legacySignalName(9,4),'Faces');
 assert.equal(legacySignalName(9,12),'Transform');
 for(const a of [1,2,3,4,7,8,9,10,11,12]){
   for(const b of [1,2,3,4,7,8,9,10,11,12])assert.equal(sameLegacySignal(9,a,9,b),a===b);
 }
 assert.equal(sameLegacySignal(9,undefined,9,undefined),false);
 assert.equal(sameLegacySignal(9,3,4,3),false);
 assert.equal(sameLegacySignal(7,0,7,2),true);
});
if(process.env.SPARKLE_TYPED_FIXTURES)for(const path of JSON.parse(process.env.SPARKLE_TYPED_FIXTURES)){
 test('legacy object wire editing, preserving siblings and reconnecting by native ID in '+path.split(/[\\/]/).at(-1),async()=>{
  const p=core.import(await readFile(path),'Graph.arprojpkg');
  const byId=new Map(p.nodes.map(n=>[n.id,n]));
  const objectPort=new Set(p.nodes.filter(n=>n.model==='port_value_type_info_model'&&read(n).type===9).map(n=>byId.get(n.parent)?.identifier));
  const edges=q=>q.nodes.filter(n=>n.model==='connection_model');
  const hiddenEdge=edges(p).find(n=>objectPort.has(read(n).toPort));
  const mask=p.nodes.find(n=>n.model==='port_metadata_model'&&byId.get(n.parent)?.identifier===read(hiddenEdge).fromPort);
  assert.equal(read(mask).hiddenConnection,true);
  const graph=q=>collectGraphs(q,core).flatMap(g=>g.links);
  assert.equal(graph(p).some(l=>l.fromPort===read(hiddenEdge).fromPort),false);
  // An exposed group output receives this internal signal in the opposite
  // direction. Never expose the hidden wiring of the actual template.
  const revealed=core.import(new TextEncoder().encode(JSON.stringify({...p,edits:[{
    document:mask.document,pointer:mask.pointer,properties_json:JSON.stringify({hidden:false,hiddenConnection:false})}]})));
  const boundary=graph(revealed).find(l=>l.fromPort===read(hiddenEdge).fromPort);
  assert.equal(boundary.to.node.name,'Group Outputs');
  assert.equal(boundary.sourcePort.input,false);
  assert.equal(boundary.targetPort.input,true);
  assert.deepEqual(boundary.targetPort.types,['Scene object']);
  const candidate=graph(p).find(l=>l.sourcePort&&l.targetPort&&l.sourcePort.kind===l.targetPort.kind&&l.sourcePort.subtype===l.targetPort.subtype);
  const edge=edges(p).find(n=>read(n).fromPort===candidate.fromPort&&read(n).toPort===candidate.toPort);
  const group=byId.get(edge.parent);
  const {fromPatch,fromPort,toPatch,toPort}=read(edge);
  const wire={fromPatch,fromPort,toPatch,toPort};
  const visible=q=>collectGraphs(q,core).flatMap(g=>g.links).filter(l=>l.toPort===wire.toPort&&l.fromPort===wire.fromPort);
  const link=visible(p)[0];
  assert.equal(link.sourcePort.id,fromPort);
  assert.equal(link.targetPort.id,toPort);
  assert.throws(()=>disconnectLegacyWire(core,p,group,'wrong',toPort));
  const next=disconnectLegacyWire(core,p,group,toPatch,toPort);
  assert.deepEqual(edges(next).map(read),edges(p).filter(n=>n.id!==edge.id).map(read));
  assert.equal(visible(next).length,0);
  const again=next.nodes.find(n=>n.identifier===group.identifier);
  assert.throws(()=>wirePatches(core,next,again,{...wire,fromPatch:toPatch,fromPort:toPort}));
  const restored=wirePatches(core,next,again,wire);
  const reopened=core.import(core.exportNative(restored).bytes,'RoundTrip.arprojpkg');
  assert.equal(edges(reopened).length,edges(p).length);
  assert.equal(visible(reopened).length,1);
  assert.equal(edges(reopened).filter(n=>Object.keys(wire).every(k=>read(n)[k]===wire[k])).length,1);
 });
}
