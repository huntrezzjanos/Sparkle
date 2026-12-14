import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {inlineImageSettings,inlineTextBridge,inlineBasicETC,inlineEnvironment,validLegacyFaceCopy}=await server.ssrLoadModule('/src/legacy-inline.ts');
test('bounding box extraction uses the two patched face index modes',()=>{
 assert(validLegacyFaceCopy({copyMode:1},{eyesMode:1,mouthMode:1}));
 for(const copyMode of [0,2])assert(!validLegacyFaceCopy({copyMode},{eyesMode:1,mouthMode:1}));
 assert(!validLegacyFaceCopy({copyMode:1},{eyesMode:1,mouthMode:2}));
});
const manifest={effectUsesNativeUIControlEditableText:true,effectUsesNativeUIControl:true,effectUsesJavascriptToPatchesBridging:true};
const table=children=>[{modelName:'script_bridging_variables_model',children}];
const channels=[['read','glyph',5],['read','active',0],['write','frame',5],['write','press',1]]
 .map(([direction,name,type])=>({modelName:'script_patch_'+direction+'_variable_model',name,type}));
test('editable text preserves scalar and Boolean outputs separately from scalar and pulse inputs',()=>{
 const rows=inlineTextBridge(table(channels),manifest);
 assert.deepEqual(rows,{bools:new Set(['active']),output:new Set(['glyph']),triggers:new Set(['press']),inputs:new Set(['frame'])});
 assert.equal(inlineTextBridge(table(channels),{}),undefined);
 assert.throws(()=>inlineTextBridge(table([...channels,channels[0]]),manifest),/repeated/);
 assert.throws(()=>inlineTextBridge(table([{...channels[1],type:9}]),manifest),/Unsupported/);
 assert.throws(()=>inlineTextBridge(table(channels),{...manifest,effectUsesJavascriptToPatchesBridging:false}),/patch bridge/);
});
test('inline environment accepts complete per-target configurations and rejects invalid or orphaned references',()=>{
 const hdr={identifier:'rgbd',modelName:'texture',coordMapping:1,compressionType:2,isExternalAsset:false};
 const atlas={identifier:'atlas',modelName:'texture',coordMapping:0,compressionType:2,isExternalAsset:true};
 const rows=[hdr,atlas];
 const root={version:{prod:73},children:[{modelName:'textures',children:[...rows,{modelName:'environment_texture_model'}]}]};
 assert(inlineEnvironment(root));
 assert(!inlineEnvironment({...root,version:{prod:68}}));
 const settings=rows.flatMap(t=>[0,1,2].map(targetFormat=>({targetFormat,textureName:t.identifier,active:true,modelName:'textureExportConfig',
     maxResolution:0,compressionFormat:0,method:t===hdr?2:0,isTextureIdentifierEnabled:t===hdr})));
 assert.deepEqual(inlineImageSettings(rows,settings),new Set(['atlas']));
 assert.throws(()=>inlineImageSettings(rows,settings.slice(1)),/configuration/);
 assert.throws(()=>inlineImageSettings(rows,[...settings,{...settings[0],textureName:'missing'}]),/missing/);
 assert.throws(()=>inlineImageSettings(rows,[...settings.slice(0,5),settings[4]]),/configuration/);
});
test('opaque Basis ETC1 payloads receive a new basic-profile tag without modifying ETC2',()=>{
 const etc=new Uint8Array(76);
 const view=new DataView(etc.buffer);view.setUint32(28,0x9274,true);
 etc.fill(83,68);
 const basic=inlineBasicETC(etc);
 assert.equal(new DataView(basic.buffer).getUint32(28,true),0x8d64);
 assert.equal(view.getUint32(28,true),0x9274);
 assert.deepEqual(basic.slice(32),etc.slice(32));
 view.setUint32(28,0x9278,true);
 assert.throws(()=>inlineBasicETC(etc),/opaque/);
});
