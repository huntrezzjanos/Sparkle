import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {deflateSync,crc32} from 'node:zlib';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
import {unzipSync} from 'fflate';

globalThis.window ??= {location:{search:''}};
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const {replaceTexture,replaceableTexture}=await server.ssrLoadModule('/src/replace-texture.ts');
const core=await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const props=n=>JSON.parse(n.properties_json);
function patchPng(){
  function chunk(type,bytes){
    const data=Buffer.concat([Buffer.from(type),bytes]),len=Buffer.alloc(4),sum=Buffer.alloc(4);
    len.writeUInt32BE(bytes.length);sum.writeUInt32BE(crc32(data));
    return Buffer.concat([len,data,sum]);
  }
  const header=Buffer.alloc(13);header.writeUInt32BE(16);header.writeUInt32BE(16,4);header[8]=8;header[9]=6;
  const rows=Buffer.alloc(16*65);
  for(let y=0;y<16;y++)for(let x=0;x<16;x++)rows.set(x<8?[255,0,0,255]:[0,255,0,127],y*65+1+x*4);
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]);
}
const png=patchPng(),hash=createHash('md5').update(png).digest('hex');
const samples=JSON.parse(process.env.SPARKLE_REPLACE_FIXTURES??'{}');
samples.background??='src/artwork/templates/background.arprojpkg';
for(const [name,path] of Object.entries(samples)){
  test(name+' keeps material links and updates image bytes, alpha and metadata through native save/reopen',async()=>{
    const project=core.import(await readFile(path),name+'.arprojpkg');
    const target=project.nodes.find(n=>replaceableTexture(project,n));
    assert.ok(target);
    const data=props(target);
    const metadata=p=>props(p.nodes.find(n=>n.parent===p.nodes.find(t=>t.document===target.document&&t.identifier===target.identifier).id&&n.model==='data_texture_metadata_model'));
    const original=metadata(project);
    const materialNodes=p=>p.nodes.filter(n=>['defaultMaterial','physicallyBasedMaterial'].includes(n.model)).map(n=>[n.document,n.identifier,n.properties_json]);
    const result=await replaceTexture(core,project,target,new File([png],'updated.png',{type:'image/png'}));
    const native=core.exportNative(result.project);
    const archive=unzipSync(native.bytes);
    const paths=Object.keys(archive).filter(k=>k.endsWith('textures/updated.png'));
    assert.equal(paths.length,1);
    assert.deepEqual(Buffer.from(archive[paths[0]]),png);
    const next=core.import(native.bytes,name+'.arprojpkg');
    const same=next.nodes.find(n=>n.identifier===target.identifier&&n.document===target.document);
    assert.ok(same);
    assert.deepEqual(props(same),{...data,assetLocator:'textures/updated.png',assetDataHash:hash,width:16,height:16});
    const m=metadata(next);
    assert.equal(m.detectedOriginalFormat,typeof original.detectedOriginalFormat==='string'?'png':0);
    assert.equal(m.detectedAlphaChannel,typeof original.detectedAlphaChannel==='string'?'eight_bit_full_range':5);
    if(original.colorCount>0){assert.equal(m.colorCount,2);assert.equal(m.entropyOfDistribution,1);}
    assert.equal(m.assetDataHash,hash);
    assert.deepEqual(materialNodes(next),materialNodes(project));
    assert.deepEqual(metadata(project),original);

  });
}
