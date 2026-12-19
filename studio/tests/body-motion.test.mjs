import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
import {Group} from 'three';
import {makeDanceProject} from './fixtures/dance-project.mjs';
import {unzipSync,zipSync,strToU8,strFromU8} from 'fflate';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {BodyGraph}=await server.ssrLoadModule('/src/body-graph.ts');
const {motionVideos}=await server.ssrLoadModule('/src/simulation-motion.ts');
const clips=new Map();
for(const [url,clip] of motionVideos)if(clip.bodies)clips.set(clip.label,await clip.bodies());

test('dance data belongs to these exact movies and counts every decoded frame',async()=>{
  assert.equal(clips.size,4);
  for(const [url,clip] of motionVideos){
    assert.equal(!!clip.bodies,clip.kind==='body');
    if(!clip.bodies)continue;
    const data=clips.get(clip.label);
    const digest=createHash('sha256').update(await readFile('.'+url)).digest('hex');
    assert.equal(data.sha256,digest);
    assert.equal(data.frames.length,clip.frames.length);
    assert.ok(data.frames.every(f=>f.length%24===0&&f.every(i=>Number.isInteger(i)&&i>=-4096&&i<=8192)));
  }
  assert.ok(clips.get('Charleston').frames.some(row=>row.length>=48));
  assert.ok(clips.get('Jumping jacks').frames.some(row=>row.length===0));
});

function fixture(slot=0){
  const nodes=[];
  function add(parent,model,properties={}){
    const id='p'+nodes.length;
    const n={id,identifier:id,model,document:'main.json',parent:parent?.id,properties_json:JSON.stringify(properties)};
    nodes.push(n);return n;
  }
  const root=add(null,'patch_graph_model');
  function op(key){
    const n=add(root,'patch_model',{prototype:'builtin.'+key});
    const inputs=add(n,'patch_input_ports_model'),outputs=add(n,'patch_output_ports_model');
    return {
      n,output:tag=>add(outputs,'port_model',{portTag:tag}),
      input:(tag,v)=>add(inputs,'port_model',{portTag:tag,defaultValue:{type:0,value:v}})
    };
  }
  function wire(src,a,dst,b){
    add(root,'connection_model',{fromPatch:src.n.id,fromPort:a.id,toPatch:dst.n.id,toPort:b.id});
  }
  const finder=op('bodyFinder'),select=op('bodySelect'),arm=op('bodyRightArm2D'),split=op('group.shaderVectorUnpack');
  wire(finder,finder.output(100),select,select.input(1,''));
  const index=select.input(2,0);
  root.properties_json=JSON.stringify({valuesMap:{[index.id]:{type:5,value:slot}}});
  wire(select,select.output(100),arm,arm.input(1,''));
  const wrist=arm.output(102),count=finder.output(101);
  wire(arm,wrist,split,split.input(1,[0,0]));
  const smooth=op('expSmoothScalar');
  wire(split,split.output(100),smooth,smooth.input(1,0));
  smooth.input(2,75);
  const output=smooth.output(100);
  const g=new BodyGraph({nodes},root,390,844);
  const bind=n=>g.bind(g.ports.pins.get(n.id));
  return {g,xy:bind(wrist),count:bind(count),value:bind(output)};
}

test('saved Body Select index, display-point crop, lost body and backward seek',()=>{
  const {g,xy,count,value}=fixture(1);
  const data={fps:24,frames:[0,1,2,3].map(i=>{
    if(i===2)return [];
    const row=Array(48).fill(0);
    row[24+4]=2048+i*256;row[24+5]=1024;return row;
  })};
  g.seek(data,1);
  assert.deepEqual(xy(),[247.75,211]);
  assert.deepEqual(count(),[2]);
  const expected=195+52.75*(1-Math.exp(-1000/(24*75)));
  assert.ok(Math.abs(value()[0]-expected)<1e-6);
  g.seek(data,2);assert.deepEqual(count(),[0]);assert.ok(xy().every(Number.isNaN));
  g.seek(data,3);assert.equal(value()[0],xy()[0]);
  g.seek(data,1);assert.ok(Math.abs(value()[0]-expected)<1e-6);
});

test('frame stepping, direct seek and replay agree on the recorded dancer',()=>{
  const {g,xy,value}=fixture(),data=clips.get('Robot dance');
  g.seek(data,24);
  assert.deepEqual(xy(),[195+(1545/4096-.5)*844,1194/4096*844]);
  const a=value()[0];g.seek(data,94);const b=value()[0];assert.notEqual(a,b);
  g.reset();for(let i=0;i<=94;i++)g.seek(data,i);
  assert.equal(value()[0],b);
  g.seek(data,24);assert.equal(value()[0],a);
});

async function authorMotion(split){
  const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
  const {mainSourceScene}=await server.ssrLoadModule('/src/source-scene.ts');
  const {newSparkDocument}=await server.ssrLoadModule('/src/spark-authoring.ts');
  const {currentPatchProgram}=await server.ssrLoadModule('/src/current-patch-program.ts');
  const {insertPatch,connectVariadicMathInput,setVariadicMathValue}=await server.ssrLoadModule('/src/variadic-patch-authoring.ts');
  const {modernPatchPorts}=await server.ssrLoadModule('/src/patch-graph-view.ts');
  const {preferredMotion}=await server.ssrLoadModule('/src/simulation-motion.ts');
  const {bodyReadouts}=await server.ssrLoadModule('/src/body-ports.ts');
  const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
  const start=split?core.import(await readFile(split),'separate.arprojpkg'):newSparkDocument(core);
  const doc=split?Object.keys(start.source_documents).find(k=>k.endsWith('.patches')):'main.json';
  const vp=p=>currentPatchProgram(p,doc);
  const manifest=p=>JSON.parse(mainSourceScene(p).manifest.properties_json);
  const reopen=p=>{
    const saved=core.exportNative(p);
    return core.import(saved.bytes,'Saved.'+saved.extension);
  };
  let project=start,graph=vp(start).graphs[0]?.identifier??'';
  assert.equal(preferredMotion(start),undefined);
  if(split)assert.equal(graph,'');
  const ids=[];
  for(const name of ['bodyFinder','bodySelect','bodyRightArm2D','bodyLeftArm2D']){
    const added=insertPatch(core,project,doc,graph,'builtin.'+name,[270*ids.length,0]);
    project=added.project;
    const node=project.nodes.find(n=>n.id===added.select);
    ids.push(node.identifier);
    assert.ok(modernPatchPorts(project,node).every(port=>port.enabled));
    assert.equal(vp(project).graphs.length,1);
    graph=vp(project).graphs[0].identifier;
    assert.equal(preferredMotion(project),'body');
  }
  assert.equal(vp(start).graphs.length,split?0:1);
  assert.deepEqual(manifest(reopen(project)),manifest(start),'unconnected patches alone do not enable tracking');
  assert.throws(()=>insertPatch(core,project,doc,'','builtin.bodyFinder',[0,0]),/already has patch data/);
  const wire=(a,b)=>connectVariadicMathInput(core,project,doc,graph,{fromPatch:ids[a],fromPort:'100',toPatch:ids[b],toPort:'1'});
  assert.throws(()=>wire(0,2),/compatible/);
  project=wire(0,1);project=wire(1,2);project=wire(1,3);
  assert.equal(wire(1,3),project);
  const frame=clips.get('Charleston').frames[24];
  const values=(p,row=frame)=>bodyReadouts(p,doc+'#/visual_programming@'+graph,row,390,844);
  const wrist=p=>values(p).get(ids[2]+'/102')?.map(Math.round);
  assert.deepEqual(wrist(project),[228,383]);
  assert.equal(values(project).size,7);
  assert.deepEqual([...values(project,[]).values()],[[0]]);
  const choose=v=>setVariadicMathValue(core,project,doc,graph,ids[1],'2',{t:'int',v});
  for(const v of [-1,0.5])assert.throws(()=>choose(v),/nonnegative integer/);
  assert.equal(wrist(choose(9)),undefined);
  const changed=choose(1);
  assert.deepEqual(wrist(changed),[-30,325]);
  assert.deepEqual(wrist(project),[228,383]);
  const opened=reopen(changed);
  assert.deepEqual(manifest(opened),{...manifest(start),effectUsesBodyTracking:true,effectUsesBodyTracking2DKeyPoints:true,bodyTrackingMinVersion:137});
  assert.deepEqual(manifest(reopen(opened)),manifest(opened));
  assert.deepEqual(manifest(reopen(start)),manifest(start),'saving a later state does not mutate undo history');
  assert.deepEqual(values(opened),values(changed));
  assert.equal(preferredMotion(opened),'body');
  assert.equal(vp(opened).connections.length,3);
  const removed=core.authorAsset(opened,{action:'disconnect_modern',document:doc,graph,to_patch:ids[2],to_port:'1'}).project;
  assert.equal(wrist(removed),undefined);
  assert.equal(values(removed).size,4);
}
test('a blank project can connect both arms, change dancer and reopen the saved graph',()=>authorMotion());

test('a body project exports moving attachments through all device profiles, independently of the editable copy',async()=>{
  const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
  const {bodyPositions}=await server.ssrLoadModule('/src/body-position.ts');
  const {compiledBodyPositions}=await server.ssrLoadModule('/src/compiled-body.ts');
  const {landmarkRoutes}=await server.ssrLoadModule('/src/compiled-landmarks.ts');
  const {compileLandmarks}=await server.ssrLoadModule('/src/landmark-export.ts');
  const {preferredMotion}=await server.ssrLoadModule('/src/simulation-motion.ts');
  const {currentPatchProgram}=await server.ssrLoadModule('/src/current-patch-program.ts');
  const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
  const base=core.import(await makeDanceProject(server,core),'Free motion.arproj');
  const edit=fn=>{
    const vp=structuredClone(currentPatchProgram(base,'main.json'));
    fn(vp);
    const edit={document:'main.json',pointer:'',properties_json:JSON.stringify({visual_programming:vp})};
    return core.import(new TextEncoder().encode(JSON.stringify({...base,edits:[...base.edits,edit]})));
  };
  const decode=b=>JSON.parse(strFromU8(b));
  const transform=p=>new Map(p.preview.nodes.map(n=>{const group=new Group();group.matrix.fromArray(n.local_matrix);return [n.id,group];}));
  async function check(p,index,leg){
    const original=core.exportNative(p);
    const out=await core.compileEffect(p);
    const files=unzipSync(out.bytes),header=decode(files['export.json']);
    for(const cap of ['bodyTracking','bodyTracking2DKeyPoints','visualShaders','componentEvaluation','variadicMath'])assert(header.capabilities.includes(cap),cap);
    const saved=unzipSync(files[header.files.project]);
    assert.deepEqual(saved[Object.keys(saved).find(n=>n.endsWith('.arproj'))],original.bytes);
    assert.deepEqual(core.exportNative(p).bytes,original.bytes);
    const sourceGroups=transform(p),source=bodyPositions(p,core,sourceGroups);
    assert(source);
    for(const profile of ['basic','pvr','etc']){
      const file=header.files[profile],pack=unzipSync(files[file]);
      const caps=decode(pack['manifest.json']).capabilities;
      assert.equal(caps.find(r=>r.name==='bodyTracking').config.minVersion,137);
      assert(caps.some(r=>r.name==='bodyTracking2DKeyPoints'));
      const rows=decode(pack['main.json']).children.find(n=>n.modelName==='components').children;
      const ids=landmarkRoutes(rows,{width:390,height:844}).map(r=>r.id);
      assert.equal(ids.length,2);assert.equal(landmarkRoutes(rows).length,0);
      const compiled=core.import(files[file],file);
      assert.equal(preferredMotion(compiled),'body');
      const groups=transform(compiled);
      const motion=compiledBodyPositions(compiled,groups);
      assert.equal(motion?.count,2);
      const objects=(p,g)=>ids.map(id=>g.get(p.nodes.find(n=>n.identifier===id).id));
      const originals=objects(p,sourceGroups),actual=objects(compiled,groups);
      const initial=actual.map(g=>g.matrix.clone());
      const frames=clips.get(index?'Charleston':'Robot dance').frames;
      for(const frame of [24,94,-1,24]){
        const row=frames[frame]??[];
        source.seek(row,390,844);motion.seek(row,390,844);
        for(let i=0;i<2;i++){
          assert.equal(actual[i].visible,row.length>index*24);
          assert.equal(actual[i].visible,originals[i].visible);
          if(actual[i].visible){
            for(let axis=12;axis<15;axis++)assert(Math.abs(actual[i].matrix.elements[axis]-originals[i].matrix.elements[axis])<1e-6);
          }
        }
        if(frame===24){
          const offset=index*24+(leg?16:4);
          const expected=(row[offset]/4096-.5)*844*.0006352211768028296;
          assert(Math.abs(actual[0].matrix.elements[12]-expected)<1e-6);
        }
      }
      motion.reset();assert(actual.every((g,i)=>g.matrix.equals(initial[i])));
      const swizzle=rows.find(r=>r.type==='builtin.constantStringSignal');
      swizzle.parameters='{"value":"z"}';
      assert.equal(landmarkRoutes(rows,{width:1,height:1}).length,1);
    }
  }
  await check(base,0,false);
  const spare=vp=>{
    const id='template_patch_model:1-'+crypto.randomUUID();
    vp.graphs[0].subpatches.push(id);
    vp.patches.push({identifier:id,modelName:'template_patch_model',name:'Multiply',position:[40,120],
      templateId:'builtin.variadicMathMul',variantInfo:0,variadicInfo:{input:2},values:[]});
  };
  await check(edit(vp=>{
    spare(vp);
    for(const patch of vp.patches)if(patch.variantInfo===0)patch.variantInfo='float';
  }),0,false);
  await check(edit(vp=>{
    for(const q of vp.patches){
      if(q.templateId==='builtin.bodySelect')q.values=[{port:'2',value:{t:'int',v:1}}];
      if(q.templateId?.endsWith('Arm2D'))q.templateId=q.templateId.replace('Arm2D','Leg2D');
    }
  }),1,true);
  for(const mutate of [
    vp=>{spare(vp);vp.patches.at(-1).templateId='builtin.unknown';},
    vp=>{spare(vp);vp.connections.push({...vp.connections[0],toPatch:vp.patches.at(-1).identifier});},
    vp=>vp.patches.find(p=>p.templateId==='builtin.bodySelect').values.push({port:'2',value:{t:'int',v:-1}}),
    vp=>vp.connections.push(vp.connections[0]),
    vp=>vp.connections[2].fromPort='103',
    vp=>vp.patches.find(p=>p.templateId==='builtin.group.shaderVectorUnpack').variantInfo=14,
    vp=>vp.connections[2].fromPatch=vp.connections[2].toPatch
  ])assert.equal(await compileLandmarks(core,edit(mutate)),undefined);
});
test('compiling an older body graph repairs its embedded source and profiles without rewriting the input',async()=>{
  const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
  const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
  const decode=bytes=>JSON.parse(strFromU8(bytes));
  const entries=unzipSync(await makeDanceProject(server,core));
  const root=decode(entries['main.json']);
  const manifest=document=>document.children.find(child=>child.modelName==='manifest');
  Object.assign(manifest(root),{bodyTrackingMinVersion:101,effectUsesBodyTracking:false,effectUsesBodyTracking2DKeyPoints:false});
  entries['main.json']=strToU8(JSON.stringify(root));
  const project=core.import(zipSync(entries),'Earlier.arproj');
  const exported=unzipSync((await core.compileEffect(project)).bytes);
  const header=decode(exported['export.json']);
  const editable=unzipSync(exported[header.files.project]);
  const embedded=Object.keys(editable).find(name=>name.endsWith('.arproj'));
  const repaired=manifest(decode(unzipSync(editable[embedded])['main.json']));
  assert.equal(repaired.bodyTrackingMinVersion,137);
  assert.equal(repaired.effectUsesBodyTracking,true);
  assert.equal(repaired.effectUsesBodyTracking2DKeyPoints,true);
  for(const profile of ['basic','pvr','etc']){
    const capabilities=decode(unzipSync(exported[header.files[profile]])['manifest.json']).capabilities;
    assert.equal(capabilities.find(entry=>entry.name==='bodyTracking').config.minVersion,137);
    assert.ok(capabilities.some(entry=>entry.name==='bodyTracking2DKeyPoints'));
  }
  assert.deepEqual(unzipSync(core.exportNative(project).bytes)['main.json'],entries['main.json']);
});

test('saved Unpack, arithmetic, Pack and 3D Position drive both sides after a native save and reopen',async()=>{
  const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
  const {bodyPositions}=await server.ssrLoadModule('/src/body-position.ts');
  const {currentPatchProgram}=await server.ssrLoadModule('/src/current-patch-program.ts');
  const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
  const project=core.import(await makeDanceProject(server,core),'Untitled.arproj');
  const vp=currentPatchProgram(project,'main.json');
  const run=(p)=>{
    for(const n of p.nodes)n.name='item '+n.id;
    const groups=new Map(p.preview.nodes.map(n=>{const g=new Group();g.matrix.fromArray(n.local_matrix);return [n.id,g];}));
    const motion=bodyPositions(p,core,groups);assert.ok(motion);
    const props=p.preview.nodes.filter(n=>n.model==='sceneObject').map(n=>groups.get(n.id));
    const sample=i=>{
      motion.seek(clips.get('Robot dance').frames[i],390,844);
      return props.map(g=>g.matrix.elements.slice(12,15));
    };
    const original=props.map(g=>g.matrix.clone());
    const a=sample(24),b=sample(94);
    assert.notDeepEqual(a,b);
    assert.deepEqual(sample(24),a);
    motion.seek([],390,844);
    assert.ok(props.every(v=>!v.visible));
    assert.deepEqual(sample(94),b);
    assert.ok(props.every(v=>v.visible));
    motion.reset();
    assert.ok(props.every((g,i)=>g.matrix.equals(original[i])));
    return a;
  };
  const before=run(project);
  // The previous track placed the left wrist above the head at this instant.
  // Compare to the independent mirrored pose measurement and require that
  // the marker stays below its elbow across the same short movement.
  const unit=.0006352211768028296*844;
  assert.ok(Math.abs(before[0][0]+.06583782)<1e-6);
  assert.ok(Math.abs(before[1][0]-(2719/4096-.5)*unit)<1e-6);
  assert.ok(Math.abs(before[1][1]-(.5-1709/4096)*unit)<1e-6);
  for(const sample of clips.get('Robot dance').frames.slice(22,31)){
    assert.ok(sample[11]>sample[9]);
    assert.ok(Math.hypot(sample[10]-sample[8],sample[11]-sample[9])<.16*4096);
  }
  const patch=vp.patches.find(p=>p.templateId==='builtin.bodyRightArm2D');
  const link=vp.connections.find(w=>w.fromPatch===patch.identifier);
  const graph=vp.graphs[0].identifier;
  const {connectVariadicMathInput}=await server.ssrLoadModule('/src/variadic-patch-authoring.ts');
  const edited=connectVariadicMathInput(core,project,'main.json',graph,{...link,fromPort:'101'});
  const saved=core.exportNative(edited);
  const after=run(core.import(saved.bytes,'Rewired.arproj'));
  assert.deepEqual(after[1],before[1]);
  assert.notDeepEqual(after[0],before[0]);
});
if(process.env.SPARKLE_SPLIT_PROJECT)test('add a first graph to an empty v181 companion, keeping the wiring after save',
  ()=>authorMotion(process.env.SPARKLE_SPLIT_PROJECT));

// Optional compatibility check with a separately obtained workshop package.
// No original project or model weights are bundled with these tests.
if(process.env.SPARKLE_BODY_PROJECT)test('editable workshop runs its saved transforms, material and timing after renaming',async()=>{
  const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
  const {BodyCanvas}=await server.ssrLoadModule('/src/body-canvas.ts');
  const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
  const project=core.import(await readFile(process.env.SPARKLE_BODY_PROJECT),'workshop.arprojpkg');
  const ns=project.preview.nodes;
  const groups=new Map(ns.map(n=>{const g=new Group();g.matrix.fromArray(n.local_matrix);return [n.id,g];}));
  for(const n of project.nodes)if(n.model==='plane'||n.model==='patch_model')n.name='row-'+n.id;
  const issues=[],canvas=BodyCanvas.load(project,core,groups,issues);
  const rect=project.nodes.find(n=>n.model==='rectangle_model');
  const mask=canvas.material(canvas.graph.records.get(JSON.parse(rect.properties_json).materialIdentifier));
  assert.ok(mask?.needsCamera);
  const overlays=canvas.overlays();
  assert.equal(overlays.length,4);
  assert.equal(canvas.positions.size,5);
  assert.equal(canvas.planes.size,5);
  const data=clips.get('Two-step');
  const sample=i=>{canvas.seek(data,i);return [...groups.values()].map(g=>g.matrix.toArray());};
  const a=sample(81),b=sample(94);
  assert.notDeepEqual(a,b);
  assert.deepEqual(sample(81),a);
  canvas.reset();
  for(const n of ns)assert.deepEqual(groups.get(n.id).matrix.toArray(),n.local_matrix);
  for(const p of canvas.materials)p.dispose();
  assert.deepEqual(issues,[]);
});
