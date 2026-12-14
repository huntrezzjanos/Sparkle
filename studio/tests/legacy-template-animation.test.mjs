import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {unzipSync} from 'fflate';
import {createServer} from 'vite';

const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>vite.close());
const {CompatibilityCore}=await vite.ssrLoadModule('/src/core.ts');
const {compileLegacySignals}=await vite.ssrLoadModule('/src/legacy-typed-graph.ts');
const {indexLegacyPorts}=await vite.ssrLoadModule('/src/legacy-ports.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
for(const name of ['worldobject','objectreveal','2dstickers','3dstickers']){
  test(name+' preserves the original internal movement drivers, samplers, and block outputs', async()=>{
    const files=unzipSync(await readFile('src/artwork/templates/'+name+'.arprojpkg'));
    const path=name==='objectreveal'?'blocks/block0(1)/block0.arblock':'blocks/block0/block0.arblock';
    const project=core.import(files[path],'motion.arprojpkg');
    const graph=project.nodes.find(n=>n.model==='patch_graph_model');
    const rows=compileLegacySignals(project,graph),byId=new Map(rows.map(r=>[r.identifier,r]));
    const find=type=>rows.filter(r=>r.type==='builtin.'+type);
    assert.equal(find('timeDriverWithEnabled').length,3);
    assert.equal(find('sampler').length,3);
    assert.equal(find('animation').length,3);
    assert.equal(find('blockOutputInside').length,3);
    for(const a of find('animation')){
      const upstream=q=>byId.get(a.inputs.find(i=>i.name===q).connection.componentIdentifier);
      const clock=upstream('progress'),sampler=upstream('sampler');
      assert.equal(clock.type,'builtin.timeDriverWithEnabled');
      assert.equal(JSON.parse(clock.parameters).looped,'true');
      assert.equal(sampler.type,'builtin.sampler');
      assert.ok(Number.isInteger(JSON.parse(sampler.parameters).curve));
      for(const name of ['reverse','reset']){
        const pin=clock.inputs.find(i=>i.name===name);
        assert.equal(byId.get(pin.connection.componentIdentifier).type,'builtin.triggerStub');
      }
    }
    for(const r of rows)for(const port of r.inputs)assert.ok(byId.has(port.connection.componentIdentifier));
    const original=JSON.parse(graph.properties_json).valuesMap;
    const sampler=find('sampler')[0],patch=project.nodes.find(n=>n.identifier===sampler.identifier);
    const ports=indexLegacyPorts(project,graph),setting=ports.terminal(ports.input(patch,3));
    const oldCurve=JSON.parse(sampler.parameters).curve,curve=oldCurve===6?5:6;
    const edited=core.edit(project,graph.id,JSON.stringify({valuesMap:{...original,[setting.id]:{type:5,value:curve}}}));
    const saved=core.exportNative(edited),reopened=core.import(saved.bytes,'motion.'+saved.extension);
    const rebuilt=compileLegacySignals(reopened,reopened.nodes.find(n=>n.model==='patch_graph_model'));
    assert.equal(JSON.parse(rebuilt.find(r=>r.identifier===sampler.identifier).parameters).curve,curve);
    assert.equal(rebuilt.length,rows.length);
    for(const row of rows.filter(r=>r.identifier!==sampler.identifier))
      assert.deepEqual(rebuilt.find(r=>r.identifier===row.identifier),row);
    const invalid=core.edit(project,graph.id,JSON.stringify({valuesMap:{...original,[setting.id]:{type:5,value:999}}}));
    assert.throws(()=>compileLegacySignals(invalid,invalid.nodes.find(n=>n.model==='patch_graph_model')),/Invalid transition curve/);
  });
}
