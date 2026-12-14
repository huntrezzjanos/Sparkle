import {playbackIdentity} from './core';
import type * as THREE from 'three';
import type {CompatibilityCore,FaceBlendTarget,Project,SceneNode} from './core';
import type {Geometry} from './assets';
import type {PreparedFaceBlend} from './prepared-face-blend';

export interface AuthoredFaceTarget {id:string;identifier:string;prefabIdentifier:string;locator:string;weight:number;scale:number}
const tinselSource='ad2163ed2519b56a5e6699d99a50b726634684cd14d4a433d77b50ee9566a497';
export function supportsAuthoredTinsel(project:Project):boolean {
  return project.versions.length===1&&project.versions[0]===150&&project.source_documents['main.json']?.original_sha256===tinselSource;
}
function children(project:Project,parent:SceneNode):SceneNode[] {
  const prefix=parent.pointer+'/children/';
  const values=project.nodes.filter(n=>n.parent===parent.id&&n.document===parent.document&&n.pointer.startsWith(prefix));
  const ordinal=(n:SceneNode)=>{
    const suffix=n.pointer.slice(prefix.length);
    if(!/^(0|[1-9][0-9]*)$/.test(suffix)||!Number.isSafeInteger(Number(suffix)))throw new Error('Ambiguous authored shape child order.');
    return Number(suffix);
  };
  values.sort((a,b)=>ordinal(a)-ordinal(b));
  if(new Set(values.map(ordinal)).size!==values.length)throw new Error('Duplicate authored shape child.');
  return values;
}
/** Bind current editable properties, retaining the saved child order.
 * The original compiled export independently confirms the 42 target bindings.
 * Native14103a6f0/14103cc60 narrow weight f64->f32 and initialize scale=1.
 * Compiled GLB positions already contain import scale; do not apply it again.
 */
export function authoredFaceTargets(project:Project,faceId:string):AuthoredFaceTarget[] {
  const legacyWarp=project.versions.length===1&&[68,74,133].includes(project.versions[0]);
  if(!legacyWarp&&!supportsAuthoredTinsel(project))throw new Error('Authored face targets have not been verified for this project generation.');
  const faces=project.nodes.filter(n=>n.id===faceId&&n.model==='facehigh');
  if(faces.length!==1)throw new Error('Expected one authored face.');
  const groups=children(project,faces[0]).filter(n=>n.model==='blend_shapes_model');
  if(groups.length!==1)throw new Error('Expected one authored face target group.');
  const targets=children(project,groups[0]);
  if(targets.length>64)throw new Error('Too many authored face targets.');
  return targets.map(node=>{
    if(node.model!=='blendShape'||!node.identifier)throw new Error('Unsupported authored face target.');
    const p=JSON.parse(node.properties_json);
    if((p.surfaceIndex??(legacyWarp?0:undefined))!==0)throw new Error('Only the verified face surface index 0 is supported.');
    if(typeof p.weight!=='number'||!Number.isFinite(p.weight)||!Number.isFinite(Math.fround(p.weight)))throw new Error('Authored face weight must be finite float32.');
    const prefabs=project.nodes.filter(n=>(!legacyWarp||n.document===faces[0].document)&&n.identifier===p.prefabIdentifier&&n.model==='gltf');
    if(prefabs.length!==1)throw new Error('Authored face prefab is missing or ambiguous.');
    const asset=JSON.parse(prefabs[0].properties_json);
    if(typeof asset.assetLocator!=='string'||!asset.assetLocator)throw new Error('Authored face prefab has no preserved asset locator.');
    return {id:node.id,identifier:node.identifier,prefabIdentifier:p.prefabIdentifier,locator:asset.assetLocator,weight:Math.fround(p.weight),scale:1};
  });
}

export function hologramVersion(project:Project):73|171|undefined{
  if(playbackIdentity(project)==='3473191ede038d33170f72b395a59aa191e55144ac66e8f05510fda03f58ee22')return 73;
  if(playbackIdentity(project)==='728df30fd2e017d1f049f25525fe4341f366197c13ce6820aab0976cd32f42ec')return 171;
}

export function compiledShapeTargets(project:Project,source:SceneNode):AuthoredFaceTarget[]{
    const graph=project.compiled_scenes![project.preview.compiled_document!];
    let shapes=JSON.parse(source.properties_json).blendShapes;
    const groups=children(project,source).filter(n=>n.model==='blendShapes');
    if(shapes===undefined){
      if(groups.length>1)throw new Error('Ambiguous face shape groups');
      shapes=groups.length?children(project,groups[0]).map(n=>JSON.parse(n.properties_json)):[];
    }else if(groups.length){
      throw new Error('Ambiguous inline and grouped face targets');
    }
    if(!Array.isArray(shapes)||shapes.length>64)throw new Error('Invalid compiled face target list');
    const seen=new Set<string>();
    return shapes.map(shape=>{
      const weight=shape.weight===undefined?0:shape.weight;
      if(shape.modelName!=='blendShape'||typeof shape.identifier!=='string'||!shape.identifier||seen.has(shape.identifier)||
        (shape.surfaceIndex??0)!==0||(shape.nodeName??'')!==''||typeof weight!=='number'||!Number.isFinite(Math.fround(weight)))throw new Error('Invalid compiled face target');
      seen.add(shape.identifier);
      const matches=graph.prefabs.filter(p=>p.identifier===shape.prefabIdentifier&&p.model==='gltf');
      if(matches.length!==1||!matches[0].file_name)throw new Error('Missing or ambiguous compiled face target '+shape.prefabIdentifier);
      return {id:shape.identifier,identifier:shape.identifier,prefabIdentifier:shape.prefabIdentifier,locator:matches[0].file_name,weight:Math.fround(weight),scale:1};
    });
}

/** Every main-pass face keeps its own ordered targets and signed weights. */
export function compiledFaceTargets(project:Project,issues:string[]):Map<string,AuthoredFaceTarget[]> {
  const result=new Map<string,AuthoredFaceTarget[]>();
  const doc=project.preview.compiled_document;
  const graph=doc?project.compiled_scenes?.[doc]:undefined;
  if(!doc||!graph)return result;
  const nodes=new Map(project.nodes.map(n=>[n.id,n]));
  const preview=new Map(project.preview.nodes.map(n=>[n.id,n]));
  for(const object of graph.objects){
    const face=object.face;
    if(!face||object.base.render_pass!=='mainScene'||face.distortion!=='vertex'||face.halo!=='off'||face.face_id_decimal!=='0')continue;
    const id=doc+'#'+object.pointer;
    const source=nodes.get(id),node=preview.get(id);
    if(!source||!node?.face)continue;
    try{
      const definitions=compiledShapeTargets(project,source);
      if(definitions.some(target=>target.weight!==0))result.set(id,definitions);
    }catch(error){
      issues.push(node.name+' · '+(error instanceof Error?error.message:String(error)));
      node.face=null;
    }
  }
  return result;
}

/** Template reference stays fixed while each tracked frame supplies the initial
 * positions. Native146277af0 registers the template with14160b1b0;146278fa0
 * updates current streams with14160b000. Refresh141608a50 selects both separately.
 */
export class AuthoredFaceDeformation {
  private prepared=new Map<number,PreparedFaceBlend>();
  private disposed=false;
  private constructor(private core:CompatibilityCore,private base:number[],private uvs:number[],private targets:FaceBlendTarget[]){}
  static async load(core:CompatibilityCore,project:Project,faceId:string,template:THREE.BufferGeometry,
    load:(locator:string)=>Promise<Geometry>,definitions=authoredFaceTargets(project,faceId)):Promise<AuthoredFaceDeformation> {
    const position=template.getAttribute('position'),uv=template.getAttribute('uv');
    if(position?.itemSize!==3||position.count!==1351||uv?.itemSize!==2||uv.count!==1351||!template.userData.neutralFace)
      throw new Error('Expected the preserved neutral face template.');
    const targets:FaceBlendTarget[]=[];
    for(const definition of definitions){
      const asset=await load(definition.locator),p=asset.geometry.getAttribute('position'),t=asset.geometry.getAttribute('uv');
      if(!p||p.itemSize!==3||!t||t.itemSize!==2||p.count!==t.count)throw new Error('Authored face target requires XYZ and UV streams.');
      targets.push({positions:Array.from(p.array),uvs:Array.from(t.array),weight:definition.weight,scale:definition.scale});
    }
    const result=new AuthoredFaceDeformation(core,Array.from(position.array),Array.from(uv.array),targets);
    // Validate all targets, including zero-weight ones, before publishing an adapter.
    try{result.apply(result.base);}catch(error){result.dispose();throw error;}
    return result;
  }
  apply(initial:number[]):number[] {
    if(this.disposed)throw new Error('Authored face deformation is disposed.');
    if(initial.length!==1351*3&&initial.length!==1293*3)throw new Error('Unsupported authored face position count.');
    let prepared=this.prepared.get(initial.length);
    if(!prepared){prepared=this.core.prepareFaceBlend({base:this.base.slice(0,initial.length),uvs:this.uvs.slice(0,initial.length/3*2),targets:this.targets});this.prepared.set(initial.length,prepared);}
    return prepared.apply(initial);
  }
  dispose(){if(this.disposed)return;this.disposed=true;for(const p of this.prepared.values())p.dispose();this.prepared.clear();}
}
