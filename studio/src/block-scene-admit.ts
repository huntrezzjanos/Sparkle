import type {CompatibilityCore,PreviewMaterial,PreviewNode,Project} from './core';
import {compiledEyeDrivers} from './legacy-signal-preview';
import {admitPassiveBlockMeshes} from './passive-block-preview';
import {admitEyeColorSdfDiffuse,admitInlineEyeColorSdfDiffuse,EYECOLOR_SDF_RUNTIME_NOTE} from './eyecolor-sdf-runtime';

/** Expand empty host blockSceneRoot instances by grafting packaged eyeColor
 * Eyeball_L/R meshes from the prototype's compiled fbfx onto the host face
 * tracker. Also binds main-scene shader slots on inlined eyeball_left/right.
 * When the eyeColor prototype has a diffuseTextureSlot SDF graph, host executes
 * it with sealed Studio math and tags eyeball materials for SDF diffuse. */

const GRAFT_NOTE='Packaged eyeColor meshes use the host tracker and prototype depth settings. Unsupported shading graphs use the stored iris color. Native draw order is still under review.';
const INLINE_NOTE='Inline eye materials use the main-scene texture graph, instance controls and stored lighting settings. Native draw order is still under review.';
const OCCLUDER_NOTE='Packaged eyeColor faceMesh with indicesType.eyes=empty and opacity-0 occluder material is grafted as a colorWrite-disabled depth occluder under the host face tracker. Native helm hole compositing and component patch iris graphs remain unresolved.';
const SDF_NOTE=EYECOLOR_SDF_RUNTIME_NOTE;

type Json=null|boolean|number|string|Json[]|{[k:string]:Json};

function hexBytes(dataHex:string,bytes:number):Uint8Array{
  if(dataHex.length!==bytes*2||!/^[0-9a-f]*$/.test(dataHex))throw new Error('Invalid packaged block document bytes.');
  const out=new Uint8Array(bytes);
  for(let i=0;i<bytes;i++)out[i]=parseInt(dataHex.slice(i*2,i*2+2),16);
  return out;
}

function walk(node:Json,visit:(obj:Record<string,Json>)=>void):void{
  if(Array.isArray(node)){for(const child of node)walk(child,visit);return;}
  if(!node||typeof node!=='object')return;
  visit(node as Record<string,Json>);
  const children=(node as Record<string,Json>).children;
  if(Array.isArray(children))for(const child of children)walk(child,visit);
}

function argb(value:unknown):[number,number,number,number]|undefined{
  if(typeof value!=='number'||!Number.isSafeInteger(value)||value<0||value>0xffffffff)return undefined;
  return [((value>>16)&255)/255,((value>>8)&255)/255,(value&255)/255,((value>>24)&255)/255];
}

function transformOf(raw:Record<string,Json>|undefined):PreviewNode['transform']{
  const t=raw&&typeof raw==='object'?raw:{};
  const num=(key:string,fallback:number)=>{
    const v=t[key];
    return typeof v==='number'&&Number.isFinite(v)?v:fallback;
  };
  return {
    position:[num('x',0),num('y',0),num('z',0)],
    rotation:[num('rotationX',0),num('rotationY',0),num('rotationZ',0)],
    scale:[num('scaleX',1),num('scaleY',1),num('scaleZ',1)],
  };
}

function vec4Default(raw:Record<string,Json>|undefined):[number,number,number,number]|undefined{
  if(!raw)return undefined;
  const x=raw.x,y=raw.y,z=raw.z,w=raw.w;
  const n=(v:unknown,fallback:number)=>typeof v==='number'&&Number.isFinite(v)?v:fallback;
  if(typeof x!=='number'&&typeof y!=='number'&&typeof z!=='number')return undefined;
  return [n(x,0),n(y,0),n(z,0),n(w,1)];
}

function usableRgb(color:[number,number,number,number]|undefined):boolean{
  return!!color&&(color[0]>1e-6||color[1]>1e-6||color[2]>1e-6);
}

function pickIrisColor(compiled:Json):[number,number,number,number]|undefined{
  const found=new Map<string,[number,number,number,number]>();
  walk(compiled,obj=>{
    if(obj.modelName!=='vec4Input'||typeof obj.name!=='string')return;
    if(!obj.name.startsWith('Iris Color '))return;
    const value=obj.defaultValue;
    const color=vec4Default(value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,Json>:undefined);
    if(color)found.set(obj.name,color);
  });
  for(const name of ['Iris Color A','Iris Color B','Iris Color C']){
    const color=found.get(name);
    if(usableRgb(color))return color;
  }
  return undefined;
}

export function socketMaterial(
  id:string,
  raw:Record<string,Json>|undefined,
  existing:PreviewMaterial|undefined,
  iris?:[number,number,number,number],
  sdfKey?:string,
):PreviewMaterial|undefined{
  const shading=raw?.shadingParams&&typeof raw.shadingParams==='object'&&!Array.isArray(raw.shadingParams)
    ?(raw.shadingParams as Record<string,Json>):undefined;
  const stored=argb(shading?.diffuseFactor)??existing?.color??[1,1,1,1];
  const color=sdfKey?[1,1,1,1]:(iris??stored);
  const opacity=typeof raw?.opacity==='number'&&Number.isFinite(raw.opacity)?raw.opacity:existing?.opacity??1;
  const name=typeof raw?.name==='string'?raw.name:existing?.name??id;
  // The SDF is the diffuse texture. Spark still applies the material's
  // independent emissive and specular terms, depth flags and blend mode.
  const lit=!!sdfKey&&raw?.lightingEnabled===true;
  const omitted=sdfKey
    ?['blockEyeColorSdfDiffuse',...lit?[]:['blockPhongWithoutLights'],'blockEyeDepthOrdering']
    :['blockPatchIrisShading','blockPhongWithoutLights','blockEyeDepthOrdering'];
  return {
    source_node_id:existing?.source_node_id??`block-admit:${id}`,
    name,
    kind:lit?'phong':'unlit',
    color,
    specular_color:argb(shading?.specularFactor)??[0,0,0,1],
    color_encoding:existing?.color_encoding??'linear',
    emissive:(lit?argb(shading?.emissiveFactor):undefined)??[0,0,0,1],
    emissive_strength:1,
    metallic:0,
    roughness:1,
    shininess:lit&&typeof shading?.shininessFactor==='number'?shading.shininessFactor:0,
    opacity,
    blend_mode:lit&&raw?.blendMode==='replace'?'replace':'alpha',
    cull_mode:'back',
    double_sided:false,
    depth_test:typeof raw?.depthTestEnabled==='boolean'?raw.depthTestEnabled:existing?.depth_test??false,
    depth_write:typeof raw?.depthWriteEnabled==='boolean'?raw.depthWriteEnabled:existing?.depth_write??false,
    alpha_test:0,
    vertex_color_enabled:false,
    omitted_features:omitted,
    diffuse_texture_id:sdfKey?`eyecolor-sdf:${sdfKey}`:null,
    diffuse_texture_transform:null,
  };
}

function loadPrototype(core:CompatibilityCore,project:Project,fileName:string):Json|undefined{
  try{
    const assets=core.packageAssets(project.package!,[fileName]);
    const asset=assets[fileName];
    if(!asset)return undefined;
    return JSON.parse(new TextDecoder().decode(hexBytes(asset.data_hex,asset.bytes)));
  }catch{
    return undefined;
  }
}

export function admitPackagedBlockSceneMeshes(core:CompatibilityCore,project:Project,eyeDrivers=compiledEyeDrivers(project)):string[]{
  const notes:string[]=[];
  if(!project.package)return notes;
  admitPassiveBlockMeshes(project);

  const mainText=project.source_documents['main.json']?.original_json;
  if(!mainText)return notes;
  let main:Json;
  try{main=JSON.parse(mainText);}catch{return notes;}

  const prototypes:Record<string,Json>[]=[];
  const roots:Record<string,Json>[]=[];
  walk(main,obj=>{
    if(obj.modelName==='blockPrototype')prototypes.push(obj);
    if(obj.modelName==='blockSceneRoot')roots.push(obj);
  });
  if(!prototypes.length||!roots.length)return notes;
  if(!roots.some(root=>Array.isArray(root.children)?root.children.length===0:true))return notes;

  const hostTracker=project.preview.nodes.find(node=>node.model==='facetracker');
  const mainMaterials=new Map<string,Record<string,Json>>();
  walk(main,obj=>{
    if(obj.modelName==='defaultMaterial'&&typeof obj.identifier==='string')mainMaterials.set(obj.identifier,obj);
  });

  let grafted=project.preview.nodes.some(node=>node.id.startsWith('block-admit:')&&!node.face);
  if(!grafted&&hostTracker&&!project.preview.notes.includes(GRAFT_NOTE)){
    for(const proto of prototypes){
      const fileName=proto.fileName;
      const protoId=proto.identifier;
      if(typeof fileName!=='string'||!fileName.endsWith('.json')||typeof protoId!=='string')continue;
      if(!roots.some(root=>root.prototypeIdentifier===protoId))continue;
      const compiled=loadPrototype(core,project,fileName);
      if(!compiled||typeof compiled!=='object'||Array.isArray(compiled))continue;
      if((compiled as Record<string,Json>).modelName!=='document')continue;
      if((compiled as Record<string,Json>).version!==30)continue;

      const prefabs=new Map<string,string>();
      const materials=new Map<string,Record<string,Json>>();
      const iris=pickIrisColor(compiled);
      walk(compiled,obj=>{
        if(obj.modelName==='gltf'&&typeof obj.identifier==='string'&&typeof obj.fileName==='string')
          prefabs.set(obj.identifier,obj.fileName);
        if(obj.modelName==='defaultMaterial'&&typeof obj.identifier==='string')
          materials.set(obj.identifier,obj);
      });

      walk(compiled,obj=>{
        if(obj.modelName!=='master3_d_object_model')return;
        if(obj.name!=='Eyeball_L'&&obj.name!=='Eyeball_R')return;
        const masterId=typeof obj.identifier==='string'?obj.identifier:`${obj.name}`;
        const children=Array.isArray(obj.children)?obj.children:[];
        const mesh=children.find(child=>child&&typeof child==='object'&&!Array.isArray(child)&&(child as Record<string,Json>).modelName==='mesh') as Record<string,Json>|undefined;
        if(!mesh)return;
        const prefabId=mesh.prefabIdentifier;
        const locator=typeof prefabId==='string'?prefabs.get(prefabId):undefined;
        if(!locator)return;
        const surfaces=Array.isArray(mesh.surfaces)?mesh.surfaces:[];
        const materialIds:string[]=[];
        for(const surface of surfaces){
          if(!surface||typeof surface!=='object'||Array.isArray(surface))continue;
          const materialId=(surface as Record<string,Json>).materialIdentifier;
          if(typeof materialId!=='string'||!materialId)continue;
          materialIds.push(materialId);
          if(!project.preview.materials[materialId]?.omitted_features.includes('blockEyeDepthOrdering')){
            const sdf=admitEyeColorSdfDiffuse(project,fileName,compiled,materialId);
            const preview=socketMaterial(materialId,materials.get(materialId),project.preview.materials[materialId],iris,sdf?.key);
            if(sdf&&!project.preview.notes.includes(SDF_NOTE))project.preview.notes.push(SDF_NOTE);
            if(preview)project.preview.materials[materialId]=preview;
          }
        }
        if(!materialIds.length)return;

        const masterPreviewId=`block-admit:${masterId}`;
        const meshPreviewId=`block-admit:${typeof mesh.identifier==='string'?mesh.identifier:masterId+':mesh'}`;
        if(project.preview.nodes.some(node=>node.id===masterPreviewId||node.id===meshPreviewId))return;

        const masterTransform=transformOf(obj.transform&&typeof obj.transform==='object'&&!Array.isArray(obj.transform)?obj.transform as Record<string,Json>:undefined);
        const meshTransform=transformOf(mesh.transform&&typeof mesh.transform==='object'&&!Array.isArray(mesh.transform)?mesh.transform as Record<string,Json>:undefined);
        let masterMatrix:number[];
        let meshMatrix:number[];
        try{
          masterMatrix=core.sceneTransform(masterTransform);
          meshMatrix=core.sceneTransform(meshTransform);
        }catch{
          return;
        }

        project.preview.nodes.push({
          id:masterPreviewId,name:String(obj.name),model:'master3_d_object_model',parent:hostTracker.id,
          transform:masterTransform,local_matrix:masterMatrix,visible:true,asset_locator:null,material_ids:[],light:null,face:null,
        },{
          id:meshPreviewId,name:typeof mesh.name==='string'?mesh.name:'eyeball',model:'mesh',parent:masterPreviewId,
          transform:meshTransform,local_matrix:meshMatrix,visible:true,asset_locator:locator,material_ids:materialIds,light:null,face:null,
        });
        project.preview.mesh_instances+=1;
        grafted=true;
      });
    }
    if(grafted)project.preview.notes.push(GRAFT_NOTE);
  }

  // eyeColor ships faceMesh0 with eyes emptied and occluder_mat (opacity 0).
  // Host faceMesh0 is a different material0 path; graft the packaged occluder.
  if(hostTracker&&!project.preview.notes.includes(OCCLUDER_NOTE)
    &&!project.preview.nodes.some(node=>node.id.startsWith('block-admit:')&&!!node.face)){
    for(const proto of prototypes){
      if(typeof proto.fileName!=='string'||typeof proto.identifier!=='string')continue;
      if(!roots.some(root=>root.prototypeIdentifier===proto.identifier))continue;
      const compiled=loadPrototype(core,project,proto.fileName);
      if(!compiled||typeof compiled!=='object'||Array.isArray(compiled))continue;
      if((compiled as Record<string,Json>).modelName!=='document')continue;
      if((compiled as Record<string,Json>).version!==30)continue;
      const materials=new Map<string,Record<string,Json>>();
      walk(compiled,obj=>{
        if(obj.modelName==='defaultMaterial'&&typeof obj.identifier==='string')materials.set(obj.identifier,obj);
      });
      walk(compiled,obj=>{
        if(obj.modelName!=='facehigh')return;
        const indices=obj.indicesType&&typeof obj.indicesType==='object'&&!Array.isArray(obj.indicesType)
          ?obj.indicesType as Record<string,Json>:undefined;
        if(indices?.eyes!=='empty')return;
        const materialId=obj.materialIdentifier;
        if(typeof materialId!=='string'||!materialId)return;
        const raw=materials.get(materialId);
        if(!raw||typeof raw.opacity!=='number'||raw.opacity>1e-6)return;
        const faceId=typeof obj.identifier==='string'?obj.identifier:'eye-occluder';
        const previewId=`block-admit:${faceId}`;
        if(project.preview.nodes.some(node=>node.id===previewId))return;
        const transform=transformOf(obj.transform&&typeof obj.transform==='object'&&!Array.isArray(obj.transform)?obj.transform as Record<string,Json>:undefined);
        let matrix:number[];
        try{matrix=core.sceneTransform(transform);}catch{return;}
        project.preview.materials[materialId]={
          source_node_id:previewId,
          name:typeof raw.name==='string'?raw.name:materialId,
          kind:'unlit',
          color:[0,0,0,1],
          color_encoding:'linear',
          emissive:[0,0,0,1],
          emissive_strength:1,
          metallic:0,
          roughness:1,
          shininess:0,
          opacity:1,
          blend_mode:'replace',
          cull_mode:'back',
          double_sided:false,
          depth_test:true,
          depth_write:true,
          alpha_test:0,
          vertex_color_enabled:false,
          omitted_features:['blockEyeOccluderDepth','blockPatchIrisShading'],
          diffuse_texture_id:null,
          diffuse_texture_transform:null,
        };
        project.preview.nodes.push({
          id:previewId,
          name:typeof obj.name==='string'?obj.name:'faceMesh0',
          model:'facehigh',
          parent:hostTracker.id,
          transform,
          local_matrix:matrix,
          visible:true,
          asset_locator:null,
          material_ids:[materialId],
          light:null,
          face:{
            face_id:0,
            eyes_mode:'empty',
            mouth_mode:'patched',
            draw_halo:false,
            resolution:'high',
            distortion_mode:'vertex',
            material_enabled:true,
            extracted_texture_ids:[],
          },
        });
        project.preview.dynamic_face_meshes+=1;
        project.preview.notes.push(OCCLUDER_NOTE);
      });
      if(project.preview.notes.includes(OCCLUDER_NOTE))break;
    }
  }

  // Inline eyeColor graphs and their material slots live in the main scene.
  // The prototype contains the pass-through control ports, not the eye meshes.
  if(!project.preview.notes.includes(INLINE_NOTE)){
    const inlineMasters=project.preview.nodes.filter(node=>eyeDrivers.has(node.id)||node.name==='eyeball_left'||node.name==='eyeball_right');
    if(inlineMasters.length){
      let retinted=0;
      for(const master of inlineMasters){
        for(const child of project.preview.nodes.filter(node=>node.parent===master.id&&node.model==='mesh')){
          for(const materialId of child.material_ids){
            const current=project.preview.materials[materialId];
            if(!current||current.omitted_features.includes('blockEyeDepthOrdering'))continue;
            const sdf=admitInlineEyeColorSdfDiffuse(core,project,materialId);
            if(!sdf)continue;
            const preview=socketMaterial(materialId,mainMaterials.get(materialId),current,undefined,sdf.key);
            if(!preview)continue;
            project.preview.materials[materialId]=preview;
            if(sdf&&!project.preview.notes.includes(SDF_NOTE))project.preview.notes.push(SDF_NOTE);
            retinted+=1;
          }
        }
      }
      if(retinted>0)project.preview.notes.push(INLINE_NOTE);
    }
  }

  return notes;
}

export function isBlockAdmitEyeMesh(node:PreviewNode,nodes:PreviewNode[],hasEyeDriver=false):boolean{
  if(node.face||node.model==='facehigh')return false;
  if(node.id.startsWith('block-admit:')&&node.model==='mesh')return true;
  if(node.model==='mesh'&&hasEyeDriver)return true;
  if(node.model!=='mesh'||node.name!=='eyeball'||!node.parent)return false;
  const parent=nodes.find(item=>item.id===node.parent);
  return parent?.name==='eyeball_left'||parent?.name==='eyeball_right'||parent?.name==='Eyeball_L'||parent?.name==='Eyeball_R';
}
