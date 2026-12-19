import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {Scene,Group,Mesh,Texture,PerspectiveCamera,OrthographicCamera} from 'three';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {drawCompositeLayers}=await server.ssrLoadModule('/src/composite-layers.ts');

function setup(){
  const scene=new Scene(),camera=new PerspectiveCamera(),screen=new OrthographicCamera();
  const background=scene.background=new Texture();
  const passes=[0,2,4].map(order=>{
    const scene=new Scene();scene.name='screen '+order;scene.add(new Mesh());return {scene,order};
  });
  const model=(name,order,parent=scene)=>{
    const group=new Group();group.renderOrder=order;parent.add(group);
    const mesh=new Mesh();mesh.renderOrder=99;mesh.name=name;mesh.layers.enable(3);group.add(mesh);
    return mesh;
  };
  const log=[];
  const renderer={autoClear:true,render(s,cam){
    if(s===scene){
      assert.equal(cam,camera);const models=[];
      s.traverseVisible(node=>{if(node.isMesh&&node.layers.test(cam.layers))models.push(node.name);});
      log.push([s.background===background?'base':'world',...models].join(' '));
    }else{
      assert.equal(cam,s.name==='plate'?camera:screen);log.push(s.name);
    }
    if(log.length>1)assert.equal(this.autoClear,false);
  }};
  return {scene,camera,passes,screen,background,model,renderer,log};
}
test('mixed layers draw camera and models in the saved stack, including nested owners and same-layer ties',()=>{
  const {scene,camera,passes,screen,background,model,renderer,log}=setup();
  const lower=model('lower',0),upper=model('upper',5,lower),middle=model('middle',2),hidden=model('hidden',5);
  hidden.visible=false;
  const masked=model('other camera',2);masked.layers.set(3);
  drawCompositeLayers(renderer,passes,screen,{scene,camera});
  assert.deepEqual(log,['base lower','screen 0','world middle','screen 2','screen 4','world upper']);
  assert.equal(scene.background,background);
  assert.equal(renderer.autoClear,true);
  for(const mesh of [lower,upper,middle])assert.equal(mesh.layers.mask,9);
  assert.equal(masked.layers.mask,8);assert.equal(hidden.visible,false);
  log.length=0;
  upper.parent.renderOrder=0;
  drawCompositeLayers(renderer,passes,screen,{scene,camera});
  assert.deepEqual(log,['base lower upper','screen 0','world middle','screen 2','screen 4']);
});
test('live plate draws once, invisible screen layers do not split the scene, and camera-only input is retained',()=>{
  const {scene,camera,passes,screen,background,model,renderer,log}=setup();
  const plate=new Scene();plate.name='plate';
  const below=model('behind',1),above=model('in front',3);
  passes[0].scene.children[0].visible=false;
  drawCompositeLayers(renderer,passes,screen,{scene,camera,plate});
  assert.deepEqual(log,['plate','world behind','screen 2','world in front','screen 4']);
  assert.equal(scene.background,background);
  log.length=0;below.visible=above.visible=false;
  drawCompositeLayers(renderer,[],screen,{scene,camera,plate});
  assert.deepEqual(log,['plate']);
});
test('a failed canvas pass leaves masks, background and the renderer clear mode intact',()=>{
  const {scene,camera,passes,screen,background,model,renderer}=setup();
  const a=model('a',2),b=model('b',5);
  renderer.autoClear=false;
  renderer.render=s=>{if(s===passes[1].scene)throw Error('draw error')};
  assert.throws(()=>drawCompositeLayers(renderer,passes,screen,{scene,camera}),/draw error/);
  assert.equal(scene.background,background);assert.equal(renderer.autoClear,false);
  assert.equal(a.layers.mask,9);assert.equal(b.layers.mask,9);
});
