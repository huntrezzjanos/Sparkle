import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {transformOptions,editLocalTransform,openTransformPatch}=await server.ssrLoadModule('/src/transform-patches.ts');
const node=(model,id,parent,props={})=>({id,identifier:id,document:'sample',model,parent,properties_json:JSON.stringify(props)});
function graph(){
 const transform={x:0,y:0,z:0,sx:1,sy:1,sz:1,rx:0,ry:0,rz:0};
 const plane=node('plane','prop',null,{transform});
 const group=node('patch_model','graph',null);
 const target=node('patch_model','scale','patches',{prototype:'builtin.group.scale',dataModelIdentifier:'prop',propertyIdentifier:'scale'});
 const nodes=[plane,group,node('patches_model','patches','graph'),node('connections_model','edges','graph'),target,
  node('patch_input_ports_model','ports','scale'),node('port_model','scaleSignal','ports',{portTag:101}),
  node('connection_model','link','edges',{toPatch:'scale',toPort:'scaleSignal',fromPatch:'multiply',fromPort:'calc'})];
 return {plane,transform,project:{nodes,preview:{},versions:[73]}};
}
test('a connected legacy port opens its group and blocks edits on that vector alone',()=>{
 const {project,plane,transform}=graph();
 assert.deepEqual([...transformOptions(project,plane).keys()],['scale']);
 const entry=openTransformPatch({},project,plane,'scale');
 assert.equal(entry.select,'scale');
 assert.equal(entry.key,'graph');
 const core={edit:(_p,_id,v)=>JSON.parse(v)};
 assert.throws(()=>editLocalTransform(core,project,plane.id,{transform:{...transform,sx:5}}),/Disconnect/);
 assert.equal(editLocalTransform(core,project,plane.id,{transform:{...transform,rz:3}}).transform.rz,3);
});
test('unrelated targets, internal forwards and same IDs in another document cannot lock the Inspector',()=>{
 for(const change of [{toPatch:'another',toPort:'scaleSignal'},{toPatch:'scale',toPort:'101'},{toPatch:'nested',fromPatch:'scale',fromPort:'scaleSignal'},null]){
  const {project,plane}=graph(),link=project.nodes.at(-1);
  if(change)link.properties_json=JSON.stringify(change);else link.document='block';
  assert.equal(transformOptions(project,plane).size,0);
 }
});
