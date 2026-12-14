import assert from 'node:assert/strict';
import {test,after} from 'node:test';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {unzipSync,strFromU8} from 'fflate';
import * as THREE from 'three';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const load=n=>server.ssrLoadModule('/src/'+n+'.ts');
const {pointRangeQuadratic,restorePointLightProfiles,restoreSplitPointRange}=await load('point-light-range');
const {PointLightRuntime}=await load('point-light-runtime');
const {bindSparkPointAttenuation}=await load('spark-point-attenuation');
const {newSparkDocument,insertSceneObject}=await load('spark-authoring');
const {CompatibilityCore}=await load('core');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const decode=b=>JSON.parse(strFromU8(b));
function* tree(n){yield n;for(const child of n.children??[])yield*tree(child);}
const fields={attenuationConstant:1,attenuationLinear:0,attenuationQuadratic:1};
test('original point range samples lower to native float32 coefficients only for the matched source profile',()=>{
  for(const [attenuationDistance,q] of [[.5772727131843567,3.0008060932159424],[.30000001192092896,11.11111068725586],[.48181816935539246,4.307582855224609]]){
    assert.equal(pointRangeQuadratic({...fields,attenuationDistance}),q);
  }
  for(const d of [0,-2,NaN,Infinity,undefined,1e-27,1e38])assert.equal(pointRangeQuadratic({...fields,attenuationDistance:d}),undefined);
  const source={...fields,modelName:'point_light_source_model',identifier:'light',attenuationDistance:2};
  assert.equal(pointRangeQuadratic({...source,attenuationLinear:1}),undefined);
  const out={modelName:'pointLightSource',identifier:'light',attenuation:{modelName:'Vector3',z:7},hitTestingVolumes:['volume']};
  restoreSplitPointRange(source,out);
  assert.equal(out.attenuation.z,7);
  out.attenuation.z=1;
  restoreSplitPointRange(source,out);
  assert.equal(out.attenuation.z,.25);
  assert.deepEqual(out.hitTestingVolumes,['volume']);
});

test('two edited point lights survive save, reopen, fresh compilation and all three profiles',async t=>{
  t.mock.method(globalThis,'fetch',async url=>{
    const path=new URL(url,'http://local').pathname;
    if(!/^\/src\/v181-compiler\/[a-z-]+\.wasm$/.test(path))throw Error('Unexpected dependency');
    return new Response(await readFile('.'+path));
  });
  const first=insertSceneObject(core,newSparkDocument(core),'','Point Light');
  const both=insertSceneObject(core,first.project,'','Point Light');
  const edited=core.edit(core.edit(both.project,first.select,JSON.stringify({attenuationDistance:.4})),both.select,JSON.stringify({attenuationDistance:2}));
  const saved=core.exportNative(edited),project=core.import(saved.bytes,'Studio.'+saved.extension);
  const points=PointLightRuntime.load(project);
  assert.deepEqual(points.issues,[]);
  assert.deepEqual(points.lights.map(l=>l.attenuation.quadratic),[6.25,.25]);
  const output=await core.compileEffect(project);
  assert.equal(output.sha256,createHash('sha256').update(output.bytes).digest('hex'));
  assert.equal(await restorePointLightProfiles(project,output),output);
  const zip=unzipSync(output.bytes),{files}=decode(zip['export.json']);
  const embedded=core.import(zip[files.project],'Studio.arprojpkg');
  assert.deepEqual(PointLightRuntime.load(embedded).lights.map(l=>l.attenuation.quadratic),[6.25,.25]);
  for(const n of embedded.nodes.filter(n=>n.model==='point_light_source_model'))assert.equal(JSON.parse(n.properties_json).attenuationQuadratic,1);
  for(const k of ['basic','pvr','etc']){
    const doc=decode(unzipSync(zip[files[k]])['main.json']);
    const lights=[...tree(doc)].filter(n=>n.modelName==='pointLightSource');
    assert.deepEqual(lights.map(l=>[l.identifier,l.attenuation.z]),points.lights.map(l=>[l.identifier,l.attenuation.quadratic]));
  }
});

test('mixed Standard and Phong shader uniforms follow visible scene order and hidden lights',()=>{
  const first=insertSceneObject(core,newSparkDocument(core),'','Point Light');
  const second=insertSceneObject(core,first.project,'','Point Light');
  const project=core.edit(second.project,first.select,JSON.stringify({attenuationDistance:.25}));
  const points=PointLightRuntime.load(project);
  const binding=points.materialBinding();
  assert.ok(binding);
  for(const kind of ['standard','phong']){
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
    const renderer={info:{render:{frame:1}}};
    const a=new THREE.PointLight(),b=new THREE.PointLight();
    a.userData.sourceId=first.select;b.userData.sourceId=second.select;
    scene.add(b,a);
    const material=kind==='standard'?new THREE.MeshStandardMaterial():new THREE.MeshPhongMaterial();
    bindSparkPointAttenuation(material,binding);
    const shader={uniforms:{},fragmentShader:THREE.ShaderLib[kind].fragmentShader};
    material.onBeforeRender(renderer,scene,camera);
    material.onBeforeCompile(shader,renderer);
    assert.ok(shader.fragmentShader.includes('getPointLightInfo( sparkAttenuations[ i ], pointLight,'));
    assert.ok(shader.fragmentShader.includes('uniform vec3 sparkAttenuations[NUM_POINT_LIGHTS]'));
    assert.ok(shader.fragmentShader.includes('sparkAtt.z * sparkAtt.z'));
    assert.deepEqual(shader.uniforms.sparkAttenuations.value.map(v=>v.z),[points.lights[1].packedAttenuation[2],4]);
    b.visible=false;renderer.info.render.frame++;
    material.onBeforeRender(renderer,scene,camera);
    assert.deepEqual(shader.uniforms.sparkAttenuations.value.map(v=>v.z),[4]);
  }
});
