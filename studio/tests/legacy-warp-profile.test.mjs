import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {warpMaterials}=await server.ssrLoadModule('/src/legacy-warp-profile.ts');

function scene(){
  const group=(modelName,...children)=>({modelName,children});
  const mask={modelName:'texture',identifier:'mask',width:128,height:128,filter:1,uWrapMode:0,vWrapMode:0};
  const warp={modelName:'blend_shape_to_warp_map_material_model',identifier:'warp',diffuseTextureName:'mask'};
  const dependent={modelName:'dependent_material_model',identifier:'lambert',sourceIdentifier:'collection'};
  const collection={modelName:'asset_collection_model',identifier:'collection',isExternalAsset:true,
    assetLocator:'objects/head/head.fbx',excludeDuringExport:true};
  const outer={[collection.assetLocator]:new Uint8Array(8)};
  const configs=[1,2].map(targetFormat=>({modelName:'textureExportConfig',targetFormat,textureName:'mask',method:2,active:true,
    isTextureIdentifierEnabled:true,maxResolution:0,compressionFormat:0,useDithering:false}));
  const targets=[0,.4].map((weight,i)=>({modelName:'blendShape',weight,identifier:'blend'+i,prefabIdentifier:'prefab'+i}));
  const face={...group('facehigh',group('blend_shapes_model',...targets)),renderPass:8,materialIdentifier:'warp'};
  const meshes=targets.map(({prefabIdentifier})=>({...group('mesh',group('surfaces',{modelName:'surface',materialIdentifier:'lambert'})),prefabIdentifier}));
  const master={...group('master3_d_object_model',...meshes),identifier:'master',sourceIdentifier:'collection',globalScaleFactor:1};
  const prefabs=targets.map(t=>({modelName:'gltf',sourceIdentifier:'master',identifier:t.prefabIdentifier}));
  const root={version:{prod:74},...group('document',group('scene',group('facetracker',face)),
    group('materials',dependent,warp),group('3_d_objects_model',master),group('asset_collections_model',collection),
    group('prefabs',...prefabs),group('textures',mask),group('exportConfig',...configs),group('patch_assets_model'),
    {modelName:'manifest',effectUsesFaceDistortion:true,effectUsesWarpPreProcessor:true})};
  return {root,outer,warp,mask,face,meshes,configs,targets,prefabs};
}
test('FBX surface material stays in the project while the warp mask drives the device pass',()=>{
  const {root,outer,warp}=scene(),before=structuredClone(root);
  assert.deepEqual(warpMaterials(root,outer),[warp]);
  assert.deepEqual(root,before);
  assert.throws(()=>warpMaterials(root,{}),/collection/);
});
test('SDK 74 rejects detached targets, orphaned masters and bad weights',()=>{
  for(const mutate of [s=>s.targets[0].prefabIdentifier='missing',s=>s.targets[0].weight=Infinity,
    s=>s.targets[0].identifier=s.targets[1].identifier,s=>s.prefabs[0].sourceIdentifier='other',
    s=>s.meshes[0].children[0].children[0].materialIdentifier='warp',s=>s.face.materialIdentifier='lambert']){
    const s=scene();mutate(s);
    assert.throws(()=>warpMaterials(s.root,s.outer),/warp|blend|Warp/);
  }
});
test('SDK 74 rejects masks the playback sampler cannot bind',()=>{
  for(const mutate of [s=>s.mask.width=512,s=>s.mask.vWrapMode=1,s=>s.mask.filter=0,
    s=>s.configs[0].targetFormat=2,s=>s.configs[0].active=false,s=>s.configs[0].textureName='other']){
    const s=scene();mutate(s);
    assert.throws(()=>warpMaterials(s.root,s.outer),/mask/);
  }
});
