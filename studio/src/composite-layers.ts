import type {Camera,Object3D,Scene,WebGLRenderer} from 'three';

export type ScreenWorld={scene:Scene;camera:Camera;plate?:Scene};
type Pass={order:number;scene:Scene};
type DrawNode=Object3D & {isMesh?:boolean;isSprite?:boolean;isLine?:boolean;isPoints?:boolean;isGroup?:boolean};

// Each camera-space layer has its own projection. A model on a higher
// Spark layer must be drawn after those rectangles. Mesh renderOrder is
// local to an object; Three uses the enclosing Group for its layer.
export function drawCompositeLayers(renderer:WebGLRenderer,passes:Pass[],screenCamera:Camera,world?:ScreenWorld){
  const clear=renderer.autoClear;
  const scene=world?.scene,background=scene?.background;
  const runs=new Map<number,{node:DrawNode;mask:number}[]>();
  const active=passes.filter(pass=>pass.scene.children.some(n=>n.visible));
  try{
    if(world){
      if(active.length||world.plate){
        world.scene.traverseVisible((node:DrawNode)=>{
          if(!(node.isMesh||node.isSprite||node.isLine||node.isPoints)||!node.layers.test(world.camera.layers))return;
          let ancestor:DrawNode|null=node.parent;
          while(ancestor&&!ancestor.isGroup)ancestor=ancestor.parent;
          const order=ancestor?.renderOrder??0;
          // Keep the existing within-layer convention: 3D before screen.
          let index=0;
          while(index<active.length&&active[index].order<order)index++;
          let run=runs.get(index);
          if(!run)runs.set(index,run=[]);
          run.push({node,mask:node.layers.mask});
          // A layer mask excludes just this draw. Hiding the parent would
          // also hide descendants assigned to other layers.
          if(index)node.layers.mask=0;
        });
      }
      if(world.plate){
        renderer.render(world.plate,world.camera);
        renderer.autoClear=false;
        world.scene.background=null;
      }
      if(!world.plate||runs.has(0))renderer.render(world.scene,world.camera);
      world.scene.background=null;
    }
    renderer.autoClear=false;
    let current=0;
    for(let i=0;i<active.length;i++){
      renderer.render(active[i].scene,screenCamera);
      const next=runs.get(i+1);
      if(!world||!next)continue;
      for(const {node} of runs.get(current)??[])node.layers.mask=0;
      for(const {node,mask} of next)node.layers.mask=mask;
      renderer.render(world.scene,world.camera);
      current=i+1;
    }
  }finally{
    for(const run of runs.values())for(const {node,mask} of run)node.layers.mask=mask;
    if(scene)scene.background=background??null;
    renderer.autoClear=clear;
  }
}
