import {publicAsset} from './public-asset';
import * as THREE from 'three';
import {bindEnvironmentAssets,environmentSourceDocuments,type EnvironmentBinding,type EnvironmentCatalog} from './environment-library.mjs';
import {EnvironmentTextures} from './environment-textures';
import {sparkEnvironmentSamplingGLSL,sparkEnvironmentBrdfGLSL} from './environment-shader.mjs';
import type {CompatibilityCore,PreviewMaterial,Project} from './core';
import {CompiledFields,compiledNode,assetBytes} from './compiled-values';
import {bindPackagedEnvironmentAssets} from './packaged-environments';

const declarations=`
uniform bool sparkEnvironmentEnabled;
uniform sampler2D sparkDiffuseEnvironment;
uniform sampler2D sparkSpecularEnvironment;
uniform bool sparkDiffuseRgbd;
uniform bool sparkSpecularRgbd;
uniform float sparkSpecularMaxLod;
uniform mat3 sparkEnvironmentRotation;
`+sparkEnvironmentSamplingGLSL+sparkEnvironmentBrdfGLSL;
const contribution=`
if (sparkEnvironmentEnabled) {
  vec3 sparkWorldNormal = normalize(geometryNormal * mat3(viewMatrix));
  vec3 sparkWorldReflection = normalize(reflect(-geometryViewDir, geometryNormal) * mat3(viewMatrix));
  vec3 sparkDiffuse = sparkSampleEnvironmentLod(sparkDiffuseEnvironment, sparkEnvironmentRotation,
    sparkWorldNormal, 0.0, 0.0, sparkDiffuseRgbd).rgb;
  vec3 sparkSpecular = sparkSampleEnvironmentLod(sparkSpecularEnvironment, sparkEnvironmentRotation,
    sparkWorldReflection, roughnessFactor, sparkSpecularMaxLod, sparkSpecularRgbd).rgb;
  vec3 sparkDiffuseFactor = mix(diffuseColor.rgb * uintBitsToFloat(1064682127u), vec3(0.0), metalnessFactor);
  vec3 sparkF0 = mix(vec3(uintBitsToFloat(1025758986u)), diffuseColor.rgb, metalnessFactor);
  float sparkRoughness = max(roughnessFactor, uintBitsToFloat(1035355554u));
  float sparkNdotV = max(dot(geometryNormal, geometryViewDir), uintBitsToFloat(981668463u));
  reflectedLight.indirectDiffuse += sparkDiffuseFactor * sparkDiffuse;
  reflectedLight.indirectSpecular += sparkEnvironmentBrdf(sparkF0, sparkRoughness, sparkNdotV) * sparkSpecular;
}
`;

function angles(binding:EnvironmentBinding):[number,number,number] {
  const value=binding.sourceTransform;
  if(value===null)return [0,0,0];
  const result=['rotationX','rotationY','rotationZ'].map(key=>value[key]);
  if(!result.every(v=>typeof v==='number'&&Number.isFinite(v)))throw new Error('Invalid saved environment rotation.');
  return result as [number,number,number];
}

type SourceEnvironmentPair={diffuse:string;specular:string;angles:[number,number,number]};
type SourceEnvironmentResolution={pair:SourceEnvironmentPair|null;issue:string|null};

/** Resolve the authored light -> environment record -> diffuse/specular IDs
 * only when the source object identifier exactly matches the compiled object.
 * The caller separately requires both texture IDs to exist uniquely in the
 * compiled graph; package asset hashes are checked by the normal decode path. */
function sourceEnvironmentPair(project:Project,document:string,objectIdentifier:string,fallbackAngles:[number,number,number]):SourceEnvironmentResolution{
  const source=project.source_documents[document];
  if(!source?.original_sha256)return {pair:null,issue:'Original source document identity is unavailable'};
  let root:unknown;
  try{
    root=environmentSourceDocuments(project,{[document]:source.original_sha256})[document]?.content;
  }catch(error){
    return {pair:null,issue:'Original source edits could not be replayed: '+(error instanceof Error?error.message:String(error))};
  }
  if(!root||typeof root!=='object')return {pair:null,issue:'Original source document is unavailable'};
  const lights:Record<string,unknown>[]=[],environments:Record<string,unknown>[]=[];
  const visit=(value:unknown):void=>{
    if(Array.isArray(value)){for(const child of value)visit(child);return;}
    if(!value||typeof value!=='object')return;
    const record=value as Record<string,unknown>;
    if(record.modelName==='environment_light_source_model')lights.push(record);
    if(record.modelName==='environment_texture_model')environments.push(record);
    for(const child of Object.values(record))visit(child);
  };
  visit(root);
  const matches=lights.filter(light=>light.identifier===objectIdentifier&&light.isEnvironmentTextureIdentifierEnabled===true);
  if(matches.length!==1)return {pair:null,issue:'No unique enabled authored environment light matches the compiled object identifier'};
  const light=matches[0],environmentId=light.environmentTextureName;
  if(typeof environmentId!=='string'||!environmentId)return {pair:null,issue:'Authored environment light has no environment texture reference'};
  const environmentMatches=environments.filter(environment=>environment.identifier===environmentId);
  if(environmentMatches.length!==1)return {pair:null,issue:'Authored environment texture reference is missing or ambiguous'};
  const environment=environmentMatches[0];
  const diffuse=environment.diffuseEnvironmentTextureIdentifier,specular=environment.specularEnvironmentTextureIdentifier;
  if(typeof diffuse!=='string'||!diffuse||typeof specular!=='string'||!specular)
    return {pair:null,issue:'Authored environment record has no complete diffuse/specular texture pair'};
  const transform=light.environmentTextureTransform;
  const rotation=transform&&typeof transform==='object'&&!Array.isArray(transform)?transform as Record<string,unknown>:{};
  const angleValues=['rotationX','rotationY','rotationZ'].map(key=>rotation[key]);
  const resultAngles:[number,number,number]=[...fallbackAngles];
  for(let i=0;i<angleValues.length;i++){
    const value=angleValues[i];
    if(value===undefined)continue;
    if(typeof value!=='number'||!Number.isFinite(value))return {pair:null,issue:'Authored environment texture rotation is invalid'};
    resultAngles[i]=value;
  }
  return {pair:{diffuse,specular,angles:resultAngles},issue:null};
}

/** An owned set of preserved environment textures for one rendered project.
 * Source lighting uses the recovered analytic shader. The original backend's
 * row orientation, mip generation and runtime specialization remain unverified.
 */
export class EnvironmentRuntime {
  private textures=new EnvironmentTextures();
  private materials=new Map<string,Record<string,THREE.IUniform>>();
  private enabled={value:false};
  readonly notes=[
    'Saved environments use the recovered analytic lighting shader; original runtime specialization remains unverified.',
    'Decoded top-down rows map to texture v=0; original backend orientation remains unverified.',
    'Specular mips are generated by WebGL; native mip filtering and original GPU appearance remain unverified.',
  ];
  readonly issues:string[]=[];
  get size(){return this.materials.size;}
  static async load(project:Project,core:CompatibilityCore):Promise<EnvironmentRuntime>{
    const result=new EnvironmentRuntime();
    try{
      let bound;
      if(project.package)bound=await bindPackagedEnvironmentAssets(project,core);
      else{
        const [textureResponse,assetResponse]=await Promise.all([fetch(publicAsset('/assets/gaze-environments/index.json')),fetch(publicAsset('/assets/gaze/catalog.json'))]);
        if(!textureResponse.ok||!assetResponse.ok)throw new Error('Preserved environment catalog is missing.');
        const catalog=await textureResponse.json() as EnvironmentCatalog;
        const assets=await assetResponse.json();
        if(assets.schema!=='spark-revival-assets/0.1'||!assets.source_document_hashes||!Object.keys(assets.source_document_hashes).length)
          throw new Error('Invalid preservation identity catalog.');
        bound=await bindEnvironmentAssets(project,catalog,assets.source_document_hashes,new URL(publicAsset('/assets/gaze-environments/'),location.href));
      }
      result.issues.push(...bound.issues.map(issue=>`${issue.material}: ${issue.reason}`));
      for(const entry of bound.materials.values()){
        const node=project.nodes.find(n=>n.id+'.material'===entry.document)??
          project.nodes.find(n=>n.document===entry.document&&n.pointer==='');
        if(!node)continue;
        const {diffuse,specular}=entry.bindings;
        if(!diffuse||!specular)continue;
        // The recovered export path writes diffuse then specular to one shared
        // runtime triple. Keep both source properties intact for authoring.
        const rotation=core.environmentTransform(angles(specular));
        angles(diffuse); // Reject malformed source even when the specular value wins.
        const matrix=new THREE.Matrix3().fromArray([rotation[0],rotation[1],rotation[2],rotation[4],rotation[5],rotation[6],rotation[8],rotation[9],rotation[10]]);
        const d=result.textures.acquire(diffuse,false),s=result.textures.acquire(specular,false);
        result.materials.set(node.id,{
          sparkEnvironmentEnabled:result.enabled,
          sparkDiffuseEnvironment:{value:d.texture},sparkSpecularEnvironment:{value:s.texture},
          sparkDiffuseRgbd:{value:d.rgbd},sparkSpecularRgbd:{value:s.rgbd},
          sparkSpecularMaxLod:{value:s.maxLod},sparkEnvironmentRotation:{value:matrix},
        });
      }
      return result;
    }catch(error){result.dispose();throw error;}
  }
  /** Archive pixels decoded by Rust, retaining RGBD alpha and encoded RGB.
   * Native 14104c83c/14104c84a select a material static pair before isEnvironmentEnabled.
   * When that pair is empty and isEnvironmentEnabled is true, reuse the scene
   * environmentLightSource pair. If compilation omitted that pair, resolve its
   * exact source environmentTextureName through environment_texture_model and
   * require unique matching compiled texture IDs. Missing-resource fallback and
   * other dynamic providers remain unrecovered. */
  static loadCompiled(project:Project,core:CompatibilityCore):EnvironmentRuntime {
    const result=new EnvironmentRuntime();
    try{
      const doc=project.preview.compiled_document,graph=doc&&project.compiled_scenes?.[doc];
      if(!doc||!graph||!project.package)throw new Error('Compiled environments require their archive.');
      const defaults=core.compiledTextureDefaults(),pbr=core.compiledMaterialDefaults('metallicRoughnessPbrMaterial');
      const envLights=graph.objects.filter(object=>object.model==='environmentLightSource');
      let scenePair:null|{diffuse:string;specular:string;angles:[number,number,number];source:'environmentLightSource'|'authoredEnvironmentTexture'}=null;
      if(envLights.length===1){
        const light=envLights[0];
        const props=JSON.parse(compiledNode(project,light.pointer).properties_json) as Record<string,unknown>;
        const diffuse=typeof props.diffuseEnvironmentTextureIdentifier==='string'?props.diffuseEnvironmentTextureIdentifier:'';
        const specular=typeof props.specularEnvironmentTextureIdentifier==='string'?props.specularEnvironmentTextureIdentifier:'';
        const rotation=props.staticEnvironmentTextureRotation&&typeof props.staticEnvironmentTextureRotation==='object'&&!Array.isArray(props.staticEnvironmentTextureRotation)
          ?props.staticEnvironmentTextureRotation as Record<string,unknown>:{};
        const angles=['rotationX','rotationY','rotationZ'].map(key=>{
          const value=rotation[key];
          if(value===undefined)return 0;
          if(typeof value!=='number'||!Number.isFinite(value))throw new Error('Invalid environmentLightSource rotation');
          return value;
        }) as [number,number,number];
        if(diffuse&&specular)scenePair={diffuse,specular,angles,source:'environmentLightSource'};
        else if(!diffuse&&!specular){
          const resolved=sourceEnvironmentPair(project,doc,light.base.identifier,angles);
          const candidate=resolved.pair;
          const textureExists=(id:string)=>graph.textures.filter(texture=>texture.model==='texture'&&texture.identifier===id).length===1;
          if(candidate&&textureExists(candidate.diffuse)&&textureExists(candidate.specular)){
            scenePair={...candidate,source:'authoredEnvironmentTexture'};
          }else{
            const reason=candidate?'authored environment texture IDs are not unique compiled textures':resolved.issue??'authored source pair could not be resolved';
            result.issues.push('environmentLightSource has no compiled pair and source fallback failed: '+reason);
          }
        }else result.issues.push('environmentLightSource has an incomplete compiled diffuse/specular texture pair');
      }else if(envLights.length>1){
        result.issues.push('Multiple environmentLightSource objects; scene provider is not selected');
      }
      type Bound={m:PreviewMaterial;angles:[number,number,number];diffuse:string;specular:string;source:'static'|'environmentLightSource'|'authoredEnvironmentTexture'};
      const materials:Bound[]=[];
      for(const m of Object.values(project.preview.materials).filter(material=>material.kind==='pbr')){
        const n=project.nodes.find(node=>node.id===m.source_node_id);if(!n)throw new Error('Missing compiled material');
        const fields=JSON.parse(n.properties_json);
        // Early FBFX writes the same texture identifiers under *TextureName.
        // Prefer an explicit canonical binding, including an empty reference.
        for(const role of ['diffuse','specular']){
          const current=role+'EnvironmentTextureIdentifier',legacy=role+'EnvironmentTextureName';
          if(fields[current]===undefined&&typeof fields[legacy]==='string')fields[current]=fields[legacy];
        }
        const r=new CompiledFields(fields,pbr.fields);
        const diffuse=r.text('diffuseEnvironmentTextureIdentifier'),specular=r.text('specularEnvironmentTextureIdentifier');
        const enabled=r.boolean('isEnvironmentEnabled');
        if(diffuse&&specular){
          materials.push({m,angles:['rotationX','rotationY','rotationZ'].map(k=>r.number('staticEnvironmentTextureRotation.'+k)) as [number,number,number],diffuse,specular,source:'static'});
          continue;
        }
        if(enabled&&scenePair){
          materials.push({m,angles:scenePair.angles,diffuse:scenePair.diffuse,specular:scenePair.specular,source:scenePair.source});
          continue;
        }
        if(!enabled)continue;
        result.issues.push(m.name+': static environment pair is unavailable; dynamic provider is not reconstructed.');
      }
      if(!materials.length)return result;
      const readers=new Map([...new Set(materials.flatMap(m=>[m.diffuse,m.specular]))].map(id=>{
        const matches=graph.textures.filter(t=>t.identifier===id&&t.model==='texture');
        if(matches.length!==1)throw new Error('Missing or ambiguous compiled file texture: '+id);
        const node=compiledNode(project,matches[0].pointer),r=new CompiledFields(JSON.parse(node.properties_json),defaults.fields);
        return [id,r] as const;
      }));
      const locators=[...new Set([...readers.values()].map(r=>r.text('fileName')))];
      if(locators.some(p=>!p))throw new Error('Compiled environment has no packaged filename.');
      const assets=locators.length?core.packageAssets(project.package,locators):{};
      const decoded=new Map(locators.map(path=>{
        const asset=assets[path],image=core.png(assetBytes(asset.data_hex));
        if(image.source_sha256!==asset.sha256)throw new Error('Decoded environment identity mismatch');
        return [path,image] as const;
      }));
      const textures=new Map([...readers].map(([id,r])=>{
        const image=decoded.get(r.text('fileName'))!,encoding=r.enumeration('colorEncoding').name.toLowerCase();
        const binding={width:r.integer('originalWidth'),height:r.integer('originalHeight'),colorEncoding:encoding,
          alphaPremultiplicationMode:r.enumeration('alphaPremultiplicationMode').name,
          coordMapping:r.enumeration('coordMapping').name,filter:r.enumeration('filter').name,
          uWrapMode:r.enumeration('sWrapMode').name,vWrapMode:r.enumeration('tWrapMode').name,
          hasOfflineMipmaps:r.boolean('hasOfflineMipmaps'),
          pixels:{width:image.width,height:image.height,colorEncoding:encoding,layout:'rgba8-top-down-straight-encoded',data:Uint8Array.from(image.rgba)}};
        const texture=result.textures.acquire(binding,false);
        texture.texture.userData.sparkCompiledTexture={id,fileName:r.text('fileName'),png_sha256:image.source_sha256,rgba_sha256:image.rgba_sha256};
        return [id,texture] as const;
      }));
      for(const {m,angles,diffuse,specular,source} of materials){
        const rotation=core.environmentTransform(angles);
        const matrix=new THREE.Matrix3().fromArray([rotation[0],rotation[1],rotation[2],rotation[4],rotation[5],rotation[6],rotation[8],rotation[9],rotation[10]]);
        const d=textures.get(diffuse)!,s=textures.get(specular)!;
        result.materials.set(m.source_node_id,{sparkEnvironmentEnabled:result.enabled,
          sparkDiffuseEnvironment:{value:d.texture},sparkSpecularEnvironment:{value:s.texture},
          sparkDiffuseRgbd:{value:d.rgbd},sparkSpecularRgbd:{value:s.rgbd},
          sparkSpecularMaxLod:{value:s.maxLod},sparkEnvironmentRotation:{value:matrix}});
        if(source==='environmentLightSource'){
          result.notes.push(m.name+': bound through environmentLightSource after empty static pair with isEnvironmentEnabled');
        }else if(source==='authoredEnvironmentTexture'){
          result.notes.push(m.name+': bound by exact source identifier join through environmentTextureName to environment_texture_model');
        }
      }
      return result;
    }catch(error){result.dispose();throw error;}
  }
  setEnabled(enabled:boolean){this.enabled.value=enabled;}
  /** Borrowed resources; valid only until this owner is disposed. */
  uniformsFor(sourceId:string):Readonly<Record<string,THREE.IUniform>>|undefined{return this.materials.get(sourceId);}
  apply(material:THREE.MeshStandardMaterial,sourceId:string):boolean{
    const uniforms=this.materials.get(sourceId);if(!uniforms)return false;
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms);
      if(!shader.fragmentShader.includes('#include <lights_fragment_end>'))throw new Error('Unsupported host material shader.');
      shader.fragmentShader=declarations+shader.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+contribution);
    };
    material.customProgramCacheKey=()=> 'spark-preserved-environment-analytic-v1';
    material.userData.sparkEnvironment={sourceId,notes:[...this.notes]};
    return true;
  }
  dispose(){this.textures.dispose();this.materials.clear();this.enabled.value=false;}
}
