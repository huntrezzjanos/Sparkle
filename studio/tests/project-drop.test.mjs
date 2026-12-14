import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';

const vite=await createServer({configFile:false,server:{middlewareMode:true,ws:false,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>vite.close());
const {readDroppedProject}=await vite.ssrLoadModule('/src/project-drop.ts');
const leaf=path=>({
  name:path.split('/').at(-1),fullPath:path,isFile:true,
  file:resolve=>resolve(new File(['data'],path.split('/').at(-1))),
});
const dir=(name,batches)=>({
  name,isDirectory:true,createReader(){let index=0;return {readEntries:resolve=>resolve(batches[index++]??[])};},
});

test('dropped directories keep nested paths and consume every directory-reader batch',async()=>{
  const root=dir('Effect',[[leaf('/Effect/Effect.arproj')],[dir('Textures',[[leaf('/Effect/Textures/face.png')]])]]);
  const transfer={files:[],items:[{kind:'file',webkitGetAsEntry:()=>root}]};
  const read=readDroppedProject(transfer);
  transfer.items=[];
  assert.deepEqual((await read).folder.map(f=>f.webkitRelativePath).sort(),['Effect/Effect.arproj','Effect/Textures/face.png']);
});

test('single-file drops preserve the actual file; unsupported and ambiguous drops leave the welcome screen open',async()=>{
  const file=new File(['source'],'My work.ARPROJPKG');
  assert.equal((await readDroppedProject({files:[file],items:[]})).file,file);
  await assert.rejects(readDroppedProject({files:[file,file],items:[]}),/one project/);
  await assert.rejects(readDroppedProject({files:[new File([],'texture.png')],items:[]}),/project folder/);
});
