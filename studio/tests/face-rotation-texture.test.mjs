import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {Matrix4,Euler,Mesh,MeshBasicMaterial,PlaneGeometry,Object3D} from 'three';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {CompiledScreenGraph}=await server.ssrLoadModule('/src/compiled-screen-program.ts');
const {surfacePatchPlayback}=await server.ssrLoadModule('/src/surface-patch-playback.ts');
function graph(slot=0){
 const children=[];
 const add=(identifier,type,inputs={},parameters={})=>{
  children.push({modelName:'component',identifier,type:'builtin.'+type,parameters:JSON.stringify(parameters),
   inputs:Object.entries(inputs).map(([name,[componentIdentifier,portName]])=>({name,connection:{componentIdentifier,portName}}))});
 };
 add('tracker','faceTracker');
 add('index','constantScalarSignal',{},{value:slot});
 add('one','constantScalarSignal',{},{value:1});
 add('pick','facePicker',{faceIndex:['index','signal'],data:['tracker','data']});
 add('face','face',{face:['pick','face']});
 add('transform','transformSignal',{transform:['face','transform']});
 add('point','pointPack',{x:['transform','rotationX'],y:['transform','rotationY'],z:['transform','rotationZ']});
 add('channel','constantStringSignal',{},{value:'y'});
 add('swizzle','shaders.vectorSwizzler',{in0:['point','point'],in1:['channel','signal']});
 add('pack','vec4Pack',{x:['swizzle','out0'],y:['one','signal'],z:['one','signal'],w:['one','signal']});
 add('sink','shaders.diffuseTextureSlot',{in0:['pack','vec4']},{materialId:'paint',textureSlotName:'diffuseTexture'});
 return {children};
}
test('material rotation inputs require a tracked surface and an explicit first-face path',()=>{
 assert.throws(()=>new CompiledScreenGraph(graph()).material('paint'),/transform signal/);
 assert.throws(()=>new CompiledScreenGraph(graph(1)).material('paint',false,true),/first tracked face/);
 const {terms}=new CompiledScreenGraph(graph()).material('paint',false,true);
 assert.deepEqual(terms.filter(t=>t.op==='faceRotation').map(t=>t.key),['x','y','z']);
 assert.ok(terms.some(t=>t.op==='pack'&&t.width===3));
});
test('pose uniforms track signed Euler radians independently on a material and clear on face loss',async()=>{
 const obj=new Object3D(),mesh=new Mesh(new PlaneGeometry(),new MeshBasicMaterial());
 obj.add(mesh);
 const project={package:{},source_documents:{d:{original_json:JSON.stringify(graph())}},nodes:[
  {id:'p',properties_json:'{"materialIdentifier":"paint"}'},{id:'m',identifier:'paint',model:'defaultMaterial',properties_json:'{}'}],
  preview:{compiled_document:'d',nodes:[{id:'p',name:'Plane',model:'plane',material_ids:['paint']}],materials:{paint:{source_node_id:'m'}}}};
 const errors=[];
 const play=surfacePatchPlayback(project,{},new Map([['p',obj]]),errors);
 assert.deepEqual(errors,[]);assert.ok(play);await play.ready;
 const shader={vertexShader:'#include <uv_vertex>',fragmentShader:'#include <map_fragment>',uniforms:{}};
 mesh.material.onBeforeCompile(shader,{});
 const uniforms=Object.keys(shader.uniforms).filter(n=>n.startsWith('signal')).map(n=>shader.uniforms[n]);
 assert.equal(uniforms.length,3);
 const axes=new Matrix4().makeScale(1,-1,-1);
 for(const values of [[.21,-.48,.31],[-.57,.05,-.82]]){
  const m=new Matrix4().makeRotationFromEuler(new Euler(...values,'ZYX')).premultiply(axes);
  play.facePose(m.toArray());
  for(let i=0;i<3;i++)assert.ok(Math.abs(uniforms[i].value-values[i])<1e-6);
 }
 play.facePose();assert.deepEqual(uniforms.map(u=>u.value),[0,0,0]);
 play.dispose();mesh.material.dispose();mesh.geometry.dispose();
});
