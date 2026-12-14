import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {legacyInputs,replayBlockInputs,validBlockValue}=await server.ssrLoadModule('/src/legacy-block-inputs.ts');
const {writeDeviceBlockInputs}=await server.ssrLoadModule('/src/device-transform.ts');
const {socketMaterial}=await server.ssrLoadModule('/src/block-scene-admit.ts');
test('The eye graph supplies diffuse, not a replacement for authored lighting and depth',()=>{
 const raw={lightingEnabled:true,depthTestEnabled:true,depthWriteEnabled:true,blendMode:'replace',
   shadingParams:{emissiveFactor:0xfff7c5ff,specularFactor:0xffffffff,shininessFactor:81.19000244140625}};
 const pink=socketMaterial('a',raw,undefined,undefined,'a');
 assert.equal(pink.kind,'phong');
 assert.equal(pink.blend_mode,'replace');
 assert.deepEqual(pink.emissive,[247/255,197/255,1,1]);
 assert.deepEqual(pink.specular_color,[1,1,1,1]);
 assert.equal(pink.shininess,raw.shadingParams.shininessFactor);
 assert(pink.depth_test&&pink.depth_write);
 assert(!pink.omitted_features.includes('blockPhongWithoutLights'));
 const clear=socketMaterial('b',{...raw,blendMode:'alpha',depthWriteEnabled:false},pink,undefined,'b');
 assert.equal(clear.blend_mode,'alpha');
 assert(!clear.depth_write);
 assert.equal(socketMaterial('c',raw,undefined,[1,0,0,1]).kind,'unlit');
});
const field=value=>({type:4,value});
function sample(opts={}){
 const nodes=[];
 const add=(id,model,parent,props={})=>{
   const pointer=(nodes.find(n=>n.id===parent)?.pointer??'')+'/'+id;
   nodes.push({id,identifier:id,model,parent,name:id,pointer,document:'main',properties_json:JSON.stringify(props)});
 };
 add('host','block_scene_object_model',null,{prototypeIdentifier:'definition'});
 add('ports','block_inputs_model','host');
 add('Fold','block_port_model','ports',{defaultValue:field(false),customValue:field(opts.value??true)});
 add('type','port_value_type_info_model','Fold',{type:4});
 add('network','patch_graph_model',null,{valuesMap:{socket:field(opts.copy??opts.value??true)}});
 add('outside','patch_model','network',{prototype:'builtin.blockInputOutside',propertyIdentifier:'blockInputOutside',dataModelIdentifier:'Fold'});
 add('in','patch_input_ports_model','outside');
 add('socket','port_model','in',{portTag:100});
 if(opts.wired)add('wire','connection_model','network',{toPort:'socket'});
 if(opts.duplicate)nodes.push({...nodes.at(-1)});
 return {nodes,preview:{}};
}
const read=p=>legacyInputs(p,p.nodes[0]);
const edits=()=>replayBlockInputs(sample(),sample({value:false}));
test('Legacy block recovers both the instance and the graph writes',()=>{
 const [e]=edits();
 assert.equal(e.binding.current.value,true);
 assert.equal(e.next,false);
 assert.deepEqual(e.edits.map(x=>JSON.parse(x.properties_json)),[{customValue:field(false)},{socket:field(false)}]);
 assert.equal(e.edits[1].pointer,'/network/valuesMap');
 assert.deepEqual(replayBlockInputs(sample(),sample()),[]);
});
test('Do not replace a patch connection, ambiguous pin or mismatched saved signal',()=>{
 assert.deepEqual(read(sample({duplicate:true})),[]);
 for(const opts of [{wired:true},{copy:false}]){
  assert.equal(read(sample(opts))[0].locked,true);
  assert.throws(()=>replayBlockInputs(sample(opts),sample({value:false})),/connected/);
 }
 assert.deepEqual(read({...sample(),preview:{compiled_document:true}}),[]);
 assert(!validBlockValue(3,[1,0,1]));
 assert(!validBlockValue(1,[Infinity,0]));
 assert(!validBlockValue(0,1e72));
 assert(!validBlockValue(4,1));
 assert(validBlockValue(3,[1,0,0,1]));
});
function scene(opts={}){
 const link={identifier:'socket',name:'input',connection:{componentIdentifier:'stub:socket',portName:'signal'}};
 const outside={identifier:'outside',type:'builtin.blockInputOutside',inputs:[link],parameters:JSON.stringify({name:'Fold',type:'Boolean',targetBlockInstanceIdentifier:'host'})};
 const stub={identifier:'stub:socket',type:'builtin.constantBoolSignal',inputs:[],parameters:JSON.stringify({value:opts.value??'true'})};
 const children=[stub,outside];
 if(opts.shared)children.push({identifier:'other',inputs:[link]});
 if(opts.duplicate)children.push(stub);
 const doc={modelName:'document',version:30,format:'fbfx',tag:'TOKEN',children:[
  {modelName:'scene',children:[{modelName:'blockSceneRoot',identifier:'host',prototypeIdentifier:opts.prototype??'definition'}]},
  {modelName:'components',children}]};
 return Buffer.from('\ufeff'+JSON.stringify(doc,null,3).replace('"TOKEN"','18446744073709551612'));
}
test('Constant update preserves the native string or boolean type, BOM, whitespace and uint64 values',()=>{
 for(const value of ['true',true]){
  const out=writeDeviceBlockInputs(scene({value}),edits());
  assert.deepEqual(Buffer.from(out),scene({value:value===true?false:'false'}));
 }
});
test('Changed prototype, shared stub, stale value and multiple writes all reject',()=>{
 for(const opts of [{shared:true},{duplicate:true},{value:false},{prototype:'unrelated'}]){
   const bytes=scene(opts),copy=Buffer.from(bytes);
   assert.throws(()=>writeDeviceBlockInputs(bytes,edits()));
   assert.deepEqual(bytes,copy);
 }
 assert.throws(()=>writeDeviceBlockInputs(scene(),[...edits(),...edits()]),/shared/);
});
