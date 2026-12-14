import {after,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {Group} from 'three';
import {unzipSync,strFromU8} from 'fflate';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const {newSparkDocument,insertSceneObject,createMaterial}=await server.ssrLoadModule('/src/spark-authoring.ts');
const {patchProgramOwner}=await server.ssrLoadModule('/src/patch-program-owner.ts');
const {mainSourceScene}=await server.ssrLoadModule('/src/source-scene.ts');
const {openTransformPatch}=await server.ssrLoadModule('/src/transform-patches.ts');
const {modernPatchPorts,modernPatchValues}=await server.ssrLoadModule('/src/patch-graph-view.ts');
const {createProducerPatch,insertPatch,setVariadicMathValue,connectVariadicMathInput}=await server.ssrLoadModule('/src/variadic-patch-authoring.ts');
const {facePositionPatches,applyFacePositions}=await server.ssrLoadModule('/src/face-position-patches.ts');
const {faceGraphs,faceTrackerOverrides,faceReadouts,eyeOpenness,landmarkSample}=await server.ssrLoadModule('/src/face-ports.ts');
const {compileConstantTransforms}=await server.ssrLoadModule('/src/static-transform-export.ts');
const {compiledLandmarks,landmarkRoutes}=await server.ssrLoadModule('/src/compiled-landmarks.ts');
const scope=p=>patchProgramOwner(p,mainSourceScene(p).owner);
const node=(p,id)=>p.nodes.find(n=>n.id===id);
const objects=p=>new Map(p.nodes.map(n=>[n.id,new Group()]));
const decode=b=>JSON.parse(strFromU8(b));
function* walk(n){yield n;for(const c of n.children??[])yield* walk(c);}
function producer(p){
  const t=insertSceneObject(core,p,'','Face Tracker');
  const child=insertSceneObject(core,t.project,t.select,'Plane');
  const prepared=createMaterial(core,child.project,node(child.project,child.select)).project;
  const {document,program}=scope(prepared);
  const change=createProducerPatch(core,prepared,node(prepared,t.select),document,program.graphs?.[0]?.identifier??'',[0,0]);
  const {project,select}=change;
  const vp=scope(project).program,graph=vp.graphs[0].identifier;
  const again=createProducerPatch(core,project,node(project,t.select),document,graph,[0,0]);
  assert.equal(again.project,project);assert.equal(again.select,select);
  assert.equal(vp.patches.length,3);
  assert.deepEqual(vp.connections.map(w=>[w.fromPort,w.toPort]),[['101','2'],['100','100']]);
  const picker=vp.patches.find(q=>q.templateId==='builtin.facePicker');
  const finder=vp.patches.find(q=>q.templateId==='builtin.faceTracker');
  const port=p=>p.nodes.find(n=>n.identifier===picker.identifier);
  assert.equal(modernPatchValues(project,port(project))[0].value.v,0);
  assert.equal(faceTrackerOverrides(project).get(t.select),0);
  return {project,document,graph,picker,finder,tracker:t.select,plane:child.select,producer:node(project,select)};
}

function landmark(fixture){
  const {project,document,graph,producer,picker,finder,plane,tracker}=fixture;
  const part=insertPatch(core,project,document,graph,'builtin.nose',[550,0]);
  const nose=node(part.project,part.select);
  const dest=openTransformPatch(core,part.project,node(part.project,plane),'position');
  const link=(p,a,fromPort,b,toPort)=>connectVariadicMathInput(core,p,document,graph,{fromPatch:a.identifier,fromPort,toPatch:b.identifier,toPort});
  assert.throws(()=>link(dest.project,finder,'101',nose,'1'),/compatible/);
  assert.throws(()=>link(dest.project,finder,'100',picker,'2'),/compatible/);
  const linked=link(dest.project,producer,'1001',nose,'1');
  const final=link(linked,nose,'103',node(dest.project,dest.select),'101');
  const saved=core.exportNative(final),p=core.import(saved.bytes,'Nose.'+saved.extension);
  const groups=objects(p);
  const bindings=facePositionPatches(p,groups);
  assert.equal(bindings.length,1);
  const pts=new Float32Array(1293*3);
  pts.set([0,-.014,-.013],12*3);pts.set([.001,.002,.003],527*3);
  const id=p.nodes.find(n=>n.identifier===node(project,plane).identifier).id;
  const key=document+'#/visual_programming@'+graph;
  assert.equal(faceReadouts(p,key,null).get(finder.identifier+'/100'),'0');
  assert.equal(faceReadouts(p,key,pts).get(nose.identifier+'/103'),'0.001, 0.002, 0.003');
  applyFacePositions(bindings,pts);
  assert.deepEqual(groups.get(id).matrix.elements.slice(12,15),Array.from(pts.slice(527*3,527*3+3)));
  const set=index=>setVariadicMathValue(core,final,document,graph,picker.identifier,'1',{t:'int',v:index});
  for(const index of [-1,.5,5])assert.throws(()=>set(index),/Face Select/);
  const other=set(1);
  assert.equal(faceTrackerOverrides(other).get(tracker),1);
  assert.equal(facePositionPatches(other,objects(other)).length,0);
  assert.equal(faceReadouts(other,key,pts).has(nose.identifier+'/103'),false);
  return p;
}

async function verifyMotion(p){
  const saved=core.exportNative(p);
  const output=await core.compileEffect(p);
  const files=unzipSync(output.bytes),header=decode(files['export.json']);
  assert(header.capabilities.includes('componentEvaluation'));
  const recovered=unzipSync(files[header.files.project]);
  const source=saved.extension==='arproj'?{[Object.keys(recovered).find(n=>n.endsWith('.arproj'))]:saved.bytes}:unzipSync(saved.bytes);
  for(const key in source)assert.deepEqual(recovered[key],source[key],key);
  for(const profile of ['basic','pvr','etc']){
    const key=header.files[profile],bytes=files[key],inner=unzipSync(bytes);
    assert(decode(inner['manifest.json']).capabilities.some(c=>c.name==='componentEvaluation'));
    const doc=decode(inner['main.json']),rows=doc.children.find(n=>n.modelName==='components').children;
    assert.equal(rows.filter(c=>c.type==='builtin.nose').length,1);
    const split=rows.find(c=>c.type==='builtin.pointSignal');
    assert.equal(split.inputs[0].connection.portName,'tip');
    const runtime=core.import(bytes,key);
    assert.equal(runtime.preview.compiled_document,'main.json');
    const targets=objects(runtime),motion=compiledLandmarks(runtime,targets);
    assert.equal(motion?.count,1);
    const target=landmarkRoutes(rows)[0].id;
    const plane=targets.get(runtime.nodes.find(n=>n.identifier===target).id);
    const pts=new Float32Array(1293*3);
    for(const x of [.017,-.014]){
      pts.set([x,.021,-.005],527*3);
      motion.update(pts);
      assert.deepEqual(plane.matrix.elements.slice(12,15),Array.from(pts.slice(527*3,527*3+3)));
    }
    const sink=rows.find(c=>c.type==='builtin.sceneObjectPositionX');
    assert.equal(landmarkRoutes(rows.filter(r=>r!==sink)).length,0);
    assert.equal(landmarkRoutes([...rows,{...sink,identifier:'repeat'}]).length,0);
    split.inputs[0].connection.componentIdentifier=split.identifier;
    assert.equal(landmarkRoutes(rows).length,0);
  }
}
test('Face Select drives a real Nose Tip on numeric v171 inputs and rejects a mismatched collection',async()=>{
  const p=landmark(producer(newSparkDocument(core)));
  assert.equal(await compileConstantTransforms(core,p),undefined,'moving landmark must not become a static transform');
  await verifyMotion(p);
});
test('v181 creates a chain in a new .patches section and respects named transform targets',{skip:!process.env.SPARKLE_SPLIT_PROJECT},async()=>{
  const p=core.import(await readFile(process.env.SPARKLE_SPLIT_PROJECT),'Split.arprojpkg');
  const fixture=producer(p);assert.match(fixture.document,/\.patches$/);
  await verifyMotion(landmark(fixture));
});
test('stock Face Finder sockets stay connected through face producers and expose the right native tags',async()=>{
  for(const [name,expected,eyeCount] of [['eyecolor',1,2],['facedecoration',2,0],['headdecoration',2,0],['makeup',0,0],['neckdecoration',1,0]]){
    const p=core.import(await readFile('src/artwork/templates/'+name+'.arprojpkg'),name+'.arprojpkg');
    assert.equal(faceGraphs(p).size,1);
    assert.deepEqual([...faceTrackerOverrides(p).values()],[0]);
    const eyes=[];
    assert.equal(facePositionPatches(p,objects(p),eyes).length,expected,name);
    assert.equal(eyes.length,eyeCount);
    const {document,program}=scope(p);
    const map=new Map(p.nodes.filter(n=>n.document===document&&n.identifier).map(n=>[n.identifier,n]));
    for(const w of program.connections){
      const a=map.get(w.fromPatch),b=map.get(w.toPatch);
      if(!['Face Finder','Face Select'].includes(a?.name)&&!(a?.model==='producer_patch_model'&&w.fromPort==='1001'))continue;
      const out=modernPatchPorts(p,a).find(q=>q.id===w.fromPort&&!q.input);
      const input=modernPatchPorts(p,b).find(q=>q.id===w.toPort&&q.input);
      assert.ok(out?.enabled&&input?.enabled,name);assert.equal(out.kind,input.kind);
    }
  }
});
test('an identity producer compiles as a live tracker, with its original patch graph recoverable',async()=>{
  const f=producer(newSparkDocument(core)),p=f.project;
  const output=await compileConstantTransforms(core,p);
  assert.ok(output);
  const files=unzipSync(output.bytes),m=decode(files['export.json']).files;
  const source=unzipSync(files[m.project]);
  assert.deepEqual(Object.entries(source).find(([k])=>k.endsWith('.arproj'))[1],core.exportNative(p).bytes);
  for(const profile of ['basic','etc','pvr']){
    const j=decode(unzipSync(files[m[profile]])['main.json']);
    const rig=[...walk(j)].find(n=>n.identifier===node(p,f.tracker).identifier);
    assert.equal(rig.modelName,'facetracker');
    assert.ok([...walk(rig)].some(n=>n.identifier===node(p,f.plane).identifier));
  }
  const other=setVariadicMathValue(core,p,f.document,f.graph,f.picker.identifier,'1',{t:'int',v:1});
  assert.equal(await compileConstantTransforms(core,other),undefined);
});

test('Eyelid keeps left and right independent and sends the surface centers, corners and continuous openness',()=>{
  const xyz=new Float32Array(1293*3);
  for(const [id,x,y] of [[74,-4,0],[119,-2,0],[156,-3,.5],[160,-3,-.5],[616,4,0],[661,2,0],[698,3,0],[702,3,0]])xyz.set([x,y,1],3*id);
  const read=tag=>landmarkSample('builtin.eye',String(tag))(xyz);
  assert.deepEqual(read(100),[-3,0,1]);assert.deepEqual(read(106),[3,0,1]);
  assert.deepEqual(read(101),[-2,0,1]);assert.deepEqual(read(108),[4,0,1]);
  assert.deepEqual(read(103),[-3,-.5,1]);assert.deepEqual(read(104),[-3,.5,1]);
  assert.equal(eyeOpenness('left',xyz),1);assert.equal(eyeOpenness('right',xyz),0);
  assert.equal(landmarkSample('builtin.eye','105'),undefined);
  assert.ok(Number.isNaN(eyeOpenness('right',new Float32Array(1293*3))));
});
