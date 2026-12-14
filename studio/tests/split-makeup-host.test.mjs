import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {unzipSync,zipSync,strToU8,strFromU8} from 'fflate';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const load=n=>server.ssrLoadModule('/src/'+n+'.ts');
const {prepareSplitHost}=await load('split-makeup-host');
const {particleNumberControls}=await load('particle-authoring');
const decode=b=>JSON.parse(strFromU8(b));
const encode=d=>strToU8(JSON.stringify(d));
const hash=b=>createHash('md5').update(b).digest('hex');
const section=(n,kind)=>n.children.find(c=>c.modelName===kind);
function* tree(n){yield n;for(const child of n.children??[])yield*tree(child);}
const stock=unzipSync(await readFile('src/artwork/templates/makeup.arprojpkg'));
const skin=stock['textures/SkinSmoothingTexture.png'];
const glb=new Uint8Array([103,108,84,70]); // binding test; native geometry is checked below
const path='original.scene',patch='original.patches';
const ref=sectionFileLocation=>({sectionFileLocation});
const identity={offsetU:0,offsetV:0,rotation:0,scaleU:1,scaleV:1};
const row=(modelName,identifier,fields={})=>({modelName,identifier,name:identifier,...fields});
const group=(modelName,...children)=>({modelName,children});
function fixture(){
  const star=row('star_shape_model','shape',{assetLocator:'shape.glb',innerRadius:.1,outerRadius:.7,isExternalAsset:false});
  const emitter=row('emitter','spray',{particlePrefabIdentifier:'shape',particlePrefabHash:hash(glb),isMaterialIdentifierEnabled:true,
    materialIdentifier:'jewel',isDragActive:true,isForceActive:false,'emitter.billboarding':false,'emitter.emissionType':'point',
    'emitter.spaceType':'world_space','emitter.opticalFlowSensitivity':0,'emitter.gravityY':-.05,
    'emitter.rotationalDamping':2,'emitter.rotationalDampingDelta':.5,'emitter.linearDamping':2,'emitter.linearDampingDelta':.5});
  for(const prefix of ['max','min']){
    for(const a of ['X','Y','Z'])emitter['emitter.'+prefix+'Position'+a]=0;
    for(const a of ['X','Y','Z','W'])emitter['emitter.'+prefix+'Color'+a]=a==='Y'?0:1;
  }
  for(const c of particleNumberControls)emitter[c.source]=0;
  Object.assign(emitter,{'emitter.spawnRate':19,'emitter.lifetime':1,'emitter.rotationalVelocityX':500});
  const doc={modelName:'document',version:{prod:178},visual_programming:ref(patch),children:[
    ref(path),group('manifest'),group('prefabs',star),group('materials',ref('metal.material'),ref('dye.material'),ref('soft.material')),
    group('textures',ref('smooth.texture'),row('texture','sky')),
    group('exportConfig',...[1,2].map(i=>row('textureExportConfig','export'+i,{targetFormat:i,accuracy:'best'})))
  ]};
  const files={
    [path]:encode(group('scene',row('facehigh','portrait',{materialIdentifier:'soft'}),emitter)),
    [patch]:encode({visual_programming:{patches:[{identifier:'active'}],connections:[]}}),
    'skin.png':skin,'internal/shape.glb':glb,
    'metal.material':encode(row('metallicRoughnessPbrMaterial','jewel',{cullMode:'front',sheenEnabled:false,
      emissiveEnabled:false,emissiveFactor:'0xffffffff',alphaTestEnabled:false,alphaTestThreshold:.72})),
    'dye.material':encode(row('defaultMaterial','glow',{cullMode:'front',reflectiveTextureName:'sky',
      isReflectiveTextureIdentifierEnabled:true,reflectiveTextureTransform:identity})),
    'soft.material':encode(row('retouchingMaterial','soft',{cullMode:'back',diffuseTextureName:'skin',isDiffuseTextureIdentifierEnabled:true,
      diffuseTextureTransform:identity,transparency:1,readDepth:true,writeDepth:true,smoothingFactor:.37,fullFrameSmoothing:true,
      writesToColorBufferAlpha:true,writesToColorBufferBlue:true,writesToColorBufferGreen:true,writesToColorBufferRed:true})),
    'smooth.texture':encode(row('texture','skin',{assetLocator:'skin.png',assetDataHash:hash(skin),isExternalAsset:true,
      width:128,height:128,filter:'bilinear',colorEncoding:'linear',uWrapMode:'clamp',vWrapMode:'clamp',
      compressionQuality:'high',alphaPremultiplicationMode:'should_premultiply',coordMapping:'none',targetSize:'largest',
      exportConfigurations:['export1','export2']}))
  };
  return {doc,files};
}
test('split host keeps scene order, exposure, culling, independent smoothing and the bound star',()=>{
  const {doc,files}=fixture(),before=files[patch];
  const plan=prepareSplitHost(doc,files);
  assert.equal(plan.scene.children[1].modelName,'emitter');
  assert.ok(plan.retouchTextureIds.has('skin'));
  plan.finish();
  assert.equal(decode(before).visual_programming.patches.length,1);
  assert.equal(decode(files[patch]).visual_programming.patches.length,0);
  assert.equal(decode(files[path]).children[1].modelName,'sceneObject');
  assert.equal(decode(files[path]).children[0].materialIdentifier,'glow');
  const key=hash(glb)+'.glb';
  for(const target of ['basic','etc','pvr']){
    const members={[key]:glb};
    const device=group('document',group('prefabs',row('gltf','shape',{fileName:key})),
      group('materials',row('metallicRoughnessPbrMaterial','jewel'),row('defaultMaterial','glow')),group('textures'),decode(files[path]));
    plan.restore(device,members,target);
    const [face,emitter]=section(device,'scene').children;
    assert.equal(face.materialIdentifier,'soft');
    assert.equal(emitter.modelName,'particleSystem');
    assert.equal(emitter.particlePrefabIdentifier,'shape');
    assert.equal(emitter.config.birthratePerSec,19);
    assert.equal(emitter.config.rotationalVelocity.x,8.726646423339844);
    assert.equal(emitter.config.linearDampingPercentageDelta,.25);
    assert.equal(emitter.config.initialVelocityAngleDelta.z,0);
    assert.deepEqual(emitter.config.gravity,{modelName:'Vector3'});
    const [jewel,dye,soft]=section(device,'materials').children;
    assert.equal(jewel.cullMode,'front');
    assert.equal(jewel.sheenColorFactor,0xff000000);
    assert.equal(jewel.emissiveFactor,0xff000000);
    assert.equal(jewel.alphaTestThreshold,.72);
    assert.equal(dye.environmentTextureIdentifier,'sky');
    assert.equal(soft.skinSmoothingFactor,.37);
    const texture=section(device,'textures').children[0];
    assert.equal(texture.identifier,soft.diffuseTextureIdentifier);
    assert.equal(hash(members[texture.fileName]),target==='basic'?'43b19d269891a9b1458e90ffe542f38b':hash(skin));
  }
});
test('modified skin data, broken geometry references and unsupported emitter modes are rejected',()=>{
  const {doc,files}=fixture();
  assert.throws(()=>prepareSplitHost(doc,{...files,'skin.png':new Uint8Array([0])}),/smoothing texture/);
  const host=prepareSplitHost(doc,files);
  host.scene.children[1].particlePrefabHash='stale';
  assert.throws(()=>host.finish(),/point emitter/);
  const next=fixture(),unsupported=prepareSplitHost(next.doc,next.files);
  unsupported.scene.children[1]['emitter.emissionType']='ring';
  assert.throws(()=>unsupported.finish(),/point emitter/);
});

if(process.env.SPARKLE_DRAGON_EXPORT)test('compare all split host materials, prefabs, particles and retouch pixels across native profiles',async t=>{
  const ref=unzipSync(await readFile(process.env.SPARKLE_DRAGON_EXPORT));
  const original=decode(ref['export.json']).files,source=ref[original.project];
  const files=unzipSync(source),key=Object.keys(files).find(k=>k.endsWith('.arproj'));
  const doc=decode(files[key]),plan=prepareSplitHost(doc,files);
  for(const k of ['components_model','block_documents_model','scripts_model'])delete section(doc,k).children;
  for(const n of tree(plan.scene))if(n.children)n.children=n.children.filter(c=>c.modelName!=='block_scene_model');
  const textures=section(doc,'textures');
  textures.children=textures.children.filter(ref=>{
    const t=ref.sectionFileLocation?decode(files[ref.sectionFileLocation]):ref;
    return t.modelName!=='texture'||!t.isExternalAsset||plan.retouchTextureIds.has(t.identifier);
  });
  for(const key of ['FaceTracker96','VariadicMath','SyncDomApis','JavaScriptScripting','JavaScript','VisualShaders',
    'Blocks','ComponentEvaluation','FaceExtraction','Instruction','AutomaticInstructions'])section(doc,'manifest')['effectUses'+key]=false;
  plan.finish();
  files[key]=encode(doc);
  t.mock.method(globalThis,'fetch',async url=>{
    const path=new URL(url,'http://local').pathname;
    if(!/^\/src\/v181-compiler\/[a-z-]+\.wasm$/.test(path))throw Error('Unexpected compiler dependency');
    return new Response(await readFile('.'+path));
  });
  const {compileSavedProject}=await load('compile-saved-project');
  const output=await compileSavedProject({extension:'arprojpkg',bytes:zipSync(files,{level:0})},'Split');
  const archive=unzipSync(output.bytes),profiles=decode(archive['export.json']).files;
  for(const target of ['basic','etc','pvr']){
    const members=unzipSync(archive[profiles[target]]),actual=decode(members['main.json']);
    const native=unzipSync(ref[original[target]]),expected=decode(native['main.json']);
    plan.restore(actual,members,target);
    for(const key of ['materials','prefabs'])assert.deepEqual(section(actual,key).children,section(expected,key).children);
    const particles=doc=>[...tree(doc)].filter(n=>n.modelName==='particleSystem');
    assert.deepEqual(particles(actual),particles(expected));
    const lights=doc=>[...tree(doc)].filter(n=>n.modelName==='pointLightSource');
    assert.equal(lights(actual).length,3);
    assert.deepEqual(lights(actual),lights(expected));
    const smooth=doc=>section(doc,'textures').children.find(n=>plan.retouchTextureIds.has(n.identifier));
    assert.deepEqual(smooth(actual),smooth(expected));
    const png=smooth(expected).fileName;
    assert.deepEqual(members[png],native[png]);
  }
});
