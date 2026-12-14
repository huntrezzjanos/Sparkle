import {test,after} from 'node:test';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const {decodeImageMipmaps}=await server.ssrLoadModule('/src/ktx-image-mipmaps.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));

const blocks=[
  [0xf1,0x02,0x03,0,0,0,0,0],
  [0x12,0xd1,0x03,0,0,0,0,0],
  [0x01,0x02,0xa3,0,0,0,0,0],
];
function encode(w,indexes,little=true){
  const entry=new TextEncoder().encode('KTXorientation\0S=l,T=u\0');
  const meta=4+Math.ceil(entry.length/4)*4;
  const data=new Uint8Array(64+meta+12*indexes.length),v=new DataView(data.buffer);
  data.set([171,75,84,88,32,49,49,187,13,10,26,10]);
  [0x04030201,0,1,0,0x8d64,0x1907,w,w,0,0,1,indexes.length,meta].forEach((n,i)=>v.setUint32(12+4*i,n,little));
  v.setUint32(64,entry.length,little);data.set(entry,68);
  let offset=64+meta;
  for(const i of indexes){v.setUint32(offset,8,little);data.set(blocks[i],offset+4);offset+=12;}
  return data;
}

test('stored ETC levels retain their independent pixels, orientation and byte order',()=>{
  for(const little of [true,false]){
    const raw=encode(4,[0,1,2],little);
    const levels=decodeImageMipmaps(core,raw,4,4,84);
    assert.deepEqual(levels.map(l=>[l.width,l.height]),[[4,4],[2,2],[1,1]]);
    for(let i=0;i<3;i++)assert.deepEqual(levels[i].data,core.ktx(encode(4>>i,[i],little)).rgba);
    assert.notDeepEqual(levels[1].data.slice(0,4),levels[2].data);
    assert.throws(()=>decodeImageMipmaps(core,raw,4,4,83),/memory limit/);
    assert.throws(()=>decodeImageMipmaps(core,raw.slice(0,-1),4,4,84),/length|truncated/i);
    assert.throws(()=>decodeImageMipmaps(core,raw,8,4,1024),/dimensions/);
    assert.equal(decodeImageMipmaps(core,encode(4,[0],little),4,4,64).length,1);
  }
});
