import {unzipSync,zipSync} from 'fflate';
import {applyEdits,getNodeValue,parseTree,type Edit,type Node,type ParseError} from 'jsonc-parser';
import type {NativeSparkExport} from './core';

const decode=new TextDecoder('utf-8',{fatal:true}),encode=new TextEncoder();
const stored={level:0} as const;
const isZip=(bytes:Uint8Array)=>bytes[0]===80&&bytes[1]===75;
const field=(node:Node,key:string)=>node.children?.find(p=>p.children?.[0].value===key)?.children?.[1];
const read=(node:Node,key:string)=>{const value=field(node,key);return value&&getNodeValue(value);};

// Operate on original token ranges. Spark records contain full-width
// integers and numeric spellings that a JS number round trip can change.
function rewrite(bytes:Uint8Array,visit:(node:Node,changes:Record<string,string|boolean>)=>void){
  const text=decode.decode(bytes),errors:ParseError[]=[];
  const root=parseTree(text,errors,{disallowComments:true,allowTrailingComma:false});
  if(!root||errors.length)throw Error('Invalid native Spark JSON document.');
  const edits:Edit[]=[];
  function traverse(node:Node){
    const changes:Record<string,string|boolean>={};
    visit(node,changes);
    const additions=new Map<number,string[]>();
    for(const [key,value] of Object.entries(changes)){
      const current=field(node,key),literal=JSON.stringify(value);
      if(current){edits.push({offset:current.offset,length:current.length,content:literal});continue;}
      const next=node.children?.find(p=>String(p.children?.[0].value)>key);
      const offset=next?.offset??node.offset+node.length-1, list=additions.get(offset)??[];
      list.push(JSON.stringify(key)+':'+literal);additions.set(offset,list);
    }
    for(const [offset,items] of additions){
      const tail=offset===node.offset+node.length-1;
      edits.push({offset,length:0,content:tail?(node.children?.length?',':'')+items.sort().join(','):items.sort().join(',')+','});
    }
    for(const child of field(node,'children')?.children??[])if(child.type==='object')traverse(child);
  }
  traverse(root);
  return edits.length?encode.encode(applyEdits(text,edits)):bytes;
}

export function nativePlaneCompilerError(message:string){
  return ['Unverified material culling mode.','Unverified classic material multiply mode.',
    'Source compilation of scene object plane is not implemented.',
    'The v181 plane writer requires a flat, opaque diffuse color on an unlit alpha-blended default material.'].includes(message);
}

function flatPlane(node:Node){
  const eq=(key:string,...values:unknown[])=>values.includes(read(node,key));
  const empty=(key:string)=>{const v=read(node,key);return v===undefined||(Array.isArray(v)&&v.length===0);};
  return eq('isMaterialIdentifierEnabled',true)&&typeof read(node,'materialIdentifier')==='string'&&read(node,'materialIdentifier')!==''&&
    eq('renderPass',2,'main_scene')&&eq('horizontalAlignment',1,'center')&&eq('verticalAlignment',1,'center')&&
    eq('horizontalSpacing',0)&&eq('verticalSpacing',0)&&eq('textureWidth',0.1)&&eq('textureHeight',0.1)&&
    eq('castShadow',false)&&eq('receiveShadow',false)&&empty('renderPassIdentifiers')&&empty('joints')&&empty('blendShapes')&&
    eq('deformationPrefabIdentifier',undefined,'')&&eq('skeletonIdentifier',undefined,'')&&
    !(field(node,'children')?.children??[]).some(c=>read(c,'modelName')==='blendShapes'&&(field(c,'children')?.children?.length??0)>0);
}

export interface PlaneArchiveWriter {
  source:NativeSparkExport;
  playback:(bytes:Uint8Array)=>Uint8Array;
  assets?:Record<string,{data:Uint8Array;locator:string}>;
  manifest?:(bytes:Uint8Array)=>Uint8Array;
  capabilities?:(names:string[])=>string[];
}

/** The Rust writer supplies transforms, hierarchy, layers, material uniforms,
 * capabilities, archive metadata and binaries. Supply the default Plane's
 * extra native fields at the device writer, retaining the untouched project. */
export function preparePlaneExport(source:NativeSparkExport){
  if(source.extension!=='arproj'&&source.extension!=='arprojpkg')return;
  const packaged=source.extension==='arprojpkg';
  const files:Record<string,Uint8Array>=packaged?unzipSync(source.bytes):{'project.arproj':source.bytes};
  const roots=Object.keys(files).filter(key=>/\.arproj$/i.test(key));
  if(roots.length!==1)return;
  const rootName=roots[0],originalRoot=files[rootName];
  const inside:Record<string,Uint8Array>|undefined=isZip(originalRoot)?unzipSync(originalRoot):undefined;
  const rootBytes=inside?.['main.json']??originalRoot;
  const rootJSON=JSON.parse(decode.decode(rootBytes)),version=rootJSON.version?.prod;
  if(![171,178,181].includes(version))return;
  const planes=new Map<string,string>(),materialFlags=new Map<string,{read:boolean;write:boolean;lit:boolean}>(),aliases=new Map<string,string>();
  const sections=new Set([rootName]),visited=new Set<string>();
  let eligiblePlane=false,classic=false,changed=false;
  for(const name of sections){
    if(visited.has(name))continue;
    visited.add(name);
    const original=name===rootName?rootBytes:files[name];
    const updated=rewrite(original,(node,changes)=>{
      const ref=read(node,'sectionFileLocation');
      if(typeof ref==='string'&&/\.(scene|material)$/i.test(ref)){
        const relative=ref.replaceAll('\\','/'),prefix=name.slice(0,name.lastIndexOf('/')+1);
        const targets=[...new Set([prefix+relative,relative])].filter(k=>Object.hasOwn(files,k));
        if(targets.length!==1)throw Error('Open the project folder with the referenced section '+ref+'.');
        sections.add(targets[0]);
      }
      const id=read(node,'identifier'),model=read(node,'modelName');
      if(typeof id!=='string')return;
      if(model==='facehigh'&&version!==181)eligiblePlane=true;
      if(model==='plane'){
        if(!flatPlane(node))throw Error('The native writer requires a rigid 0.1 m Plane with centered alignment and a bound material.');
        eligiblePlane=true;
        if(version!==181){
          if(planes.has(id))throw Error('Duplicate source Plane identifier.');
          planes.set(id,read(node,'materialIdentifier'));changes.modelName='sceneObject';
        }
      }
      if(model!=='defaultMaterial')return;
      classic=true;
      if(name.endsWith('.material'))aliases.set(name,id);
      if(version===181){
        const r=read(node,'readDepth'),w=read(node,'writeDepth'),lit=read(node,'lightingEnabled');
        if(typeof r==='boolean'&&typeof w==='boolean'&&typeof lit==='boolean'&&(r||w||lit)){
          if(materialFlags.has(id))throw Error('Duplicate source material identifier.');
          materialFlags.set(id,{read:r,write:w,lit});changes.readDepth=false;changes.writeDepth=false;
          if(lit)changes.lightingEnabled=false;
        }
      }else{
        if(read(node,'cullMode')===0)changes.cullMode='back';
        if(read(node,'multiplyMode')===2)changes.multiplyMode='alpha_only';
      }
    });
    if(updated===original)continue;
    changed=true;
    if(name===rootName&&inside){inside['main.json']=updated;files[name]=zipSync(inside,stored);}
    else files[name]=updated;
  }
  if((!eligiblePlane&&!classic)||!changed)return;
  function playback(bytes:Uint8Array){
    const seenPlanes=new Set<string>(),seenMaterials=new Set<string>(),drawMaterials=new Set<string>();
    const result=rewrite(bytes,(node,changes)=>{
      const id=read(node,'identifier'),model=read(node,'modelName');
      if(typeof id!=='string')return;
      if(model==='defaultMaterial'||model==='metallicRoughnessPbrMaterial')drawMaterials.add(id);
      if(planes.has(id)){
        if(model!=='sceneObject'||seenPlanes.has(id))throw Error('Compiled Plane has no unique native scene record.');
        seenPlanes.add(id);changes.modelName='plane';
        const binding=planes.get(id)!;changes.materialIdentifier=aliases.get(binding)??binding;
      }
      const flags=materialFlags.get(id);
      if(flags){
        if(model!=='defaultMaterial'||seenMaterials.has(id))throw Error('Compiled material has no unique native record.');
        seenMaterials.add(id);
        if(flags.read)changes.depthTestEnabled=true;
        if(flags.write)changes.depthWriteEnabled=true;
        if(flags.lit)changes.lightingEnabled=true;
      }
    });
    if(seenPlanes.size!==planes.size||seenMaterials.size!==materialFlags.size||
      [...planes.values()].some(id=>!drawMaterials.has(aliases.get(id)??id)))throw Error('Compiled device scene lost an authored Plane or material.');
    return result;
  }
  return {input:packaged?zipSync(files,stored):files[rootName],writer:{source,playback} satisfies PlaneArchiveWriter};
}
