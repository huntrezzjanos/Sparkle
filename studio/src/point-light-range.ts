import type {NativeSparkExport,Project} from './core';

type Row=Record<string,unknown>;
type Light={identifier:string;quadratic:number};

/** v178 DRAGON's three authored distances compile to these exact float32
 * quadratics across uncompressed, ETC and PVR. The inspector edits distance
 * only. The independent source coefficient remains one on save. */
export function pointRangeQuadratic(fields:Row):number|undefined{
  const d=fields.attenuationDistance;
  if(fields.attenuationConstant!==1||fields.attenuationLinear!==0||fields.attenuationQuadratic!==1||
    typeof d!=='number'||!Number.isFinite(d)||d<=0)return;
  const q=Math.fround(1/(d*d));
  return Number.isFinite(q)&&q>0?q:undefined;
}

export function authoredPointRange(project:Project,fields:Row){
  if(project.preview.compiled_document||project.source_extension==='arexport'||
    project.versions.length!==1||![171,178,181].includes(project.versions[0]))return;
  return pointRangeQuadratic(fields);
}

function compatibleAttenuation(out:Row,light:Light){
  const v=out.attenuation as Row|undefined;
  if(out.modelName==='pointLightSource'&&out.identifier===light.identifier&&v?.modelName==='Vector3'&&
     (!Object.hasOwn(v,'x')||v.x===1)&&(!Object.hasOwn(v,'y')||v.y===0)&&
     (v.z===1||v.z===light.quadratic))return v;
}

export function restoreSplitPointRange(source:Row,out:Row){
  const quadratic=pointRangeQuadratic(source);
  if(source.modelName!=='point_light_source_model'||typeof source.identifier!=='string'||quadratic===undefined)return;
  const v=compatibleAttenuation(out,{identifier:source.identifier,quadratic});
  if(!v)return;
  v.z=quadratic;
  if(!Object.hasOwn(out,'hitTestingVolumes'))out.hitTestingVolumes=[];
}

/** Apply only to newly generated playback members. Modify the literal in
 * place so other numbers (including integer IDs) never round-trip via JS. */
export async function restorePointLightProfiles(project:Project,output:NativeSparkExport):Promise<NativeSparkExport>{
  if(output.extension!=='arexport')return output;
  const lights=new Map<string,Light>();
  const ids=new Set(project.preview.nodes.filter(n=>n.model==='point_light_source_model').map(n=>n.id));
  const duplicates=new Set<string>();
  for(const node of project.nodes){
    if(!node.identifier||!ids.has(node.id)||node.model!=='point_light_source_model')continue;
    if(lights.has(node.identifier)){duplicates.add(node.identifier);continue;}
    const q=authoredPointRange(project,JSON.parse(node.properties_json));
    if(q!==undefined&&q!==1)lights.set(node.identifier,{identifier:node.identifier,quadratic:q});
  }
  for(const id of duplicates)lights.delete(id);
  if(!lights.size)return output;
  const {recoveryMembers}=await import('./export-playback');
  const {modify,applyEdits}=await import('jsonc-parser');
  const {packRecoveredMembers}=await import('./spark-export-zip.mjs');
  const decode=(u:Uint8Array)=>new TextDecoder('utf-8',{fatal:true}).decode(u);
  const archive=await recoveryMembers(new Blob([output.bytes as BlobPart]));
  if(!archive['export.json'])return output;
  const {files}=JSON.parse(decode(archive['export.json']));
  const profiles=new Set<string>([files?.basic,files?.etc,files?.pvr].filter(name=>typeof name==='string'&&/\.arfx$/i.test(name)));
  let changed=false;
  const now=Date.now();
  for(const name of profiles){
    if(!archive[name])continue;
    const inner=await recoveryMembers(new Blob([archive[name] as BlobPart]));
    if(!inner['main.json'])continue;
    const text=decode(inner['main.json']);
    const edits:ReturnType<typeof modify>=[];
    const visit=(node:Row,path:(number|string)[])=>{
      const light=typeof node.identifier==='string'?lights.get(node.identifier):undefined;
      if(light&&compatibleAttenuation(node,light)?.z===1)
        edits.push(...modify(text,[...path,'attenuation','z'],light.quadratic,{}));
      if(Array.isArray(node.children))node.children.forEach((child,i)=>visit(child,[...path,'children',i]));
    };
    visit(JSON.parse(text),[]);
    if(!edits.length)continue;
    inner['main.json']=new TextEncoder().encode(applyEdits(text,edits));
    archive[name]=packRecoveredMembers(inner,true,now);
    changed=true;
  }
  if(!changed)return output;
  const bytes=packRecoveredMembers(archive,false,now);
  if(bytes.length>64*1024*1024)throw Error('The updated effect is larger than 64 MiB.');
  const {bytesToHex}=await import('@noble/hashes/utils');
  return {...output,bytes,sha256:bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))};
}
