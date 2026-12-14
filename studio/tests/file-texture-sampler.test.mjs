import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import * as THREE from 'three';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {applyImageSampler}=await server.ssrLoadModule('/src/file-texture-sampler.ts');

test('source values and named device sampler fields produce the same U/V, magnification and minification',()=>{
 const wrap=['clamp','repeat','mirror'],filters=['nearest','bilinear','bilinear+mipmap','trilinear'];
 const texture=new THREE.Texture(),device=new THREE.Texture();
 const state=t=>[t.wrapS,t.wrapT,t.magFilter,t.minFilter,t.generateMipmaps];
 for(const [f,filter] of filters.entries())for(const [u,s] of wrap.entries())for(const [v,t] of wrap.entries()){
  assert.ok(applyImageSampler(texture,f,u,v));
  assert.ok(applyImageSampler(device,filter,s,t));
  assert.deepEqual(state(texture),state(device));
  assert.equal(texture.generateMipmaps,f>=2);
 }
 assert.ok(applyImageSampler(texture,'nearest','mirror','repeat'));
 assert.deepEqual(state(texture),[THREE.MirroredRepeatWrapping,THREE.RepeatWrapping,THREE.NearestFilter,THREE.NearestFilter,false]);
 const before=state(texture);
 assert.equal(applyImageSampler(texture,'unknown',2,5),false);
 assert.deepEqual(state(texture),before);
});
