import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PlaneGeometry,Texture,LinearSRGBColorSpace} from 'three';
import {createServer} from 'vite';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {compiledProfile}=await server.ssrLoadModule('/src/compiled-values.ts');
const {CompiledSceneRuntime,validExtractedFace,sharedFaceSlots,validStandard}=await server.ssrLoadModule('/src/compiled-scene-runtime.ts');

const image='image_sourced_texture_model:sample';
const material={kind:'phong',diffuse_texture_id:image};
function profile({sdk='148.0',version=1,light='directionalLightSource',face=material,materials=[],extra={}}={}){
  const project={package:{root_document:'main.json'},preview:{compiled_document:'main.json',materials:{face}},
    compiled_scenes:{'main.json':{format_version:30,objects:[{model:light}],materials}}};
  const data_hex=Buffer.from(JSON.stringify({version,requiredSdkVersion:sdk,...extra})).toString('hex');
  return compiledProfile(project,{packageAssets:()=>({'manifest.json':{data_hex,sha256:'digest'}}),
    inspectCompiledManifest:()=>{throw Error('Outside extraction profile');}});
}
test('SDK 148 face lighting uses compiled metadata, changing neither file nor effect names',()=>{
  assert.deepEqual(profile(),{name:'sdk148-extracted-face-specular',requiredSdkVersion:'148.0',manifest_sha256:'digest'});
  for(const other of [{light:'pointLightSource'},{sdk:'147.0'},{version:2},{face:{diffuse_texture_id:'texture:sample'}}])
    assert.throws(()=>profile(other),/Outside extraction/);
});
test('only the lit, matching extracted camera image with explicit shading is admitted',()=>{
  const shadingParams={ambientFactor:0xffffffff,diffuseFactor:0xffffffff,specularFactor:0xffffffff,
    emissiveFactor:0xff000000,shininessFactor:100};
  const record={lightingEnabled:true,diffuseTextureIdentifier:image,shadingParams};
  assert.equal(validExtractedFace(material,record,false),true);
  assert.equal(validExtractedFace(material,record,true),false);
  assert.equal(validExtractedFace({...material,diffuse_texture_transform:{offsetU:.3}},record,false),false);
  for(const change of [{lightingEnabled:false},{diffuseTextureIdentifier:'other'},{shadingParams:undefined},
      {shadingParams:{...shadingParams,specularFactor:undefined}},{shadingParams:{...shadingParams,shininessFactor:101}}])
    assert.equal(validExtractedFace(material,{...record,...change},false),false);
});

test('SDK 171 extraction matches both identity UV bindings, no inference from slot names',()=>{
  const face={...material,emissive_face_texture_id:image};
  const identity={modelName:'textureTransform'};
  const record={diffuseTextureIdentifier:image,emissiveTextureIdentifier:image,
    diffuseTextureTransform:identity,emissiveTextureTransform:identity};
  assert.equal(sharedFaceSlots(face,record),true);
  assert.equal(sharedFaceSlots(face,{...record,diffuseTextureTransform:{...identity,offsetU:.125},emissiveTextureTransform:{...identity,scaleV:.5,offsetV:-.25}}),true);
  assert.equal(sharedFaceSlots(material,record),false);
  for(const change of [{emissiveTextureIdentifier:'other'},{diffuseTextureTransform:undefined},
      {emissiveTextureTransform:{...identity,rotation:.1}}])
    assert.equal(sharedFaceSlots(face,{...record,...change}),false);
});

test('shared live face samplers apply each slot transform without changing the camera texture',async()=>{
  const {faceSlotUv,bindFaceSlotUv,bindRecoveredFaceSlotUvs}=await server.ssrLoadModule('/src/face-extraction.ts');
  const {MeshPhongMaterial,ShaderMaterial}=await import('three');
  const props={diffuseTextureTransform:{modelName:'textureTransform',offsetU:.125},
    emissiveTextureTransform:{modelName:'textureTransform',scaleV:.5,offsetV:-.25}};
  const host=new MeshPhongMaterial();
  const shader={vertexShader:'#include <uv_vertex>',uniforms:{}};
  bindFaceSlotUv(host,'diffuse',faceSlotUv(props.diffuseTextureTransform));
  bindFaceSlotUv(host,'emissive',faceSlotUv(props.emissiveTextureTransform));
  host.onBeforeCompile(shader,null);
  assert.deepEqual(shader.uniforms.sparkFaceDiffuseUv.value.toArray(),[1,1,.125,0]);
  assert.deepEqual(shader.uniforms.sparkFaceEmissiveUv.value.toArray(),[1,.5,0,-.25]);
  assert.match(shader.vertexShader,/vMapUv=vMapUv\*sparkFaceDiffuseUv/);
  assert.match(shader.vertexShader,/vEmissiveMapUv=vEmissiveMapUv\*sparkFaceEmissiveUv/);
  const recovered=new ShaderMaterial({fragmentShader:'texture2D(defaultDiffuseTexture,uv);texture2D(defaultEmissiveTexture,uv)'});
  bindRecoveredFaceSlotUvs(recovered,props);
  assert.match(recovered.fragmentShader,/defaultDiffuseTexture,uv\*defaultDiffuseUv/);
  assert.match(recovered.fragmentShader,/defaultEmissiveTexture,uv\*defaultEmissiveUv/);
  assert.equal(faceSlotUv({rotation:.1}),undefined);
  assert.equal(faceSlotUv({scaleU:Infinity}),undefined);
  host.dispose();recovered.dispose();
});

test('SDK 133 directional and SDK 170 textured profiles reject unsupported lighting and PBR',()=>{
  const extra={additionalEnabledChanges:[],capabilities:[{name:'faceWarp'}]};
  assert.equal(profile({sdk:'133.0',extra}).name,'sdk133-standard-directional');
  const face={kind:'phong',image_textures:{diffuse:{texture_id:'texture:sample'}}};
  assert.equal(profile({sdk:'170.0',face}).name,'sdk170-textured-standard');
  for(const other of [{sdk:'133.0',extra,light:'ambientLightSource'},{sdk:'133.0',extra:{...extra,capabilities:[{name:'script'}]}},
    {sdk:'170.0',face,materials:[{model:'metallicRoughnessPbrMaterial'}]},{sdk:'170.0',face,light:'spotLightSource'}])
    assert.throws(()=>profile(other),/Outside extraction/);
});

test('compiled direct standard lighting requires the right image, shader and texture slots',()=>{
  const face={kind:'phong',image_textures:{diffuse:{texture_id:'texture:sample'}}};
  const shadingParams={ambientFactor:0xffffffff,diffuseFactor:0xffffffff,specularFactor:0xff000000,emissiveFactor:0xff000000};
  const record={lightingEnabled:true,diffuseTextureIdentifier:'texture:sample',shadingParams,blendMode:'replace'};
  for(const sdk of ['133.0','170.0']){
    assert.equal(validStandard(face,record,sdk,true),true);
    assert.equal(validStandard(face,record,sdk,false),false);
    for(const change of [{diffuseTextureIdentifier:'other'},{normalTextureIdentifier:'normal'},
      {shadingParams:{...shadingParams,specularFactor:0xffffffff}}])
      assert.equal(validStandard(face,{...record,...change},sdk,true),false);
  }
  assert.equal(validStandard(face,{...record,blendMode:'alpha'},'170.0',true),false);
  assert.equal(validStandard({}, {lightingEnabled:true,shadingParams},'133.0',false),true);
});

test('a live extracted face keeps its specular tint and normalized shininess through the WASM uniform path',async()=>{
  const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
  const {setDefaultDiffuseTexture}=await server.ssrLoadModule('/src/default-gaze-materials.ts');
  const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
  const data_hex=Buffer.from(JSON.stringify({version:1,requiredSdkVersion:'148.0'})).toString('hex');
  core.packageAssets=()=>({'manifest.json':{data_hex,sha256:'digest'}});
  const face={...material,name:'surface',source_node_id:'main.json#/material'};
  const props={lightingEnabled:true,diffuseTextureIdentifier:image,blendMode:'alpha',
    shadingParams:{ambientFactor:0xffffffff,diffuseFactor:0xffffffff,specularFactor:0xffffffff,
      emissiveFactor:0xff000000,shininessFactor:100},specularTextureIdentifier:'colorTexture:spec'};
  const project={package:{root_document:'main.json'},preview:{compiled_document:'main.json',materials:{face},
    nodes:[{id:'main.json#/face',face:{resolution:'high',face_id:0,draw_halo:false,extracted_texture_ids:[image]}}]},
    compiled_scenes:{'main.json':{format_version:30,objects:[{base:{identifier:'source'},model:'face',pointer:'/face'}],
      textures:[{model:'souceImageRegionTexture',identifier:image,source_identifier:'source'}]}},
    nodes:[{id:face.source_node_id,document:'main.json',model:'defaultMaterial',properties_json:JSON.stringify(props)},
      {model:'colorTexture',identifier:props.specularTextureIdentifier,document:'main.json',properties_json:JSON.stringify({color:0xff32002b})}]};
  const runtime=new CompiledSceneRuntime(project,core,true);
  const geometry=new PlaneGeometry(),texture=new Texture();
  try{
    const shader=runtime.create(face,geometry);
    assert.equal(shader.userData.sparkDiffuseTextureId,image);
    assert.equal(shader.uniforms.defaultLighting.value.elements[15],1);
    assert.deepEqual(shader.uniforms.defaultSolidSpecular.value.toArray().map(v=>Math.round(255*v)),[50,0,43,255]);
    assert.equal(shader.transparent,false);
    texture.colorSpace=LinearSRGBColorSpace;
    setDefaultDiffuseTexture(shader,texture);
    assert.equal(shader.uniforms.defaultDiffuseTexture.value,texture);
    assert.equal(shader.uniforms.defaultDiffusePresent.value,true);
    setDefaultDiffuseTexture(shader,null);
    assert.equal(shader.uniforms.defaultDiffusePresent.value,false);
    project.nodes.push({...project.nodes[1]});
    assert.throws(()=>runtime.create(face,geometry),/Missing compiled specular color/);
  }finally{runtime.dispose();geometry.dispose();texture.dispose();}
});
