import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {unzipSync,zipSync,strFromU8,strToU8} from 'fflate';
import {createServer} from 'vite';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const {modernInputs,editModernInput,replayModernInputs}=await server.ssrLoadModule('/src/modern-block-inputs.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const fixture=async label=>readFile('src/artwork/templates/'+label+'.arprojpkg');
const read=n=>JSON.parse(n.properties_json);
const host=(p,name)=>p.nodes.find(n=>n.model==='block_scene_model'&&n.name===name);
const find=(p,name,input)=>modernInputs(core,p,host(p,name)).find(n=>n.name===input);
const data=v=>strToU8(JSON.stringify(v));
const reopen=p=>core.import(core.exportNative(p).bytes,'Saved.arprojpkg');

test('modern hosts retain native vector precision and signed 64-bit tags through save and replay',async()=>{
 const p=core.import(await fixture('makeup'),'Makeup.arprojpkg');
 const block=host(p,'makeup'),rows=modernInputs(core,p,block);
 assert.equal(rows.length,15);
 const first=find(p,'makeup','Eyeliner Color');
 assert.deepEqual(first.current.value,[5/255,10/255,83/255,1]);
 assert.notDeepEqual(first.current.value,first.sourceValue);
 const before=read(block).customPortValues;
 const alpha=[...first.sourceValue.slice(0,3),.4];
 const tmp=editModernInput(core,p,first,alpha).project;
 const second=find(tmp,'makeup','Eyeshadow Opacity');
 assert.equal(second.slider,true);
 const tag=BigInt.asUintN(64,-2231065532294824783n).toString();
 assert.equal(second.patchId,block.identifier+'~'+tag);
 assert.equal(second.pinId,second.patchId+'&'+tag);
 const saved=reopen(editModernInput(core,tmp,second,.3125).project);
 assert.deepEqual(read(host(saved,'makeup')).customPortValues,{...before,
   [first.key]:{t:'vec4',v:alpha},[second.key]:{t:'double',v:.3125}});
 assert.deepEqual(read(host(p,'makeup')).customPortValues,before);
 const edits=replayModernInputs(core,p,saved);
 assert.equal(edits.length,2);
 assert.deepEqual(edits.find(x=>x.binding.key===first.key).next,[5/255,10/255,83/255,.4]);
 const replay=core.import(data({...p,edits:edits.flatMap(x=>x.edits)}));
 assert.deepEqual(core.exportNative(replay).bytes,core.exportNative(saved).bytes);
 assert.throws(()=>editModernInput(core,p,first,[0,1,0,NaN]));
 assert.throws(()=>editModernInput(core,p,first,true));
 assert.throws(()=>editModernInput(core,saved,first,alpha));
});

async function separate(mode='normal'){
 const a=unzipSync(await fixture('makeup'));
 const main=JSON.parse(strFromU8(unzipSync(a['Makeup.arproj'])['main.json']));
 const i=main.children.findIndex(n=>n.modelName==='scene');
 const scene=main.children[i];
 const walk=n=>[n,...(n.children??[]).flatMap(walk)];
 const block=walk(scene).find(n=>n.modelName==='block_scene_model'&&n.name==='makeup');
 const key='block_input_port_model:176293-c57763f4-bed7-4889-be29-7430fc89d04b';
 if(mode==='empty')delete block.customPortValues;
 else block.customPortValues[key]={t:mode==='mismatch'?'bool':'color',v:0xffec7eff};
 if(mode==='duplicate'){
   const asset=walk(main).find(n=>n.modelName==='block_model'&&n.instances.includes(block.identifier));
   asset.instances.push(block.identifier);
 }
 main.version.prod=181;main.projectFormatType='separated_files';main.usingPatchesV2=true;
 const {id,revision,version,creatorIdentifier,creatorPlatform,creatorFileVersion,visual_programming}=main;
 a['Makeup.scene']=data(scene);
 a['Makeup.patches']=data({id,revision,version,creatorIdentifier,creatorPlatform,creatorFileVersion,visual_programming});
 main.children[i]={sectionFileLocation:'Makeup.scene'};
 main.visual_programming={sectionFileLocation:'Makeup.patches'};
 a['Makeup.arproj']=data(main);
 return core.import(zipSync(a,{level:1}),'Makeup.arprojpkg');
}
test('split scene reads the outer asset, honors wired patches, edits packed transparency and preserves all other values',async()=>{
 const p=await separate();
 const lips=find(p,'makeup','Lips Color');
 assert.equal(lips.locked,false);
 assert.equal(lips.encoding,'color');
 assert.equal(lips.host.document,'Makeup.scene');
 assert.deepEqual(lips.current.value,[236/255,126/255,1,1]);
 const locked=find(p,'Eyelashes','Eyelash Color');
 assert.equal(locked.locked,true);
 assert.throws(()=>editModernInput(core,p,locked,[1,0,0,1]),/connected/);
 const saved=reopen(editModernInput(core,p,lips,[1,0,160/255,0]).project);
 const output=read(host(saved,'makeup')).customPortValues;
 assert.deepEqual(output,{...read(lips.host).customPortValues,[lips.key]:{t:'color',v:0xff00a0}});
 const [edit]=replayModernInputs(core,p,saved);
 assert.equal(edit.edits[0].document,lips.host.document);
 assert.deepEqual(edit.next,[1,0,160/255,0]);
 assert.throws(()=>editModernInput(core,p,lips,[1,1,1,1.1]));
 assert.equal(find(await separate('mismatch'),'makeup','Lips Color'),undefined);
 assert.equal(find(await separate('duplicate'),'makeup','Lips Color'),undefined);
});
test('a new override map can be created followed by another independent input',async()=>{
 const p=await separate('empty');
 const a=find(p,'makeup','Lips Opacity');
 const tmp=editModernInput(core,p,a,.62).project;
 const b=find(tmp,'makeup','Eyeliner Opacity');
 const saved=reopen(editModernInput(core,tmp,b,.43).project);
 const edits=replayModernInputs(core,p,saved);
 assert.equal(edits.length,2);
 const replay=core.import(data({...p,edits:edits.flatMap(x=>x.edits)}));
 assert.deepEqual(read(host(replay,'makeup')).customPortValues,{[a.key]:{t:'double',v:.62},[b.key]:{t:'double',v:.43}});
 assert.deepEqual(core.exportNative(replay).bytes,core.exportNative(saved).bytes);
});
