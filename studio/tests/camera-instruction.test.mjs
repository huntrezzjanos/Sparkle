import {after,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';

const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>vite.close());
const {CompatibilityCore}=await vite.ssrLoadModule('/src/core.ts');
const {sourceCameraInstruction}=await vite.ssrLoadModule('/src/camera-instruction.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
async function open(name){
  return core.import(await readFile('src/artwork/templates/'+name+'.arprojpkg'),name+'.arprojpkg');
}
for(const name of ['3danimatedposter','2dstickers','3dstickers','worldobject','objectreveal']){
  test(name+' reads its authored camera tokens, deadlines and camera-change pulses',async()=>{
    const model=sourceCameraInstruction(await open(name));
    const poster=name==='3danimatedposter',front=poster?'flip_camera':'switch_camera_view_to_place',back=poster?'':'tap_to_place';
    const sample=(time,side,t,visible)=>{const result=model.sample(time,side);assert.equal(result.token,t);assert.equal(result.visible,visible);};
    sample(0,'front',front,true);sample(4.999,'front',front,true);sample(5,'front',front,false);
    sample(10,'back',back,!poster);sample(10,'back',back,!poster);sample(14.999,'back',back,!poster);sample(15,'back',back,false);
    sample(18,'front',front,true);sample(20,'front',front,true);sample(23,'front',front,false);
    // The old clip may report its final frame immediately after the switch;
    // the next clip then begins at zero. Repeated side samples do not rearm.
    sample(24,'back',back,!poster);sample(0,'back',back,!poster);sample(5,'back',back,false);
    sample(1,'back',back,!poster);sample(5,'back',back,false);
    model.reset();sample(0,'front',front,true);sample(5,'front',front,false);
  });
}
function change(project,edit){
  const owner=project.nodes.find(n=>n.document===project.package.root_document&&!n.pointer);
  const graph=JSON.parse(owner.properties_json).visual_programming;
  const sink=graph.patches.find(p=>p.modelName==='consumer_patch_model'&&p.objectProperty===15);
  edit(graph,sink);
  return core.edit(project,owner.id,JSON.stringify({visual_programming:graph}));
}
test('saved edits override only disconnected pins, alter timing and survive reopening',async()=>{
  const p=await open('3danimatedposter');
  const q=change(p,(graph,sink)=>{
    sink.values[1].value.v='tap_to_place'; // wired, so it must not override the conditional.
    for(const n of graph.patches.filter(n=>n.templateId==='builtin.binaryScalarLtOperator'))n.values.find(x=>x.port==='2').value.v=2.5;
  });
  const saved=core.exportNative(q);
  for(const edited of [q,core.import(saved.bytes,'edited.'+saved.extension)]){
    const instruction=sourceCameraInstruction(edited);
    assert.deepEqual(instruction.sample(2.49,'front'),{token:'flip_camera',label:'Flip camera',visible:true});
    assert.equal(instruction.sample(2.5,'front').visible,false);
  }
  const disconnected=change(q,(graph,sink)=>{
    graph.connections=graph.connections.filter(e=>e.toPatch!==sink.identifier);
    sink.values.find(x=>x.port==='1').value.v=false;
  });
  assert.deepEqual(sourceCameraInstruction(disconnected).sample(0,'front'),{token:'tap_to_place',label:'Tap to place',visible:false});
});
test('a stale camera identifier or two drivers for one token cannot enable a false hint',async()=>{
  const project=await open('3danimatedposter');
  const duplicate=change(project,(g,s)=>g.connections.push({...g.connections.find(e=>e.toPatch===s.identifier&&e.toPort==='2')}));
  assert.equal(sourceCameraInstruction(duplicate),undefined);
  const stale=change(project,g=>{g.patches.find(n=>n.modelName==='producer_patch_model'&&n.name==='Camera').object='missing';});
  assert.equal(sourceCameraInstruction(stale),undefined);
});
