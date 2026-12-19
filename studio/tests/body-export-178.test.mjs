import {after,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {Group} from 'three';
import {unzipSync,zipSync,strToU8,strFromU8} from 'fflate';
import {makeDanceProject} from './fixtures/dance-project.mjs';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const decode=bytes=>JSON.parse(strFromU8(bytes));
const encode=record=>strToU8(JSON.stringify(record));

test('v178 separated scene retains its SDK, source and two recorded body joints in each profile',async t=>{
  t.mock.method(globalThis,'fetch',async input=>new Response(await readFile('.'+new URL(String(input),'http://localhost').pathname)));
  const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
  const {bodyPositions}=await server.ssrLoadModule('/src/body-position.ts');
  const {compiledBodyPositions}=await server.ssrLoadModule('/src/compiled-body.ts');
  const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
  const dance=decode(unzipSync(await makeDanceProject(server,core))['main.json']);
  const scene=dance.children.find(child=>child.modelName==='scene');
  const settings=dance.children.find(child=>child.modelName==='manifest');
  settings.bodyTrackingMinVersion=137;
  let root={...dance,version:{...dance.version,prod:178},projectFormatType:'separated_files'};
  let projectName='Dance.arproj',sceneName='Dance.scene',section={sectionFileLocation:sceneName},sceneRoot=scene;
  if(process.env.SPARKLE_178_BODY_HOST){
    // Reuse the native project and section containers from an original export supplied locally.
    const files=unzipSync(await readFile(process.env.SPARKLE_178_BODY_HOST));
    const native=unzipSync(files[decode(files['export.json']).files.project]);
    projectName=Object.keys(native).find(name=>name.endsWith('.arproj'));
    root=decode(native[projectName]);
    assert.equal(root.version.prod,178);
    assert.equal(root.projectFormatType,'separated_files');
    section=root.children.find(child=>child.sectionFileLocation?.endsWith('.scene'));
    sceneName=section.sectionFileLocation;
    sceneRoot={...decode(native[sceneName]),children:scene.children,identifier:scene.identifier};
  }
  root.visual_programming=dance.visual_programming;
  root.children=dance.children.map(child=>child===scene?section:child);
  const input=zipSync({[projectName]:encode(root),[sceneName]:encode(sceneRoot)});
  const source=core.import(input,'Dance.arprojpkg');
  const files=unzipSync((await core.compileEffect(source)).bytes);
  const header=decode(files['export.json']);
  assert.equal(header.projectFileVersion.major,178);
  const editable=unzipSync(files[header.files.project]);
  for(const [file,data] of Object.entries(unzipSync(core.exportNative(source).bytes)))assert.deepEqual(editable[file],data);
  const frames=decode(await readFile('src/simulation-body-robot.json')).frames;
  function groups(project){return new Map(project.preview.nodes.map(node=>[node.id,new Group()]));}
  const expected=groups(source);
  const preview=bodyPositions(source,core,expected);
  assert.ok(preview);
  const nodeFor=(p,id)=>p.nodes.find(node=>node.identifier===id);
  const wrists=source.nodes.filter(node=>node.document.endsWith('.scene')&&/^(Right|Left) wrist$/.test(node.name));
  assert.equal(wrists.length,2);
  for(const profile of ['basic','pvr','etc']){
    const name=header.files[profile],packed=unzipSync(files[name]);
    const manifest=decode(packed['manifest.json']);
    assert.equal(manifest.requiredSdkVersion,'178.0');
    assert.equal(manifest.capabilities.find(c=>c.name==='bodyTracking').config.minVersion,137);
    assert.ok(manifest.capabilities.some(c=>c.name==='bodyTracking2DKeyPoints'));
    const device=core.import(files[name],name),actual=groups(device);
    const playback=compiledBodyPositions(device,actual);
    assert.equal(playback?.count,2);
    for(const frame of [24,94,-1]){
      const points=frames[frame]??[];
      preview.seek(points,390,844);playback.seek(points,390,844);
      for(const wrist of wrists){
        const a=expected.get(wrist.id),b=actual.get(nodeFor(device,wrist.identifier).id);
        assert.equal(a.visible,frame>=0);assert.equal(b.visible,a.visible);
        if(a.visible)for(let i=12;i<15;i++)assert.ok(Math.abs(a.matrix.elements[i]-b.matrix.elements[i])<1e-6);
      }
    }
  }
});
