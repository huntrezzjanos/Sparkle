import * as THREE from 'three';
import type {CompatibilityCore,Project} from './core';
import {CompiledBlockTextureAssets} from './compiled-block-texture-assets';
import {CompiledInstanceIndex} from './compiled-instance-index';
import {MountedEffectStateResolver,type MountedEffectState} from './mounted-effect-state';
import type {CompiledExternalSignal} from './compiled-effect-signals';
import {SPARK_DEFAULT_PLANE_LOCATOR} from './assets';
import {applySourceLocalTransform} from './scene-transform';

/** Research renderer for a bounded saved profile. It makes mount/patch/image
 * data visible; Spark shading, alpha composition and camera are not recovered. */
export class MountedEffectDiagnostic {
  readonly root=new THREE.Group();
  private readonly resolver:MountedEffectStateResolver;
  private readonly index:CompiledInstanceIndex;
  private readonly assets:CompiledBlockTextureAssets;
  private readonly objects=new Map<string,THREE.Group>();
  private readonly drawables=new Map<string,THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>>();
  private readonly textureCache=new Map<string,Promise<THREE.Texture>>();
  private readonly plane:THREE.BufferGeometry;

  constructor(project:Project,core:CompatibilityCore){
    this.resolver=new MountedEffectStateResolver(project);
    this.index=new CompiledInstanceIndex(project);
    this.assets=CompiledBlockTextureAssets.load(project,core);
    this.root.name='Mounted compiled diagnostic';
    const h=0.05;
    this.plane=new THREE.BufferGeometry();
    this.plane.setAttribute('position',new THREE.Float32BufferAttribute([-h,h,0,-h,-h,0,h,-h,0,h,h,0],3));
    this.plane.setAttribute('normal',new THREE.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1],3));
    this.plane.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,0,1,1,1,1,0],2));
    this.plane.setIndex([0,1,3,2,3,1]);
    for(const node of project.compiled_instance_preview!.nodes){
      const object=new THREE.Group();object.name=node.name;object.userData.mountedKey=node.id;
      this.objects.set(node.id,object);
      if(!node.asset_locator)continue;
      if(this.index.object(node.id).model.base.render_pass!=='mainScene')
        throw new Error('Diagnostic renderer does not support this saved render pass: '+node.id);
      if(node.asset_locator!==SPARK_DEFAULT_PLANE_LOCATOR||node.model!=='plane')
        throw new Error('Diagnostic renderer does not support '+node.model+' '+node.asset_locator);
      const material=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,
        transparent:true,depthTest:false,depthWrite:false});
      const mesh=new THREE.Mesh(this.plane,material);mesh.name=node.name+' image';
      const order=Number(this.index.object(node.id).model.base.rendering_order_decimal);
      if(!Number.isFinite(order))throw new Error('Saved rendering order is invalid: '+node.id);
      mesh.renderOrder=order;
      object.add(mesh);this.drawables.set(node.id,mesh);
    }
    if(!this.drawables.size)
      throw new Error('No supported mounted geometry; this export requires a shader/render-pass playback path');
    for(const node of project.compiled_instance_preview!.nodes){
      const object=this.objects.get(node.id)!;
      const parent=node.parent?this.objects.get(node.parent):this.root;
      if(!parent)throw new Error('Mounted diagnostic parent is missing: '+node.id);
      parent.add(object);
    }
  }

  resolve(external:CompiledExternalSignal):MountedEffectState{return this.resolver.resolve(external);}

  private texture(file:string,bytes:Uint8Array):Promise<THREE.Texture>{
    let promise=this.textureCache.get(file);
    if(!promise){
      // Use the browser's PNG decoder; no project path is fetched as a URL.
      const blob=new Blob([new Uint8Array(bytes)],{type:'image/png'}),url=URL.createObjectURL(blob);
      promise=new THREE.TextureLoader().loadAsync(url).then(texture=>{
        texture.colorSpace=THREE.SRGBColorSpace;
        // The preserved default plane assigns UV (0,0) to its top-left
        // vertex. Three's HTML-image default otherwise inverts these PNGs.
        texture.flipY=false;
        texture.generateMipmaps=false;
        texture.minFilter=THREE.LinearFilter;
        texture.magFilter=THREE.LinearFilter;
        return texture;
      }).finally(()=>URL.revokeObjectURL(url));
      this.textureCache.set(file,promise);
    }
    return promise;
  }

  async apply(state:MountedEffectState):Promise<void>{
    const prepared=await Promise.all(state.nodes.map(async node=>{
      if(!node.texture_route)return {key:node.key,texture:null};
      if(node.material_key===null||node.texture_frame===null)
        throw new Error('Mounted drawable has no evaluated material frame: '+node.key);
      const frame=this.assets.frame(node.material_key,node.texture_route.port_name,node.texture_frame);
      return {key:node.key,texture:await this.texture(frame.file,frame.bytes)};
    }));
    const textureByKey=new Map(prepared.map(item=>[item.key,item.texture]));
    for(const node of state.nodes){
      const object=this.objects.get(node.key);
      if(!object)throw new Error('Mounted diagnostic object is missing: '+node.key);
      applySourceLocalTransform(object,node.local_matrix);
      object.visible=node.visible;
      const mesh=this.drawables.get(node.key);
      if(mesh){
        const texture=textureByKey.get(node.key);
        if(!texture)throw new Error('Mounted diagnostic texture is missing: '+node.key);
        mesh.material.map=texture;mesh.material.needsUpdate=true;
      }
    }
    this.root.updateMatrixWorld(true);
  }

  dispose(){
    for(const mesh of this.drawables.values())mesh.material.dispose();
    for(const promise of this.textureCache.values())void promise.then(texture=>texture.dispose());
    this.plane.dispose();
  }
}
