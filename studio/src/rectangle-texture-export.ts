import {bytesToHex} from '@noble/hashes/utils';
import {applyEdits,modify} from 'jsonc-parser';
import type {CompatibilityCore,Project} from './core';
import {sourceTextureChoices} from './material-textures';
import {writeSparkExport} from './spark-export-zip.mjs';

const defaults={scaleU:1,scaleV:1,offsetU:0,offsetV:0};
const axes=Object.keys(defaults) as (keyof typeof defaults)[];

// Spark's modern textureTransform omits default components. Preserve the
// editable archive and apply the authored transform to each compiled profile.
export async function compileTiledRectangles(core:CompatibilityCore,project:Project){
  if(project.preview.compiled_document||project.versions.length!==1||![171,178,181].includes(project.versions[0]))return;
  let base=project;
  const transforms=new Map<string,Record<string,number|string>>();
  for(const material of project.nodes.filter(node=>node.model==='defaultMaterial')){
    const data=JSON.parse(material.properties_json);
    const uv=data.diffuseTextureTransform;
    if(!material.identifier||!uv||!axes.some(key=>(uv[key]??defaults[key])!==defaults[key]))continue;
    if(uv.rotation||Object.keys(uv).some(key=>!(key in defaults)&&key!=='rotation')||
       !axes.every(key=>Number.isFinite(Math.fround(uv[key]??defaults[key])))||
       data.isDiffuseTextureIdentifierEnabled!==true||data.lightingEnabled||
       ![4,5,'replace','alpha'].includes(data.blendMode)||transforms.has(material.identifier))return;
    const file=sourceTextureChoices(project,material).find(choice=>choice.reference===data.diffuseTextureName||choice.node.identifier===data.diffuseTextureName);
    if(file?.node.model!=='texture')return;
    const references=new Set([material.identifier,material.document]);
    if(!project.nodes.some(node=>node.model==='rectangle_model'&&references.has(JSON.parse(node.properties_json).materialIdentifier)))return;
    const saved:Record<string,number|string>={modelName:'textureTransform'};
    for(const key of axes)if((uv[key]??defaults[key])!==defaults[key])saved[key]=Math.fround(uv[key]);
    transforms.set(material.identifier,saved);
    base=core.edit(base,material.id,JSON.stringify({diffuseTextureTransform:{...uv,...defaults}}));
  }
  if(!transforms.size)return;
  const compiled=await core.compileEffect(base);
  const now=new Date();
  const stamp=[now.getFullYear(),now.getMonth()+1,now.getDate(),now.getHours(),now.getMinutes(),now.getSeconds()];
  const bytes=writeSparkExport(compiled.bytes,{},stamp,stamp,undefined,false,{
    source:core.exportNative(project),
    playback:(raw:Uint8Array)=>{
      const text=new TextDecoder().decode(raw),doc=JSON.parse(text);
      const group=doc.children.findIndex((section:{modelName:string})=>section.modelName==='materials');
      const materials=doc.children[group]?.children??[];
      const edits=[];
      for(const [identifier,uv] of transforms){
        const index=materials.findIndex((row:{identifier:string})=>row.identifier===identifier);
        if(index<0||materials[index].modelName!=='defaultMaterial'||materials[index].diffuseTextureTransform?.modelName!=='textureTransform')
          throw Error('Could not locate the compiled rectangle material for '+identifier);
        edits.push(...modify(text,['children',group,'children',index,'diffuseTextureTransform'],uv,{}));
      }
      return new TextEncoder().encode(applyEdits(text,edits));
    }
  });
  return {extension:'arexport' as const,bytes,sha256:bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))};
}
