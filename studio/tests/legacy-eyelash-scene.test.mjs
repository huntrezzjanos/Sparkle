import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {zipSync,strToU8} from 'fflate';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {compileLegacyBlockScene,previewLegacyBlockScene}=await server.ssrLoadModule('/src/legacy-eyelash-scene.ts');

const group=(modelName,...children)=>({modelName,children});
const object=(modelName,identifier,...children)=>({modelName,identifier,children,cameraVisibility:3,outputVisibility:3,
 layerIdentifier:'layer',transform:{x:0,y:0,z:0,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1}});
const section=(doc,kind)=>doc.children.find(v=>v.modelName===kind);
const values=(doc,kind)=>section(doc,kind).children;
const port=(id,type,value,limits={})=>({identifier:'block_port_model:'+id,name:id,modelName:'block_port_model',
 defaultValue:{type,value},children:[{modelName:'port_value_type_info_model',type,...limits}]});
function source(prod=102){
 const root=object('block_root_object_model','block_root_object_model:root',
   group('block_inputs_model',port('weight',0,0,{minimumValue:{type:0,value:0},maximumValue:{type:0,value:1}}),port('vector',2,[1,0,2])),
   group('block_outputs_model',port('tint',3,[0,.6,.5,1])));
 if(prod<95)delete root.layerIdentifier;
 const scene=object('scene','scene',object('device','preview'),root);
 delete scene.layerIdentifier;
 return {modelName:'document',isBlockDocument:true,measurementUnit:0,version:{prod},cameraNear:.01,cameraFar:50,
  children:[scene,group('layers',{modelName:'layer',identifier:'layer',hidden:false,name:'Layer'}),
    group('textures'),group('materials'),group('prefabs'),group('scripts_model')]};
}
const locator='blocks/custom/block.arblock';
const components=[{identifier:'graph'}];
function compile(doc,extra={},outer={},core={}){
 return compileLegacyBlockScene(core,{...outer,[locator]:zipSync({'main.json':strToU8(JSON.stringify(doc)),...extra})},locator,components);
}

test('legacy block ports preserve ranges, ID namespaces, authored vector values and omitted root layers',async()=>{
 for(const prod of [72,82,95,102]){
  const result=await compile(source(prod));
  assert.deepEqual(Object.keys(result),['basic','etc','pvr']);
  for(const {document,assets}of Object.values(result)){
   assert.deepEqual(assets,{});
   assert.deepEqual(values(document,'components'),components);
   assert.deepEqual(values(document,'blockInputs'),[
    {modelName:'scalarInput',name:'weight',identifier:'block_input_port_model:weight',minValue:0,maxValue:1},
    {modelName:'vec3Input',name:'vector',identifier:'block_input_port_model:vector',defaultValue:{modelName:'Vector3',x:1,z:2}}]);
   assert.deepEqual(values(document,'blockOutputs'),[
    {modelName:'vec4Output',name:'tint',identifier:'block_output_port_model:tint',defaultValue:{modelName:'Vector4',y:.6,z:.5,w:1}}]);
   const roots=values(document,'scene');
   assert.equal(roots.length,1);
   assert.equal(roots[0].identifier,'block_root_model:root');
   assert.equal(roots[0].layerIdentifier,prod<95?undefined:'layer');
   assert.deepEqual(roots[0].children,[]);
  }
 }
});

test('host SDK governs the v80 block namespace and assets group in both preview and export',async()=>{
 for(const sdk of [148,170,171]){
  const doc=source(80),root=values(doc,'scene')[1];
  values(root,'block_inputs_model').splice(0,2,port('toggle',4,true));
  values(root,'block_outputs_model').splice(0,1,port('result',4,false));
  const host=strToU8(JSON.stringify({version:{prod:sdk}}));
  const packed={'test.arproj':sdk===148?host:zipSync({'main.json':host}),[locator]:zipSync({'main.json':strToU8(JSON.stringify(doc))})};
  const preview=previewLegacyBlockScene({},packed,locator,components);
  const exported=await compileLegacyBlockScene({},packed,locator,components);
  for(const result of Object.values(exported)){
   assert.deepEqual(result,preview);
   const {document}=result;
   assert.equal(!!section(document,'assets'),sdk!==148);
   assert.equal(values(document,'scene')[0].identifier,sdk===171?'block_root_model:root':'block_root_object_model:root');
   assert.deepEqual(values(document,'blockInputs'),[{modelName:'booleanInput',name:'toggle',defaultValue:true,
    identifier:sdk===171?'block_input_port_model:toggle':'block_port_model:toggle'}]);
   assert.deepEqual(values(document,'blockOutputs'),[{modelName:'booleanOutput',name:'result',
    identifier:sdk===171?'block_output_port_model:result':'block_port_model:result'}]);
  }
 }
});

test('v95 boolean sockets distinguish true and false from string and numeric values',async()=>{
 const doc=source(95),root=values(doc,'scene')[1];
 const toggle=port('show',4,true);
 values(root,'block_inputs_model').push(toggle);
 assert.equal(values((await compile(doc)).basic.document,'blockInputs')[2].defaultValue,true);
 toggle.defaultValue.value=false;
 assert.equal('defaultValue'in values((await compile(doc)).basic.document,'blockInputs')[2],false);
 for(const bad of [1,'true',null]){
  toggle.defaultValue.value=bad;
  await assert.rejects(compile(doc),/Invalid Boolean/);
 }
});

// Minimal single-mesh GLB envelope for the compiler's primitive table.
function geometry(){
 const data=strToU8(JSON.stringify({nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0,JOINTS_0:1,WEIGHTS_0:2}}]}],buffers:[{byteLength:4}]}));
 const size=(data.length+3)&~3,bytes=new Uint8Array(size+32),view=new DataView(bytes.buffer);
 [0x46546c67,2,bytes.length,size,0x4e4f534a].forEach((v,i)=>view.setUint32(i*4,v,true));
 bytes.fill(32,20,size+20);bytes.set(data,20);
 view.setUint32(20+size,4,true);view.setUint32(24+size,0x004e4942,true);
 return bytes;
}
function bind(x){
 const m={};
 for(let i=1;i<=4;i++)for(let j=1;j<=4;j++)m['m'+i+j]=Number(i===j);
 return {...m,m41:x,m13:1e-30};
}
test('skinned block keeps palette order, offsets, joint identifiers and source colors through export',async()=>{
 const doc=source(),glb=geometry(),inner={'1.glb':glb};
 values(doc,'prefabs').push({modelName:'gltf',identifier:'asset',assetLocator:'1.glb'});
 const material={modelName:'defaultMaterial',identifier:'ink',cullMode:0,writesToColorBuffer:15,blendMode:5,
   colorEncoding:0,multiplyMode:2,transparency:.7,diffuseFactor:0xf1a500,doubleSided:true,readDepth:true,writeDepth:true};
 for(const channel of ['diffuse','multiply','normal','emissive','specular','reflective'])
  material[channel+'TextureTransform']={scaleU:1,scaleV:1,offsetU:0,offsetV:0};
 values(doc,'materials').push(material);
 const joints=['a','b'];
 const skeleton={...object('skeleton','bones',object('joint','b'),object('joint','a')),
   jointIdentifiers:joints,inverseBindMatrices:{0:bind(.25),1:bind(-.125)}};
 const surface={modelName:'surface',identifier:'surface',materialIdentifier:'ink',isMaterialIdentifierEnabled:true,joints};
 const mesh={...object('mesh','mesh',group('surfaces',surface),group('blend_shapes_model')),prefabIdentifier:'asset',skeletonIdentifier:'bones'};
 const instance=object('3_d_object_instance_model','parent',mesh,skeleton);
 instance.transform.sy=.8;
 values(doc,'scene')[1].children.push(instance);
 const {document,assets}=(await compile(doc,inner)).basic;
 assert.deepEqual(assets[values(document,'prefabs')[0].fileName],glb);
 const out=values(document,'scene')[0].children[0];
 assert.equal(out.modelName,'master3_d_object_model');
 assert.deepEqual(out.transform,{modelName:'transform',scaleY:.8});
 assert.deepEqual(out.children[0].surfaces[0].joints,['a','b']);
 assert.deepEqual(out.children[1].joints,['a','b']);
 assert.equal(out.children[1].children[0].identifier,'b');
 assert.deepEqual(out.children[1].inverseBindMatrices,[{modelName:'mat4',m02:1e-30,m30:.25},{modelName:'mat4',m02:1e-30,m30:-.125}]);
 const ink=values(document,'materials')[0];
 assert.equal(ink.shadingParams.diffuseFactor,0xfff1a500);
 assert.equal(ink.opacity,.7);
 assert.equal(ink.depthWriteEnabled,true);
 surface.joints=['outside'];
 await assert.rejects(compile(doc,inner),/skeleton binding/);
 surface.joints=joints;
 delete skeleton.inverseBindMatrices[1];
 await assert.rejects(compile(doc,inner),/inverse bind matrix/);
});

function texture(){
 return {identifier:'t',modelName:'texture',assetLocator:'textures/a.png',width:8,height:8,
   filter:3,colorEncoding:0,coordMapping:0,alphaPremultiplicationMode:2,compressionType:0,compressionQuality:0,
   targetSize:4,uWrapMode:0,vWrapMode:0,isExternalAsset:true};
}
test('basic retains block-relative pixels and the mobile encoder receives trilinear RGBA settings',async()=>{
 const doc=source(),raw=new Uint8Array([1,2,3,4]);
 values(doc,'textures').push(texture());
 const prevWorker=globalThis.Worker,prevLocation=globalThis.location;
 try{
  globalThis.location={href:'http://localhost/'};
  globalThis.Worker=class {
   terminate(){}
   postMessage({images}){
    assert.deepEqual(images,[{bytes:raw,mime:'image/png',width:8,height:8,alpha:true,mipmaps:true}]);
    this.onmessage({data:{profiles:[[[new Uint8Array(64)],[new Uint8Array(32)]]]}});
   }
  };
  const result=await compile(doc,{}, {'blocks/custom/textures/a.png':raw},{png:bytes=>{
   assert.deepEqual(bytes,raw);
   return {width:8,height:8};
  }});
  for(const [key,{document,assets}]of Object.entries(result)){
   const [image]=values(document,'textures');
   assert.equal(image.filter,'trilinear');
   const packed=assets[image.fileName];
   if(key==='basic')assert.deepEqual(packed,raw);
   else assert.equal(new DataView(packed.buffer).getUint32(28,true),key==='etc'?0x9278:0x8c02);
  }
 }finally{
  if(prevWorker===undefined)delete globalThis.Worker;else globalThis.Worker=prevWorker;
  if(prevLocation===undefined)delete globalThis.location;else globalThis.location=prevLocation;
 }
});

test('unsupported block assets, scripts, missing external textures and port types are rejected',async()=>{
 const doc=source();
 doc.children.push(group('sounds',{modelName:'sound'}));
 await assert.rejects(compile(doc),/Unsupported block section sounds/);
 doc.children.pop();
 values(doc,'scripts_model').push({identifier:'a',modelName:'script'});
 await assert.rejects(compile(doc),/Active scripts/);
 values(doc,'scripts_model').pop();
 values(doc,'textures').push(texture());
 await assert.rejects(compile(doc,{}, {'textures/a.png':new Uint8Array(1)}),/Missing block image/);
 values(doc,'textures').pop();
 values(values(doc,'scene')[1],'block_inputs_model')[0].defaultValue.type=5;
 await assert.rejects(compile(doc),/Unsupported block port/);
});
