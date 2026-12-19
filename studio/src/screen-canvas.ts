import * as THREE from 'three';
import type {CompatibilityCore,Project} from './core';
import {PatchMaterial,type PatchProgram} from './patch-material';
import {nativeBlendOptions} from './material-blend';
import {createSparkFallbackTexture} from './fallback-surface';
import {resolveScreenRectangleLayout,resolveCompiledRectangle,type ScreenRectangleLayout} from './screen-rectangle-layout';
import {sourceTextureChoices} from './material-textures';
import {CompiledScreenGraph} from './compiled-screen-program';
import {modernDiffuseProgram} from './modern-diffuse-program';
import {legacyScreenProgram} from './legacy-screen-program';
import {sceneLayer} from './scene-layer';
import {sourceLayouts} from './native-layout-tree';
import {drawSourceText} from './native-layout-text';
import {screenFrameForCanvas} from './native-canvas-size';
import {PersonMatteRenderer} from './person-matte-renderer';
import {applyAuthoredDiffuse,type CompiledImageTextures} from './compiled-image-textures';
import {compiledNativeUiPreview} from './native-ui-preview';
import {scriptTextureCycle} from './script-texture-cycle';
import {BodyCanvas} from './body-canvas';
import {cameraImageCrop} from './recorded-imagery';

type FileTextureTiling={scaleU:number;scaleV:number;offsetU:number;offsetV:number};

// A solid color is a valid input even when no Patch Editor output drives
// the material. Feed it into the same light pass as a connected rectangle.
function solidColor(packed:unknown):PatchProgram|undefined{
  if(typeof packed==='string'&&/^0x[0-9a-f]{8}$/i.test(packed))packed=Number.parseInt(packed.slice(2),16);
  if(typeof packed!=='number'||!Number.isInteger(packed)||packed<0||packed>0xffffffff)return;
  const values=[packed>>>16&255,packed>>>8&255,packed&255,packed>>>24].map(v=>v/255);
  return {terms:[{op:'constant',width:4,values}],output:0};
}

/** Source Canvas/Rectangle projection for the observed screen-space layouts.
 * World-space, opposing anchors and unsupported shader outputs are separate. */
export class ScreenCanvas {
  readonly body?:BodyCanvas;
  private movingPlanes:(()=>void)[]=[];
  private passes:{order:number;scene:THREE.Scene}[]=[];
  private camera=new THREE.OrthographicCamera(-1,1,1,-1,0,2);
  private checker?:THREE.DataTexture;
  private rows:{orbit:THREE.Mesh;screen:THREE.Mesh;owner:THREE.Object3D;material:THREE.Material;camera:boolean;world:boolean;patch?:PatchMaterial}[]=[];
  private textTextures:THREE.Texture[]=[];
  private dynamicTextUpdates:(()=>void)[]=[];
  private screenLightUpdates:(()=>void)[]=[];
  private byCamera:THREE.MeshBasicMaterial[]=[];
  private masks=new Map<THREE.Material,{softness:number;dilation:number;invert:boolean;renderer?:PersonMatteRenderer;patch?:PatchMaterial}>();
  get needsPersonMatte(){return this.masks.size>0;}
  private cameraReady=false;
  private visibility:{group:THREE.Object3D;states:[boolean,boolean]}[]=[];
  private toggled=false;
  private panEvents?:AbortController;
  readonly ready:Promise<void>;
  readonly issues:string[]=[];
  get count(){return this.rows.length;}
  get handlesPinch(){return this.rows.some(row=>row.patch?.handlesPinch);}
  get handlesTap(){return this.visibility.length>0||this.rows.some(row=>row.patch?.handlesTap);}
  get handlesPan(){return this.rows.some(row=>row.patch?.signals.handlesPan);}
  get usesBlink(){return this.rows.some(row=>row.patch?.signals.usesBlink);}
  setPan(x:number,y:number){for(const row of this.rows)row.patch?.signals.pan(x,y);}
  step(seconds:number,blinkCount?:number){
    for(const {patch} of this.rows){
      if(!patch)continue;
      if(blinkCount!==undefined)patch.signals.trackedBlink(blinkCount);
      patch.signals.step(seconds);
    }
  }
  scriptScalars(values:ReadonlyMap<string,number>){for(const row of this.rows)row.patch?.signals.scriptScalars(values);}
  bindPan(canvas:HTMLCanvasElement,enabled:()=>boolean,observe?:(x:number,y:number)=>void){
    if(!this.handlesPan)return;
    this.panEvents?.abort();
    const events=new AbortController();this.panEvents=events;
    const oldTouch=canvas.style.getPropertyValue('touch-action'),priority=canvas.style.getPropertyPriority('touch-action');
    canvas.style.setProperty('touch-action','none','important');
    events.signal.addEventListener('abort',()=>canvas.style.setProperty('touch-action',oldTouch,priority));
    let start:{id:number;x:number;y:number}|undefined;
    canvas.addEventListener('pointerdown',e=>{
      if(e.isPrimary&&e.button===0&&enabled()){
        start={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);
      }
    },{signal:events.signal});
    canvas.addEventListener('pointermove',e=>{
      if(!start||e.pointerId!==start.id||!enabled())return;
      const x=e.clientX-start.x,y=e.clientY-start.y;
      if(Math.hypot(x,y)<=4)return;
      this.setPan(x,y);observe?.(x,y);
    },{signal:events.signal});
    const end=(e:PointerEvent)=>{if(start?.id===e.pointerId)start=undefined;};
    for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)canvas.addEventListener(event,end,{signal:events.signal});
  }
  constructor(project:Project,groups:Map<string,THREE.Object3D>,core?:CompatibilityCore,sourceImages?:ReadonlyMap<string,THREE.Texture>,compiledImages?:CompiledImageTextures){
    const pending:Promise<void>[]=[];
    const nodes=new Map(project.nodes.map(n=>[n.id,n]));
    let cycle:ReturnType<typeof scriptTextureCycle>;
    if(core)try{cycle=scriptTextureCycle(project,core);}catch{/* Unsupported script remains a preserved asset. */}
    const document=project.preview.compiled_document;
    if(document){
      const records=new Map(project.nodes.filter(n=>n.document===document&&n.identifier).map(n=>[n.identifier,n]));
      let graph:CompiledScreenGraph|undefined;
      try{graph=new CompiledScreenGraph(JSON.parse(project.source_documents[document].original_json),
        new Set(core?compiledNativeUiPreview(project,core)?.names:undefined));}
      catch(e){this.issues.push(e instanceof Error?e.message:String(e));}
      for(const n of project.preview.nodes){
        if(!core||n.model!=='image'||!n.parent)continue;
        const parent=nodes.get(n.parent),source=nodes.get(n.id),group=groups.get(n.id);
        if(parent?.model!=='canvas'||source?.document!==document||!group)continue;
        const fail=(e:unknown)=>{this.issues.push(n.name+' Â· '+(e instanceof Error?e.message:String(e)));};
        try{
          const c=JSON.parse(parent.properties_json),r=JSON.parse(source.properties_json);
          const m=project.preview.materials[r.materialIdentifier],uv=m?.diffuse_texture_transform;
          const layout=resolveCompiledRectangle(c,r);
          const pose=group.matrix.clone().setPosition(layout.x,layout.y,group.matrix.elements[14]);
          const origin={group:groups.get(parent.id)!,height:layout.canvasHeight,y:0,pose};
          const matNode=records.get(r.materialIdentifier);
          const raw=matNode&&JSON.parse(matNode.properties_json);
          const diffuse=records.get(raw?.diffuseTextureIdentifier??raw?.diffuseTextureName);
          // The mesh material projection omits camera + segmentation bindings.
          // Read their original compiled slots directly for a screen image.
          const sampled=raw?.diffuseTextureTransform,maskTransform=raw?.multiplyTextureTransform;
          const identity=(t:Record<string,unknown>|undefined)=>t?.modelName==='textureTransform'&&
            (t.scaleU??t.scaleX??1)===1&&(t.scaleV??t.scaleY??1)===1&&(t.offsetU??t.offsetX??0)===0&&(t.offsetV??t.offsetY??0)===0&&(t.rotation??0)===0;
          const tiling=sampled?.modelName==='textureTransform'&&!sampled.rotation?{
            scaleU:sampled.scaleU??sampled.scaleX??1,scaleV:sampled.scaleV??sampled.scaleY??1,
            offsetU:sampled.offsetU??sampled.offsetX??0,offsetV:sampled.offsetV??sampled.offsetY??0}:undefined;
          const legacyStaticCamera=diffuse?.model==='cameraTexture'&&!graph?.hasDiffuseMaterial(r.materialIdentifier)&&
            raw?.lightingParams?.diffuseReflectance===0xffffffff&&raw.lightingParams.emissionIntensity===0xff000000;
          const maskBinding=raw?.multiplyTextureIdentifier??raw?.multiplyTextureName;
          if(raw?.modelName==='defaultMaterial'&&diffuse&&!raw.lightingEnabled&&
            ['cameraTexture','texture'].includes(diffuse.model)&&['replace','alpha'].includes(raw.blendMode)&&
            (legacyStaticCamera||(raw.shadingParams?.diffuseFactor===0xffffffff&&raw.shadingParams.emissiveFactor===0xff000000))&&
            !raw.emissiveTextureIdentifier&&!raw.normalTextureIdentifier&&!raw.environmentTextureIdentifier&&
            !raw.specularTextureIdentifier&&!raw.alphaTest&&(raw.opacity===undefined||Number.isFinite(raw.opacity))&&
            (diffuse.model==='texture'?tiling&&Object.values(tiling).every(Number.isFinite):identity(sampled))&&(!maskBinding||identity(maskTransform))){
            const camera=diffuse.model==='cameraTexture';
            const mask=records.get(maskBinding);
            const seg=mask?.model==='segmentationTexture'&&JSON.parse(mask.properties_json);
            if(maskBinding&&(!camera||!seg||!['alphaOnly','invertAlphaOnly'].includes(raw.multiplyMode)||
              !Number.isFinite(seg.edgeSoftness)||!Number.isFinite(seg.dilationKernelWidth)))throw Error('Unsupported compiled screen mask.');
            const sampler=camera?undefined:compiledImages?.paintSampler(diffuse.identifier!);
            let map=sampler?.texture??null;
            if(!camera&&!map)throw Error('Missing compiled screen image.');
            // Basic screen materials lack the mesh shader's RGB decoder.
            // Decode straight-alpha sRGB images before filtering, like the
            // editor's CanvasTexture. Other passes share the raw sampler.
            if(map){
              const image=JSON.parse(diffuse.properties_json);
              if(image.colorEncoding==='sRGB'&&image.alphaPremultiplicationMode==='none'){
                map=map.clone();map.colorSpace=THREE.SRGBColorSpace;map.needsUpdate=true;
                this.textTextures.push(map);
              }
            }
            const material=new THREE.MeshBasicMaterial({map:map??null,opacity:raw.opacity??raw.transparency??1,transparent:raw.blendMode==='alpha',depthWrite:false,
              depthTest:false,toneMapped:false,side:THREE.DoubleSide});
            // A premultiplied image needs its native color decode before alpha blending.
            if(map&&sampler&&(sampler.decodeMode===1||sampler.decodeMode===3))applyAuthoredDiffuse(material,map,sampler.decodeMode);
            if(camera)this.byCamera.push(material);
            if(seg)this.masks.set(material,{softness:seg.edgeSoftness,dilation:seg.dilationKernelWidth,
              invert:raw.invertMultiply===true||raw.multiplyMode==='invertAlphaOnly'});
            this.addRectangle(group,layout,material,camera,undefined,false,origin,map?tiling:undefined);
            continue;
          }
          const shading=raw?.shadingParams;
          if(raw?.modelName==='defaultMaterial'&&shading?.modelName==='materialLightingParams'&&
            graph&&!graph.hasDiffuseMaterial(r.materialIdentifier)&&!graph.hasBaseColorMaterial(r.materialIdentifier)&&
            ['alpha','replace'].includes(raw.blendMode)&&!raw.alphaTest&&
            !Object.keys(raw).some(key=>/Texture(Name|Identifier)$/.test(key)&&raw[key])&&
            shading.emissiveFactor===0xff000000&&shading.specularFactor===0xff000000&&
            (raw.colorEncoding??'linear')==='linear'&&Number.isFinite(raw.opacity??1)){
            const program=solidColor(shading.diffuseFactor);
            if(!program)throw Error('Invalid compiled rectangle color.');
            const patch=new PatchMaterial(core,project,program,raw.opacity??1);
            patch.material.depthTest=!!raw.depthTestEnabled;
            patch.material.depthWrite=!!raw.depthWriteEnabled;
            patch.material.transparent=raw.blendMode==='alpha';
            if(raw.lightingEnabled)this.lightScreen(patch,group,project,groups);
            this.addRectangle(group,layout,patch.material,false,patch,false,origin);
            pending.push(patch.ready.catch(fail));
            continue;
          }
          const lit=raw?.lightingEnabled===true&&raw.lightingParams?.specularReflectance===0xff000000;
          if(raw?.modelName==='defaultMaterial'&&raw.blendMode==='add'&&diffuse?.model==='texture'&&
            !graph?.hasDiffuseMaterial(r.materialIdentifier)&&Number.isInteger(raw.lightingParams?.diffuseReflectance)&&
            raw.lightingParams.emissionIntensity===0xff000000&&(!raw.lightingEnabled||lit)&&!raw.readDepth&&!raw.writeDepth&&
            !raw.alphaTest&&!Object.keys(raw).some(key=>!['diffuseTextureName','diffuseTextureIdentifier'].includes(key)&&/Texture(Name|Identifier)$/.test(key)&&raw[key])){
            const patch=this.additiveImage(core,project,group,groups,JSON.parse(diffuse.properties_json),
              sampled,raw.lightingParams.diffuseReflectance,raw.transparency??1,raw.lightingEnabled===true);
            this.addRectangle(group,layout,patch.material,false,patch,false,origin);
            pending.push(patch.ready.catch(fail));
            continue;
          }
          if(raw?.modelName==='defaultMaterial'&&raw.blendMode==='multiply'&&
            !graph?.hasDiffuseMaterial(r.materialIdentifier)&&Number.isInteger(raw.lightingParams?.diffuseReflectance)&&
            raw.lightingParams.emissionIntensity===0xff000000&&(!raw.lightingEnabled||lit)&&
            !raw.alphaTest&&!Object.keys(raw).some(key=>/Texture(Name|Identifier)$/.test(key)&&raw[key])&&
            Number.isFinite(raw.transparency??1)){
            const program=cycle?.material.id===matNode?.id?cycle?.program:undefined;
            const patch=this.multiplyTint(core,project,group,groups,raw.lightingParams.diffuseReflectance,
              raw.transparency??1,raw.lightingEnabled===true,program);
            patch.material.depthTest=!!raw.readDepth;patch.material.depthWrite=!!raw.writeDepth;
            this.addRectangle(group,layout,patch.material,false,patch,false,origin,
              program?{scaleU:1,scaleV:1,offsetU:0,offsetV:0}:undefined);
            pending.push(patch.ready.catch(fail));
            continue;
          }
          const legacyMaskNode=records.get(raw?.multiplyTextureName);
          const legacySeg=legacyMaskNode?.model==='segmentationTexture'&&JSON.parse(legacyMaskNode.properties_json);
          const legacyMask=legacySeg&&['invertAlphaOnly','alphaOnly'].includes(raw.multiplyMode)&&identity(maskTransform)&&
            Number.isFinite(legacySeg.edgeSoftness)&&Number.isFinite(legacySeg.dilationKernelWidth);
          const subtractMask=legacyMask&&!legacySeg.sourceIdentifier&&(legacySeg.modelType??0)===0&&
            legacySeg.edgeSoftness>=0&&legacySeg.dilationKernelWidth>=0;
          const legacySubtract=raw?.modelName==='defaultMaterial'&&raw.blendMode==='subtract'&&!raw.lightingEnabled&&
            Number.isInteger(raw.lightingParams?.diffuseReflectance)&&raw.lightingParams.emissionIntensity===0xff000000&&
            !raw.alphaTest&&!Object.keys(raw).some(key=>!(subtractMask&&key==='multiplyTextureName')&&/Texture(Name|Identifier)$/.test(key)&&raw[key])&&
            (!raw.multiplyTextureName||subtractMask)&&identity(sampled)&&
            Number.isFinite(raw.transparency??1);
          // Early exports can retain a fallback camera name alongside the diffuse
          // patch connection. The fallback is superseded by the connected output.
          const legacyCamera=raw?.modelName==='defaultMaterial'&&!raw.lightingEnabled&&
            records.get(raw.diffuseTextureName)?.model==='cameraTexture'&&identity(sampled)&&
            raw.lightingParams?.diffuseReflectance===0xffffffff&&raw.lightingParams.emissionIntensity===0xff000000&&
            !raw.alphaTest&&!raw.normalTextureIdentifier&&!raw.emissiveTextureIdentifier&&!raw.multiplyTextureIdentifier&&
            !raw.environmentTextureIdentifier&&!raw.specularTextureIdentifier&&!raw.reflectiveTextureIdentifier&&
            ['alpha','replace'].includes(raw.blendMode)&&(raw.opacity===undefined||Number.isFinite(raw.opacity));
          const legacyMasked=legacyMask&&raw.modelName==='defaultMaterial'&&!raw.lightingEnabled&&raw.blendMode==='alpha'&&identity(sampled)&&
            raw.lightingParams?.diffuseReflectance===0xffffffff&&raw.lightingParams.emissionIntensity===0xff000000&&
            !raw.alphaTest&&!Object.keys(raw).some(key=>key!=='multiplyTextureName'&&/Texture(Name|Identifier)$/.test(key)&&raw[key]);
          if(!legacyCamera&&!legacySubtract&&!legacyMasked&&(!m||(!lit&&m.kind!=='unlit')||!['alpha','replace'].includes(m.blend_mode)||m.alpha_test||
            m.color.slice(0,lit?3:4).some(v=>v!==1)||m.emissive.slice(0,3).some(v=>v!==0)||m.diffuse_texture_id||Object.keys(m.image_textures??{}).length||
            m.omitted_features.some(k=>k!=='compiledHostShading')||!uv||uv.offsetU!==0||uv.offsetV!==0||uv.rotation!==0||uv.scaleU!==1||uv.scaleV!==1))
            throw Error('Compiled screen material needs another shading or depth mode.');
          if(!graph)throw Error('Compiled screen patch graph unavailable.');
          const program=graph.material(r.materialIdentifier);
          const legacy=legacyCamera||legacySubtract||legacyMasked;
          const patch=new PatchMaterial(core,project,program,legacy?(raw.transparency??raw.opacity??1):m.opacity);
          patch.material.depthTest=legacy?!!raw.readDepth:m.depth_test;
          patch.material.depthWrite=legacy?!!raw.writeDepth:m.depth_write;
          if(lit)this.lightScreen(patch,group,project,groups);
          if(legacySubtract)this.subtractPatch(patch,raw.lightingParams.diffuseReflectance);
          else patch.material.transparent=(legacy?raw.blendMode:m.blend_mode)==='alpha';
          if(legacyMasked||legacySubtract&&subtractMask)this.masks.set(patch.material,{patch,softness:legacySeg.edgeSoftness,
            dilation:legacySeg.dilationKernelWidth,invert:raw.multiplyMode==='invertAlphaOnly'});
          this.addRectangle(group,layout,patch.material,patch.needsCamera,patch,false,origin);
          pending.push(patch.ready.catch(fail));
        }catch(e){fail(e);}
      }
      this.ready=Promise.all(pending).then(()=>undefined);return;
    }
    if(core)this.body=BodyCanvas.load(project,core,groups,this.issues);
    const identifiers=new Map(project.nodes.filter(n=>n.identifier).map(n=>[n.identifier!,n]));
    const graph=project.patch_playback;
    for(const [id,states] of Object.entries(graph?.tap_visibility??{})){
      const source=identifiers.get(id),group=source&&groups.get(source.id);
      if(group){group.visible=states[0];this.visibility.push({group,states});}
    }
    const descendantTransforms=new Map<string,THREE.Matrix4>();
    for(const [id,entry] of sourceLayouts(project)){
      const n=entry.node,parent=entry.canvas,group=groups.get(id);
      if(!group)continue;
      const c=JSON.parse(parent.properties_json),r=entry.data;
      const fail=(why:string)=>this.issues.push(n.name+' Â· '+why);
      let layout=entry.layout;
      if(n.model==='rectangle_model'&&n.parent===parent.id&&!entry.world&&[0,'full_screen'].includes(c.sizingMode)){
        try{layout=resolveScreenRectangleLayout(c,r);}catch{/* use the nested/opposing pin layout above */}
      }
      // Stack and pin layout determine the center; the native scene matrix
      // supplies object scale and rotation around that center in canvas points.
      const {x,y}=layout;
      const pose=group.matrix.clone().setPosition(x,y,group.matrix.elements[14]);
      if(r.rotation)pose.multiply(new THREE.Matrix4().makeRotationZ(r.rotation));
      pose.scale(new THREE.Vector3(r.scaleX??1,r.scaleY??1,1));
      const parentTransform=n.parent&&descendantTransforms.get(n.parent);
      if(parentTransform)pose.premultiply(parentTransform);
      descendantTransforms.set(id,pose.clone().multiply(new THREE.Matrix4().makeTranslation(-x,-y,0)));
      const origin={group:groups.get(parent.id)??group,...screenFrameForCanvas(c),pose};
      if(n.model==='2_d_text_model'){
        const text=drawSourceText(project,entry);
        this.textTextures.push(text.texture);
        if(text.update)this.dynamicTextUpdates.push(text.update);
        pending.push(text.ready.catch(e=>{fail(e instanceof Error?e.message:String(e));}));
        if(sceneLayer(project,parent.document,c.layerIdentifier)?.hidden||sceneLayer(project,n.document,r.layerIdentifier)?.hidden)group.visible=false;
        this.addRectangle(group,layout,text.material,false,undefined,entry.world,origin);
        continue;
      }
      if(n.model==='two_d_stack_model'&&!r.materialIdentifier)continue;
      const scoped=(binding:string,extension:string)=>{
        if(typeof binding!=='string')return;
        const direct=identifiers.get(binding);
        if(direct||!binding.toLowerCase().endsWith(extension))return direct;
        const relative=binding.replaceAll('\\','/'),prefix=parent.document.slice(0,parent.document.lastIndexOf('/')+1);
        for(const file of [prefix+relative,relative]){
          const member=project.nodes.find(node=>node.document===file&&!node.pointer);
          if(member)return member;
        }
      };
      const asset=r.isMaterialIdentifierEnabled?scoped(r.materialIdentifier,'.material'):undefined;
      if(r.isMaterialIdentifierEnabled&&r.materialIdentifier&&asset?.model!=='defaultMaterial'){fail('Referenced material requires a different shader.');continue;}
      const m=asset?JSON.parse(asset.properties_json):undefined;
      if(this.body&&asset?.model==='defaultMaterial'&&parent.id===this.body.canvas.id&&
        !entry.world&&layout.width===layout.canvasWidth&&layout.height===layout.canvasHeight&&
        !layout.x&&!layout.y&&!r.rotation&&r.scaleX===1&&r.scaleY===1){
        const patch=this.body.material(asset);
        if(patch){
          this.addRectangle(group,layout,patch.material,patch.needsCamera,patch,false,origin);
          pending.push(patch.ready.catch(error=>{fail(String(error));}));
          continue;
        }
      }
      let program=asset?.identifier?graph?.materials[asset.identifier]:undefined;
      if(!program&&asset?.model==='defaultMaterial'&&core){
        try{program=modernDiffuseProgram(project,core,asset)??legacyScreenProgram(project,asset);}
        catch(error){fail(error instanceof Error?error.message:String(error));}
      }
      const additiveTexture=m?.isDiffuseTextureIdentifierEnabled&&scoped(m.diffuseTextureName,'.texture');
      if(core&&!program&&!entry.world&&m?.blendMode===0&&additiveTexture?.model==='texture'&&
        Number.isInteger(m.diffuseFactor)&&m.diffuseFactor>=0&&m.diffuseFactor<=0xffffff&&m.colorEncoding===0&&
        !m.readDepth&&!m.writeDepth&&!m.emissiveEnabled&&!m.alphaTestEnabled&&
        !['Multiply','Emissive','Normal','Specular','Reflective'].some(role=>m['is'+role+'TextureIdentifierEnabled'])){
        try{
          const patch=this.additiveImage(core,project,group,groups,JSON.parse(additiveTexture.properties_json),
            m.diffuseTextureTransform,(m.diffuseFactor|0xff000000)>>>0,m.transparency,m.lightingEnabled===true);
          if(sceneLayer(project,parent.document,c.layerIdentifier)?.hidden||sceneLayer(project,n.document,r.layerIdentifier)?.hidden)group.visible=false;
          this.addRectangle(group,layout,patch.material,false,patch,false,origin);
          pending.push(patch.ready.catch(e=>{fail(e instanceof Error?e.message:String(e));}));
          continue;
        }catch(e){fail(e instanceof Error?e.message:String(e));continue;}
      }
      const multiply=m?.isMultiplyTextureIdentifierEnabled&&scoped(m.multiplyTextureName,'.texture');
      const seg=multiply?.model==='personSegmentationTexture'?JSON.parse(multiply.properties_json):undefined;
      const matteUv=m?.multiplyTextureTransform;
      const person=seg&&(seg.modelType??0)===0&&m?.multiplyMode===2&&Number.isFinite(seg.edgeSoftness)&&seg.edgeSoftness>=0&&Number.isFinite(seg.dilationKernelWidth)&&seg.dilationKernelWidth>=0&&
        (!matteUv||((matteUv.scaleU??1)===1&&(matteUv.scaleV??1)===1&&!matteUv.offsetU&&!matteUv.offsetV&&!matteUv.rotation))&&
        (program||identifiers.get(m.diffuseTextureName)?.model==='cameraTexture')&&typeof m.invertMultiply==='boolean';
      if(!program&&m&&[171,178,181].some(version=>project.versions.includes(version))&&!entry.world&&
        [4,5,'replace','alpha'].includes(m.blendMode)&&[0,'linear'].includes(m.colorEncoding)&&
        !m.alphaTestEnabled&&!m.emissiveEnabled&&!['Diffuse','Specular','Emissive','Multiply','Normal','Reflective']
          .some(role=>m['is'+role+'TextureIdentifierEnabled'])&&Number.isFinite(m.transparency)){
        program=solidColor(m.diffuseFactor);
      }
      const lit=program&&m?.lightingEnabled===true&&!entry.world&&!m.isSpecularTextureIdentifierEnabled&&
        !m.isNormalTextureIdentifierEnabled&&!m.isReflectiveTextureIdentifierEnabled&&m.specularTextureTransform&&
        m.emissiveEnabled===false;
      const subtract=!!program&&m?.lightingEnabled===false&&[1,'subtract'].includes(m.blendMode)&&!entry.world&&(!m.isMultiplyTextureIdentifierEnabled||person)&&!m.isDiffuseTextureIdentifierEnabled;
      const multiplyTint=m&&!program&&!entry.world&&[2,'multiply'].includes(m.blendMode)&&
        !m.isDiffuseTextureIdentifierEnabled&&!m.isMultiplyTextureIdentifierEnabled&&!m.isSpecularTextureIdentifierEnabled&&
        !m.isNormalTextureIdentifierEnabled&&!m.isReflectiveTextureIdentifierEnabled&&!m.emissiveEnabled&&!m.alphaTestEnabled&&
        Number.isFinite(m.transparency);
      if(m&&!multiplyTint&&((m.lightingEnabled!==false&&!lit)||(!subtract&&![4,5,'replace','alpha'].includes(m.blendMode))||m.isEmissiveTextureIdentifierEnabled||(m.isMultiplyTextureIdentifierEnabled&&!person))){
        fail('Material requires additional shading.');continue;
      }
      const texture=m?.isDiffuseTextureIdentifierEnabled&&asset
        ?identifiers.get(m.diffuseTextureName)??sourceTextureChoices(project,asset).find(t=>t.reference===m.diffuseTextureName)?.node:undefined;
      const fileImage=texture?.model==='texture'?sourceImages?.get(texture.identifier!)??sourceImages?.get(m!.diffuseTextureName):undefined;
      const cameraTexture=texture?.model==='cameraTexture'&&identifiers.get(JSON.parse(texture.properties_json).sourceSceneObjectIdentifier)?.model==='camera';
      if(fileImage){
        const sampler=JSON.parse(texture!.properties_json);
        if(![1,'bilinear'].includes(sampler.filter)||sampler.hasOfflineMipmaps!==false||![0,'clamp'].includes(sampler.uWrapMode)||
          ![0,'clamp'].includes(sampler.vWrapMode)||![0,'none'].includes(sampler.coordMapping)||![0,1,'linear','srgb'].includes(sampler.colorEncoding)){
          fail('Diffuse file texture uses an unsupported sampler.');continue;
        }
      }
      if(!program&&m?.isDiffuseTextureIdentifierEnabled&&!fileImage&&!cameraTexture){
        fail(m.diffuseTextureName?'Diffuse texture requires another input.':'Diffuse texture has no connected source.');continue;
      }
      const rgba=typeof m?.diffuseFactor==='number'?m.diffuseFactor:
        typeof m?.diffuseFactor==='string'&&/^0x[0-9a-f]{8}$/i.test(m.diffuseFactor)?Number.parseInt(m.diffuseFactor.slice(2),16):undefined;
      if(m&&(rgba===undefined||![0,1,'linear','srgb'].includes(m.colorEncoding))){fail('Material uses a different color format.');continue;}
      const uv=m?.diffuseTextureTransform;
      let tiling:FileTextureTiling|undefined=fileImage&&!program?{scaleU:1,scaleV:1,offsetU:0,offsetV:0}:undefined;
      if((texture||program)&&uv&&(uv.offsetU!==0||uv.offsetV!==0||uv.scaleU!==1||uv.scaleV!==1||(uv.rotation??0)!==0)){
        if(!fileImage||program||(uv.rotation??0)!==0){fail('This diffuse texture transform requires a different sampling path.');continue;}
        const {scaleU=1,scaleV=1,offsetU=0,offsetV=0}=uv;
        if(![scaleU,scaleV,offsetU,offsetV].every(Number.isFinite)){fail('Diffuse tiling contains a non-finite value.');continue;}
        tiling={scaleU,scaleV,offsetU,offsetV};
      }
      const oldSource=project.versions.length===1&&project.versions[0]>=66&&project.versions[0]<=73;
      const colorValue=rgba===undefined?0xffffffff:oldSource&&typeof m?.diffuseFactor==='number'&&rgba>=0&&rgba<=0xffffff
        ?(rgba|0xff000000)>>>0:rgba;
      const alpha=((colorValue>>>24)/255)*(m?.transparency??1);
      const color=new THREE.Color().setRGB(((colorValue>>>16)&255)/255,((colorValue>>>8)&255)/255,(colorValue&255)/255,
        m?.colorEncoding===1||m?.colorEncoding==='srgb'?THREE.SRGBColorSpace:THREE.LinearSRGBColorSpace);
      let material:THREE.Material,patch:PatchMaterial|undefined;
      if(program){
        if(!core){fail('Patch runtime is unavailable.');continue;}
        try{patch=new PatchMaterial(core,project,program,m.transparency??1);}
        catch(e){fail(e instanceof Error?e.message:String(e));continue;}
        pending.push(patch.ready.then(()=>{
          // The source parser and the legacy shader translator run separately.
          // Once the latter binds the shader, remove the former's diagnostic for this material.
          const prefix=asset?.name+': Unsupported patch operation ';
          if(asset&&this.issues.some(issue=>issue.startsWith(prefix))&&
             project.nodes.filter(node=>node.model===asset.model&&node.name===asset.name).length===1){
            for(let i=this.issues.length-1;i>=0;i--){
              if(this.issues[i].startsWith(prefix))this.issues.splice(i,1);
            }
          }
        }).catch(e=>{fail(e instanceof Error?e.message:String(e));}));
        patch.material.depthTest=!!m.readDepth;patch.material.depthWrite=!!m.writeDepth;
        if(lit)this.lightScreen(patch,group,project,groups);
        if(subtract)this.subtractPatch(patch,colorValue);
        if(person)this.masks.set(patch.material,{patch,softness:seg.edgeSoftness,dilation:seg.dilationKernelWidth,invert:m.invertMultiply});
        material=patch.material;
      }else if(multiplyTint&&core){
        const sourceCycle=cycle?.material.id===asset?.id?cycle?.program:undefined;
        patch=this.multiplyTint(core,project,group,groups,colorValue,m.transparency,m.lightingEnabled===true,sourceCycle);
        if(sourceCycle)tiling={scaleU:1,scaleV:1,offsetU:0,offsetV:0};
        patch.material.depthTest=!!m.readDepth;patch.material.depthWrite=!!m.writeDepth;
        pending.push(patch.ready.catch(e=>{fail(e instanceof Error?e.message:String(e));}));
        material=patch.material;
      }else{
        const basic=new THREE.MeshBasicMaterial({color,opacity:alpha,transparent:m?.blendMode===5||m?.blendMode==='alpha'||alpha<1,
          depthTest:false,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
        if(!m){
          this.checker??=createSparkFallbackTexture();basic.map=this.checker;
          // The same checker ships as a top-down PNG in the device profile.
          // Use the file-image UV convention for both presentations.
          if(n.model==='rectangle_model'&&[171,181].some(v=>project.versions.includes(v)))
            tiling={scaleU:1,scaleV:1,offsetU:0,offsetV:0};
        }
        if(fileImage)basic.map=fileImage;
        if(cameraTexture){
          this.byCamera.push(basic);
          if(person)this.masks.set(basic,{softness:seg.edgeSoftness,dilation:seg.dilationKernelWidth,invert:m.invertMultiply});
        }
        material=basic;
      }
      if(sceneLayer(project,parent.document,c.layerIdentifier)?.hidden ||
         sceneLayer(project,nodes.get(n.id)!.document,r.layerIdentifier)?.hidden)group.visible=false;
      this.addRectangle(group,layout,material,patch?patch.needsCamera:!!cameraTexture,patch,entry.world,origin,tiling);
    }
    if(this.body){
      const {width:canvasWidth,height:canvasHeight}=this.body.graph;
      const parent=groups.get(this.body.canvas.id);
      if(parent)for(const {obj,patch,width,height} of this.body.overlays()){
        const layout={width,height,x:0,y:0,canvasWidth,canvasHeight};
        this.addRectangle(obj,layout,patch.material,patch.needsCamera,patch,false,
          {group:parent,height:canvasHeight,y:0,pose:obj.matrix});
        const {orbit,screen}=this.rows[this.rows.length-1],size=new THREE.Vector3(width,height,1);
        this.movingPlanes.push(()=>{
          orbit.matrix.copy(obj.matrix).scale(size);orbit.matrixWorldNeedsUpdate=true;
          screen.matrix.makeScale(2/canvasWidth,2/canvasHeight,1).multiply(orbit.matrix);
          screen.matrix.elements[14]=-1;screen.matrixWorldNeedsUpdate=true;
        });
        pending.push(patch.ready.catch(error=>{this.issues.push(String(error));}));
      }
    }
    this.issues.push(...(graph?.issues??[]).filter(issue=>!this.body?.handlesIssue(issue)));
    this.ready=Promise.all(pending).then(()=>undefined);
  }
  private additiveImage(core:CompatibilityCore,project:Project,owner:THREE.Object3D,groups:Map<string,THREE.Object3D>,
      texture:Record<string,any>,uv:Record<string,any>|undefined,packed:number,opacity:number,lit:boolean){
    const key=texture.fileName??texture.assetLocator;
    const wrap=(v:unknown)=>v===undefined||v===0||v==='clamp'?0:v===1||v==='repeat'?1:v===2||v==='mirror'?2:-1;
    const sampler:[number,number,number]=[texture.filter===0||texture.filter==='nearest'?0:1,
      wrap(texture.sWrapMode??texture.uWrapMode),wrap(texture.tWrapMode??texture.vWrapMode)];
    const scale=[uv?.scaleU??uv?.scaleX??1,uv?.scaleV??uv?.scaleY??1];
    const offset=[uv?.offsetU??uv?.offsetX??0,uv?.offsetV??uv?.offsetY??0];
    if(typeof key!=='string'||!/\.(png|jpe?g|ktx)$/i.test(key)||
      ![undefined,0,1,'nearest','bilinear'].includes(texture.filter)||sampler.some(v=>v<0)||
      ![undefined,0,'linear'].includes(texture.colorEncoding)||![undefined,0,'none'].includes(texture.coordMapping)||
      texture.hasOfflineMipmaps||uv?.rotation||![...scale,...offset,opacity].every(Number.isFinite))
      throw Error('Unsupported additive screen image sampler.');
    const color=[(packed>>>16)&255,(packed>>>8)&255,packed&255,packed>>>24].map(v=>v/255);
    const patch=new PatchMaterial(core,project,{terms:[{op:'uv',width:2},{op:'constant',width:2,values:scale},
      {op:'mul',width:2,args:[0,1]},{op:'constant',width:2,values:offset},{op:'add',width:2,args:[2,3]},
      {op:'image',width:4,args:[4],key,sampler},{op:'constant',width:4,values:color},{op:'mul',width:4,args:[5,6]}],output:7},opacity);
    patch.material.setValues(nativeBlendOptions(0,true));
    if(lit)this.lightScreen(patch,owner,project,groups);
    return patch;
  }
  private multiplyTint(core:CompatibilityCore,project:Project,owner:THREE.Object3D,groups:Map<string,THREE.Object3D>,
      packed:number,opacity:number,lit:boolean,program?:PatchProgram){
    const channels=[(packed>>>16)&255,(packed>>>8)&255,packed&255,packed>>>24].map(v=>v/255);
    const tint:PatchProgram={terms:[{op:'constant',width:4,values:channels}],output:0};
    if(program){
      tint.terms=[...program.terms,...tint.terms,{op:'mul',width:4,args:[program.output,program.terms.length]}];
      tint.output=tint.terms.length-1;
    }
    const patch=new PatchMaterial(core,project,tint,opacity);
    patch.material.setValues(nativeBlendOptions(2,true));
    patch.material.fragmentShader=patch.material.fragmentShader.replace(/}(\s*)$/,'\n#include <premultiplied_alpha_fragment>\n}$1');
    if(lit)this.lightScreen(patch,owner,project,groups);
    return patch;
  }
  private subtractPatch(patch:PatchMaterial,packed:number){
    patch.material.uniforms.diffuseLight.value.set(((packed>>>16)&255)/255,((packed>>>8)&255)/255,(packed&255)/255);
    patch.material.setValues(nativeBlendOptions(1,true));
  }
  private lightScreen(patch:PatchMaterial,owner:THREE.Object3D,project:Project,groups:Map<string,THREE.Object3D>){
    const lights=project.preview.nodes.filter(n=>n.light&&['ambient','directional'].includes(n.light.kind));
    const normal=new THREE.Vector3(),direction=new THREE.Vector3();
    const gain=patch.material.uniforms.diffuseLight.value as THREE.Vector3;
    this.screenLightUpdates.push(()=>{
      owner.getWorldDirection(normal);gain.set(0,0,0);
      for(const node of lights){
        const light=node.light!,source=groups.get(node.id);
        if(!source||!source.visible)continue;
        const amount=light.intensity*(light.kind==='ambient'?1:Math.max(0,normal.dot(source.getWorldDirection(direction))));
        gain.x+=light.color[0]*amount;gain.y+=light.color[1]*amount;gain.z+=light.color[2]*amount;
      }
    });
  }
  private addRectangle(group:THREE.Object3D,layout:ScreenRectangleLayout,
      material:THREE.Material,camera:boolean,patch?:PatchMaterial,world=false,origin?:{group:THREE.Object3D;height:number;y:number;pose:THREE.Matrix4},tiling?:FileTextureTiling){
    const {width,height,x,y,canvasWidth,canvasHeight}=layout;
    const geometry=new THREE.PlaneGeometry(),orbit=new THREE.Mesh(geometry,material);
    // File textures are shared between materials. Apply each material's authored
    // tiling to the rectangle's own UVs, shared only by its two preview meshes.
    if(tiling){
      const uv=geometry.getAttribute('uv');
      // Source image bitmaps are uploaded in file scanline order (flipY=false).
      // PlaneGeometry's upper edge has v=1, while the first source scanline is v=0.
      for(let vertex=0;vertex<uv.count;vertex++)uv.setXY(vertex,uv.getX(vertex)*tiling.scaleU+tiling.offsetU,(1-uv.getY(vertex))*tiling.scaleV+tiling.offsetV);
    }
    const pose=origin?.pose??new THREE.Matrix4().makeTranslation(x,y,0);
    orbit.matrix.copy(pose).scale(new THREE.Vector3(width,height,1));orbit.matrixAutoUpdate=false;
    orbit.userData.sourceId=group.userData.sourceId;
    orbit.renderOrder=20+this.rows.length;(origin?.group??group).add(orbit);
    const screen=new THREE.Mesh(geometry,material);
    const heightOnScreen=origin?.height??canvasHeight;
    // Normalize only after rotating in design points. Non-square portrait
    // viewports otherwise stretch the object as its rotation changes.
    screen.matrix.makeScale(2/canvasWidth,2/heightOnScreen,1).multiply(orbit.matrix);
    const e=screen.matrix.elements;e[13]+=2*(origin?.y??0)/heightOnScreen;
    e[2]=0;e[6]=0;e[10]=1;e[14]=-1;
    screen.matrixAutoUpdate=false;screen.renderOrder=orbit.renderOrder;
    // WebGLRenderer always runs its opaque queue before its transparent queue.
    // A phone overlay on a higher Spark layer must composite after both queues
    // of the previous layer. Keep rectangle ordering within a layer unchanged.
    let pass=this.passes.find(p=>p.order===group.renderOrder);
    if(!pass){
      pass={order:group.renderOrder,scene:new THREE.Scene()};
      this.passes.push(pass);this.passes.sort((a,b)=>a.order-b.order);
    }
    pass.scene.add(screen);
    this.rows.push({orbit,screen,owner:group,material,camera,patch,world});
  }
  setSize(width:number,height:number){for(const row of this.rows)row.patch?.setSize(width,height);}
  pinch(ratio:number){for(const row of this.rows)row.patch?.pinch(ratio);}
  toggleTap(blinkCount?:number){
    const patches=this.rows.filter(row=>row.patch?.handlesTap);
    if(!this.visibility.length&&!patches.length)return false;
    for(const {patch} of patches){
      if(blinkCount!==undefined)patch!.signals.trackedBlink(blinkCount);
      patch!.tap();
    }
    this.toggled=!this.toggled;
    for(const {group,states} of this.visibility)group.visible=states[this.toggled?1:0];
    return true;
  }
  restart(){
    this.toggled=false;
    for(const row of this.rows)row.patch?.restart();
    for(const {group,states} of this.visibility)group.visible=states[0];
  }
  cameraImage(image:THREE.Texture|null){
    this.cameraReady=!!image;
    const source=image?.image as HTMLCanvasElement|undefined;
    for(const row of this.rows){
      row.patch?.setCamera(image);
      if(row.patch?.needsCamera&&this.body?.materials.has(row.patch)&&source?.width&&source.height){
        const {width,height}=this.body.graph;
        const crop=cameraImageCrop(source.width,source.height,width,height);
        row.patch.material.uniforms.cameraCrop.value.set(...crop.repeat,...crop.offset);
      }
    }
    for(const m of this.byCamera){if(m.map===image)continue;const changed=!!m.map!==!!image;m.map=image;if(changed)m.needsUpdate=true;}
    if(image)for(const [material,state] of this.masks){
      const alpha=state.patch?undefined:(material as THREE.MeshBasicMaterial).alphaMap;
      if(alpha){alpha.repeat.copy(image.repeat);alpha.offset.copy(image.offset);}
    }
  }
  setPersonMatte(mask:Float32Array,renderer:THREE.WebGLRenderer){
    for(const [material,state] of this.masks){
      state.renderer??=new PersonMatteRenderer(renderer);
      const alpha=state.renderer.render(mask,state.softness,state.dilation,state.invert);
      if(state.patch){state.patch.setPersonMask(alpha);continue;}
      const basic=material as THREE.MeshBasicMaterial;
      if(basic.map){alpha.repeat.copy(basic.map.repeat);alpha.offset.copy(basic.map.offset);}
      if(!basic.alphaMap)basic.needsUpdate=true;
      basic.alphaMap=alpha;
    }
  }
  setView(device:boolean){
    for(const update of this.movingPlanes)update();
    for(const updateText of this.dynamicTextUpdates)updateText();
    for(const {orbit,screen,owner,camera,patch,world} of this.rows){
      const mask=this.masks.get(orbit.material as THREE.Material);
      const alphaReady=!mask||(patch?patch.material.uniforms.hasPersonMask.value:!!(orbit.material as THREE.MeshBasicMaterial).alphaMap);
      const available=(!camera||this.cameraReady)&&(!patch||patch.loaded)&&alphaReady&&
        (!patch||!this.body?.materials.has(patch)||this.body.active);
      orbit.visible=(!device||world)&&available;
      screen.visible=!world&&available;
      let shown=true;for(let g:THREE.Object3D|null=owner;g&&shown;g=g.parent)shown=g.visible;
      orbit.visible=orbit.visible&&shown;screen.visible=screen.visible&&shown;
    }
  }
  draw(renderer:THREE.WebGLRenderer){
    if(!this.rows.length)return;
    for(const update of this.screenLightUpdates)update();
    const previous=renderer.autoClear;renderer.autoClear=false;
    try{for(const pass of this.passes)renderer.render(pass.scene,this.camera);}finally{renderer.autoClear=previous;}
  }
  dispose(){
    this.panEvents?.abort();
    for(const state of this.masks.values())state.renderer?.dispose();this.masks.clear();
    for(const {orbit,screen,material,patch} of this.rows){orbit.removeFromParent();screen.removeFromParent();orbit.geometry.dispose();if(patch)patch.dispose();else material.dispose();}
    this.checker?.dispose();for(const texture of this.textTextures)texture.dispose();this.textTextures=[];this.dynamicTextUpdates=[];
    this.rows=[];this.byCamera=[];this.passes=[];
  }
}
