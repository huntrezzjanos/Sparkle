import * as THREE from 'three';
import type {CompatibilityCore,Project} from './core';
import {sparkFacePaintGLSL} from './face-paint-shader';
import {nativeBlendOptions} from './material-blend';
import {literalMakeupInputs} from './literal-makeup-inputs.mjs';
import {authoredStockMakeup} from './authored-stock-makeup.mjs';
import {encodedImageSize} from './compiled-image-textures';
import maskUrl from './artwork/warhead-makeup-color-mask.png?url';
import lightingUrl from './artwork/warhead-makeup-lighting.png?url';
import ambientOcclusionUrl from './artwork/warhead-makeup-ambient-occlusion.png?url';
import environmentUrl from './artwork/warhead-makeup-environment.png?url';

type MakeupPort={color:[number,number,number,number];opacity:number};

const vertexInputs=`
uniform mat4 paintVideoProjection;
uniform vec2 paintVideoScale;
varying vec2 paintCameraUv,paintDiffuseUv;
varying vec3 paintMakeupEnvironmentNormal;
${sparkFacePaintGLSL}
`;
const vertexInputsMain=`
 paintCameraUv=sparkFacePaintCameraUv(paintVideoProjection*modelMatrix,vec4(position,1.0),paintVideoScale);
 paintDiffuseUv=uv;
 paintMakeupEnvironmentNormal=normalMatrix*normal;
`;
const vertexShader=`
${vertexInputs}
void main(){
 ${vertexInputsMain}
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`;

const graphShader=`
uniform sampler2D paintCameraTexture,paintDiffuseTexture,paintAmbientOcclusionTexture;
uniform sampler2D paintMakeupLightingTexture,paintMakeupEnvironmentTexture;
uniform vec4 paintEyelinerColor,paintEyeshadowColor,paintLipsColor;
uniform float paintEyelinerOpacity,paintEyeshadowOpacity,paintLipsOpacity;
uniform float paintMakeupLightness,paintMakeupSaturation;
uniform float paintMakeupLightSensitivity,paintMakeupSpecularThreshold,paintMakeupSpecularIntensity;
uniform float paintMakeupReflectivity;
uniform vec3 paintControls;
uniform float paintOpacity,paintAlphaTest;
uniform bool paintActive;
varying vec2 paintCameraUv,paintDiffuseUv;
varying vec3 paintMakeupEnvironmentNormal;
${sparkFacePaintGLSL}
vec4 sparkMakeupColor(vec3 mask){
 // Source graph: mask.rgb * [lips, eyeliner, shadow] opacity, Sum Normalize,
 // then a color-weighted sum. Alpha is the independently clamped raw weight sum.
 vec3 weights=mask*vec3(paintLipsOpacity,paintEyelinerOpacity,paintEyeshadowOpacity);
 float weightSum=weights.r+weights.g+weights.b;
 vec3 normalizedWeights=weights/max(weightSum,0.01);
 vec3 rgb=paintLipsColor.rgb*normalizedWeights.r
        +paintEyelinerColor.rgb*normalizedWeights.g
        +paintEyeshadowColor.rgb*normalizedWeights.b;
 // The authored Makeup Shader adds Lightness * 0.6 before its Saturation group.
 rgb+=vec3(paintMakeupLightness*0.6);
 float luma=dot(rgb,vec3(0.2989,0.587,0.114));
 rgb+=(rgb-vec3(luma))*paintMakeupSaturation;
 return vec4(rgb,min(weightSum,1.0));
}
float sparkMakeupSrgbToLinear(float value){
 // Authored RGB_To_XYZ graph: low branch x*0.0773993808; high branch
 // ((x+0.055)*0.9478672986)^2. The source graph uses an explicit square.
 if(value<0.04045)return value*0.0773993808;
 float shifted=(value+0.055)*0.9478672986;
 return shifted*shifted;
}
float sparkMakeupLinearToSrgb(float value){
 // XYZ_To_RGB node 134207 scales its XYZ input by .01 BEFORE matrix node
 // 134027. That matrix output feeds sqrt node 248770 directly. LabToRgb
 // already applies the XYZ scale below; applying it here again darkens lips.
 if(value<0.0031308)return value*12.92;
 return 1.055*sqrt(value)-0.055;
}
float sparkMakeupLabForward(float value){
 if(value>0.00886)return pow(value,0.3333333333);
 return value*7.787+0.13793103396892548;
}
float sparkMakeupLabInverse(float value){
 if(value>0.206897)return value*value*value;
 return value*0.1284191601-0.017712855711579323;
}
vec3 sparkMakeupRgbToLab(vec3 rgb){
 vec3 linearRgb=vec3(sparkMakeupSrgbToLinear(rgb.r),sparkMakeupSrgbToLinear(rgb.g),sparkMakeupSrgbToLinear(rgb.b));
 vec3 xyz=mat3(
  0.4124564,0.2126729,0.0193339,
  0.3575761,0.7151522,0.119192,
  0.1804375,0.072175,0.9503041
 )*linearRgb*100.0;
 vec3 relative=xyz*vec3(0.0105211106,0.01,0.0091841702);
 vec3 f=vec3(sparkMakeupLabForward(relative.r),sparkMakeupLabForward(relative.g),sparkMakeupLabForward(relative.b));
 return vec3(116.0*f.y-16.0,500.0*(f.x-f.y),200.0*(f.y-f.z));
}
vec3 sparkMakeupLabToRgb(vec3 lab){
 float fy=(lab.x+16.0)*0.008620689623057842;
 vec3 f=vec3(fy+lab.y*0.002,fy,fy-lab.z*0.005);
 vec3 xyz=vec3(
  sparkMakeupLabInverse(f.x)*95.047,
  sparkMakeupLabInverse(f.y)*100.0,
  sparkMakeupLabInverse(f.z)*108.883
 )*0.01;
 vec3 linearRgb=mat3(
  3.2404542,-0.969266,0.0556434,
  -1.5371585,1.8760108,-0.2040259,
  -0.4985314,0.041556,1.0572252
 )*xyz;
 return vec3(sparkMakeupLinearToSrgb(linearRgb.r),sparkMakeupLinearToSrgb(linearRgb.g),sparkMakeupLinearToSrgb(linearRgb.b));
}
float sparkMakeupFaceLuma(vec3 faceColor){
 float luma=dot(faceColor,vec3(0.2989,0.587,0.114));
 // Authored root nodes: luma * 0.7, then + 0.3, then smoothstep(0,1.3).
 return smoothstep(0.0,1.3,luma*0.7+0.3);
}
float sparkMakeupLevels(float value,float minimum,float maximum){
 // builtin.mathFromRange is the inverse of mathToRange, followed by Clamp.
 return clamp((value-minimum)/(maximum-minimum),0.0,1.0);
}
float sparkMakeupSpecularPower(float channel){
 // Root To Range 125869 maps the lighting map's green channel from 6 to 1
 // before passing it to Lighting / Smoother Highlight's Power node.
 return mix(6.0,1.0,channel);
}
vec2 sparkMakeupEquirectMap(vec3 direction){
 vec3 n=normalize(direction);
 // Source graph unpacks x/y/z, computes atan2(z,x), then (PI-angle)/(2PI)
 // and acos(y)/PI. This preserves its y-up equirectangular orientation.
 float longitude=atan(n.z,n.x);
 return vec2((3.1415926536-longitude)/6.2831853072,acos(clamp(n.y,-1.0,1.0))/3.1415926536);
}
vec4 sparkMakeupDiffuse(out vec4 cameraValue){
 vec3 mask=texture2D(paintDiffuseTexture,paintDiffuseUv).rgb;
 vec4 diffuse=sparkMakeupColor(mask);
 cameraValue=paintActive?texture2D(paintCameraTexture,paintCameraUv):vec4(0.5,0.5,0.5,1.0);
 float faceLuma=sparkMakeupFaceLuma(cameraValue.rgb);
 float screenLevel=sparkMakeupLevels(faceLuma,0.3137254902,0.8235294118);
 float multiplyLevel=sparkMakeupLevels(faceLuma,0.2196078431,0.5215686275);
 // Source graph: Levels -> H1 Screen (alpha .5) -> H2 Multiply (alpha .5).
 vec3 screenColor=1.0-(1.0-diffuse.rgb)*(1.0-vec3(screenLevel));
 diffuse.rgb=mix(diffuse.rgb,screenColor,0.5);
 diffuse.rgb=mix(diffuse.rgb,diffuse.rgb*vec3(multiplyLevel),0.5);
 // AO's red-channel multiply follows both face-luma blend groups.
 diffuse.rgb*=texture2D(paintAmbientOcclusionTexture,paintDiffuseUv).r;
 // The source Lighting group operates in Lab. The three linear map channels
 // drive area, specular power, and shine alpha respectively.
 vec3 light=texture2D(paintMakeupLightingTexture,paintDiffuseUv).rgb;
 vec3 lab=sparkMakeupRgbToLab(diffuse.rgb);
 float shinePower=pow(max(faceLuma,0.0),paintMakeupLightSensitivity)*light.b;
 float shineExponent=mix(1.0,6.0,shinePower);
 float halfLightness=lab.x*0.5;
 float shineLightness=halfLightness+pow(max(halfLightness,0.0),shineExponent);
 float glossLightness=smoothstep(0.0,100.0,shineLightness)*100.0;
 float specularGate=smoothstep(paintMakeupSpecularThreshold-0.01,paintMakeupSpecularThreshold+0.01,faceLuma);
 float specular= max(specularGate,0.1)*pow(max(faceLuma,0.0),sparkMakeupSpecularPower(light.g))*paintMakeupSpecularIntensity*light.r*500.0;
 lab.x=glossLightness+specular;
 diffuse.rgb=sparkMakeupLabToRgb(lab);
 // ShaderUniform enum 6 is NORMAL_MATRIX; ShaderAttribute enum 1 is NORMAL.
 vec3 environment=texture2D(paintMakeupEnvironmentTexture,sparkMakeupEquirectMap(paintMakeupEnvironmentNormal)).rgb;
 vec3 reflectedColor=diffuse.rgb*0.85+environment*(light.b*paintMakeupReflectivity);
 diffuse.rgb=mix(diffuse.rgb,reflectedColor,min(paintMakeupReflectivity,1.0));
 return diffuse;
}`;
const fragmentShader=`
${graphShader}
void main(){
 vec4 cameraValue;
 vec4 diffuse=sparkMakeupDiffuse(cameraValue);
 vec4 color=sparkFacePaintColor(cameraValue,diffuse,paintControls);
 gl_FragColor=vec4(color.rgb,color.a*paintOpacity);
 if(gl_FragColor.a<paintAlphaTest)discard;
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

/** A diffuseTextureSlot patch supplies RGBA before the destination material's
 * lighting. A default material therefore keeps its own light and output stages. */
export function bindMakeupDiffuseSlot(target:THREE.Material, graph:THREE.ShaderMaterial){
 const recovered=target instanceof THREE.ShaderMaterial&&target.userData.sparkMaterialFamily==='default';
 if(!recovered&&!(target instanceof THREE.MeshPhongMaterial||target instanceof THREE.MeshBasicMaterial)){
   throw new Error('Unknown default-material shader for a makeup diffuse slot.');
 }
 const previous=target.onBeforeCompile;
 const cacheKey=target.customProgramCacheKey();
 target.onBeforeCompile=(shader,renderer)=>{
   previous.call(target,shader,renderer);
   Object.assign(shader.uniforms,graph.uniforms);
   const main=/void\s+main\s*\(\s*\)\s*\{/;
   if(!main.test(shader.vertexShader))throw new Error('Makeup diffuse slot has no vertex entry.');
   shader.vertexShader=vertexInputs+shader.vertexShader.replace(main,'void main(){\n'+vertexInputsMain);
   if(recovered){
     const sampler='SparkDefaultSample sparkDefaultSampleTexture(int slot,vec2 uv){';
     if(!shader.fragmentShader.includes(sampler))throw new Error('Missing recovered default diffuse sampler.');
     shader.fragmentShader=graphShader+'\n'+shader.fragmentShader.replace(sampler,
       sampler+'\n if(slot==0){vec4 cameraValue;return SparkDefaultSample(sparkMakeupDiffuse(cameraValue),true); }');
   }else{
     const sampler='#include <map_fragment>';
     if(!shader.fragmentShader.includes(sampler))throw new Error('Missing host default diffuse sampler.');
     shader.fragmentShader=graphShader+'\n'+shader.fragmentShader.replace(sampler,
       'vec4 makeupCameraValue;\n diffuseColor *= sparkMakeupDiffuse(makeupCameraValue);');
   }
 };
 target.customProgramCacheKey=()=>cacheKey+'|spark-makeup-diffuse';
 target.userData.sparkMakeupDiffuseSlot=true;
 target.needsUpdate=true;
}

function makeupPort(project:Project,colorId:string,opacityId:string):MakeupPort|undefined{
  const value=(suffix:string)=>{
    const node=project.nodes.find(n=>n.identifier==='block_port_model:'+suffix+'-c57763f4-bed7-4889-be29-7430fc89d04b');
    if(!node)return undefined;
    try{return JSON.parse(node.properties_json).customValue?.value as unknown;}catch{return undefined;}
  };
  const color=value(colorId),opacity=value(opacityId);
  if(!Array.isArray(color)||color.length!==4||!color.every(Number.isFinite)||typeof opacity!=='number'||!Number.isFinite(opacity))return undefined;
  return {color:color as MakeupPort['color'],opacity};
}

function makeupScalar(project:Project,id:string):number|undefined{
  const node=project.nodes.find(n=>n.identifier==='block_port_model:'+id+'-c57763f4-bed7-4889-be29-7430fc89d04b');
  if(!node)return undefined;
  try{
    const value=JSON.parse(node.properties_json).customValue?.value;
    return typeof value==='number'&&Number.isFinite(value)?value:undefined;
  }catch{return undefined;}
}

type MakeupMap=string|Blob|{rgba:Uint8Array;width:number;height:number;sourceSha256:string};
async function loadLinearMakeupMap(source:MakeupMap,name:string):Promise<THREE.Texture>{
  let texture:THREE.Texture;
  if(typeof source==='object'&&'rgba' in source){
    texture=new THREE.DataTexture(source.rgba,source.width,source.height,THREE.RGBAFormat);
    texture.userData.sourceSha256=source.sourceSha256;
  }else{
  let data:Blob;
  if(typeof source==='string'){
  const response=await fetch(source);
  if(!response.ok)throw new Error(`Warhead ${name} map could not be loaded.`);
  data=await response.blob();
  }else data=source;
  const bitmap=await createImageBitmap(data,{imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'});
  if(!Number.isInteger(bitmap.width)||!Number.isInteger(bitmap.height)||bitmap.width<1||bitmap.height<1){bitmap.close();throw new Error(`Warhead ${name} map has invalid dimensions.`);}
  texture=new THREE.Texture(bitmap);
  texture.addEventListener('dispose',()=>bitmap.close());
  }
  texture.name=name;
  texture.colorSpace=THREE.LinearSRGBColorSpace;
  texture.flipY=false;
  texture.wrapS=THREE.ClampToEdgeWrapping;texture.wrapT=THREE.ClampToEdgeWrapping;
  texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;texture.needsUpdate=true;
  return texture;
}

/**
 * Rebuild Warhead's saved channel-colored makeup controls using the recovered
 * parent Makeup Shader graph. This ports the weighted color mix, coverage alpha,
 * lightness, saturation, face-luma Levels and blends, AO, the recovered Lab
 * lighting/highlight route, normal-mapped equirectangular reflection, and the
 * separate face-paint camera-luminance operation. Pixel parity still requires
 * rendered comparison on the original runtime and a physical phone.
 */
type Component={identifier:string;type:string;parameters:string;inputs?:{connection?:{componentIdentifier:string;portName:string}}[]};
const compiledComponents=new WeakMap<Project,Component[]>();
function compiledMakeupInputs(project:Project,materialIds:readonly string[]):Map<string,unknown>|undefined {
  const host=project.preview.compiled_document;
  if(!host)return;
  let components=compiledComponents.get(project);
  if(!components){
    const source=project.source_documents[host];
    if(!source)return;
    const document=JSON.parse(source.original_json);
    const group=document.children?.find((node:{modelName:string})=>node.modelName==='components');
    components=Array.isArray(group?.children)?group.children as Component[]:[];
    compiledComponents.set(project,components);
  }
  if(!components.length)return;
  const links=project.compiled_block_links?.filter(link=>link.host_document===host &&
    project.source_documents[link.target_document]?.original_sha256==='cc999219e28850cf3072cdb00d9eefee129fb2dd07389dc8030d7223180eac98');
  if(links?.length!==1)return literalMakeupInputs(components,materialIds);
  const byId=new Map<string,Component>(components.map((c:Component)=>[c.identifier,c]));
  // Spark connects the makeup evaluator to a material slot shared by multiple faces.
  const destinations=[...byId.values()].filter(c=>c.type==='builtin.shaders.diffuseTextureSlot').filter(c=>{
    const target=JSON.parse(c.parameters);
    return target.textureSlotName==='diffuseTexture' && materialIds.includes(target.materialId) &&
      c.inputs?.[0]?.connection?.componentIdentifier==='template_patch_model:281314-7e03915e-fa9c-425b-9dc9-557bcd4649e2_0' &&
      c.inputs[0].connection.portName==='point';
  });
  if(destinations.length!==1)return;
  const values=new Map<string,unknown>();
  for(const c of byId.values()){
    if(c.type!=='builtin.blockInputOutside')continue;
    const port=JSON.parse(c.parameters);
    if(port.targetBlockInstanceIdentifier!==links[0].host_identifier)continue;
    const edge=c.inputs?.[0]?.connection;
    const constant=edge?.portName==='signal'?byId.get(edge.componentIdentifier):undefined;
    if(constant && ((port.type==='Scalar'&&constant.type==='builtin.constantScalarSignal')||
        (port.type==='Vec4'&&constant.type==='builtin.constantVec4Signal'))){
      if(values.has(port.name))return;
      values.set(port.name,JSON.parse(constant.parameters).value);
    }
  }
  return values;
}

export async function warheadMakeupMaterial(project:Project,faceName:string,core:CompatibilityCore,materialIds:readonly string[]):Promise<THREE.ShaderMaterial|null>{

  const authored=project.source_documents['main.json']?.original_sha256==='8c6292ab8c7cf631a1e320f2241aefa8e9bb90ffbcaff70abf6200663d46bf3d'
    ||project.source_sha256==='a212cc05a668a13946d41f26eb4229bbe4722e0b7767bcbcae6e018612227406';
  if(authored&&faceName!=='facemeshMakeup')return null;
  const stock=authored||project.preview.compiled_document?undefined:await authoredStockMakeup(project,materialIds,core);
  const inputs=stock?.inputs??(authored?undefined:compiledMakeupInputs(project,materialIds));
  if(!authored&&!inputs)return null;
  const scalar=(name:string,id:string)=>{
    if(authored)return makeupScalar(project,id);
    const value=inputs?.get(name);
    return typeof value==='number'&&Number.isFinite(value)?value:undefined;
  };
  const port=(name:string,colorId:string,opacityId:string):MakeupPort|undefined=>{
    if(authored)return makeupPort(project,colorId,opacityId);
    const color=inputs?.get(name+' Color'),opacity=scalar(name+' Opacity',opacityId);
    if(!Array.isArray(color)||color.length!==4||!color.every(Number.isFinite)||opacity===undefined)return;
    return {color:color as MakeupPort['color'],opacity};
  };
  const eyeliner=port('Eyeliner','232485','232495');
  const eyeshadow=port('Eyeshadow','232505','232515');
  const lips=port('Lips','232525','232535');
  const lightness=scalar('Lightness','299351');
  const saturation=scalar('Saturation','299361');
  const lightSensitivity=scalar('Light Sensitivity','232545');
  const specularThreshold=scalar('Specular Threshold','232555');
  const specularIntensity=scalar('Specular Intensity','299331');
  const reflectivity=scalar('Reflectivity','299341');
  if(!eyeliner||!eyeshadow||!lips||lightness===undefined||saturation===undefined||lightSensitivity===undefined||specularThreshold===undefined||specularIntensity===undefined||reflectivity===undefined||typeof document==='undefined')return null;

  // These identifiers are inputs of the recognized compiled makeup block.
  // Its parent export owns the encoded textures and their resolution.
  function textureSource(identifier:string,editableUrl:string):MakeupMap{
    if(authored)return editableUrl;
    const document=project.preview.compiled_document;
    const asset=document && project.compiled_scenes?.[document]?.textures.find(t=>t.identifier===identifier);
    const file=stock?.textures.get(identifier)??(asset && asset.file_name);
    if(!project.package||!file||!/[.](png|jpe?g|ktx)$/i.test(file))throw new Error('Missing compiled makeup texture '+identifier);
    const data=core.packageAssets(project.package,[file])[file];
    if(!data||data.data_hex.length!==data.bytes*2)throw new Error('Incomplete compiled makeup texture '+file);
    const bytes=Uint8Array.from(data.data_hex.match(/../g)??[],pair=>parseInt(pair,16));
    if(/[.]ktx$/i.test(file)){
      const size=encodedImageSize(bytes);
      if(size.kind!=='ktx'||size.width<1||size.height<1||size.width>4096||size.height>4096||size.width*size.height>4194304)throw new Error('Unsupported makeup KTX dimensions');
      const image=core.ktx(bytes);
      if(image.width!==size.width||image.height!==size.height)throw new Error('Makeup KTX dimensions differ');
      return {...image,sourceSha256:data.sha256};
    }
    return new Blob([bytes],{type:/.png$/i.test(file)?'image/png':'image/jpeg'});
  }
  const mask=await loadLinearMakeupMap(textureSource('texture:291F8F79-3EB3-422B-827F-25B04B698503',maskUrl),'makeup color mask');
  let lighting:THREE.Texture|undefined;
  let ambientOcclusion:THREE.Texture|undefined;
  let environment:THREE.Texture|undefined;
  try{
    lighting=await loadLinearMakeupMap(textureSource('texture:EB128968-65F4-4EDC-BC7A-B187437AD68E',lightingUrl),'makeup lighting');
    ambientOcclusion=await loadLinearMakeupMap(textureSource('texture:2FB85C77-9477-4721-A7E5-24AF25398E8C',ambientOcclusionUrl),'ambient occlusion');
    environment=await loadLinearMakeupMap(textureSource('texture:22D525AA-FE89-4BFE-9C16-3990FA6102C8',environmentUrl),'makeup environment');
    const controls=core.facePaintUniforms({paint_brightness:1,background_influence:1}).controls;
    if(controls.length!==3||controls.some(value=>!Number.isFinite(value)))throw new Error('Warhead face-paint controls could not be resolved.');
    const material=new THREE.ShaderMaterial({
      name:'Warhead authored makeup (graph-derived lighting and reflection candidate)',vertexShader,fragmentShader,
      uniforms:{
        paintVideoProjection:{value:new THREE.Matrix4()},paintVideoScale:{value:new THREE.Vector2(1,1)},
        paintCameraTexture:{value:null},paintDiffuseTexture:{value:mask},paintAmbientOcclusionTexture:{value:ambientOcclusion},paintMakeupLightingTexture:{value:lighting},paintMakeupEnvironmentTexture:{value:environment},
        paintEyelinerColor:{value:new THREE.Vector4(...eyeliner.color)},paintEyeshadowColor:{value:new THREE.Vector4(...eyeshadow.color)},paintLipsColor:{value:new THREE.Vector4(...lips.color)},
        paintEyelinerOpacity:{value:eyeliner.opacity},paintEyeshadowOpacity:{value:eyeshadow.opacity},paintLipsOpacity:{value:lips.opacity},
        paintMakeupLightness:{value:lightness},paintMakeupSaturation:{value:saturation},
        paintMakeupLightSensitivity:{value:lightSensitivity},paintMakeupSpecularThreshold:{value:specularThreshold},paintMakeupSpecularIntensity:{value:specularIntensity},
        paintMakeupReflectivity:{value:reflectivity},
        paintControls:{value:new THREE.Vector3(controls[0],controls[1],controls[2])},
        paintOpacity:{value:1},paintAlphaTest:{value:0},paintActive:{value:false},
      },
      ...nativeBlendOptions(5,true),side:THREE.FrontSide,depthTest:true,depthWrite:false,toneMapped:false,
    });
    material.userData.sparkMaterialFamily='warheadColorPaint';
    if(stock)material.userData.authoredDiffuseSlot=true;
    material.userData.sparkMakeupDiffuseTexture=mask;
    material.userData.sparkMakeupLightingTexture=lighting;
    material.userData.sparkMakeupAmbientOcclusionTexture=ambientOcclusion;
    material.userData.sparkMakeupEnvironmentTexture=environment;
    material.addEventListener('dispose',()=>{mask.dispose();lighting?.dispose();ambientOcclusion?.dispose();environment?.dispose();});
    return material;
  }catch(error){mask.dispose();lighting?.dispose();ambientOcclusion?.dispose();environment?.dispose();throw error;}
}


