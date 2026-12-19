import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Group} from 'three';
import {createServer} from 'vite';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const load=name=>server.ssrLoadModule('/src/'+name+'.ts');
const {CompatibilityCore}=await load('core');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const {blockPlaneSurface}=await load('block-plane');
const {mountAuthoredBlockMeshes}=await load('authored-block-instances');
const {PatchMaterial}=await load('patch-material');
const {modernInputs,editModernInput}=await load('modern-block-inputs');
const stock=async name=>core.import(await readFile('src/artwork/templates/'+name+'.arprojpkg'),name+'.arprojpkg');
const instance=p=>p.nodes.find(n=>n.model==='block_scene_model'&&n.name==='Dropshadow');
const field=(p,name)=>modernInputs(core,p,instance(p)).find(b=>b.name===name);
const edit=(p,name,value)=>editModernInput(core,p,field(p,name),value).project;
function mount(project){
  const groups=new Map(project.preview.nodes.map(n=>[n.id,new Group()]));
  const errors=[],planes=[];
  const meshes=mountAuthoredBlockMeshes(project,core,groups,errors,planes);
  assert.deepEqual(errors,[]);
  assert.equal(planes.length,1);
  const [plane]=planes;
  assert.equal(plane.instance,instance(project).id);
  assert.equal(plane.group.parent.parent,groups.get(plane.instance));
  assert.equal(plane.group.userData.sourceId,plane.instance);
  assert.ok(!meshes.some(mesh=>mesh.node.id===plane.node.id));
  return plane;
}
function inspect(project){
  const plane=mount(project);
  const {width,height,source,program,opacity}=blockPlaneSurface(core,plane);
  assert.equal(width,.1);assert.equal(height,.1);
  assert.equal(opacity,1);assert.equal(source.blend_mode,'alpha');
  const terms=program.terms;
  const component=(op,i)=>terms[terms.find(t=>t.op===op).args[i]];
  assert.equal(terms[program.output].op,'mix');
  assert.equal(component('mix',0).op,'constant');
  assert.equal(component('smoothStep',0).op,'ifElse');
  assert.equal(component('ifElse',1).op,'sdfCircle');
  assert.equal(component('ifElse',2).op,'sdfRectangle');
  const condition=component('ifElse',0);
  assert.equal(condition.op,'equal');
  const square=terms[condition.args[0]].values[0];
  const tint=component('swizzle',0).values;
  return {plane,program,square,tint,alpha:component('pack',3)};
}
test('a v95 block plane in a modern host follows the actual animated output and a backwards seek',async()=>{
  const p=await stock('2dstickers');
  const {plane,program,square,alpha}=inspect(p);
  assert.equal(square,0);
  assert.ok(field(p,'Shadow Opacity').locked);
  assert.equal(alpha.op,'blockScalar');
  const patch=new PatchMaterial(core,plane.project,program,1);
  await patch.ready;
  for(const [seconds,expected] of [[0,.39],[.5,.49],[1,.59],[2,.39],[.5,.49]]){
    patch.signals.step(seconds);
    const opacity=patch.signals.uniforms.get(program.terms.indexOf(alpha)).value;
    assert.ok(Math.abs(opacity-expected)<1e-6,seconds+'s gave '+opacity);
  }
  patch.dispose();
  const changed=edit(p,'Shadow Square',true);
  assert.equal(inspect(changed).square,1);
  assert.equal(inspect(p).square,0);
});
test('edited block color, shape and opacity survive a package round trip without changing the definition',async()=>{
  const original=await stock('3dstickers');
  const initial=inspect(original);
  assert.deepEqual(initial.alpha.values,[.5]);
  const color=[.9,.1,.35,1];
  const p=edit(edit(edit(original,'Shadow Color',color),'Shadow Square',true),'Shadow Opacity',.875);
  const reopened=core.import(core.exportNative(p).bytes,'Saved.arprojpkg');
  for(const current of [p,reopened]){
    const result=inspect(current);
    assert.equal(result.square,1);
    assert.deepEqual(result.tint,color);
    assert.deepEqual(result.alpha.values,[.875]);
    assert.equal(result.plane.project.source_sha256,initial.plane.project.source_sha256);
  }
  assert.equal(inspect(original).square,0);
});
test('an invalid connection never silently substitutes the local opacity default',async()=>{
  const p=await stock('2dstickers');
  const host=instance(p),root=p.nodes.find(n=>n.model==='document'&&!n.pointer);
  const doc=JSON.parse(root.properties_json),graph=doc.visual_programming;
  const sink=graph.patches.find(n=>n.modelName==='block_input_patch_model'&&n.object===host.identifier);
  const wire=graph.connections.find(w=>w.toPatch===sink.identifier);
  wire.toPort=String(BigInt(wire.toPort)+1n);
  root.properties_json=JSON.stringify(doc);
  assert.throws(()=>blockPlaneSurface(core,mount(p)),/Missing or ambiguous input/);
});
