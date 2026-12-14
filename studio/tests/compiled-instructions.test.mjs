import {after,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {createServer} from 'vite';
import {unzipSync,strFromU8} from 'fflate';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {TapInstruction}=await server.ssrLoadModule('/src/tap-instruction.ts');
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const {legacyInstructionComponents}=await server.ssrLoadModule('/src/legacy-screen-program.ts');
const {indexLegacyPorts}=await server.ssrLoadModule('/src/legacy-ports.ts');
const {legacyPatchControls,setLegacyPatchControl}=await server.ssrLoadModule('/src/legacy-patch-controls.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));

const file=process.env.SPARKLE_INSTRUCTION_SAMPLES;
const samples=file?JSON.parse(await readFile(file,'utf8')):undefined;
const contracts=[
  ['Area51','try_with_friends','Try it with friends',3,true,false],
  ['Frame','tap_to_change','Tap to change',3,true,true],
  ['Nebulosa','tap_to_change','Tap to change',5,true,true],
  ['fantasy','tap_to_change','Tap to change',3,false,false],
  ['justme','tap_to_change','Tap to change',5,false,false],
  ['LEDStarFB','tap_to_add_text','Tap to add text',3,false,false],
];
function check(instruction,label,deadline,inclusive,dismiss){
  assert.equal(instruction?.label,label);
  assert.equal(instruction.visible,true);
  instruction.sample(deadline);
  assert.equal(instruction.visible,inclusive);
  instruction.sample(deadline+0.01);
  assert.equal(instruction.visible,false);
  instruction.reset();
  assert.equal(instruction.visible,true);
  instruction.tap();
  assert.equal(instruction.visible,!dismiss);
}
function clockProject(token,inclusive){
  const input=(name,id,portName)=>({name,connection:{componentIdentifier:id,portName}});
  const component=(identifier,type,inputs=[],parameters={})=>({identifier,type:'builtin.'+type,inputs,parameters:JSON.stringify(parameters)});
  const children=[
    component('clock','runtime'),
    component('delay','constantScalarSignal',[],{value:3}),
    component('label','constantStringSignal',[],{value:token}),
    component('deadline',inclusive?'binaryScalarLeOperator':'binaryScalarLtOperator',[input('left','clock','time'),input('right','delay','signal')]),
    component('sink','instruction',[input('enabled','deadline','result'),input('token','label','signal')]),
  ];
  const doc={children:[{modelName:'components',children}]};
  return {preview:{compiled_document:'main.json'},source_documents:{'main.json':{original_json:JSON.stringify(doc)}},edits:[]};
}
test('legacy captions keep their saved time comparison and ignore unrelated taps',()=>{
  for(const [,token,label,deadline,inclusive] of [contracts[0],contracts[5]])
    check(TapInstruction.from(clockProject(token,inclusive)),label,deadline,inclusive,false);
  assert.equal(TapInstruction.from(clockProject('unconfirmed_token',true)),undefined);
});

test('directly wired Boolean instruction switches persist and do not consume scene taps',()=>{
  for(const flag of [true,false,'true','false']){
    const project=clockProject('tap_to_change',true);
    const file=project.source_documents['main.json'];
    const doc=JSON.parse(file.original_json),rows=doc.children[0].children;
    const edge=rows.find(row=>row.identifier==='sink').inputs.find(port=>port.name==='enabled').connection;
    rows.push({modelName:'component',identifier:'switch',type:'builtin.constantBoolSignal',parameters:JSON.stringify({value:flag}),inputs:[]});
    Object.assign(edge,{componentIdentifier:'switch',portName:'signal'});
    file.original_json=JSON.stringify(doc);
    const prompt=TapInstruction.from(project);
    assert.equal(prompt.label,'Tap to change');
    assert.equal(prompt.tap(),false);
    prompt.sample(90);
    assert.equal(prompt.visible,flag===true||flag==='true');
  }
});

if(samples){
  test('legacy vector, text and Boolean patch inputs keep independent values when saved together',async()=>{
    const sample=samples.find(s=>s.title==='Frame');
    const input=await readFile(path.resolve(path.dirname(file),sample.package));
    let project=core.import(input,'Frame.arprojpkg');
    const edits=[['Add','right',[0.025,-0.1]],['Swizzle','in1','bgr'],['Screen Tap','enabled',false]];
    const selected=[];
    for(const [name,label,value] of edits){
      const options=project.nodes.filter(n=>n.model==='patch_model'&&n.name===name)
        .flatMap(n=>legacyPatchControls(project,n).filter(c=>c.label===label&&!c.connected&&Array.isArray(c.field.value)===Array.isArray(value)).map(c=>[n,c]));
      assert.ok(options.length,name);
      const [node,control]=options[0];
      selected.push({node:node.identifier,id:control.id,value});
      project=setLegacyPatchControl(core,project,node,control.id,value);
    }
    const saved=core.exportNative(project),reopened=core.import(saved.bytes,'Edited.'+saved.extension);
    for(const check of selected){
      const node=reopened.nodes.find(n=>n.identifier===check.node);
      const control=legacyPatchControls(reopened,node).find(c=>c.id===check.id);
      assert.deepEqual(control.field.value,check.value);
    }
  });
  for(const [title,token,label,deadline,inclusive,dismiss] of contracts){
    test(title+' keeps its saved token and time/tap condition in source and all three compiled profiles',async()=>{
      const sample=samples.find(s=>s.title===title);
      const source=core.import(await readFile(path.resolve(path.dirname(file),sample.package)),path.basename(sample.package));
      check(TapInstruction.from(source),label,deadline,inclusive,dismiss);
      const archive=unzipSync(await readFile(path.resolve(path.dirname(file),sample.original.path)));
      const keys=JSON.parse(strFromU8(archive['export.json'])).files;
      for(const profile of ['basic','etc','pvr']){
        const bytes=archive[keys[profile]];
        const device=core.import(bytes,keys[profile]);
        assert.equal(device.preview.compiled_document,'main.json');
        const manifest=JSON.parse(strFromU8(unzipSync(bytes,{filter:e=>e.name==='manifest.json'})['manifest.json']));
        const capability=manifest.capabilities.find(c=>c.name==='instruction');
        assert.ok(capability.config.dynamic.tokens.includes(token));
        check(TapInstruction.from(device),label,deadline,inclusive,dismiss);
      }
    });
  }
  for(const title of ['Frame','justme','fantasy']){
    test(title+' preserves an edited instruction deadline through save, reopen and fresh device export',async()=>{
      const sample=samples.find(s=>s.title===title);
      const read=relative=>readFile(path.resolve(path.dirname(file),relative));
      const project=core.import(await read(sample.package),path.basename(sample.package));
      const [graph]=project.nodes.filter(n=>n.model==='patch_graph_model'&&n.document===project.package.root_document);
      const emitted=legacyInstructionComponents(project,graph);
      const [condition]=emitted.filter(n=>['builtin.binaryScalarLtOperator','builtin.binaryScalarLeOperator'].includes(n.type));
      const bound=condition.inputs.find(i=>i.name==='right').connection.componentIdentifier;
      assert.ok(bound.startsWith('stub:'));
      const socket=indexLegacyPorts(project,graph).pins.get(bound.slice(5));
      assert.equal(socket.value.type,0); // Float in these original pre-v81 graphs.
      const controls=legacyPatchControls(project,socket.owner);
      const selected=controls.find(item=>item.id===socket.id);
      assert.ok(selected && !selected.connected);
      const wired=controls.find(item=>item.connected);
      if(wired)assert.throws(()=>setLegacyPatchControl(core,project,socket.owner,wired.id,9));
      const edited=setLegacyPatchControl(core,project,socket.owner,socket.id,8.25);
      const saved=core.exportNative(edited);
      const reopened=core.import(saved.bytes,title+'.'+saved.extension);
      const inclusive=condition.type==='builtin.binaryScalarLeOperator';
      check(TapInstruction.from(reopened),'Tap to change',8.25,inclusive,title==='Frame');
      const output=await core.compileEffect(reopened);
      const archive=unzipSync(output.bytes);
      const keys=JSON.parse(strFromU8(archive['export.json'])).files;
      const original=unzipSync(await read(sample.original.path));
      const originalKeys=JSON.parse(strFromU8(original['export.json'])).files;
      for(const profile of ['basic','etc','pvr']){
        const readHint=(files,key)=>TapInstruction.from(core.import(files[key],key));
        const before=readHint(original,originalKeys[profile]);
        const after=readHint(archive,keys[profile]);
        before.sample(8.249);after.sample(8.249);
        assert.equal(before.visible,false);
        assert.equal(after.visible,true);
        check(after,'Tap to change',8.25,inclusive,title==='Frame');
      }
    });
  }

}
