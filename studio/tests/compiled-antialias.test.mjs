import {after,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {unzipSync,zipSync} from 'fflate';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {compiledAntialias}=await server.ssrLoadModule('/src/compiled-antialias.ts');
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');

test('ordinary source and scene documents without a final render pass use normal playback',()=>{
  assert.equal(compiledAntialias({preview:{}}),undefined);
  assert.equal(compiledAntialias({preview:{compiled_document:'main.json'},nodes:[{
    id:'doc',document:'main.json',pointer:'',properties_json:'{"finalRenderPassIdentifier":""}'
  }]}),undefined);
});

// Supply the original Damocles export locally. No artist project or native binary is distributed.
test('the active output, SPIR-V and linked constants select image antialiasing on every Damocles profile',
  {skip:!process.env.SPARKLE_FXAA_REFERENCE},async()=>{
  const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
  const files=unzipSync(await readFile(process.env.SPARKLE_FXAA_REFERENCE));
  const header=JSON.parse(new TextDecoder().decode(files['export.json']));
  for(const profile of ['basic','pvr','etc']){
    const bytes=files[header.files[profile]],p=core.import(bytes,'effect.arfx');
    assert.deepEqual(compiledAntialias(p),{sharpness:.8366336633663366,threshold:.849009900990099});
    const pack=unzipSync(bytes),raw=new TextDecoder().decode(pack['main.json']);
    function change(mutate){
      const doc=JSON.parse(raw),groups=Object.fromEntries(doc.children.map(g=>[g.modelName,g.children]));
      mutate(doc,groups);
      return core.import(zipSync({...pack,'main.json':new TextEncoder().encode(JSON.stringify(doc))}),'edited.arfx');
    }
    const overwrite=(doc,groups)=>{
      const c=groups.components.find(c=>c.type==='builtin.constantScalarSignal'&&JSON.parse(c.parameters).value===.8366336633663366);
      c.parameters=JSON.stringify({value:.375});
    };
    assert.deepEqual(compiledAntialias(change(overwrite)),{sharpness:.375,threshold:.849009900990099});
    assert.equal(compiledAntialias(change(d=>{d.finalRenderPassIdentifier='';})),undefined);
    assert.equal(compiledAntialias(change((_,g)=>{
      const c=g.components.find(c=>c.type==='builtin.shaders.code'&&JSON.parse(c.parameters).moduleName==='sparkShaderCode11347050244107763963');
      c.inputs[0].connection.portName='different';
    })),undefined);
    const spv=pack['sparkShaderCode11347050244107763963.spv'].slice();spv[spv.length-1]^=1;
    const changed=core.import(zipSync({...pack,'sparkShaderCode11347050244107763963.spv':spv}),'bad.arfx');
    assert.equal(compiledAntialias(changed),undefined);
  }
});
