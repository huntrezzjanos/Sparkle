import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {unzipSync,zipSync,strToU8,strFromU8} from 'fflate';
import {createServer} from 'vite';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const group=(modelName,children=[])=>({modelName,identifier:modelName+':group',children});
function fixture(change=()=>{}){
 const object=(modelName,id,children=[])=>({modelName,identifier:id,name:id,outputVisibility:3,cameraVisibility:3,children});
 const face={modelName:'facehigh',renderPass:2,drivingTrackerIdentifier:'tracker',drawHalo:false,
    faceDistortionMode:1,faceMeshResolution:2,isMaterialIdentifierEnabled:true};
 const paint={...object('facehigh','paint',[group('blend_shapes_model')]),...face,eyesMode:3,mouthMode:3,materialIdentifier:'surface'};
 const extract={...object('facehigh','source',[group('blend_shapes_model')]),...face,eyesMode:2,mouthMode:2,extractedTextureIdentifiers:['copy']};
 const texture={modelName:'image_sourced_texture_model',identifier:'copy',name:'Face view',copyMode:0,sourceSceneObjectIdentifier:'source'};
 const material={modelName:'defaultMaterial',name:'Cosmetics',identifier:'surface',blendMode:5,cullMode:0,colorEncoding:0,
    writesToColorBuffer:15,transparency:1,multiplyMode:2,diffuseFactor:0x1288cc,isDiffuseTextureIdentifierEnabled:true,diffuseTextureName:'copy'};
 const tracker={...object('facetracker','tracker',[paint,extract]),faceId:0};
 const document={modelName:'document',name:'Legacy',version:{prod:73,dev:0,patch:0},measurementUnit:0,cameraNear:.01,cameraFar:100,children:[
   group('textures',[texture]),group('materials',[material]),group('scene',[object('device','device',[object('camera','camera',[object('focalDistance','focus',[tracker])])])]),
   group('layers'),group('scripts_model'),group('patch_graphs_model',[group('patch_graph_model',[{...group('patch_model'),name:'kRootPatchName'}])]),
   {modelName:'manifest',effectUsesFaceTracker:true,effectUsesFaceTracker3D:true,faceTrackerMinVersion:10,faceTrackerMaxFaces:1,effectUsesWarpSmoothing:true,effectFramerate:30},
   {modelName:'target',targetPlatforms:['instagram']}]};
 change({document,tracker,paint,extract,texture,material});
 return zipSync({'Legacy.arproj':zipSync({'main.json':strToU8(JSON.stringify(document))})});
}
const read=b=>JSON.parse(strFromU8(b));
async function compile(change){
 const bytes=fixture(change);
 const fx=await core.compileEffect(core.import(bytes,'Legacy.arprojpkg'));
 const outer=unzipSync(fx.bytes),files=read(outer['export.json']).files;
 assert.deepEqual(unzipSync(outer[files.project])['Legacy.arproj'],unzipSync(bytes)['Legacy.arproj']);
 return ['basic','pvr','etc'].map(key=>read(unzipSync(outer[files[key]])['main.json']));
}
function* walk(n){yield n;for(const child of n.children??[])yield*walk(child);}
test('v73 face paint stays visible while its face region source only supplies the live texture',async()=>{
 for(const doc of await compile()){
  const find=id=>[...walk(doc)].find(n=>n.identifier===id);
  assert.equal(find('source').hidden,true);
  assert.equal(find('source').materialIdentifier,'');
  assert.equal(find('source').indicesType.mouth,'filled');
  assert.ok(!find('paint').hidden);
  assert.equal(find('paint').indicesType.eyes,'empty');
  assert.equal(find('paint').materialIdentifier,'surface');
  assert.equal(find('surface').diffuseTextureName,'copy');
  assert.equal(find('copy').modelName,'souceImageRegionTexture');
  assert.equal(find('copy').sourceIdentifier,'source');
 }
});
test('v73 rejects dangling or ambiguous extraction and unsupported copy modes',async()=>{
 await assert.rejects(compile(({texture})=>texture.sourceSceneObjectIdentifier='paint'),/misbound/);
 await assert.rejects(compile(({texture})=>texture.copyMode=1),/misbound/);
 await assert.rejects(compile(({extract})=>extract.materialIdentifier='surface'),/extraction/);
 await assert.rejects(compile(({paint})=>paint.materialIdentifier='absent'),/Missing legacy/);
 await assert.rejects(compile(({paint})=>paint.drivingTrackerIdentifier='unrelated'),/extraction/);
});
