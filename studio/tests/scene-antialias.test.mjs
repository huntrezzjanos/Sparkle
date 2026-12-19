import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {unzipSync,zipSync} from 'fflate';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const {sourceAntialias}=await server.ssrLoadModule('/src/scene-antialias.ts');
const {collectGraphs,modernPatchValues}=await server.ssrLoadModule('/src/patch-graph-view.ts');
const {setPatchGroupValue,disconnectDynamicWire,connectVariadicMathInput,editableGraph}=await server.ssrLoadModule('/src/variadic-patch-authoring.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const color=await readFile('src/artwork/templates/colorfilter.arprojpkg');
const open=bytes=>core.import(bytes,'Color.arprojpkg');
const source=open(color);
const graph=collectGraphs(source,core).find(g=>g.patches.some(p=>p.node.model==='shader_code_patch_model'));
const shader=graph.patches.find(p=>p.node.model==='shader_code_patch_model');
const device=graph.patches.find(p=>p.node.model==='consumer_patch_model'&&p.ports.some(sock=>sock.id==='20'));
const {document,modernOwner}=graph;
const set=(project,key,next)=>setPatchGroupValue(core,project,document,modernOwner,shader.node.identifier,key,{t:'double',v:next});

test('Color Filter reads the declared shader interface and saves only the edited parameter',()=>{
  assert.deepEqual(shader.ports.map(p=>[p.id,p.label,p.input]),[
    ['256','Texture',true],['512','Edge Sharpness',true],['768','Edge Threshold',true],['16777216','texture',false]
  ]);
  assert.deepEqual(modernPatchValues(source,shader.node).map(s=>[s.port,s.value.v,s.min,s.max]),[['512',.5,0,1],['768',.5,0,1]]);
  assert.deepEqual(sourceAntialias(source,core),{sharpness:.5,threshold:.5});
  assert.throws(()=>set(source,'512',1.01),/range/);
  assert.throws(()=>set(source,'768',NaN));
  const saved=core.exportNative(set(source,'768',0)).bytes;
  const reopened=open(saved);
  assert.deepEqual(sourceAntialias(reopened,core),{sharpness:.5,threshold:0});
  assert.deepEqual(JSON.parse(reopened.nodes.find(n=>n.identifier===shader.node.identifier).properties_json).values,
    [{port:'768',value:{t:'double',v:0}}]);
  assert.deepEqual(sourceAntialias(set(reopened,'512',1),core),{sharpness:1,threshold:0});
  const original=unzipSync(color),after=unzipSync(saved);
  for(const [path,data] of Object.entries(original))if(!path.endsWith('.arproj')&&!path.endsWith('/'))assert.deepEqual(after[path],data);
});

test('disconnecting and reconnecting the final shader follows the active device output',()=>{
  const unplugged=disconnectDynamicWire(core,source,document,modernOwner,device.node.identifier,'20');
  assert.equal(sourceAntialias(unplugged,core),undefined);
  assert.equal(sourceAntialias(open(core.exportNative(unplugged).bytes),core),undefined);
  const reconnected=connectVariadicMathInput(core,unplugged,document,modernOwner,{
    fromPatch:shader.node.identifier,fromPort:'16777216',toPatch:device.node.identifier,toPort:'20'
  });
  assert.deepEqual(sourceAntialias(open(core.exportNative(reconnected).bytes),core),{sharpness:.5,threshold:.5});
  const missingCamera=disconnectDynamicWire(core,source,document,modernOwner,shader.node.identifier,'256');
  assert.equal(sourceAntialias(missingCamera,core),undefined);
});

test('modified code, ambiguous inputs and changing shader parameters cannot trigger a static approximation',()=>{
  const entries=unzipSync(color);
  const code=Object.keys(entries).find(path=>path.endsWith('.sca'));
  entries[code][12]^=1;
  assert.equal(sourceAntialias(open(zipSync(entries)),core),undefined);
  for(const change of ['duplicate','dynamic','wrongSource','wrongFunction']){
    const {vp,save}=editableGraph(source,document,modernOwner);
    const patch=vp.patches.find(p=>p.identifier===shader.node.identifier);
    const wire=vp.connections.find(w=>w.toPatch===patch.identifier);
    if(change==='duplicate')patch.values=[0,1].map(v=>({port:'512',value:{t:'double',v}}));
    if(change==='dynamic')vp.connections.push({...wire,identifier:'patch_connection_model:901-test',toPort:'768'});
    if(change==='wrongSource')wire.fromPort='2';
    if(change==='wrongFunction')patch.shaderInterface='shader_interface_model:0-test';
    assert.equal(sourceAntialias(save(core),core),undefined,change);
  }
});

test('split native patches recover the defaults and persist edits independently of the scene',
  {skip:!process.env.SPARKLE_FXAA_SPLIT},async()=>{
    const p=open(await readFile(process.env.SPARKLE_FXAA_SPLIT));
    const g=collectGraphs(p,core).find(g=>g.document.endsWith('.patches')&&g.patches.some(n=>n.node.name.includes('AntiAliasing')));
    const id=g.patches.find(n=>n.node.name.includes('AntiAliasing')).node.identifier;
    assert.deepEqual(sourceAntialias(p,core),{sharpness:.5,threshold:.5});
    const edited=setPatchGroupValue(core,p,g.document,g.modernOwner,id,'512',{t:'double',v:.75});
    assert.deepEqual(sourceAntialias(edited,core),{sharpness:.75,threshold:.5});
    assert.deepEqual(sourceAntialias(open(core.exportNative(edited).bytes),core),{sharpness:.75,threshold:.5});
  });
