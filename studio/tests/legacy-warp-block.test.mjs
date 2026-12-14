import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {bindWarpConstants,commentsOnly}=await server.ssrLoadModule('/src/legacy-warp-block.ts');
function setup(){
 let count=0;
 const node=(modelName,props={},...children)=>({modelName,identifier:'row'+count++,...props,children});
 const list=(kind,...rows)=>node(kind,{},...rows);
 const group=(n,key)=>n.children.find(c=>c.modelName===key).children;
 const patch=(prototype,dataModelIdentifier)=>node('patch_model',{prototype,dataModelIdentifier},list('patches_model'),
  list('connections_model'),list('patch_input_ports_model'),list('patch_output_ports_model'));
 const append=(owner,...nodes)=>group(owner,'patches_model').push(...nodes);
 function connect(owner,a,b,from,to,type,internalIn=false,internalOut=false){
  const pin=portTag=>node('port_model',{portTag,defaultValue:{type}});
  const x=pin(from),y=pin(to);
  group(a,internalIn?'patch_input_ports_model':'patch_output_ports_model').push(x);
  group(b,internalOut?'patch_output_ports_model':'patch_input_ports_model').push(y);
  group(owner,'connections_model').push(node('connection_model',{fromPatch:a.identifier,fromPort:x.identifier,toPatch:b.identifier,toPort:y.identifier}));
 }
 const graph=root=>node('patch_graph_model',{valuesMap:{}},root);
 const inner=patch(),outer=patch(),source=graph(outer),definition=graph(inner);
 const doc=list('document',list('patch_graphs_model',source)),block=list('document',list('patch_graphs_model',definition));
 const host=list('block_scene_object_model',list('block_inputs_model'),list('block_outputs_model'));
 const root=list('block_root_object_model',list('block_inputs_model'),list('block_outputs_model'));
 const shape=node('blendShape',{name:'internal name',weight:0}),warp=list('facehigh',list('blend_shapes_model',shape)),retouch=node('facehigh');
 const hub=patch(undefined,root.identifier);
 hub.propertyIdentifier='blockInputInside';
 append(inner,hub);
 const scalar=patch('builtin.blendshape.weight',shape.identifier);
 const show=patch('builtin.group.sceneObjectVisible',retouch.identifier);
 const visible=patch('builtin.group.input',retouch.identifier),invert=patch('builtin.negation',retouch.identifier);
 const hidden=patch('builtin.sceneObjectHidden',retouch.identifier);
 append(show,visible,invert,hidden);
 connect(show,visible,invert,'2','1',4);connect(show,invert,hidden,'100','100',4);
 for(const [type,portTag,current,target]of [[0,'-5894771199159447154',-.265,scalar],[4,'-5894771199159447153',false,show]]){
  const value={type,value:current};
  const control=node('block_port_model',{portTag,defaultValue:value});
  const override=node('block_port_model',{name:'different label',portTag,sourceIdentifier:control.identifier,customValue:value});
  group(host,'block_inputs_model').push(override);group(root,'block_inputs_model').push(control);
  const outside=patch('builtin.blockInputOutside',override.identifier),inside=patch('builtin.blockInputInside',control.identifier);
  append(outer,outside);append(inner,inside,target);
  for(const [p,owner]of [[outside,source],[inside,definition]]){
   const pin=node('port_model',{portTag:'1'});group(p,'patch_input_ports_model').push(pin);
   owner.valuesMap[pin.identifier]={type:6,value:p.dataModelIdentifier};
  }
  const pin=node('port_model',{portTag:'100'});
  group(outside,'patch_input_ports_model').push(pin);
  source.valuesMap[pin.identifier]={...value};
  const input=patch('builtin.group.input'),output=patch('builtin.group.output');
  append(hub,input,output);
  connect(inner,inside,hub,'100',portTag,type);
  // The interior edges reuse the group sockets present outside the group.
  connect(hub,hub,input,portTag,portTag,type,true);
  const inputPins=group(hub,'patch_input_ports_model');inputPins.pop();
  group(hub,'connections_model').at(-1).fromPort=inputPins.at(-1).identifier;
  connect(hub,input,output,portTag,portTag,type);
  connect(inner,hub,target,portTag,type===4?'101':'2',type);
  connect(hub,output,hub,portTag,portTag,type,false,true);
  const outputPins=group(hub,'patch_output_ports_model');outputPins.pop();
  group(hub,'connections_model').at(-1).toPort=outputPins.at(-1).identifier;
 }
 connect(show,show,visible,'101','1',4,true);
 const socket=group(show,'patch_input_ports_model');
 socket.pop();group(show,'connections_model').at(-1).fromPort=socket[0].identifier;
 return {apply:()=>bindWarpConstants(doc,host,block,root,warp,retouch),shape,retouch,inner,outer,source,hub,invert,scalar,group,host};
}
test('Signed 64-bit tags, nested pass-throughs and the negated retouch switch use identifiers',()=>{
 const s=setup();
 s.apply();
 assert.equal(s.shape.weight,-.265);
 assert.equal(s.retouch.hidden,true);
});
test('Changed wires, mismatched saved values and unsupported computations cannot become fixed weights',()=>{
 for(const alter of [
  s=>s.group(s.hub,'connections_model')[0].fromPort='unknown',
  s=>s.group(s.host,'block_inputs_model')[0].portTag='-5894771199159447153',
  s=>Object.values(s.source.valuesMap).find(row=>row.type===0).value=0,
  s=>s.scalar.dataModelIdentifier='wrong',
  s=>s.invert.prototype='not a negation',
  s=>s.group(s.outer,'connections_model').push({modelName:'connection_model'}),
 ]){
  const s=setup();alter(s);assert.throws(s.apply,/Unsupported camera block/);
 }
});
test('Comments are preserved, active scripts cannot be silently omitted',()=>{
 assert(commentsOnly('/** terms */ // license \r\n /* */'));
 assert(!commentsOnly('/*a*/ script() /*b*/'));
 assert(!commentsOnly('//a\u2028foo'));
 assert(!commentsOnly('/*oops'));
});
