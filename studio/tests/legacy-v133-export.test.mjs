import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const load=file=>server.ssrLoadModule('/src/'+file+'.ts');
const {scene133}=await load('legacy-v133-scene');
const {compiledProfile}=await load('compiled-values');
const {validStandard}=await load('compiled-scene-runtime');
const {compiledWarpVersion,loadCompiledFaceWarpMask}=await load('compiled-face-warp-mask');
const {particleNumberControls}=await load('particle-authoring');
const {sourcePointParticleBinding,loadSourceParticles}=await load('source-particles');

const obj=(modelName,identifier,fields={},children=[])=>({modelName,identifier,children,
 cameraVisibility:3,outputVisibility:3,tags:[],animationMask:{},transform:{x:0,y:0,z:0,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1},...fields});
const root=children=>({children:[obj('scene','scene',{},[obj('camera','camera',{projectionType:0,updateSource:0},children)])]});
const shapes=(...children)=>({modelName:'blend_shapes_model',children});
const target=(id,weight)=>({modelName:'blendShape',identifier:id,prefabIdentifier:'gltf',surfaceIndex:0,weight});
const compile=nodes=>scene133(root(nodes),new Map([['gltf',1]]),new Map([['mat','defaultMaterial'],['warp','blendShapeToWarpMapMaterial']]),new Set()).scene.children[0].children;

test('SDK 133 separates main face deformation and camera warp under one tracker',()=>{
 const face={faceId:0,faceMeshResolution:2,faceDistortionMode:1,drivingTrackerIdentifier:'driver',isMaterialIdentifierEnabled:true,eyesMode:3,mouthMode:3};
 const visible=obj('facehigh','paint',{...face,renderPass:2,materialIdentifier:'mat'},[shapes(target('a',1.8))]);
 const camera=obj('facehigh','pre',{...face,renderPass:8,materialIdentifier:'warp',drawHalo:true},[shapes(target('b',-.4))]);
 camera.transform.sy=.5;camera.transform.rx=1e-14;
 const tracker=obj('facetracker','driver',{faceId:0},[visible,camera]);
 const [a,b]=compile([tracker])[0].children;
 assert.equal(a.renderPass,undefined);
 assert.equal(a.blendShapes[0].weight,1.8);
 assert.equal(b.renderPass,'preProcessorWarp');
 assert.equal(b.blendShapes[0].weight,-.4);
 assert.deepEqual(b.transform,{modelName:'transform',scaleY:.5});
 assert.deepEqual(b.indicesType,{modelName:'faceIndices',eyes:'empty',halo:'on'});
 camera.materialIdentifier='mat';
 assert.throws(()=>compile([tracker]),/face binding/);
 camera.materialIdentifier='warp';camera.children[0].children[0].prefabIdentifier='missing';
 assert.throws(()=>compile([tracker]),/blend shape/);
});

test('SDK 133 keeps the mesh surface without making up an unassigned material',()=>{
 const surface={modelName:'surface',identifier:'s',isMaterialIdentifierEnabled:true};
 const mesh=obj('mesh','mesh',{prefabIdentifier:'gltf'},[shapes(),{modelName:'surfaces',children:[surface]}]);
 const [item]=compile([mesh]);
 assert.equal(item.surfaces.length,1);assert.equal(item.surfaces[0].materialIdentifier,undefined);
 surface.materialIdentifier='missing';assert.throws(()=>compile([mesh]),/mesh material/);
});

test('SDK 133 mesh emitter preserves orientation and spawn volume, with force and drag gates',()=>{
 const fields=Object.fromEntries(particleNumberControls.map(c=>[c.source,0]));
 for(const group of ['min','max'])for(const [i,a] of [...'XYZW'].entries())fields['emitter.'+group+'Color'+a]=[1,0,1,1][i];
 for(const suffix of ['X','Y','Z']){
  fields['emitter.minPosition'+suffix]=0;fields['emitter.maxPosition'+suffix]=0;
  fields['emitter.gravity'+suffix]=0;
 }
 const emitter=obj('emitter','particles',{...fields,isMaterialIdentifierEnabled:true,materialIdentifier:'mat',
  'emitter.emissionType':2,'emitter.spaceType':0,'emitter.billboarding':false,'emitter.opticalFlowSensitivity':0,
  'emitter.linearDamping':.5,'emitter.linearDampingDelta':0,'emitter.rotationalDamping':0,'emitter.rotationalDampingDelta':0,
  particlePrefabIdentifier:'gltf','emitter.spawnRate':70,'emitter.lifetime':3,'emitter.gravityY':-.05,
  'emitter.minPositionX':-.075,'emitter.maxPositionX':.075,'emitter.initialRotationY':90});
 const [a]=compile([emitter]);
 assert.equal(a.particlePrefabIdentifier,'gltf');assert.equal(a.config.birthratePerSec,70);
 assert.equal(a.config.initialRotation.y,Math.fround(Math.PI/2));
 assert.equal(a.config.positionDelta.x,Math.fround(.075));
 assert.equal(a.config.gravity.y,undefined);assert.equal(a.config.linearDamping,undefined);
 emitter.isForceActive=true;emitter.isDragActive=true;
 const [b]=compile([emitter]);
 assert.equal(b.config.gravity.y,Math.fround(-.05));assert.equal(b.config.linearDamping,.5);
 const node={id:'source',model:'emitter',document:'scene',name:'Particles',properties_json:JSON.stringify(emitter)};
 const prefab={model:'sphere_shape_model',identifier:'gltf',document:'scene',properties_json:'{"assetLocator":"new.glb"}'};
 const project={package:{},versions:[133],nodes:[node,prefab],preview:{nodes:[node],materials:{mat:{}}}};
 const core={
  packageAssets(_pkg,paths){
   assert.deepEqual(paths,['new.glb']);
   return {'new.glb':{data_hex:'5555',bytes:2,sha256:'mesh'}};
  },
  mesh(){return {source_sha256:'mesh',positions:[0,0,0,1,0,0,0,1,0],indices:[0,1,2]}}
 };
 const binding=sourcePointParticleBinding(project,node,emitter);
 assert.deepEqual(binding.compiled.config,b.config);
 const [asset]=loadSourceParticles(core,project);
 assert.equal(asset.triangles,1);
 assert.deepEqual(asset.definition.source,b.config);
 asset.geometry.dispose();
 node.properties_json=JSON.stringify({...emitter,materialIdentifier:undefined});
 assert.equal(loadSourceParticles(core,project).length,0);
 emitter['emitter.emissionType']=99;
 assert.throws(()=>compile([emitter]),/particle volume/);
});

function compiled(){
 const doc='main.json',manifest={version:1,requiredSdkVersion:'133.0',additionalEnabledChanges:[],
  capabilities:[{name:'faceTracker'},{name:'skinSmoothing'},{name:'faceWarp',config:{usesFaceWarp:true}},{name:'particleSystem'},{name:'pbrMaterial'},{name:'faceTracker3D'}]};
 const graph={format_version:30,objects:[{model:'directionalLightSource'},{model:'particleSystem'}],
  materials:[{model:'metallicRoughnessPbrMaterial'},{model:'defaultMaterial'}],textures:[{identifier:'mask',pointer:'/texture',model:'texture',file_name:'mask.ktx'}]};
 const sampler={originalWidth:128,originalHeight:128};
 const project={preview:{compiled_document:doc,materials:{}},package:{root_document:doc},
  compiled_scenes:{[doc]:graph},source_documents:{[doc]:{original_json:'{"useWarpPreProcessor":true}'}},
  nodes:[{id:doc+'#/warp',properties_json:'{"modelName":"blendShapeToWarpMapMaterial","diffuseTextureIdentifier":"mask"}'},
   {id:doc+'#/texture',get properties_json(){return JSON.stringify(sampler)}}]};
 const core={packageAssets:()=>({'manifest.json':{sha256:'test',data_hex:Buffer.from(JSON.stringify(manifest)).toString('hex')},
   'mask.ktx':{sha256:'test-mask',data_hex:'aabb'}}),ktx:()=>({width:64,height:64,rgba:new Uint8Array(64*64*4)}),
   inspectCompiledManifest(){throw Error('Outside 133 profile')}};
 return {core,graph,manifest,project,sampler};
}

test('SDK 133 directional lighting still checks materials when particles and PBR coexist',()=>{
 const {project,core,graph,manifest}=compiled();
 assert.equal(compiledProfile(project,core).name,'sdk133-standard-directional');
 const props={lightingEnabled:true,shadingParams:{diffuseFactor:0xffffffff,emissiveFactor:0xff000000,ambientFactor:0xffffffff,specularFactor:0xff000000}};
 assert(validStandard({},props,'133.0',false));
 assert(!validStandard({},{...props,multiplyTextureIdentifier:'mask'},'133.0',false));
 assert(!validStandard({},{...props,baseColorTextureIdentifier:'image'},'133.0',false));
 graph.objects.push({model:'pointLightSource'});
 assert.throws(()=>compiledProfile(project,core),/Outside/);
 graph.objects.pop();manifest.capabilities.push({name:'gltfPbrShader'});
 assert.throws(()=>compiledProfile(project,core),/Outside/);
});

test('v133 mask permits omitted default sampler fields, rejects conflicting fields and mismatched SDK',async()=>{
 const {core,project,sampler,manifest}=compiled();
 assert.equal(compiledWarpVersion(project,core),133);
 const texture=await loadCompiledFaceWarpMask(project,core,'/warp',133);
 assert.equal(texture.image.width,64);texture.dispose();
 sampler.sWrapMode='repeat';
 await assert.rejects(loadCompiledFaceWarpMask(project,core,'/warp',133),/sampler/);
 delete sampler.sWrapMode;sampler.originalHeight=32;
 await assert.rejects(loadCompiledFaceWarpMask(project,core,'/warp',133),/sampler/);
 manifest.requiredSdkVersion='132.0';
 assert.equal(compiledWarpVersion(project,core),undefined);
});
