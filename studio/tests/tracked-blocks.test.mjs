import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {Group,Vector3} from 'three';
import {unzipSync,strFromU8} from 'fflate';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const load=name=>server.ssrLoadModule('/src/'+name+'.ts');
const {CompatibilityCore}=await load('core'),{AssetLibrary}=await load('assets');
const {mountAuthoredBlockMeshes}=await load('authored-block-instances');
const {mountTrackedBlocks}=await load('tracked-blocks/index');
const {editModernInput,modernInputs}=await load('modern-block-inputs');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const source=core.import(await readFile('src/artwork/templates/makeup.arprojpkg'),'makeup.arprojpkg');

function eyes(lift){
  const positions=new Array(1293*3).fill(0);
  for(const [i,base]of [74,616].entries()){
    const x=i ? .035:-.035,dx=i?-.015:.015;
    positions[base*3]=x-dx;
    positions[(base+45)*3]=x+dx;
    positions[(base+82)*3]=x;positions[(base+82)*3+1]=i ? .012:lift;
    positions[(base+86)*3]=x;
  }
  return {positions,matrix:[1,0,0,0,0,-1,0,0,0,0,-1,0,0,0,0,1]};
}

async function mount(project){
  const hosts=new Map(project.preview.nodes.map(n=>[n.id,new Group()]));
  for(const host of hosts.values())host.renderOrder=7;
  const errors=[],rigs=[];
  const mounted=mountAuthoredBlockMeshes(project,core,hosts,errors);
  assert.deepEqual(errors,[]);
  const orders=new Map([...hosts.keys()].map(id=>[id,2]));
  await mountTrackedBlocks(core,project,new AssetLibrary(core),mounted,hosts,orders,128,()=>true,r=>rigs.push(r));
  assert.equal(rigs.length,1);
  const [rig]=rigs,surfaces=[];
  assert.equal(rig.root.visible,false);
  assert.equal(rig.root.parent,hosts.get(rig.id));
  assert.equal(rig.triangles,128);
  rig.root.traverse(node=>{if(node.isSkinnedMesh)surfaces.push(node);});
  assert.equal(surfaces.length,2);
  for(const mesh of surfaces){
    assert.equal(mesh.renderOrder,256);
    assert.equal(mesh.parent.renderOrder,7);
    assert.equal(mesh.geometry.getAttribute('skinWeight').count,45);
    assert.equal(mesh.skeleton.bones.length,3);
    assert.equal(mesh.material.map.image.width,512);
    assert.equal(mesh.material.map.image.height,512);
    assert.ok(mesh.material.map.image.data.some((v,i)=>i%4===3&&v>0));
  }
  const sample=height=>{
    assert.equal(rig.update(eyes(height)),54);
    assert.equal(rig.root.visible,true);
    rig.root.updateWorldMatrix(true,true);
    return surfaces.map(mesh=>{
      mesh.skeleton.update();
      const vertex=new Vector3();
      return Array.from({length:45},(_,index)=>mesh.getVertexPosition(index,vertex).toArray());
    });
  };
  return {rig,surfaces,sample};
}
function teardown(rig){
  assert.equal(rig.update(null),0);
  assert.equal(rig.root.visible,false);
  rig.dispose();assert.equal(rig.root.parent,null);
}
test('only the moving eyelid deforms its weighted skin, seeks repeat exactly, loss hides both eyes',async()=>{
  const {rig,sample,surfaces}=await mount(source);
  const a=sample(.012),b=sample(.002);
  assert.notDeepEqual(a[0],b[0]);assert.deepEqual(a[1],b[1]);
  assert.deepEqual(a,sample(.012));
  assert.deepEqual(surfaces.map(s=>s.material.opacity),[.9,.9]);
  teardown(rig);
});
test('saved sibling block controls drive opacity and length after reopening',async()=>{
  let p=source;
  for(const [name,v] of [['Eyelashes Opacity',.45],['Eyelashes Length',1.5]]){
    const host=p.nodes.find(n=>n.model==='block_scene_model'&&n.name==='makeup');
    const input=modernInputs(core,p,host).find(b=>b.name===name);
    p=editModernInput(core,p,input,v).project;
  }
  const {rig,surfaces,sample}=await mount(core.import(core.exportNative(p).bytes,'edited.arprojpkg'));
  sample(.008);
  for(const mesh of surfaces){
    assert.equal(mesh.material.opacity,.45);
    for(const bone of mesh.skeleton.bones)assert.equal(bone.scale.z,1.5);
  }
  teardown(rig);
});
if(process.env.SPARKLE_LASH_EXPORT)test('fresh device archive poses both skins like its embedded editable source',async()=>{
  const files=unzipSync(await readFile(process.env.SPARKLE_LASH_EXPORT));
  const paths=JSON.parse(strFromU8(files['export.json'])).files;
  const saved=await mount(core.import(files[paths.project],'edited.arprojpkg'));
  const expected=[saved.sample(.012),saved.sample(.002)];
  teardown(saved.rig);
  for(const name of ['basic','etc','pvr']){
    const device=await mount(core.import(files[paths[name]],paths[name]));
    assert.deepEqual([device.sample(.012),device.sample(.002)],expected);
    teardown(device.rig);
  }
});
