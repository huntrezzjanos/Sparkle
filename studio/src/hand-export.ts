import {bytesToHex} from '@noble/hashes/utils';
import {unzipSync,zipSync} from 'fflate';
import {applyEdits,modify} from 'jsonc-parser';
import type {CompatibilityCore,NativeSparkExport,Project,SceneNode} from './core';
import {mainSourceScene} from './source-scene';
import {writeSparkExport} from './spark-export-zip.mjs';

const decode=new TextDecoder('utf-8',{fatal:true}),encoder=new TextEncoder();
const encode=(doc:unknown)=>encoder.encode(JSON.stringify(doc));
const ordinary=new Set(['modelName','identifier','name','animationMask','cameraVisibility','outputVisibility',
  'hidden','layerIdentifier','physicsEnabled','tags','transform','renderPassIdentifiers']);
type Row={modelName:string;identifier?:string;children?:Row[]};

// Replace just the selected JSON fields. Reserializing the whole source would
// round unrelated 64-bit values in the saved scene or material definitions.
function replace(text:string,node:SceneNode,field:string,value:string|boolean){
  const path=node.pointer.split('/').slice(1).map(k=>/^\d+$/.test(k)?Number(k):k);
  return applyEdits(text,modify(text,[...path,field],value,{}));
}
function prepare(source:NativeSparkExport,manifest:SceneNode,hands:SceneNode[]){
  const pkg=source.extension==='arprojpkg';
  if(!pkg&&source.extension!=='arproj')return;
  const files:Record<string,Uint8Array>=pkg?unzipSync(source.bytes):{'project.arproj':source.bytes};
  const mains=Object.keys(files).filter(k=>/\.arproj$/i.test(k));
  if(mains.length!==1)return;
  const main=mains[0],raw=files[main];
  const inner=raw[0]===80&&raw[1]===75?unzipSync(raw):undefined;
  if(inner&&!inner['main.json'])return;
  const split=hands[0].document!==manifest.document;
  if(split&&(!pkg||!files[hands[0].document]||!(/\.scene$/i.test(hands[0].document))))return;
  const root=replace(decode.decode(inner?.['main.json']??raw),manifest,'effectUsesHandTracker',false);
  let scene=split?decode.decode(files[hands[0].document]):root;
  for(const n of hands)scene=replace(scene,n,'modelName','sceneObject');
  if(split)files[hands[0].document]=encoder.encode(scene);
  const edited=encoder.encode(split?root:scene);
  if(inner)inner['main.json']=edited;
  files[main]=inner?zipSync(inner,{level:0}):edited;
  return pkg?zipSync(files,{level:0}):files[main];
}

/** The v181 Peace Pyre device scene has ordinary node fields, a handtracker
 * model directly under focalDistance, and no per-node hand index. Compile
 * ordinary fields and children with the existing writer, restoring the native
 * model and capability only after validating identity and sibling order. */
export async function compileHandScene(core:CompatibilityCore,project:Project):Promise<NativeSparkExport|undefined>{
  if(project.source_extension==='arexport'||project.versions.length!==1)return;
  const scope=mainSourceScene(project);
  if(!scope?.manifest||![171,181].includes(scope.version))return;
  const m=JSON.parse(scope.manifest.properties_json);
  if(m.effectUsesHandTracker!==true||m.effectUsesHandGestureKeypoints||m.effectUsesSpatialHandTracking
      ||m.handTrackerMaxHands!==2||m.handTrackerMinVersion!==3)return;
  const hands=project.nodes.filter(n=>n.model==='handtracker');
  if(!hands.length||hands.length>2)return;
  for(const n of hands){
    const fields=JSON.parse(n.properties_json);
    if(n.document!==scope.scene.document||n.parent!==scope.focus.id||!n.identifier||fields.physicsEnabled
        ||Object.keys(fields).some(k=>!ordinary.has(k)))return;
  }
  const ids=hands.map(n=>n.identifier!);
  if(new Set(ids).size!==ids.length||project.nodes.filter(n=>n.identifier&&ids.includes(n.identifier)).length!==ids.length)return;
  const source=core.exportNative(project);
  const temp=prepare(source,scope.manifest,hands);
  if(!temp)return;
  const copy=core.import(temp,project.name+'.'+source.extension);
  if(copy.nodes.some(n=>n.model==='handtracker')||
    !ids.every(id=>copy.nodes.some(n=>n.identifier===id&&n.model==='sceneObject')))return;
  const compiled=await core.compileEffect(copy);
  const now=new Date(),stamp=[now.getFullYear(),now.getMonth()+1,now.getDate(),now.getHours(),now.getMinutes(),now.getSeconds()];
  const bytes=writeSparkExport(compiled.bytes,{},stamp,stamp,undefined,false,{
    source,
    capabilities:names=>[...new Set([...names,'handTracker'])].sort(),
    manifest:raw=>{
      const doc=JSON.parse(decode.decode(raw));
      if(!Array.isArray(doc.capabilities)||doc.capabilities.some((c:{name:string})=>c.name==='handTracker'))
        throw Error('Unexpected Hand Tracker capability in the compiled scene.');
      doc.capabilities.push({name:'handTracker',config:{maxHands:2,minVersion:3,minNMLMLVersion:'3000'}});
      return encode(doc);
    },
    playback:raw=>{
      const doc:Row=JSON.parse(decode.decode(raw));
      const stack=[doc];
      let count=0;
      while(stack.length){
        const current=stack.pop()!;
        for(const child of current.children??[]){
          if(child.identifier&&ids.includes(child.identifier)){
            if(current.modelName!=='focalDistance'||child.modelName!=='sceneObject'||child.identifier!==ids[count++])
              throw Error('Compiled scene changed a Hand Tracker slot.');
            child.modelName='handtracker';
          }
          stack.push(child);
        }
      }
      if(count!==ids.length)throw Error('A Hand Tracker is missing from the compiled scene.');
      return encode(doc);
    }
  });
  if(bytes.length>64*1024*1024)throw Error('The generated effect exceeds 64 MiB.');
  return {bytes,extension:'arexport',sha256:bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))};
}
