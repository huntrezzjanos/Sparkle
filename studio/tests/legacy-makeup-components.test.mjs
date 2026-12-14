import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {unzipSync,strFromU8} from 'fflate';
import {createServer} from 'vite';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const load=name=>server.ssrLoadModule('/src/'+name+'.ts');
const {CompatibilityCore}=await load('core');
const {legacyMakeupComponents:compile}=await load('legacy-makeup-components');
const {indexLegacyPorts}=await load('legacy-ports');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const stock=unzipSync(await readFile('src/artwork/templates/makeup.arprojpkg'));
const open=bytes=>core.import(bytes,'block.arproj');
const makeup=open(stock['blocks/block0/block0.arblock']);
const lash=open(stock['blocks/block0(1)/block0.arblock']);
const props=n=>JSON.parse(n.properties_json);
const params=n=>JSON.parse(n.parameters);
function normalize(value){
  if(Array.isArray(value))return value.map(normalize);
  if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,normalize(value[k])]));
  return value;
}
const sort=rows=>normalize([...rows].sort((a,b)=>a.identifier<b.identifier?-1:a.identifier>b.identifier?1:0));
// Hash the full native v102 records sorted by component ID. Key order differs
// between JSON writers, but input order, parameters and every ID stay exact.
for(const [project,total,hash] of [
  [makeup,30,'3d7e80693ff3efd885b5e286c7db93b64cb72bf24e09cb28c30a86cb6726a278'],
  [lash,109,'cfc3bd6e0b6b2cc0c9cdfc6d56a31dfac948f2a20f1ca5a86281c22d83bd8d7b']
])test('v102 builds all '+total+' native block components including port IDs and typed connections',()=>{
  const rows=compile(project);
  assert.equal(rows.length,total);
  assert.equal(createHash('sha256').update(JSON.stringify(sort(rows))).digest('hex'),hash);
  const seen=new Set();
  for(const n of rows){
    assert.ok(!seen.has(n.identifier));
    for(const pin of n.inputs)assert.ok(seen.has(pin.connection.componentIdentifier));
    seen.add(n.identifier);
  }
});
test('the stale output declaration and the connected opacity setter are distinct',()=>{
  const rows=compile(makeup),outputs=rows.filter(c=>c.type==='builtin.blockOutputInside');
  assert.equal(outputs.length,15);
  assert.ok(!outputs.some(c=>params(c).name==='Eyelashes Opacity'));
  const live=outputs.find(c=>params(c).name==='Eyelashes Opacity0');
  const input=rows.find(c=>c.identifier===live.inputs[0].connection.componentIdentifier);
  assert.deepEqual(params(input),{name:'Eyelashes Opacity',type:'Scalar'});
});
test('rotation packing preserves an independent authored scalar and leaves the other axes live',()=>{
  const p=structuredClone(lash),g=p.nodes.find(n=>n.model==='patch_graph_model');
  const {patches,input,terminal}=indexLegacyPorts(p,g);
  const sink=patches.find(n=>props(n).prototype==='builtin.sceneObjectRotationX');
  const mul=terminal(input(sink,2)).owner,scalar=terminal(input(mul,2));
  const graph=props(g);
  graph.valuesMap[scalar.id]={type:0,value:.0325};
  g.properties_json=JSON.stringify(graph);
  const rows=compile(p);
  const factors=rows.filter(n=>n.type==='builtin.constantVec3Signal').map(n=>params(n).value);
  assert.equal(factors.length,6);
  assert.deepEqual(factors.find(v=>v[0]===.0325),[.0325,Math.PI/180,Math.PI/180]);
  assert.equal(rows.filter(n=>n.type==='builtin.sceneObjectRotationX').length,6);
  assert.equal(rows.filter(n=>n.type==='builtin.sceneObjectScaleX').length,6);
});
test('broken links and out-of-range tags block compilation',()=>{
  const p=structuredClone(lash);
  const edge=p.nodes.find(n=>n.model==='connection_model');
  edge.properties_json=JSON.stringify({...props(edge),fromPort:'missing'});
  assert.throws(()=>compile(p),/wire/);
  const q=structuredClone(lash);
  const port=q.nodes.find(n=>n.model==='block_port_model');
  port.properties_json=port.properties_json.replace(/"portTag"\s*:\s*-?\d+/,'"portTag":18446744073709551616');
  assert.throws(()=>compile(q),/port tag/);
});

// Older migrations generate some new patch UUIDs. Compare every typed input
// and its entire upstream path without assigning meaning to generated UUIDs.
function structure(rows){
  const byId=new Map(rows.map(n=>[n.identifier,n]));
  const trace=c=>[c.type,c.parameters,c.inputs.map(i=>[i.name,i.connection.portName,trace(byId.get(i.connection.componentIdentifier))])];
  return rows.map(c=>JSON.stringify(trace(c))).sort();
}
const decode=b=>JSON.parse(strFromU8(b));
for(const env of ['SPARKLE_DRAGON_EXPORT','SPARKLE_MANDIBLE_EXPORT'])if(process.env[env])test('compare both legacy block graphs with local native profiles '+env,async()=>{
  const archive=unzipSync(await readFile(process.env[env]));
  const names=decode(archive['export.json']).files;
  const files=unzipSync(archive[names.project],{filter:f=>f.name.endsWith('.arblock')});
  const results=Object.values(files).map(open).map(p=>({rows:compile(p),version:p.versions[0]}));
  assert.equal(results.length,2);
  for(const profile of ['basic','etc','pvr']){
    const docs=Object.values(unzipSync(archive[names[profile]],{filter:f=>f.name.endsWith('.json')&&!f.name.includes('manifest')&&f.name!=='main.json'})).map(decode);
    for(const {rows,version} of results){
      const groups=docs.map(d=>d.children?.find(c=>c.modelName==='components')?.children).filter(g=>g?.length===rows.length);
      assert.equal(groups.length,1);
      assert.deepEqual(structure(rows),structure(groups[0]));
      if(version===102)assert.deepEqual(sort(rows),sort(groups[0]));
    }
  }
});
