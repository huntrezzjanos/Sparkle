import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {unzipSync,strFromU8} from 'fflate';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const load=name=>server.ssrLoadModule('/src/'+name+'.ts');
const {CompatibilityCore}=await load('core');
const {makeupHostComponents:compile}=await load('makeup-host-graph');
const {compiledMakeupInputs:readControls}=await load('compiled-makeup-inputs');
const {legacyMakeupComponents}=await load('legacy-makeup-components');
const {compileLegacyBlockScene}=await load('legacy-eyelash-scene');
const {modernInputs,editModernInput}=await load('modern-block-inputs');
const {disconnectDynamicWire:disconnect,setPatchGroupValue:setValue,connectVariadicMathInput:connect}=await load('variadic-patch-authoring');
const {patchProgramOwner}=await load('patch-program-owner');
const {mainSourceScene}=await load('source-scene');

const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const bytes=await readFile('src/artwork/templates/makeup.arprojpkg'),files=unzipSync(bytes);
const src=core.import(bytes,'makeup.arprojpkg');
const locator='blocks/block0/block0.arblock';
const inner=legacyMakeupComponents(core.import(files[locator],'block.arproj'));
const linked=(await compileLegacyBlockScene(core,files,locator,inner)).basic.document;
const {owner}=mainSourceScene(src),scope=patchProgramOwner(src,owner);
const graph=scope.program.graphs[0],group=scope.program.patches.find(n=>n.modelName==='patch_group_model'&&graph.subpatches.includes(n.identifier));
const sink=scope.program.patches.find(n=>n.modelName==='consumer_patch_model');
const host=p=>p.nodes.find(n=>n.model==='block_scene_model'&&n.name==='makeup');
const reopen=p=>core.import(core.exportNative(p).bytes,'saved.arprojpkg');
const params=c=>JSON.parse(c.parameters);
const byId=rows=>new Map(rows.map(c=>[c.identifier,c]));
const section=(doc,model)=>doc.children.find(n=>n.modelName===model).children;
const sorted=items=>[...items].sort((a,b)=>a.identifier<b.identifier?-1:a.identifier>b.identifier?1:0);
const diff=(before,after)=>{
  const saved=byId(before);
  return after.filter(row=>JSON.stringify(row)!==JSON.stringify(saved.get(row.identifier)));
};
function controls(rows,block=linked){
  // Mount the real generated block in a device document. Its serialization,
  // section names and placement are independent of any recorded file hashes.
  return readControls({
    preview:{compiled_document:'host'},
    compiled_block_links:[{host_document:'host',host_identifier:host(src).identifier,target_document:'block'}],
    source_documents:{
      host:{original_json:JSON.stringify({children:[{modelName:'components',children:rows}]})},
      block:{original_json:JSON.stringify(block,null,2)}
    }
  },[sink.object]);
}
function editOpacity(p){
  const setting=modernInputs(core,p,host(p)).find(b=>b.name==='Lips Opacity');
  return reopen(editModernInput(core,p,setting,.37).project);
}

test('v171 host resolves the entire native shader and both blocks in dependency order',()=>{
  const rows=compile(core,src);
  assert.equal(rows.length,399);
  assert.equal(rows.reduce((n,c)=>n+c.inputs.length,0),431);
  const done=new Set();
  for(const c of rows){
    assert.ok(!done.has(c.identifier));
    for(const pin of c.inputs)assert.ok(done.has(pin.connection.componentIdentifier));
    done.add(c.identifier);
  }
  assert.equal(rows.filter(c=>c.type==='builtin.blockOutputOutside').length,16);
  assert.equal(rows.filter(c=>c.type==='builtin.shaders.vectorSwizzler').length,58);
  const inputs=controls(rows);
  assert.equal(inputs.size,12);
  assert.equal(inputs.get('Lightness'),0);
  assert.equal(inputs.get('Saturation'),0);
  assert.equal(inputs.get('Lips Opacity'),.8);
  const left=rows.find(c=>c.type==='builtin.blockInputOutside'&&params(c).name==='Eyelid_Rot_L');
  const driver=byId(rows).get(left.inputs[0].connection.componentIdentifier);
  assert.equal(driver.type,'builtin.animation');
  assert.equal(driver.inputs[0].connection.portName,'leftOpenness');
});

test('editing block opacity, saving, reopening and lowering changes only its device signal',()=>{
  const old=compile(core,src),changed=compile(core,editOpacity(src));
  const delta=diff(old,changed);
  assert.equal(delta.length,1);
  assert.equal(delta[0].type,'builtin.constantScalarSignal');
  assert.equal(params(delta[0]).value,.37);
  assert.equal(controls(changed).get('Lips Opacity'),.37);
  assert.equal(controls(old).get('Lips Opacity'),.8);
});

test('literal group overrides coexist with linked controls. The reader follows actual internal wires',()=>{
  const disconnected=disconnect(core,src,scope.document,graph.identifier,group.identifier,'103');
  const next=[1,.25,0,1];
  const edited=reopen(setValue(core,disconnected,scope.document,graph.identifier,group.identifier,'103',{t:'vec4',v:next}));
  const rows=compile(core,edited);
  assert.deepEqual(controls(rows).get('Lips Color'),next);
  const original=controls(rows),block=structuredClone(linked),members=section(block,'components');
  const output=members.find(c=>c.type==='builtin.blockOutputInside'&&params(c).name==='Lips Opacity');
  output.inputs[0].connection.componentIdentifier=members.find(c=>c.type==='builtin.blockInputInside'&&params(c).name==='Reflectivity').identifier;
  assert.equal(controls(rows,block).get('Lips Opacity'),original.get('Reflectivity'));
  output.inputs[0].connection.portName='invalid';
  assert.equal(controls(rows,block),undefined);
});

test('rewiring an unsigned 64-bit block tag changes the connected signal, not the stored fallback',()=>{
  const target=scope.program.connections.find(c=>c.toPatch===group.identifier&&c.toPort==='103');
  const eye=scope.program.connections.find(c=>c.toPatch===group.identifier&&c.toPort==='104');
  const edited=reopen(connect(core,src,scope.document,graph.identifier,{...target,fromPort:eye.fromPort}));
  const inputs=controls(compile(core,edited));
  assert.deepEqual(inputs.get('Lips Color'),inputs.get('Eyeliner Color'));
  assert.notDeepEqual(inputs.get('Lips Color'),controls(compile(core,src)).get('Lips Color'));
});

test('a dangling shader wire, duplicate consumer or changed operation never looks like the verified graph',()=>{
  const program=structuredClone(scope.program);
  const damaged=()=>core.edit(src,owner.id,JSON.stringify({visual_programming:program}));
  const link=program.connections.find(c=>c.toPatch===sink.identifier);
  link.fromPort='999999999';
  assert.throws(()=>compile(core,damaged()),/Unbound source/);
  link.fromPort='1001';
  program.connections.push({...link,identifier:'patch_connection_model:1-'+crypto.randomUUID()});
  assert.throws(()=>compile(core,damaged()),/duplicate wire/);
  const rows=compile(core,src);
  rows.find(c=>c.type==='builtin.shaders.blend').parameters='{"mode":123}';
  assert.equal(controls(rows),undefined);
});

// Private comparison pairs are optional. Supply one JSON array of
// {project,export} local paths; no creator source or runtime file is bundled.
for(const pair of JSON.parse(process.env.SPARKLE_MAKEUP_PAIRS??'[]')){
  test('native host records and live overrides, pair '+pair.version,async()=>{
    const p=core.import(await readFile(pair.project),'sample.arprojpkg');
    const archive=unzipSync(await readFile(pair.export)),manifest=JSON.parse(strFromU8(archive['export.json']));
    const data=unzipSync(archive[manifest.files.basic]),original=section(JSON.parse(strFromU8(data['main.json'])),'components');
    const generated=compile(core,p);
    assert.deepEqual(sorted(generated),sorted(original));
    const delta=diff(generated,compile(core,editOpacity(p)));
    assert.equal(delta.length,1);
    assert.equal(params(delta[0]).value,.37);
  });
}
