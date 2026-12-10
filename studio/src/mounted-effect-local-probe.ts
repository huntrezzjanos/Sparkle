import * as THREE from 'three';
import {CompatibilityCore} from './core';
import {MountedEffectDiagnostic} from './mounted-effect-diagnostic';
import type {CompiledExternalSignal} from './compiled-effect-signals';

declare global {interface Window {__mountedDiagnostic?:{ok:boolean;data?:unknown;error?:string}}}

const status=document.getElementById('status')!;
const supplied=(active:boolean):CompiledExternalSignal=>request=>{
  switch(request.component_type){
    case 'builtin.counter':return active?1:0;
    case 'builtin.toggle':return active;
    case 'builtin.delay':return active;
    case 'builtin.leanedLeft':return active;
    case 'builtin.leanedRight':return false;
    case 'builtin.pulse':return false;
    case 'builtin.triggerStub':return false;
    case 'builtin.variadicPulseMerge':return false;
    case 'builtin.variadicOptionPicker':return true;
    case 'builtin.tapGesture':return false;
    default:throw new Error('Unsupported supplied signal: '+request.component_type);
  }
};

async function panel(target:string,core:CompatibilityCore,project:ReturnType<CompatibilityCore['import']>,active:boolean){
  const runtime=new MountedEffectDiagnostic(project,core),state=runtime.resolve(supplied(active));
  await runtime.apply(state);
  const scene=new THREE.Scene();scene.background=new THREE.Color('#242424');scene.add(runtime.root);
  const box=new THREE.Box3().setFromObject(runtime.root),center=box.getCenter(new THREE.Vector3());
  const size=box.getSize(new THREE.Vector3()),aspect=480/640;
  const half=Math.max(size.x/aspect,size.y,0.12)*0.68;
  const camera=new THREE.OrthographicCamera(-half*aspect,half*aspect,half,-half,0.001,100);
  camera.position.set(center.x,center.y,center.z+Math.max(1,size.z+1));camera.lookAt(center);
  const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(1);renderer.setSize(480,640);
  document.getElementById(target)!.appendChild(renderer.domElement);
  renderer.render(scene,camera);
  return {nodes:state.nodes.length,drawables:state.nodes.filter(node=>node.node.asset_locator).length,
    visible_drawables:state.nodes.filter(node=>node.node.asset_locator&&node.visible).length,
    bounds:[size.x,size.y,size.z],center:[center.x,center.y,center.z]};
}

try{
  const [wasmResponse,runtimeResponse]=await Promise.all([fetch('/__fixture/wasm'),fetch('/__fixture/runtime')]);
  if(!wasmResponse.ok||!runtimeResponse.ok)throw new Error('Pinned local fixture endpoints are unavailable');
  const core=await CompatibilityCore.load(new Uint8Array(await wasmResponse.arrayBuffer()));
  const project=core.import(new Uint8Array(await runtimeResponse.arrayBuffer()),'Quiz_ver2@uncompressed.arfx');
  const [idle,active]=await Promise.all([panel('idle',core,project,false),panel('active',core,project,true)]);
  status.textContent='Local diagnostic rendered. Original Spark event and composition parity remain open.';
  status.style.color='#aaa';window.__mountedDiagnostic={ok:true,data:{idle,active}};
}catch(error){
  const message=error instanceof Error?error.stack??error.message:String(error);
  status.textContent=message;window.__mountedDiagnostic={ok:false,error:message};
}
