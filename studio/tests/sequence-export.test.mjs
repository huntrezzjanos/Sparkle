import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {zipSync,unzipSync,strToU8,strFromU8} from 'fflate';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {prepareSequenceExport,bindSequenceProfile,compileSequenceExport,sequenceSimulator}=await server.ssrLoadModule('/src/sequence-export.ts');
const {preferCutout}=await server.ssrLoadModule('/src/sequence-cutout.ts');
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const custom=doc=>strToU8(JSON.stringify(doc).replace('"tag":"original"','"tag":14008955082303108222'));
const value=raw=>JSON.parse(strFromU8(raw));
const uv={scaleU:1,scaleV:1,offsetU:0,offsetV:0,rotation:0};
const group=(modelName,children)=>({modelName,children});
function native(edit=()=>{}){
 const seq={modelName:'sequenceTexture',identifier:'seq:1',isSourceTextureIdentifierEnabled:false,name:'Sequence',loop:true,frameRate:25};
 const color={modelName:'colorTexture',identifier:'tone',color:4294967295};
 const paint={modelName:'colorPaintMaterial',identifier:'paint',name:'Pigment',alphaTestEnabled:false,alphaTestThreshold:0,backgroundInfluence:1,cullMode:0,doubleSided:false,
  isDiffuseTextureIdentifierEnabled:true,diffuseTextureName:color.identifier,diffuseTextureTransform:uv,transparency:1,paintBrightness:.35,readDepth:true,writeDepth:false,
  writesToColorBufferAlpha:true,writesToColorBufferBlue:true,writesToColorBufferRed:true,writesToColorBufferGreen:true};
 const face={modelName:'defaultMaterial',name:'Reflector',identifier:'skin',cullMode:1,emissiveEnabled:false,emissiveFactor:0xffffffff,
   multiplyMode:2,invertMultiply:true,isMultiplyTextureIdentifierEnabled:false,multiplyTextureName:seq.identifier,
   isSpecularTextureIdentifierEnabled:true,specularTextureName:color.identifier,specularTextureTransform:uv};
 const doc={modelName:'document',version:{prod:171},tag:'original',children:[group('textures',[seq,color]),group('materials',[paint,face])]};
 edit(seq,face,doc,paint);
 return {extension:'arprojpkg',bytes:zipSync({'Test.arproj':zipSync({'main.json':custom(doc)}),'notes.txt':strToU8('unchanged')})};
}
function device(edit=()=>{}){
 const color={modelName:'colorTexture',identifier:'tone',color:4294967295};
 const paint={modelName:'defaultMaterial',identifier:'paint',name:'Pigment',diffuseTextureIdentifier:'tone'};
 const face={modelName:'defaultMaterial',identifier:'skin',name:'Reflector',multiplyMode:'alphaOnly',shadingParams:{specularFactor:0xff000000,emissiveFactor:0xffffffff}};
 const doc={modelName:'document',version:30,format:'fbfx',tag:'original',children:[group('textures',[color]),group('materials',[paint,face])]};
 edit(doc,face,paint);
 return custom(doc);
}
test('empty animation is omitted only on device, paint, culling, solid highlights and inverse alpha match the device schema',async()=>{
 const source=native(),before=source.bytes.slice();
 const result=await compileSequenceExport({exportNative:()=>source},{name:'Test'},async input=>{
  const doc=unzipSync(unzipSync(input.bytes)['Test.arproj'])['main.json'];
  assert(!strFromU8(doc).includes('seq:1'));
  assert(strFromU8(doc).includes('14008955082303108222'));
  const arfx=zipSync({'main.json':device(),'keep':strToU8('pixels')});
  const files={basic:'a.arfx',etc:'b.arfx',pvr:'c.arfx',project:'source.arprojpkg'};
  return {extension:'arexport',bytes:zipSync({'export.json':strToU8(JSON.stringify({files})),[files.project]:input.bytes,[files.basic]:arfx,[files.etc]:arfx,[files.pvr]:arfx})};
 });
 assert.deepEqual(source.bytes,before);
 const outer=unzipSync(result.bytes);
 assert.deepEqual(outer['source.arprojpkg'],before);
 for(const profile of ['a.arfx','b.arfx','c.arfx']){
  const files=unzipSync(outer[profile]);
  assert.equal(strFromU8(files.keep),'pixels');
  const raw=files['main.json'];
  assert(strFromU8(raw).includes('14008955082303108222'));
  const [m,r]=value(raw).children[1].children;
  assert.equal(m.modelName,'colorPaintMaterial');
  assert.equal(m.paintBrightness,.35);
  assert.equal(m.depthTestEnabled,true);
  assert.equal(m.depthWriteEnabled,undefined);
  assert.equal(m.diffuseTextureIdentifier,'tone');
  assert.equal(r.specularTextureIdentifier,'tone');
  assert.equal(r.cullMode,'front');
  assert.equal(r.multiplyMode,'invertAlphaOnly');
  assert.equal(r.shadingParams.specularFactor,0xffffffff);
  assert.equal(r.shadingParams.emissiveFactor,0xff000000);
 }
});
test('simulator uses the same basic profile while retaining the original project for editing',async()=>{
 const src=native(),before=src.bytes.slice();
 const core={exportNative:()=>src};
 const build=async input=>{
  const files={basic:'x.arfx',pvr:'y.arfx',etc:'z.arfx',project:'original.arprojpkg'};
  const member=zipSync({'main.json':device(),asset:strToU8('keep')});
  return {extension:'arexport',bytes:zipSync({'export.json':strToU8(JSON.stringify({files})),[files.project]:input.bytes,[files.basic]:member,[files.pvr]:member,[files.etc]:member})};
 };
 const preview=await sequenceSimulator(core,{name:'Test'},build);
 const full=await compileSequenceExport(core,{name:'Test'},build);
 const p=unzipSync(new Uint8Array(await preview.arrayBuffer())),q=unzipSync(full.bytes);
 assert.deepEqual(value(p['export.json']).files,{basic:'x.arfx'});
 assert.deepEqual(unzipSync(p['x.arfx']),unzipSync(q['x.arfx']));
 assert.deepEqual(src.bytes,before);
});
test('enabled sources, downstream uses, ambiguous definitions and unverified paint properties do not enter the dormant path',()=>{
 for(const edit of [
  s=>s.isSourceTextureIdentifierEnabled=true,
  s=>s.sourceTextureIdentifier='group',
  (s,f)=>f.isMultiplyTextureIdentifierEnabled=true,
  (s,f,d)=>d.children.push({modelName:'patch',target:s.identifier}),
  (s,f,d)=>d.children[0].children.push({...s}),
  (s,f,d,p)=>p.futureProperty=7,
  (s,f,d,p)=>p.backgroundInfluence=.22,
  (s,f,d,p)=>p.paintBrightness=3,
  (s,f)=>f.specularTextureName='missing'
 ])assert.equal(prepareSequenceExport(native(edit)),undefined);
});
test('a missing or changed live slot cannot silently yield a reduced file',()=>{
 for(const edit of [
  d=>d.children[0].children=[],
  (d,f,p)=>p.diffuseTextureIdentifier='other',
  (d,f)=>f.multiplyMode='rgba',
  (d,f)=>f.specularTextureIdentifier='other',
  (d,f)=>d.children[1].children.push({...f}),
 ])assert.throws(()=>bindSequenceProfile(device(edit),prepareSequenceExport(native())));
});
test('PVRTC punch-through preserves the alpha mask after Rust decoding and leaves smooth alpha alone',async()=>{
 const core=await CompatibilityCore.load(await readFile(new URL('../public/studio-core.wasm',import.meta.url)));
 const size=16;
 const encoded=new Uint8Array(100+size*size/2),view=new DataView(encoded.buffer);
 encoded.set([171,75,84,88,32,49,49,187,13,10,26,10]);
 [0x04030201,0,1,0,0x8c02,0x1908,size,size,0,0,1,1,32].forEach((x,i)=>view.setUint32(12+4*i,x,true));
 view.setUint32(64,27,true);
 encoded.set(strToU8('KTXOrientation\0S=r,T=d,R=i\0'),68);
 view.setUint32(96,size*size/2,true);
 const old=encoded.slice();
 const rgba=new Uint8Array(size*size*4);
 for(let i=0;i<size*size;i++){
   const active=i%size>(i>>4);
   rgba.set([255,255,255,active?255:0],4*i);
 }
 const api={png:()=>({width:size,height:size,rgba}),ktx:b=>core.ktx(b)};
 const candidate=preferCutout(api,new Uint8Array(),encoded);
 assert.notEqual(candidate,encoded);
 assert.deepEqual(encoded,old);
 const actual=core.ktx(candidate);
 assert.equal(actual.format,0x8c02);
 for(let i=0;i<rgba.length;i+=4){
   assert.equal(actual.rgba[i+3],rgba[i+3]);
   if(rgba[i+3])assert.deepEqual([...actual.rgba.slice(i,i+3)],[255,255,255]);
 }
 rgba.fill(0);
 for(let i=3;i<rgba.length;i+=4)rgba[i]=64;
 assert.equal(preferCutout(api,new Uint8Array(),encoded),encoded);
});
