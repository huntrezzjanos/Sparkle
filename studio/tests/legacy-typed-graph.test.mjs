import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {Group} from 'three';
import {unzipSync,strFromU8} from 'fflate';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const load=name=>server.ssrLoadModule('/src/'+name+'.ts');
const {compileLegacySignals}=await load('legacy-typed-graph');
const {previewLegacySignals,bindLegacyEyes,authoredSignalTexture}=await load('legacy-signal-preview');
const {legacyInputs,editLegacyInput}=await load('legacy-block-inputs');
const {CompatibilityCore}=await load('core');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));

function fixture(){
 const nodes=[];
 const add=(id,parent,model,fields={})=>{
  const n={id,identifier:id,name:id,parent,model,document:'main',properties_json:JSON.stringify(fields)};
  nodes.push(n);
  return n;
 };
 const graph=add('g',null,'patch_graph_model',{valuesMap:{index:{type:5,value:1}}});
 add('patches','g','patches_model');
 add('tracker','patches','patch_model',{prototype:'builtin.faceTracker'});
 add('picker','patches','patch_model',{prototype:'builtin.facePicker'});
 add('out','tracker','patch_output_ports_model');
 add('in','picker','patch_input_ports_model');
 for(const [parent,id,tag,type,rawSubtype] of [['out','data',101,9,4],['in','faces',2,9,4],['in','index',1,5,0]]){
  add(id,parent,'port_model',{portTag:tag,defaultValue:{type,value:type===5?0:''}});
  add(id+'-type',id,'port_value_type_info_model',{type,rawSubtype});
 }
 add('wire','g','connection_model',{fromPatch:'tracker',fromPort:'data',toPatch:'picker',toPort:'faces'});
 const project={versions:[170],nodes};
 return {project,compile:()=>compileLegacySignals(project,graph)};
}
test('Face Picker resolves the collection and keeps the editable index override',()=>{
 const {compile}=fixture();
 const rows=compile(),face=rows.find(n=>n.identifier==='picker');
 assert.deepEqual(face.inputs.map(i=>[i.name,i.connection.componentIdentifier,i.connection.portName]),
    [['data','tracker','data'],['faceIndex','stub:index','signal']]);
 const value=rows.find(n=>n.identifier==='stub:index');
 assert.equal(value.type,'builtin.constantScalarSignal');
 assert.deepEqual(JSON.parse(value.parameters),{value:1});
});
test('Do not turn a lost face collection into a string or connect an opaque object of the wrong kind',()=>{
 const {project,compile}=fixture();
 const kind=project.nodes.find(n=>n.id==='faces-type');
 kind.properties_json=JSON.stringify({type:9,rawSubtype:3});
 assert.throws(compile,/Incompatible typed/);
 project.nodes.pop();
 assert.throws(compile,/Missing signal/);
});
test('Unknown patch records, duplicate drivers and reversed sockets fail explicitly',()=>{
 const {project,compile}=fixture();
 const wire=project.nodes.at(-1);
 project.nodes.push({...wire,id:'duplicate'});
 assert.throws(compile,/Multiple wires/);
 project.nodes.pop();
 const original=wire.properties_json;
 wire.properties_json=JSON.stringify({fromPatch:'picker',fromPort:'faces',toPatch:'tracker',toPort:'data'});
 assert.throws(compile,/direction|Missing signal/);
 wire.properties_json=original;
 project.nodes.find(n=>n.id==='picker').properties_json='{"prototype":"builtin.unsupported"}';
 assert.throws(compile,/Unsupported legacy patch/);
});
const normalize=rows=>rows.map(n=>({...n,parameters:JSON.parse(n.parameters)})).sort((a,b)=>a.identifier.localeCompare(b.identifier));
for(const [title,source,reference] of JSON.parse(process.env.SPARKLE_GRAPH_PAIRS??'[]')){
 test(title+' reproduces native connections, binds renamed objects by ID and rebakes an edited iris',async()=>{
  const project=core.import(await readFile(source),'project.arprojpkg');
  const z=unzipSync(await readFile(reference)),device=unzipSync(z[JSON.parse(strFromU8(z['export.json'])).files.basic]);
  const native=JSON.parse(strFromU8(device['main.json'])).children.find(n=>n.modelName==='components');
  const before=previewLegacySignals(core,project);
  assert.equal(before.blockOutputs.size,13);
  assert.deepEqual(normalize(before.components),normalize(native.children));
  const groups=new Map(project.preview.nodes.map(n=>[n.id,new Group()]));
  const binding=rows=>bindLegacyEyes(project,before.document,rows,groups);
  assert.deepEqual(binding(before.components).map(b=>[b.position,b.rotation]).sort(),[['left','left'],['right','right']]);
  const removed=binding(before.components.filter(c=>c.type!=='builtin.sceneObjectPositionY'));
  assert(removed.every(b=>!b.position));
  const image=p=>Object.values(p.preview.materials).map(authoredSignalTexture).find(Boolean)?.rgba;
  const original=image(before.project);
  assert.equal(original.length,128*128*4);
  assert.equal(image(project),undefined);
  const host=project.nodes.find(n=>n.model==='block_scene_object_model');
  const input=legacyInputs(project,host).find(i=>i.port.name==='Iris Scale');
  const edit=editLegacyInput(core,project,input,1.9).project;
  const saved=core.exportNative(edit).bytes;
  const reopened=core.import(saved,'edit.arprojpkg');
  const after=image(previewLegacySignals(core,reopened).project);
  assert.equal(after.length,original.length);
  assert.notDeepEqual(after,original);
  assert.deepEqual(image(previewLegacySignals(core,project).project),original);
 });
}
