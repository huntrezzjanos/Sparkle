import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {zipSync,strToU8} from 'fflate';
import {createServer} from 'vite';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const load=name=>server.ssrLoadModule('/src/'+name+'.ts');
const {CompatibilityCore}=await load('core');
const {admitPassiveBlockMeshes:admit}=await load('passive-block-preview');
const {admitPackagedBlockSceneMeshes}=await load('block-scene-admit');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));

// Feed fbfx through the production reader. Test resource resolution here,
// not geometry decoding. The optional native export check below uses a GLB.
function fixture(){
  const doc=(children)=>({format:'fbfx',modelName:'document',version:30,cameraFar:50,cameraNear:0.01,
    cameraIdentifier:'camera',scriptingWorldUnit:'m',children});
  const group=(modelName,...children)=>({modelName,children});
  const object=(modelName,identifier,extra={},children=[])=>({modelName,identifier,name:'same name',children,transform:{modelName:'transform'},...extra});
  const instance=i=>object('blockSceneRoot','host'+i,{prototypeIdentifier:'proto',transform:{modelName:'transform',x:i}});
  const main=doc([group('blockPrototypes',{modelName:'blockPrototype',identifier:'proto',fileName:'block.json'}),
    object('scene','root',{},[object('camera','camera',{},[instance(1),instance(2)])])]);
  const block=doc([
    group('prefabs',{modelName:'gltf',identifier:'shape',fileName:'shape.glb'}),
    group('materials',{modelName:'defaultMaterial',identifier:'paint',opacity:0.6,blendMode:'alpha',lightingEnabled:true,
      shadingParams:{modelName:'materialLightingParams',diffuseFactor:33023}}),
    object('scene','subroot',{},[object('sceneObject','pivot',{transform:{modelName:'transform',y:1}},[
      object('mesh','mesh',{prefabIdentifier:'shape',surfaces:[{modelName:'surface',identifier:'surface',materialIdentifier:'paint',joints:[]}]})
    ])])
  ]);
  block.cameraIdentifier='';
  const json=d=>strToU8(JSON.stringify(d));
  return core.import(zipSync({'main.json':json(main),'block.json':json(block),'manifest.json':json({version:1,requiredSdkVersion:'171.0'}),'shape.glb':new Uint8Array([1])}),'Example.arfx');
}

test('two identical compiled prototypes retain distinct host transforms, pivots, RGB and opacity',()=>{
  const p=fixture(),mounted=structuredClone(p.compiled_instance_preview);
  assert.equal(p.preview.mesh_instances,0);
  assert.equal(admit(p),2);
  assert.equal(admit(p),0);
  assert.equal(p.preview.mesh_instances,2);
  const nodes=new Map(p.preview.nodes.map(n=>[n.id,n]));
  const meshes=p.preview.nodes.filter(n=>n.asset_locator);
  assert.equal(meshes.length,2);
  assert.notEqual(meshes[0].material_ids[0],meshes[1].material_ids[0]);
  for(const [i,n] of meshes.entries()){
    assert.equal(n.asset_locator,'shape.glb');
    const pivot=nodes.get(n.parent),root=nodes.get(pivot.parent),host=nodes.get(root.parent);
    assert.equal(root.model,'scene');
    assert.equal(host.model,'blockSceneRoot');
    assert.equal(host.local_matrix[12],i+1);
    assert.equal(pivot.local_matrix[13],1);
    const m=p.preview.materials[n.material_ids[0]];
    assert.deepEqual(m.color,[0,128/255,1,1]);
    assert.equal(m.opacity,.6);
    assert.equal(mounted.materials[n.material_ids[0]].color[3],0);
  }
  assert.deepEqual(p.compiled_instance_preview,mounted);
});

test('a cross-instance binding disqualifies only the broken mount without attaching a partial tree',()=>{
  const p=fixture();
  const [a,b]=p.compiled_instance_layout.references.filter(r=>r.kind==='material');
  a.target_resource_key=b.target_resource_key;
  assert.equal(admit(p),1);
  assert.ok(!p.preview.nodes.some(n=>n.id.startsWith('i1#')));
  assert.ok(p.preview.nodes.some(n=>n.id.startsWith('i2#')&&n.model==='mesh'));
});

test('dynamic or already expanded blocks are left for their own playback paths',()=>{
  const p=fixture(),doc=p.source_documents['block.json'];
  const raw=JSON.parse(doc.original_json);
  raw.children.push({modelName:'blockInputs',children:[{modelName:'vec4Input'}]});
  doc.original_json=JSON.stringify(raw);
  assert.equal(admit(p),0);
  assert.equal(p.preview.nodes.length,4);
  const q=fixture(),host=q.preview.nodes.find(n=>n.model==='blockSceneRoot');
  q.preview.nodes.push({...host,id:'inlined',parent:host.id,model:'sceneObject'});
  assert.equal(admit(q),1);
  assert.equal(q.preview.nodes.filter(n=>n.parent===host.id).length,1);
});

test('Studio block admission keeps repeated viewport builds idempotent',()=>{
  const p=fixture();
  admitPackagedBlockSceneMeshes(core,p);
  admitPackagedBlockSceneMeshes(core,p);
  assert.equal(p.preview.mesh_instances,2);
  assert.equal(p.preview.nodes.filter(n=>n.model==='mesh').length,2);
});

if(process.env.SPARKLE_PASSIVE_FILE)test('native v181 Bowtie export restores a packaged GLB with separate opacity',async()=>{
  const {openViewerFile}=await load('export-playback');
  const file=new File([await readFile(process.env.SPARKLE_PASSIVE_FILE)],'native.arexport');
  const {project:p}=await openViewerFile(core,file,()=>{});
  admitPackagedBlockSceneMeshes(core,p);
  const meshes=p.preview.nodes.filter(n=>n.asset_locator);
  assert.equal(meshes.length,1);
  const [n]=meshes,mat=p.preview.materials[n.material_ids[0]];
  assert.equal(mat.name,'Bowtie_Mat');
  assert.deepEqual(mat.color,[0,128/255,1,1]);
  assert.equal(mat.opacity,.6);
  const fileData=core.packageAssets(p.package,[n.asset_locator])[n.asset_locator];
  assert.equal(fileData.data_hex.slice(0,8),'676c5446');
});
