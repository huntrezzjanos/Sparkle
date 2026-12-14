import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {zipSync,unzipSync,strToU8,strFromU8} from 'fflate';
import {createHash} from 'node:crypto';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {etcTexture,pvrTexture}=await server.ssrLoadModule('/src/jpeg-export-ktx.ts');
const {prepareJpegSource,bindJpegProfile}=await server.ssrLoadModule('/src/jpeg-export.ts');
const {CompatibilityCore}=await server.ssrLoadModule('/src/core.ts');
const core=await CompatibilityCore.load(await readFile(new URL('../public/studio-core.wasm',import.meta.url)));
function picture(width,height){
 const data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const idx=(y*width+x)*4;
  data.set([225*x/width,160*y/height,240*(1-x/width),255],idx);
 }
 return {data,width,height};
}
function check(pic,bytes,format){
 const decoded=core.ktx(bytes);
 assert.equal(decoded.width,pic.width);
 assert.equal(decoded.height,pic.height);
 assert.equal(new DataView(bytes.buffer).getUint32(28,true),format);
 const loss=pic.data.reduce((sum,n,i)=>sum+Math.abs(decoded.rgba[i]-n),0)/pic.data.length;
 assert(loss<8,'Mean channel error '+loss);
 assert(decoded.rgba.every((v,i)=>i%4!==3||v===255));
}
test('non-aligned ETC2 and both PVRTC targets decode through Sparkle with native orientation',()=>{
 const a=picture(65,77),b=picture(128,128);
 check(a,etcTexture(a),0x9274);
 check(b,pvrTexture(b,false),0x8c00);
 check(b,pvrTexture(b,true),0x8c01);
 assert.throws(()=>pvrTexture(a,false),/power of two/);
 assert.throws(()=>etcTexture({...a,height:65535}),/dimensions/);
});

// 16 x 16 generated RGB gradient. No archive artwork or reference effect.
const jpeg=Uint8Array.from(Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAQABADASIAAhEBAxEB/8QAFgABAQEAAAAAAAAAAAAAAAAABgUH/8QAGRAAAgMBAAAAAAAAAAAAAAAAAAMFITEy/8QAFAEBAAAAAAAAAAAAAAAAAAAABv/EABkRAAIDAQAAAAAAAAAAAAAAAAAGAwQyYv/aAAwDAQACEQMRAD8AwyJRlDOJRlECJRzQziUc0IbyryKlWfJ//9k=','base64'));
const digest=createHash('md5').update(jpeg).digest('hex');
function fixture(transform=()=>{}){
 const texture={modelName:'texture',identifier:'sample',name:'photo',assetLocator:'textures/sky.jpg',assetDataHash:digest,width:16,height:16,
  filter:1,uWrapMode:0,vWrapMode:0,colorEncoding:0,coordMapping:0,targetSize:4,alphaPremultiplicationMode:2,isExternalAsset:true,
  children:[{modelName:'data_texture_metadata_model',pixelsWide:16,pixelsHigh:16,detectedAlphaChannel:0,detectedOriginalFormat:1,assetDataHash:digest}]};
 const mat={modelName:'defaultMaterial',identifier:'mat',diffuseTextureName:'sample',emissiveTextureName:'sample',isDiffuseTextureIdentifierEnabled:true,isEmissiveTextureIdentifierEnabled:true};
 transform(texture,mat);
 const root={modelName:'document',version:{prod:171},children:[{modelName:'exportConfig'},
  {modelName:'textures',children:[{modelName:'cameraTexture',identifier:'camera'},texture]},
  {modelName:'materials',children:[{sectionFileLocation:'materials/m.material'}]}]};
 return {extension:'arprojpkg',bytes:zipSync({'Test.arproj':strToU8(JSON.stringify(root).replace('"camera"', '"camera", "number":9223372036854775799')),
  'materials/m.material':strToU8(JSON.stringify(mat)),'textures/sky.jpg':jpeg})};
}
test('compile an inherited JPEG in the final list slot and retain unrelated raw tokens and both material bindings',()=>{
 const pkg=fixture(),before=pkg.bytes.slice(),plan=prepareJpegSource(pkg),files=unzipSync(plan.input);
 assert.deepEqual(pkg.bytes,before);
 const text=strFromU8(files['Test.arproj']);
 assert(text.includes('9223372036854775799'));
 const root=JSON.parse(text);
 assert.equal(root.children[1].children.length,1);
 assert.equal(files['textures/sky.jpg'],undefined);
 assert.equal(JSON.parse(strFromU8(files['materials/m.material'])).isEmissiveTextureIdentifierEnabled,false);
 root.children[2].children=[{modelName:'defaultMaterial',identifier:'mat'}];
 const out={'main.json':strToU8(JSON.stringify(root))};
 bindJpegProfile(out,plan,new Map([[digest,{basic:{data:jpeg,extension:'jpeg'}}]]),'basic');
 const [_,t,m]=JSON.parse(strFromU8(out['main.json'])).children;
 assert.equal(t.children[1].fileName,digest+'.jpeg');
 assert.deepEqual(out[t.children[1].fileName],jpeg);
 assert.equal(m.children[0].diffuseTextureIdentifier,'sample');
 assert.equal(m.children[0].emissiveTextureIdentifier,'sample');
});
test('JPEG writer rejects stale or ambiguous source data and unimplemented sampling',()=>{
 for(const mutate of [t=>t.assetDataHash='bad',t=>t.width=6,t=>t.filter=99,t=>t.assetLocator='../x.jpg',
   (t,m)=>m.isEmissiveTextureIdentifierEnabled=false,t=>t.children[0].detectedOriginalFormat=0]){
  assert.throws(()=>prepareJpegSource(fixture(mutate)));
 }
 assert.equal(prepareJpegSource(fixture(t=>t.exportConfigurations=['other'])),undefined);
});
