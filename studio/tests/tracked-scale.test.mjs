import {after,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Group,Vector3,Quaternion} from 'three';
import {createServer} from 'vite';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const {facePositionPatches,applyFacePositions}=await server.ssrLoadModule('/src/face-position-patches.ts');
const {mountAuthoredBlockMeshes}=await server.ssrLoadModule('/src/authored-block-instances.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));

async function setup(name){
  const project=core.import(await readFile('src/artwork/templates/'+name+'.arprojpkg'),name+'.arprojpkg');
  const groups=new Map(project.preview.nodes.map(n=>[n.id,new Group()]));
  const root=project.nodes.find(n=>n.model==='document'&&n.pointer==='');
  const graph=JSON.parse(root.properties_json).visual_programming;
  const sink=graph.patches.find(p=>p.objectProperty===2);
  const id=project.nodes.find(n=>n.identifier===sink.object).id;
  const object=groups.get(id);
  const q=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),0.35);
  object.matrix.compose(new Vector3(0.5,-0.25,0.1),q,new Vector3(2,3,4));
  return {project,groups,object,q,root,graph};
}
function pose(gap){
  const points=new Float32Array(1293*3);
  points[1264*3]=-1;points[1284*3]=1;
  points[3*3+1]=gap;
  return points;
}

for(const name of ['facedecoration','headdecoration','neckdecoration']){
  test(name+' reads mouth scale from the saved graph and respects its host layer',async()=>{
    const {project,groups,object,q}=await setup(name);
    const bindings=facePositionPatches(project,groups);
    assert.equal(bindings.filter(b=>b.object===object&&b.scale).length,1);
    for(const gap of [0,1,2,0]){
      applyFacePositions(bindings,pose(gap));
      const size=new Vector3(),rotation=new Quaternion(),position=new Vector3();
      object.matrix.decompose(position,rotation,size);
      const decrease=gap*0.05;
      assert.ok(size.distanceTo(new Vector3(1.15-decrease,1.1-decrease,1.1-decrease))<1e-8);
      assert.ok(rotation.angleTo(q)<1e-6);
      assert.deepEqual(position.toArray(),[0.5,-0.25,0.1]);
    }
    const last=object.matrix.clone();
    applyFacePositions(bindings,new Float32Array(1293*3));
    assert.ok(object.matrix.equals(last));
    for(const group of groups.values())group.renderOrder=7;
    const issues=[];
    const meshes=mountAuthoredBlockMeshes(project,core,groups,issues);
    assert.deepEqual(issues,[]);
    assert.ok(meshes.length>0);
    for(const mesh of meshes)assert.equal(mesh.group.renderOrder,groups.get(mesh.instance).renderOrder);
  });
}

test('edited values take effect, and ambiguous or cyclic scalar inputs never replace the original transform',async()=>{
  const {project,root,graph,groups,object}=await setup('facedecoration');
  const multiply=graph.patches.find(p=>p.templateId==='builtin.variadicMathMul');
  const rebuild=()=>{
    const properties_json=JSON.stringify({...JSON.parse(root.properties_json),visual_programming:graph});
    const nodes=project.nodes.map(n=>n===root?{...n,properties_json}:n);
    return facePositionPatches({...project,nodes},groups).filter(b=>b.object===object&&b.scale);
  };
  multiply.values.find(v=>v.port==='2').value.v=0.25;
  const bound=rebuild();
  assert.equal(bound.length,1);
  assert.deepEqual(bound[0].read(pose(2)),[1.15-0.25,1.1-0.25,1.1-0.25]);
  const input=graph.connections.find(c=>c.toPatch===multiply.identifier);
  graph.connections.push({...input});
  assert.equal(rebuild().length,0);
  graph.connections.pop();
  input.fromPatch=multiply.identifier;
  input.fromPort='100';
  assert.equal(rebuild().length,0);
});
