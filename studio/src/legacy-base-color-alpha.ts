import {ClampToEdgeWrapping,DataTexture,LinearFilter,NoColorSpace,type MeshStandardMaterial,type Object3D} from 'three';
import type {CompatibilityCore,Project,SceneNode} from './core';
import {assetBytes} from './compiled-values';
import {indexLegacyPorts} from './legacy-ports';

/** A PBR color patch can supply alpha independently of all RGB operations.
 * Follow the saved W connection up to an untransformed file texture's A channel. */
interface Component {type:string;parameters:string;inputs:{name:string;connection:{componentIdentifier:string;portName:string}}[]}
function alphaSources(project:Project){
  const result=new Map<string,SceneNode>();
  const compiled=project.preview.compiled_document;
  const candidates=project.nodes.filter(n=>(compiled?n.document===compiled&&n.model==='component':n.model==='patch_model')&&
    n.properties_json.includes('builtin.shaders.baseColorTextureSlot'));
  if(!candidates.length)return result;
  const unique=(doc:string,id:string,model:string)=>{
    const rows=project.nodes.filter(n=>n.document===doc&&n.identifier===id&&n.model===model);
    return rows.length===1?rows[0]:undefined;
  };
  const conflicts=new Set<string>();
  function store(sink:SceneNode,materialId:string,textureId:string){
    const material=unique(sink.document,materialId,'metallicRoughnessPbrMaterial'),image=unique(sink.document,textureId,'texture');
    if(!material||!image)return;
    if(result.has(material.id))conflicts.add(material.id);
    result.set(material.id,image);
  }
  if(compiled){
    const ops=new Map<string|null,Component>(project.nodes.filter(n=>n.document===compiled&&n.model==='component').map(n=>[n.identifier,JSON.parse(n.properties_json)]));
    function input(node:Component|undefined,name:string,type:string,port:string){
      const matches=node?.inputs?.filter((x:{name:string})=>x.name===name);
      if(matches?.length!==1)return;
      const edge=matches[0].connection,source=ops.get(edge?.componentIdentifier);
      if(edge?.portName===port&&source?.type==='builtin.'+type)return source;
    }
    for(const sink of candidates){
      const n=ops.get(sink.identifier)! ,p=JSON.parse(n.parameters);
      if(n.type!=='builtin.shaders.baseColorTextureSlot'||p.textureSlotName!=='baseColorTexture')continue;
      const pack=input(n,'in0','vec4Pack','vec4'),alpha=input(pack,'w','shaders.vectorSwizzler','out0');
      const selector=input(alpha,'in1','constantStringSignal','signal'),texture=input(alpha,'in0','shaders.texture','out0');
      if(texture&&selector&&['a','w'].includes(JSON.parse(selector.parameters).value))store(sink,p.materialId,JSON.parse(texture.parameters).textureId);
    }
  }else{
    const byId=new Map(project.nodes.map(n=>[n.id,n])),indexes=new Map<string,ReturnType<typeof indexLegacyPorts>>();
    for(const sink of candidates){
      const fields=JSON.parse(sink.properties_json);
      if(fields.prototype!=='builtin.shaders.baseColorTextureSlot')continue;
      let g:SceneNode|undefined=sink;
      while(g&&g.model!=='patch_graph_model')g=byId.get(g.parent??'');
      if(!g)continue;
      let graph=indexes.get(g.id);
      if(!graph){graph=indexLegacyPorts(project,g);indexes.set(g.id,graph);}
      const index=graph;
      const connection=(n:SceneNode,tag:number)=>index.terminal(index.input(n,tag));
      const output=(pin:ReturnType<typeof connection>,type:string)=>!pin.input&&pin.tag===100&&JSON.parse(pin.owner.properties_json).prototype===type;
      const pack=connection(sink,1);
      if(!output(pack,'builtin.vec4Pack'))continue;
      const alpha=connection(pack.owner,4);
      if(!output(alpha,'builtin.shaders.vectorSwizzler'))continue;
      const mask=connection(alpha.owner,2),texture=connection(alpha.owner,1);
      if(!mask.input||!['a','w'].includes(String(mask.value?.value))||!output(texture,'builtin.shaders.texture'))continue;
      store(sink,fields.dataModelIdentifier,JSON.parse(texture.owner.properties_json).dataModelIdentifier);
    }
  }
  for(const id of conflicts)result.delete(id);
  return result;
}

export function bindLegacyBaseColorAlpha(project:Project,core:CompatibilityCore,groups:Map<string,Object3D>,issues:string[]){
  if(!project.package)return;
  const masks=alphaSources(project);
  if(!masks.size)return;
  const nodes=new Map(project.nodes.map(n=>[n.id,n]));
  const textures=new Map<string,DataTexture>();
  for(const node of project.preview.nodes){
    // Match the direct primitive mesh to its scene record, keeping unrelated
    // nested geometry and imported sub-material assignments intact.
    if(node.model!=='plane')continue;
    const record=nodes.get(node.id),group=groups.get(node.id);
    if(!record||!group)continue;
    const materialId=JSON.parse(record.properties_json).materialIdentifier,mat=project.preview.materials[materialId];
    const image=mat&&masks.get(mat.source_node_id);
    if(!image)continue;
    try{
      const f=JSON.parse(image.properties_json),compiled=!!project.preview.compiled_document;
      const file=compiled?f.fileName:f.assetLocator;
      if(!file||!file.toLowerCase().endsWith('.png')||![0,'clamp',undefined].includes(compiled?f.sWrapMode:f.uWrapMode)||
        ![0,'clamp',undefined].includes(compiled?f.tWrapMode:f.vWrapMode)||![1,'bilinear',undefined].includes(f.filter))continue;
      let texture=textures.get(image.id);
      if(!texture){
        const asset=core.packageAssets(project.package,[file])[file];
        const decoded=core.png(assetBytes(asset.data_hex));
        if(decoded.source_sha256!==asset.sha256)throw Error('Base-color alpha image identity differs.');
        const rgba=Uint8Array.from(decoded.rgba);
        for(let i=0;i<rgba.length;i+=4)rgba[i+1]=rgba[i+3];
        texture=new DataTexture(rgba,decoded.width,decoded.height);
        texture.colorSpace=NoColorSpace;texture.flipY=false;texture.minFilter=texture.magFilter=LinearFilter;
        texture.wrapS=texture.wrapT=ClampToEdgeWrapping;texture.needsUpdate=true;textures.set(image.id,texture);
      }
      for(const child of group.children){
        const material=(child as unknown as {material?:MeshStandardMaterial}).material;
        if(!material?.isMeshStandardMaterial||material.alphaMap)continue;
        material.alphaMap=texture;
        const previous=material.onBeforeCompile,oldKey=material.customProgramCacheKey();
        material.onBeforeCompile=function(shader,renderer){
          previous.call(this,shader,renderer);
          shader.fragmentShader=shader.fragmentShader.replace('#include <alphamap_fragment>','diffuseColor.a = opacity;\n#include <alphamap_fragment>');
        };
        material.customProgramCacheKey=()=>oldKey+'|patchBaseColorAlpha';
        material.needsUpdate=true;
      }
    }catch(e){issues.push(node.name+' base-color alpha: '+String(e));}
  }
  return ()=>{for(const t of textures.values())t.dispose();};
}
