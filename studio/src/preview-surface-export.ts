import {applyEdits,modify,type JSONPath} from 'jsonc-parser';
import {md5} from '@noble/hashes/legacy';
import {bytesToHex} from '@noble/hashes/utils';
import {writeSparkExport} from './spark-export-zip.mjs';
import type {NativeSparkExport} from './core';

// Lossless copy of the 64 x 64 RGBA8 data in sparkFallbackPixels(). Checked
// against the editor's pixel generator after decoding with the Studio core.
const image=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAAhElEQVR42u3WoREAIAwEwRTGQP+tpAmwQAnJClQUa+5jzLXvl5nPq34PAACaA3T78H8HAKA7gAoAAGAHqAAAAHaACgAAYAeoAAAAdoAKAABgB6gAAAB2gAoAAGAHqAAAAHaACgAAYAeoAAAAdoAKAABgB6gAAAB2gAoAAGAHqAAAAGXuB01TqoZFGi9uAAAAAElFTkSuQmCC'),c=>c.charCodeAt(0));
const fileName=bytesToHex(md5(image))+'.png';
type Row={modelName:string;identifier?:string;children?:Row[];materialIdentifier?:string;lightingEnabled?:boolean};
const decode=new TextDecoder('utf-8',{fatal:true});

/** Give compiled-only consumers an ordinary unlit PNG surface. The editor
 * version of the project must still contain the artist's empty material slots.
 * Only change the generated device resources, never round-trip other values
 * through JS numbers (Spark stores 64-bit IDs). */
export async function writePreviewSurfaces(compiled:NativeSparkExport,source:NativeSparkExport,id:string,surfaces:string[]):Promise<NativeSparkExport>{
  const identifier='texture:1-'+crypto.randomUUID();
  function playback(bytes:Uint8Array){
    let text=decode.decode(bytes);
    const root:Row=JSON.parse(text),groups=root.children??[];
    const textures=groups.findIndex(n=>n.modelName==='textures'),materials=groups.findIndex(n=>n.modelName==='materials');
    const list=groups[materials]?.children??[],index=list.findIndex(n=>n.identifier===id);
    if(textures<0||index<0||list[index].modelName!=='defaultMaterial'||list[index].lightingEnabled)
      throw Error('The compiled preview surface lost its material or texture table.');
    const expected=new Set(surfaces);
    function visit(n:Row){
      if(n.materialIdentifier===id&&(!n.identifier||!expected.delete(n.identifier)))
        throw Error('Unexpected preview surface binding.');
      n.children?.forEach(visit);
    }
    visit(root);
    if(expected.size)throw Error('The device scene is missing a preview surface.');
    const set=(path:JSONPath,value:unknown)=>{text=applyEdits(text,modify(text,path,value,{}));};
    const record={fileName,identifier,modelName:'texture',name:'Sparkle fallback',originalWidth:64,originalHeight:64,
      colorEncoding:'sRGB',filter:'nearest',sWrapMode:'repeat',tWrapMode:'repeat'};
    const path=['children',textures,'children'];
    if(groups[textures].children)set([...path,-1],record);
    else set(path,[record]);
    set(['children',materials,'children',index,'diffuseTextureIdentifier'],identifier);
    // FallbackSurface is an opaque depth-writing draw. An alpha-blended
    // substitute can move a coplanar plane after the text or other meshes.
    set(['children',materials,'children',index,'blendMode'],'replace');
    return new TextEncoder().encode(text);
  }
  const now=new Date(),timestamp=[now.getFullYear(),now.getMonth()+1,now.getDate(),now.getHours(),now.getMinutes(),now.getSeconds()];
  const bytes=writeSparkExport(compiled.bytes,{},timestamp,timestamp,undefined,false,{
    source,playback,assets:{[fileName]:{data:image,locator:fileName}}
  });
  if(bytes.length>64*1024*1024)throw Error('Generated effect exceeds the 64 MiB Studio export limit.');
  const sha256=bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)));
  return {bytes,sha256,extension:'arexport'};
}
