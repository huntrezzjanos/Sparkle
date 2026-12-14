import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Group} from 'three';
import {createServer} from 'vite';
import {unzipSync, zipSync, strFromU8, strToU8} from 'fflate';

const server = await createServer({configFile:false, server:{middlewareMode:true, hmr:false, ws:false}, optimizeDeps:{noDiscovery:true}});
after(() => server.close());
const {admitEyeColorSdfDiffuse, getEyeColorSdfTexture} = await server.ssrLoadModule('/src/eyecolor-sdf-runtime.ts');
const {admitPackagedBlockSceneMeshes} = await server.ssrLoadModule('/src/block-scene-admit.ts');
const {compiledEyeDrivers,bindEyeDrivers} = await server.ssrLoadModule('/src/legacy-signal-preview.ts');
const {applyEyeBindings} = await server.ssrLoadModule('/src/face-position-patches.ts');
const {CompatibilityCore} = await server.ssrLoadModule('/src/core.ts');
const {bakeEyeColorSdfDiffuse} = await server.ssrLoadModule('/src/eyecolor-sdf-graph.ts');

function slot(materialId, source) {
  return {modelName:'component', identifier:materialId+'-slot', type:'builtin.shaders.diffuseTextureSlot',
    parameters:JSON.stringify({materialId}), inputs:[{name:'in0', connection:{componentIdentifier:source, portName:'signal'}}]};
}

test('a three-input vector graph preserves blue and alpha and reads named ports in order',()=>{
  const value=(identifier,v)=>({modelName:'component',identifier,type:'builtin.constantVec4Signal',parameters:{value:v}});
  const doc={children:[
    value('a',[1,.75,1,1]),value('b',[.25,.25,.5,.25]),value('c',[.25,.5,.25,.25]),
    {modelName:'component',identifier:'subtract',type:'builtin.variadicMathSub',parameters:{inputsCount:3},
     inputs:[['value3','c'],['value1','a'],['value2','b']].map(([name,id])=>({name,connection:{componentIdentifier:id,portName:'signal'}}))},
    slot('surface','subtract'),
  ]};
  const bake=()=>bakeEyeColorSdfDiffuse(doc,1,{materialId:'surface'});
  assert.deepEqual([...bake().rgba],[128,0,64,128]);
  assert.deepEqual(bake().unsupported,[]);
  doc.children[3].inputs.pop();
  assert.ok(bake().unsupported.some(row=>row.includes('invalid-input-count')));
});

test('each material uses its own diffuse graph, and incomplete graphs never become cached textures', () => {
  const project = {package:{sha256:'two-material-fixture'}};
  const doc = {children:[
    ...['red','blue'].map((identifier, i) => ({modelName:'component', identifier, type:'builtin.constantVec4Signal',
      parameters:JSON.stringify({value:i ? [0,0,1,1] : [1,0,0,1]})})),
    slot('iris','red'), slot('sclera','blue'), slot('broken','lost'),
    {...slot('unwired','red'), inputs:[]}, slot('ambiguous','red'), slot('ambiguous','blue'),
  ]};
  const bake = id => admitEyeColorSdfDiffuse(project,'block.json',doc,id);
  const iris = bake('iris'), sclera = bake('sclera');
  assert.deepEqual([...iris.rgba.slice(0,4)],[255,0,0,255]);
  assert.deepEqual([...sclera.rgba.slice(0,4)],[0,0,255,255]);
  assert.equal(getEyeColorSdfTexture(iris.key),iris);
  assert.notEqual(iris.key,sclera.key);
  assert.equal(bake('absent'),undefined);
  assert.equal(bake('unwired'),undefined);
  assert.equal(bake('ambiguous'),undefined);
  assert.equal(bake('broken'),undefined);
});

function visit(node, fn) {
  fn(node);
  for (const child of node.children ?? []) visit(child, fn);
}

for (const [title, file] of Object.entries(JSON.parse(process.env.SPARKLE_EYE_EXPORTS ?? '{}'))) {
  test(title+' imports the same eye pixels after renaming its linked block and instance', async () => {
    const core = await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
    const archive = unzipSync(await readFile(file));
    const payload = archive[JSON.parse(strFromU8(archive['export.json'])).files.basic];
    function eye(bytes) {
      const project = core.import(bytes,'device.arfx');
      admitPackagedBlockSceneMeshes(core, project);
      const ids = Object.entries(project.preview.materials).filter(([,mat]) => mat.diffuse_texture_id?.startsWith('eyecolor-sdf:'));
      assert.equal(ids.length,1);
      const [id, material] = ids[0];
      const texture = getEyeColorSdfTexture(material.diffuse_texture_id.slice('eyecolor-sdf:'.length));
      assert.equal(texture.rgba.length,128*128*4);
      assert.ok(new Set(texture.rgba).size > 8);
      const drivers = compiledEyeDrivers(project);
      const groups = new Map(project.preview.nodes.map(n => [n.id,new Group()]));
      const bindings = bindEyeDrivers(drivers,groups);
      if (['Six Faced','ArchitecTATEnticle'].includes(title)) {
        assert.deepEqual(bindings.map(b => [b.position,b.rotation]).sort(),[['left','left'],['right','right']]);
        for (const offset of [0,0.02]) {
          const eyes = {left:[-0.03+offset,0.01,0.04],right:[0.03+offset,0.01,0.04],
            rotation:{left:[0,0,0,1],right:[0,0,0,1]}};
          applyEyeBindings(bindings,{eyes});
          for (const b of bindings) assert.deepEqual(b.object.matrix.elements.slice(12,15),eyes[b.position]);
        }
      }
      return {id,rgba:texture.rgba};
    }
    const before = eye(payload);
    const device = unzipSync(payload);
    const doc = JSON.parse(strFromU8(device['main.json']));
    let renamed = 0;
    visit(doc, n => {
      if (['eyeball_left','eyeball_right','eyeball'].includes(n.name)) n.name = 'Artist mesh '+n.identifier;
      if (['blockPrototype','blockSceneRoot'].includes(n.modelName) && n.name === 'eyeColor') {
        n.name = 'Custom '+n.modelName;
        renamed++;
      }
    });
    assert.equal(renamed,2);
    device['main.json'] = strToU8(JSON.stringify(doc));
    assert.deepEqual(eye(zipSync(device)), before);
  });
}
