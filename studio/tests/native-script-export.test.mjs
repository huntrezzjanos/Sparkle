import {after,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {unzipSync,zipSync,strToU8,strFromU8} from 'fflate';
import {createServer} from 'vite';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const {nativeSideEffectModule}=await server.ssrLoadModule('/src/native-script-module.ts');
const {saveScriptSource,readScriptSource}=await server.ssrLoadModule('/src/script-source-authoring.ts');

async function stock(name){
  const outer=unzipSync(await readFile('src/artwork/templates/'+name+'.arprojpkg'));
  const filename=Object.keys(outer).find(key=>key.endsWith('.arproj')),inner=unzipSync(outer[filename]);
  return {outer,filename,inner,document:JSON.parse(strFromU8(inner['main.json']))};
}

async function scriptedBackground(declareUnused=false){
  const {outer,inner,filename,document}=await stock('background');
  const stickers=await stock('2dstickers');
  const scripts=doc=>doc.children.find(n=>n.modelName==='scripts_model').children;
  const script=scripts(stickers.document).find(n=>n.modelName==='script');
  const source=strToU8("const Diagnostics=require('Diagnostics');Diagnostics.log('original');");
  script.assetDataHash=createHash('md5').update(source).digest('hex');
  scripts(document).push(script);
  if(declareUnused)scripts(document)[0].children=scripts(stickers.document)[0].children;
  Object.assign(document.children.find(n=>n.modelName==='manifest'),{
    effectUsesJavaScript:true,effectUsesJavaScriptScripting:true,effectUsesDiagnosticsScriptingModule:true,
    effectUsesJavascriptToPatchesBridging:declareUnused
  });
  outer[script.assetLocator]=source;
  inner['main.json']=strToU8(JSON.stringify(document));outer[filename]=zipSync(inner);
  return zipSync(outer);
}

test('a native script edited in a stock project reopens with its source, module flags and executable in all three exported profiles',async t=>{
  t.mock.method(globalThis,'fetch',async input=>new Response(await readFile('.'+new URL(String(input),'http://localhost').pathname)));
  const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
  const original=core.import(await scriptedBackground(),'Example.arprojpkg');
  const script=original.nodes.find(n=>n.model==='script');
  const edited=saveScriptSource(core,original,script,"var Diagnostics=require('Diagnostics');Diagnostics.log('artist edit');");
  for(const [project,expected] of [[original,'original'],[edited,'artist edit']]){
    const saved=core.exportNative(project),output=await core.compileEffect(project);
    const archive=unzipSync(output.bytes),meta=JSON.parse(strFromU8(archive['export.json']));
    assert.deepEqual(archive[meta.files.project],saved.bytes);
    const reopened=core.import(archive[meta.files.project],'Reopened.arprojpkg');
    assert.equal(readScriptSource(core,reopened,reopened.nodes.find(n=>n.model==='script')).source,
      readScriptSource(core,project,project.nodes.find(n=>n.model==='script')).source);
    for(const target of ['basic','etc','pvr']){
      const data=archive[meta.files[target]],files=unzipSync(data);
      const device=core.import(data,meta.files[target]);
      const runtimeScript=device.nodes.find(n=>n.model==='script'&&n.document===device.preview.compiled_document);
      assert.ok(runtimeScript);
      const file=JSON.parse(runtimeScript.properties_json).fileName,manifest=JSON.parse(strFromU8(files['manifest.json']));
      for(const flag of ['segmentation','javaScriptScripting','diagnosticsScriptingModule']){
        assert(meta.capabilities.includes(flag));assert.equal(manifest.capabilities.filter(c=>c.name===flag).length,1);
      }
      const messages=[];
      // Execute only this test's hard-coded fixture in an isolated Node VM;
      // importing and exporting third-party projects in the browser never evaluates scripts.
      vm.runInNewContext(strFromU8(files[file]),{require:module=>{
        assert.equal(module,'Diagnostics');return {log:value=>messages.push(value)};
      }},{timeout:500});
      assert.deepEqual(messages,[expected]);
    }
  }
  const unsupported=saveScriptSource(core,original,script,'require("./missing-module.js");');
  await assert.rejects(()=>core.compileEffect(unsupported),/dependency/);
});

test('edited native imports add missing device flags without overwriting the saved project manifest',async t=>{
  t.mock.method(globalThis,'fetch',async input=>new Response(await readFile('.'+new URL(String(input),'http://localhost').pathname)));
  const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
  const project=core.import(await scriptedBackground(),'New imports.arprojpkg');
  const source="const Scene=require('Scene'),R=require('Reactive');var images=require('Textures');require('Scene');";
  const edited=saveScriptSource(core,project,project.nodes.find(n=>n.model==='script'),source);
  const files=unzipSync((await core.compileEffect(edited)).bytes),meta=JSON.parse(strFromU8(files['export.json']));
  assert.deepEqual(files[meta.files.project],core.exportNative(edited).bytes);
  const flags=['sceneScriptingModule','reactiveScriptingModule','texturesScriptingModule','diagnosticsScriptingModule'];
  for(const flag of flags)assert.equal(meta.capabilities.filter(c=>c===flag).length,1);
  for(const target of ['basic','etc','pvr']){
    const entries=unzipSync(files[meta.files[target]]);
    const manifest=JSON.parse(strFromU8(entries['manifest.json']));
    for(const flag of flags)assert.equal(manifest.capabilities.filter(c=>c.name===flag).length,1);
  }
});

test('unused Spark scalar bridge declarations remain editable while a connected stock graph stays protected',async t=>{
  t.mock.method(globalThis,'fetch',async input=>new Response(await readFile('.'+new URL(String(input),'http://localhost').pathname)));
  const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
  const inactive=core.import(await scriptedBackground(true),'Inactive.arprojpkg');
  const device=unzipSync((await core.compileEffect(inactive)).bytes),meta=JSON.parse(strFromU8(device['export.json']));
  const editable=core.import(device[meta.files.project],'Reopened.arprojpkg');
  assert(editable.nodes.some(n=>n.model==='script_patch_read_variable_model'&&n.name==='selection'));
  assert(meta.capabilities.includes('javascriptToVisualProgrammingBridging'));
  for(const profile of ['basic','etc','pvr']){
    const files=unzipSync(device[meta.files[profile]]);
    assert(JSON.parse(strFromU8(files['manifest.json'])).capabilities.some(c=>c.name==='javascriptToVisualProgrammingBridging'));
    assert(JSON.parse(strFromU8(files['main.json'])).children.some(c=>c.modelName==='script'&&files[c.fileName]));
  }
  for(const name of ['2dstickers','3dstickers','neckdecoration']){
    const project=core.import(await readFile('src/artwork/templates/'+name+'.arprojpkg'),name+'.arprojpkg');
    await assert.rejects(()=>core.compileEffect(project),/Unverified v181 script record script_bridging_variables_model/);
  }
});

test('script writer rejects unsupported linkage or lexical semantics without emitting a partial module',()=>{
  for(const input of ['require("./project");','require(name);','const x=1;x=2;','if(true){const x=1;}',
    'var a=b;const b=1;','eval("x");','module.exports=1;','const a=()=>1;','import("Scene");'])
    assert.throws(()=>nativeSideEffectModule(input),undefined,input);
});
