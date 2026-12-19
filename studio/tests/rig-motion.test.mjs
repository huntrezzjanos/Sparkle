import {after,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {unzipSync,zipSync,strToU8,strFromU8} from 'fflate';
import {createServer} from 'vite';
import {Object3D,Matrix4,Euler} from 'three';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const load=name=>server.ssrLoadModule('/src/'+name+'.ts');
const {CompatibilityCore}=await load('core');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const {faceMotionGraph}=await load('landmark-export');
const {compiledLandmarks}=await load('compiled-landmarks');
const {scriptVectorPatches,applyScriptVectors,vectorTargets}=await load('script-vector-patches');
const {saveScriptSource,readScriptSource}=await load('script-source-authoring');
const {skinPalette}=await load('skin-palette');
const fixture=await readFile('src/artwork/templates/neckdecoration.arprojpkg');
const read=bytes=>JSON.parse(strFromU8(bytes));
const open=bytes=>core.import(bytes,'Example.arprojpkg');
const script=p=>p.nodes.find(n=>n.model==='script');
const fetchAssets=t=>t.mock.method(globalThis,'fetch',async input=>new Response(await readFile('.'+new URL(String(input),'http://localhost').pathname)));
const near=(a,b,eps=2e-6)=>assert(Math.abs(a-b)<eps,String(a)+' vs '+b);
function playback(p,name){
  const views=new Map(p.preview.nodes.map(n=>{
    const object=new Object3D();object.matrix.fromArray(n.local_matrix);return [n.id,object];
  }));
  const scene=label=>views.get(p.preview.nodes.find(n=>n.name===label).id);
  const issues=[],scripted=scriptVectorPatches(p,core,views,issues);
  assert.deepEqual(issues,[]);assert.equal(scripted.length,1);
  const graph=!p.preview.compiled_document?faceMotionGraph(p,new Set([name])):undefined;
  const motion=compiledLandmarks(p,views,graph?.rows,graph?.document);
  assert.equal(motion?.count,6);
  const xyz=new Float32Array(1293*3);
  xyz[1284*3]=1;
  return (pitch,open,time)=>{
    xyz[3*3]=open;
    const face=new Matrix4().makeRotationX(pitch);
    motion.update(xyz,new Matrix4().makeScale(1,-1,-1).multiply(face).elements,time);
    applyScriptVectors(scripted,face,time);
    const data={};
    for(const key of ['bustA','bustB','bustC','headOccluder','dragHere']){
      const m=scene(key).matrix;
      data[key]={x:new Euler().setFromRotationMatrix(m,'ZYX').x,p:m.elements.slice(12,15),sx:m.elements[0]};
    }
    return data;
  };
}
function edit(change){
  const outer=unzipSync(fixture),key=Object.keys(outer).find(k=>k.endsWith('.arproj'));
  const inner=unzipSync(outer[key]),doc=read(inner['main.json']);
  change(doc);inner['main.json']=strToU8(JSON.stringify(doc));outer[key]=zipSync(inner);return open(zipSync(outer));
}
function* walk(n){yield n;for(const c of n.children??[])yield*walk(c);}

test('script-driven skinned template retains all active connections in three independently reopened device profiles',async t=>{
  fetchAssets(t);
  const original=open(fixture),name='offsetAfterEdit';
  const renamed=edit(doc=>{
    [...walk(doc)].find(n=>n.modelName==='script_patch_read_variable_model').name=name;
    const gain=doc.visual_programming.patches.find(p=>p.templateId==='builtin.variadicMathMul'&&p.values?.[0]?.value.v===-0.35);
    gain.values[0].value.v=-0.45;
  });
  const js=readScriptSource(core,original,script(original)).source
    .replace("'neck'","'"+name+"'").replace('0.535','0.485');
  const changed=saveScriptSource(core,renamed,script(renamed),js);
  const saved=core.exportNative(changed),reopened=open(saved.bytes);
  const archive=unzipSync((await core.compileEffect(reopened)).bytes),meta=read(archive['export.json']);
  assert.deepEqual(archive[meta.files.project],core.exportNative(reopened).bytes);
  assert.equal(readScriptSource(core,reopened,script(reopened)).source,js);
  const cases=[[0,0,0],[.32,.5,40],[-.18,.3,90],[.23,1,700],[.23,1,10]];
  const evaluate=playback(reopened,name),expected=cases.map(args=>evaluate(...args));
  near(expected[0].bustA.p[1],-.002);near(expected[0].bustA.p[2],-.145);
  near(expected[0].dragHere.p[2],-.145+.485);
  near(expected[1].bustA.x,-.45*.32*(1-Math.exp(-40/80)));
  near(expected[1].bustB.x,expected[1].bustA.x);near(expected[1].bustC.x,expected[1].bustA.x);
  near(expected[1].dragHere.x,expected[1].bustA.x*-.5);
  near(expected[1].headOccluder.sx,1.15-.05);
  near(expected[1].bustA.p[1],-.002+.001*.32*180/Math.PI+.015*.5);
  near(expected[3].bustA.x,-.45*.23);assert.deepEqual(expected[3],expected[4]);
  const originalRig=original.nodes.find(n=>n.model==='skeleton'&&original.preview.nodes.some(r=>n.id===r.id));
  const palette=skinPalette(JSON.parse(originalRig.properties_json),false);
  for(const key of ['basic','etc','pvr']){
    const bytes=archive[meta.files[key]],device=unzipSync(bytes);
    assert(!Object.keys(device).some(k=>/\.arproj|\.arblock/.test(k)));
    const profile=core.import(bytes,meta.files[key]);
    const scene=read(device['main.json']),rows=scene.children.find(n=>n.modelName==='components').children;
    assert.equal(vectorTargets(rows).size,1);
    const position=rows.find(r=>r.type==='builtin.fromScript');
    assert.deepEqual(JSON.parse(position.parameters),{name,type:'Vec3'});
    const jsFile=scene.children.find(n=>n.modelName==='script').fileName;
    assert(strFromU8(device[jsFile]).includes('0.485'));
    for(const cap of ['javascriptToVisualProgrammingBridging','faceTracker','componentEvaluation','variadicMath','facialGestureRecognition','reactiveScriptingModule','sceneScriptingModule']){
      assert(meta.capabilities.includes(cap));
      assert.equal(read(device['manifest.json']).capabilities.filter(c=>c.name===cap).length,1);
    }
    const rig=[...walk(scene)].find(n=>n.modelName==='skeleton');
    assert.deepEqual(skinPalette(rig,true),palette);
    const mesh=profile.preview.nodes.find(n=>n.model==='mesh'&&n.name==='bustOccluder');
    assert(device[mesh.asset_locator]);assert.equal(mesh.material_ids.length,1);
    const play=playback(profile,name);
    for(const [i,args] of cases.entries()){
      const actual=play(...args);
      for(const [id,row] of Object.entries(actual)){
        near(row.x,expected[i][id].x);near(row.sx,expected[i][id].sx);
        row.p.forEach((v,j)=>near(v,expected[i][id].p[j]));
      }
    }
    const incomplete=rows.filter(r=>r.type!=='builtin.sceneObjectPositionZ');
    assert.equal(vectorTargets(incomplete).size,0);
  }
});

test('mismatched bridge, ambiguous signal and broken skin fail instead of exporting a rigid approximation',async t=>{
  fetchAssets(t);
  for(const mutate of [
    doc=>{[...walk(doc)].find(n=>n.modelName==='script_patch_read_variable_model').name='other';},
    doc=>{doc.visual_programming.connections.push({...doc.visual_programming.connections[0],identifier:'duplicate'});},
    doc=>{const scene=doc.children.find(n=>n.modelName==='scene');[...walk(scene)].find(n=>n.modelName==='skeleton').inverseBindMatrices.pop();}
  ]){
    await assert.rejects(()=>core.compileEffect(edit(mutate)),/Unverified v181 script record|palette|skeleton/);
  }
});
