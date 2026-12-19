import {bytesToHex} from '@noble/hashes/utils';
import type {CompatibilityCore,Project} from './core';
import {editMember} from './scene-edit';
import {mainSourceScene} from './source-scene';
import {skinPalette} from './skin-palette';
import {writeSparkExport} from './spark-export-zip.mjs';

type Row=Record<string,any>;
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
const encode=(v:unknown)=>encoder.encode(JSON.stringify(v));
const kids=(row:Row):Row[]=>row.children??[];
function* walk(row:Row):Generator<Row>{yield row;for(const child of kids(row))yield*walk(child);}
function check(value:unknown):asserts value{if(!value)throw Error('Cannot preserve this skeleton or its skin binding.');}

/** Keep the Rust compiler in charge of transforms, materials and binary
 * resources. A temporary hierarchy of plain transforms preserves scene IDs.
 * Restore all bones and their original palette order in each device profile. */
export async function compileSkinEffect(core:CompatibilityCore,project:Project){
  const root=mainSourceScene(project);
  if(!root)return;
  const source=core.exportNative(project);
  const rigs=new Map<string,ReturnType<typeof skinPalette>>(),bones=new Set<string>();
  const meshes=new Map<string,{rig:string;surfaces:Map<string,string[]>}>();
  const bytes=editMember(source,project,root.scene.document,raw=>{
    const doc=JSON.parse(decoder.decode(raw),(_,v)=>{
      check(typeof v!=='number'||Number.isFinite(v)&&(!Number.isInteger(v)||Number.isSafeInteger(v)));return v;
    });
    const scene=root.scene.pointer.split('/').slice(1).reduce((row,key)=>row?.[key],doc);
    check(scene?.modelName==='scene');
    const all=[...walk(scene)],ids=new Set<string>();
    for(const n of all)if(n.identifier){check(!ids.has(n.identifier));ids.add(n.identifier);}
    for(const n of all.filter(r=>r.modelName==='skeleton')){
      const palette=skinPalette(n,false),joints=[...walk(n)].filter(c=>c.modelName==='joint');
      check(n.identifier&&joints.length===palette.ids.length&&joints.every(j=>palette.ids.includes(j.identifier)));
      rigs.set(n.identifier,palette);
      for(const joint of joints){
        check(!bones.has(joint.identifier));bones.add(joint.identifier);joint.modelName='sceneObject';
      }
      n.modelName='sceneObject';delete n.jointIdentifiers;delete n.inverseBindMatrices;
    }
    check(rigs.size&&!all.some(n=>n.modelName==='joint'));
    for(const mesh of all.filter(r=>r.modelName==='mesh'&&r.skeletonIdentifier)){
      const palette=rigs.get(mesh.skeletonIdentifier);
      const slots=kids(mesh).filter(r=>r.modelName==='surfaces');
      check(palette&&mesh.identifier&&slots.length===1&&kids(slots[0]).length&&!mesh.deformationPrefabIdentifier&&!mesh.useEmbeddedBlendshapes);
      const surfaces=new Map<string,string[]>();
      for(const s of kids(slots[0])){
        check(s.modelName==='surface'&&s.identifier&&s.isMaterialIdentifierEnabled&&Array.isArray(s.joints)&&
          s.joints.length===palette.ids.length&&s.joints.every((id:string,i:number)=>palette.ids[i]===id));
        surfaces.set(s.identifier,s.joints);delete s.joints;
      }
      meshes.set(mesh.identifier,{rig:mesh.skeletonIdentifier,surfaces});delete mesh.skeletonIdentifier;
    }
    check([...rigs.keys()].every(id=>[...meshes.values()].some(m=>m.rig===id)));
    return encode(doc);
  });
  const intermediate=core.import(bytes,project.name+'.arprojpkg');
  check(!intermediate.preview.nodes.some(n=>n.model==='skeleton'));
  const compiled=await core.compileEffect(intermediate);
  const d=new Date(),stamp=[d.getFullYear(),d.getMonth()+1,d.getDate(),d.getHours(),d.getMinutes(),d.getSeconds()];
  const result=writeSparkExport(compiled.bytes,{},stamp,stamp,undefined,false,{source,playback:raw=>{
    const doc=JSON.parse(decoder.decode(raw)),seen=new Set<string>();
    for(const n of walk(doc)){
      const id=n.identifier,palette=rigs.get(id),mesh=meshes.get(id);
      if(!palette&&!mesh&&!bones.has(id))continue;
      check(!seen.has(id));seen.add(id);
      if(mesh){
        check(n.modelName==='mesh'&&n.surfaces?.length===mesh.surfaces.size);
        n.skeletonIdentifier=mesh.rig;
        for(const s of n.surfaces){check(mesh.surfaces.has(s.identifier));s.joints=mesh.surfaces.get(s.identifier);}
      }else{
        check(n.modelName==='sceneObject');
        if(!palette){n.modelName='joint';continue;}
        n.modelName='skeleton';n.joints=palette.ids;
        n.inverseBindMatrices=palette.matrices.map(values=>{
          const matrix:Row={modelName:'mat4'};
          values.forEach((v,i)=>{const r=i>>2,c=i%4;if(v!==Number(r===c))matrix['m'+r+c]=v;});
          return matrix;
        });
      }
    }
    check(seen.size===meshes.size+rigs.size+bones.size);
    return encode(doc);
  }});
  return {bytes:result,extension:'arexport' as const,sha256:bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256',result)))};
}
