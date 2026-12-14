import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {writeDeviceTransforms}=await server.ssrLoadModule('/src/device-transform.ts');

const enc=new TextEncoder(),dec=new TextDecoder();
const encode=o=>enc.encode('\ufeff'+JSON.stringify(o).replace('"sortKey":0','"sortKey":18446744073709551615'));
const decode=b=>JSON.parse(dec.decode(b));
const scene=(children,components=[])=>({modelName:'document',version:30,format:'fbfx',children:[
  {modelName:'components',children:components},{modelName:'scene',sortKey:0,children}
]});
const transform={x:0,y:0,z:0,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1};
const row=(modelName,identifier='node:1')=>({identifier,modelName,name:'My node',transform:{...transform},hidden:false});
const edit=(before,t={},other={})=>({identifier:before.identifier,before,after:{...before,transform:{...before.transform,...t},...other}});
const device=(modelName,props={})=>({modelName,name:'My node',identifier:'node:1',...props});
const local={modelName:'transform'};
const modern=device('handtracker',{transform:local});
const legacy=device('sceneObject',{children:[local]});
const change=(b,...edits)=>decode(writeDeviceTransforms(encode(b),edits)).children[1].children[0];

test('v181 tracked parent preserves local child transforms, IDs and 64-bit fields through hide and restore',()=>{
  const child=device('plane',{identifier:'child:1',transform:{...local,scaleX:2}});
  const sample=encode(scene([{...modern,children:[child]}]));
  const change=edit(row('handtracker'),{x:.07,sy:2,rz:-1.22},{hidden:true});
  const result=writeDeviceTransforms(sample,[change]);
  assert.deepEqual(result.slice(0,3),new Uint8Array([239,187,191]));
  assert.ok(dec.decode(result).includes('18446744073709551615'));
  const o=decode(result).children[1].children[0];
  assert.deepEqual(o.children,[child]);
  assert.equal(o.hidden,true);
  assert.deepEqual(o.transform,{...local,x:Math.fround(.07),scaleY:2,rotationZ:Math.fround(-1.22)});
  const restored=writeDeviceTransforms(result,[{identifier:change.identifier,before:change.after,after:change.before}]);
  assert.deepEqual(decode(restored),decode(sample));
  assert.equal(writeDeviceTransforms(sample,[edit(change.before)]),sample);
});

test('v68–84 collapsed model roots, plane tracking, 2D text and audio use anonymous child transforms',()=>{
 for(const [source,runtime] of [['3_d_object_instance_model','sceneObject'],['plane_tracker_model','planeTracker'],
                               ['2_d_text_model','planarText'],['audiosource','audioSource']]){
    const properties=row(source);
    properties.transform.x=22;
    const input=scene([device(runtime,{hidden:false,children:[{...local,X:22}]})]);
    const next=change(input,edit(properties,{x:0,y:-13,rz:.2,sx:2},{hidden:true}));
    assert.deepEqual(next.children,[{...local,Y:-13,rotationZ:Math.fround(.2),scaleX:2}]);
    assert.equal(next.hidden,true);
 }
});

test('mixed edits are atomic and hidden omission does not disturb nearby transformed nodes',()=>{
  const parent=row('handtracker'),old=row('2_d_text_model','nested:2');
  old.hidden=true;
  const child=device('planarText',{identifier:'nested:2',hidden:true,children:[local]});
  const input=scene([{...modern,children:[child]}]);
  const result=change(input,edit(parent,{sy:5}),edit(old,{z:2},{hidden:false}));
  assert.equal(result.transform.scaleY,5);
  assert.equal(result.children[0].children[0].Z,2);
  assert.equal('hidden' in result.children[0],false);
});

test('bound transform and visibility writes reject only the controlled property',()=>{
  const parent={modelName:'sceneObject',name:'Device',children:[legacy]};
  const old=row('3_d_object_instance_model');
  const components=[
    {modelName:'component',type:'builtin.sceneObjectPositionX',parameters:JSON.stringify({names:['Device','My node']})},
    {modelName:'component',type:'builtin.sceneObjectHidden',parameters:JSON.stringify({identifier:old.identifier})}
  ];
  const input=scene([parent],components);
  assert.throws(()=>change(input,edit(old,{x:.2})),/patch controls PositionX/);
  assert.throws(()=>change(input,edit(old,{},{hidden:true})),/patch controls Hidden/);
  assert.equal(change(input,edit(old,{rz:1})).children[0].children[0].rotationZ,1);
});

test('unexpected layouts, unsupported properties, stale sources and baked descendants are rejected',()=>{
 const before=row('handtracker'),move=edit(before,{ry:.7});
 for(const record of [
  {...modern,transform:{...local,x:.4}},{...modern,hidden:true},
  {...modern,transform:{...local,Y:.3}},{...modern,children:[local]},
  {...modern,children:[{modelName:'mesh',globalTransform:local}]},{...modern,identifier:'other'},
  {...modern,modelName:'sceneObject'},{...modern,name:'Renamed'}
 ])assert.throws(()=>change(scene([record]),move));
 assert.throws(()=>change(scene([modern,modern]),move));
 assert.throws(()=>change({...scene([modern]),version:31},move));
 assert.throws(()=>change(scene([modern]),move,move));
 assert.throws(()=>change(scene([modern]),edit(before,{sz:Infinity})));
 assert.throws(()=>change(scene([modern]),edit(before,{foo:1})));
 assert.throws(()=>change(scene([modern]),edit(before,{x:.4},{physicsEnabled:true})));
});
