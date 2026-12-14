import * as THREE from 'three';
import type {AssetLibrary} from '../assets';
import type {CompatibilityCore,Project} from '../core';
import type {MountedBlockMesh} from '../authored-block-instances';
import type {TrackedFaceGeometry} from '../tracked-face-surface';
import {assetBytes} from '../compiled-values';
import {sparkDefaultMultiplyGLSL} from '../default-multiply-shader';
import {section,trackedSignals} from './signals';

type Row=Record<string,any>;
type Files=Record<string,Uint8Array>;
interface Candidate {
  id:string;instance:string;document:Row;geometryOwner:Project;
  readTexture:(name:string)=>Uint8Array;
  meshFile:(asset:Row)=>string;
}
export interface TrackedBlock {
  id:string;
  root:THREE.Group;
  meshes:number;
  triangles:number;
  update(frame:TrackedFaceGeometry|null):number;
  dispose():void;
}

function bytes(core:CompatibilityCore,p:Project,paths:string[]):Files{
  const files=core.packageAssets(p.package!,paths),out:Files=Object.create(null);
  for(const path of paths){
    const file=files[path];
    if(!file||file.bytes>16*1024*1024||file.data_hex.length!==file.bytes*2)throw Error('Missing block asset '+path);
    out[path]=assetBytes(file.data_hex);
  }
  return out;
}

async function sources(core:CompatibilityCore,project:Project,mounted:MountedBlockMesh[]){
  const peer=new Map<string,Row>(),candidates:Candidate[]=[];
  const doc=project.preview.compiled_document;
  if(doc){
    const parent=JSON.parse(project.source_documents[doc].original_json);
    const components=section(parent,'components');
    const eyes=new Set(components.filter(c=>c.type==='builtin.eye').map(c=>c.identifier));
    if(!eyes.size)return;
    const live=new Set(components.filter(c=>c.type==='builtin.blockInputOutside'&&
      c.inputs?.some((i:Row)=>eyes.has(i.connection?.componentIdentifier))).map(c=>JSON.parse(c.parameters).targetBlockInstanceIdentifier));
    if(!live.size)return;
    for(const link of project.compiled_block_links??[]){
      if(link.host_document!==doc||!project.source_documents[link.target_document])continue;
      const document=JSON.parse(project.source_documents[link.target_document].original_json);
      const instance=link.host_identifier,id=doc+'#'+link.host_pointer;
      if(peer.has(instance))throw Error('Ambiguous block instance.');
      peer.set(instance,document);
      if(!live.has(instance)||!section(document,'components').some(n=>n.type==='builtin.blockInputInside'))continue;
      candidates.push({instance,id,document,geometryOwner:project,meshFile:a=>a.fileName,
        readTexture:name=>bytes(core,project,[name])[name]});
    }
    return {parent,peer,candidates};
  }
  if(!mounted.some(m=>m.project.nodes.some(n=>n.model==='skeleton'))||
    project.nodes.filter(n=>n.model==='block_scene_model').length!==2||
    !project.nodes.some(n=>n.model==='template_patch_model'&&JSON.parse(n.properties_json).templateId==='builtin.eye'))return;
  const {makeupHostComponents}=await import('../makeup-host-graph');
  const {previewLegacyBlockScene}=await import('../legacy-eyelash-scene');
  const {legacyMakeupComponents}=await import('../legacy-makeup-components');
  const parent={children:[{modelName:'components',children:makeupHostComponents(core,project)}]};
  for(const def of project.nodes.filter(n=>n.model==='block_model')){
    const data=JSON.parse(def.properties_json),path=data.assetLocator??data.referenceLocator?.path;
    if(typeof path!=='string'||!path.toLowerCase().endsWith('.arblock'))continue;
    const base=path.slice(0,path.lastIndexOf('/')+1);
    const outer=bytes(core,project,[path]),source=core.import(outer[path],'block.arproj');
    const images=source.nodes.filter(n=>n.model==='texture').map(n=>base+JSON.parse(n.properties_json).assetLocator);
    if(images.length)Object.assign(outer,bytes(core,project,images));
    const {document,assets}=previewLegacyBlockScene(core,outer,path,legacyMakeupComponents(source));
    for(const instance of data.instances??[]){
      if(peer.has(instance))throw Error('Duplicate block definition.');
      peer.set(instance,document);
      const id=project.nodes.find(n=>n.identifier===instance&&n.model==='block_scene_model')?.id;
      const geometryOwner=mounted.find(m=>m.instance===id)?.project;
      if(!geometryOwner||!id)continue;
      const files=new Map(geometryOwner.nodes.filter(n=>n.model==='gltf').map(n=>[n.identifier,JSON.parse(n.properties_json).assetLocator]));
      candidates.push({instance,id,geometryOwner,document,readTexture:name=>assets[name],meshFile:a=>files.get(a.identifier)});
    }
  }
  return {parent,peer,candidates};
}

function alphaSkin(core:CompatibilityCore,raw:Row,file:string,image:Uint8Array,rgba:number[]){
  if(!['alphaOnly','invertAlphaOnly'].includes(raw.multiplyMode)||raw.blendMode!=='alpha'||!image)throw Error('Unsupported skin surface.');
  const decoded=/\.ktx$/i.test(file)?core.ktx(image):core.png(image);
  const map=new THREE.DataTexture(new Uint8Array(decoded.rgba),decoded.width,decoded.height);
  map.flipY=false;map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipMapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  const material=new THREE.MeshPhongMaterial({color:new THREE.Color().fromArray(rgba),opacity:rgba[3],map,
    transparent:true,side:raw.doubleSided?THREE.DoubleSide:THREE.FrontSide,
    depthTest:raw.depthTestEnabled===true,depthWrite:raw.depthWriteEnabled===true,specular:0});
  const mode=raw.multiplyMode==='invertAlphaOnly'||raw.invertMultiply===true?3:2;
  material.onBeforeCompile=shader=>{
    shader.uniforms.sparkMultiplyMode={value:mode};
    shader.fragmentShader='uniform int sparkMultiplyMode;\n'+sparkDefaultMultiplyGLSL+'\n'+shader.fragmentShader.replace('#include <map_fragment>',
      'diffuseColor=sparkDefaultMultiply(diffuseColor,texture2D(map,vMapUv),sparkMultiplyMode);');
  };
  material.customProgramCacheKey=()=>'tracked-skin-alpha-'+mode;
  material.addEventListener('dispose',()=>map.dispose());
  return material;
}

function palette(skeleton:Row,objects:Map<string,THREE.Object3D>,geometry:THREE.BufferGeometry){
  const ids:string[]=skeleton.joints,bind:Row[]=skeleton.inverseBindMatrices;
  if(!ids?.length||ids.length!==bind?.length||new Set(ids).size!==ids.length)throw Error('Invalid block joint palette.');
  const bones=ids.map(id=>{
    const joint=objects.get(id);
    if(!(joint instanceof THREE.Bone))throw Error('Joint outside block.');
    return joint;
  });
  const inverse=bind.map(row=>{
    if(row.modelName!=='mat4')throw Error('Invalid inverse matrix.');
    const a=Array.from({length:16},(_,i)=>row['m'+Math.floor(i/4)+(i%4)]??Number(i%5===0));
    if(!a.every(Number.isFinite))throw Error('Invalid inverse matrix element.');
    return new THREE.Matrix4().fromArray(a);
  });
  const indices=geometry.getAttribute('skinIndex'),weights=geometry.getAttribute('skinWeight');
  if(!indices||!weights||indices.count!==weights.count||indices.count!==geometry.getAttribute('position').count||
    indices.array.some(i=>i>=bones.length))throw Error('Invalid weighted block surface.');
  return new THREE.Skeleton(bones,inverse);
}

async function build(core:CompatibilityCore,library:AssetLibrary,host:THREE.Object3D,order:number,
  parent:Row,peer:Map<string,Row>,block:Candidate):Promise<TrackedBlock|undefined>{
  const {id,document,instance}=block;
  const raw=new Map<string,Row>(),objects=new Map<string,THREE.Object3D>(),meshes:Row[]=[];
  const root=new THREE.Group(),surfaces:THREE.SkinnedMesh[]=[],materials=new Map<string,THREE.Material>();
  const hidden=new Set(section(document,'layers').filter(n=>n.hidden).map(n=>n.identifier));
  for(const group of ['textures','materials','prefabs'])for(const r of section(document,group))raw.set(r.identifier,r);
  function mount(row:Row,parent:THREE.Object3D,depth:number){
    if(depth>128||objects.size>8192||raw.has(row.identifier))throw Error('Invalid block hierarchy.');
    const node=row.modelName==='joint'?new THREE.Bone():new THREE.Group(),t=row.transform??{};
    node.name=row.name??'';node.renderOrder=host.renderOrder;node.userData.sourceId=id;
    node.visible=!row.hidden&&!hidden.has(row.layerIdentifier);
    const matrix=core.sceneTransform({position:[t.x??0,t.y??0,t.z??0],rotation:[t.rotationX??0,t.rotationY??0,t.rotationZ??0],
      scale:[t.scaleX??1,t.scaleY??1,t.scaleZ??1]});
    node.matrix.fromArray(matrix).decompose(node.position,node.quaternion,node.scale);
    parent.add(node);
    if(row.identifier){objects.set(row.identifier,node);raw.set(row.identifier,row);}
    if(row.modelName==='mesh'&&row.skeletonIdentifier)meshes.push(row);
    for(const child of row.children??[])mount(child,node,depth+1);
  }
  const scene=section(document,'scene');
  if(!scene.length||!section(document,'components').some(n=>n.type==='builtin.sceneObjectPositionX'))return;
  for(const node of scene)mount(node,root,0);
  if(!meshes.length)return;
  root.visible=false;root.renderOrder=host.renderOrder;root.updateMatrixWorld(true);
  const signals=trackedSignals(parent,peer,instance,objects);
  if(!signals.count||!signals.colors.size)return;
  const files=meshes.map(m=>block.meshFile(raw.get(m.prefabIdentifier)!));
  const load=await library.bind(block.geometryOwner,files);
  function dispose(){
    root.removeFromParent();
    for(const surface of surfaces)surface.skeleton.dispose();
    for(const material of materials.values())material.dispose();
  }
  let triangles=0;
  try{
    for(const [i,m]of meshes.entries()){
      const source=await load(files[i]),anchor=objects.get(m.identifier)!;
      const parts=source.surfaces??[source];
      if(parts.length!==m.surfaces?.length)throw Error('Invalid skin surface count.');
      for(const [index,part]of parts.entries()){
        const key=m.surfaces[index].materialIdentifier;
        let material=materials.get(key);
        if(!material){
          const slot=raw.get(key),color=signals.colors.get(key),image=raw.get(slot?.multiplyTextureIdentifier);
          if(!slot||!color||!image?.fileName)throw Error('Missing tracked skin alpha image.');
          material=alphaSkin(core,slot,image.fileName,block.readTexture(image.fileName),color);
          materials.set(key,material);
        }
        const skeleton=palette(raw.get(m.skeletonIdentifier)!,objects,part.geometry);
        const mesh=new THREE.SkinnedMesh(part.geometry,material);
        mesh.name=anchor.name;mesh.userData.sourceId=id;mesh.renderOrder=order;mesh.frustumCulled=false;
        mesh.bind(skeleton,anchor.matrixWorld);anchor.add(mesh);surfaces.push(mesh);triangles+=part.triangles;
      }
    }
    return {root,id,triangles,meshes:surfaces.length,dispose,update(frame){
      const writes=frame?signals.update(frame):0;
      root.visible=writes===signals.count;
      return writes;
    }};
  }catch(e){dispose();throw e;}
}

/** Mount a block once, only after all its surfaces are ready. The viewport
 * keeps its ordinary source path for every unrelated or unsupported block. */
export async function mountTrackedBlocks(core:CompatibilityCore,project:Project,library:AssetLibrary,
  mounted:MountedBlockMesh[],groups:Map<string,THREE.Object3D>,orders:Map<string,number>,stride:number,
  isCurrent:()=>boolean,ready:(rig:TrackedBlock)=>void){
  const source=await sources(core,project,mounted);
  if(!source)return;
  for(const block of source.candidates){
    const host=groups.get(block.id);
    if(!host||!isCurrent())continue;
    const rig=await build(core,library,host,(orders.get(block.id)??0)*stride,source.parent,source.peer,block);
    if(!rig)continue;
    if(!isCurrent()){rig.dispose();return;}
    host.add(rig.root);ready(rig);
  }
}
