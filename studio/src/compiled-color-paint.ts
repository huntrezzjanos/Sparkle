import type {PreviewMaterial,Project} from './core';
import {compiledNode} from './compiled-values';
import {extractionSource} from './face-extraction';

const identity={offsetU:0,offsetV:0,rotation:0,scaleU:1,scaleV:1};

/** Compiled color paint samples the packaged PNG or JPEG with its saved encoding.
 * A solid colorTexture uses the recovered camera-luminance formula. Omitted
 * paint fields keep the values the compiler drops: brightness 1, influence 1,
 * depth test off, depth write off. Chandelirium's source paint path is unchanged. */
export function admitCompiledTexturePaint(project:Project):void{
  const doc=project.preview.compiled_document;
  const graph=doc&&project.compiled_scenes?.[doc];
  if(!doc||!graph)return;
  for(const asset of graph.materials){
    if(asset.model!=='colorPaintMaterial'||project.preview.materials[asset.identifier])continue;
    let properties:Record<string,unknown>;
    try{properties=JSON.parse(compiledNode(project,asset.pointer).properties_json);}catch{continue;}
    const textureId=properties.diffuseTextureIdentifier??properties.diffuseTextureName;
    if(typeof textureId!=='string'||!textureId)continue;
    const matches=graph.textures.filter(item=>item.identifier===textureId);
    if(matches.length!==1)continue;
    const texture=matches[0],face=texture.model==='souceImageRegionTexture';
    if(face){
      try{extractionSource(project,textureId);}catch{continue;}
    }else if(texture.model!=='texture'||!texture.file_name||! /\.(png|jpe?g|ktx)$/i.test(texture.file_name))continue;
    if(properties.blendMode!==undefined&&properties.blendMode!=='alpha')continue;
    if(properties.colorMask!==undefined&&properties.colorMask!==15)continue;
    const transform=properties.diffuseTextureTransform;
    if(transform&&typeof transform==='object'){
      const record=transform as Record<string,unknown>;
      const drifted=(Object.keys(identity) as (keyof typeof identity)[]).some(key=>record[key]!==undefined&&record[key]!==identity[key]);
      if(drifted)continue;
    }
    const opacity=authoredNumber(properties.opacity??properties.transparency,1);
    const brightness=authoredNumber(properties.paintBrightness,1);
    const influence=authoredNumber(properties.backgroundInfluence,1);
    if(brightness===undefined||influence===undefined||opacity===undefined||opacity<0||opacity>1)continue;
    const material:PreviewMaterial={
      source_node_id:`${doc}#${asset.pointer}`,
      name:typeof properties.name==='string'?properties.name:asset.identifier,
      kind:face?'color_paint':'unlit',
      color:[1,1,1,1],
      color_encoding:'linear',
      emissive:[brightness,influence,0,1],
      emissive_strength:1,
      metallic:0,
      roughness:1,
      shininess:0,
      opacity,
      blend_mode:'alpha',
      cull_mode:properties.cullMode==='front'||properties.cullMode==='none'?properties.cullMode:'back',
      double_sided:properties.doubleSided===true,
      depth_test:(properties.depthTestEnabled??properties.readDepth)===true,
      depth_write:(properties.depthWriteEnabled??properties.writeDepth)===true,
      alpha_test:properties.alphaTestEnabled===true&&typeof properties.alphaTestThreshold==='number'?properties.alphaTestThreshold:0,
      vertex_color_enabled:false,
      omitted_features:[face?'compiledColorPaintExtraction':'compiledColorPaintFile'],
      diffuse_texture_id:face?textureId:null,
      diffuse_texture_transform:{...identity},
      image_textures:face?{}:{diffuse:{texture_id:textureId,scale:1}},
      specular_color:null,
    };
    project.preview.materials[asset.identifier]=material;
  }
  const stale='Compiled material model is not rendered: colorPaintMaterial';
  const index=project.preview.notes.indexOf(stale);
  if(index>=0&&graph.materials.filter(a=>a.model==='colorPaintMaterial').every(a=>project.preview.materials[a.identifier]))
    project.preview.notes.splice(index,1);
}

function argb(value:unknown):[number,number,number,number]|undefined{
  if(typeof value!=='number'||!Number.isSafeInteger(value)||value<0||value>0xffffffff)return undefined;
  return [((value>>16)&255)/255,((value>>8)&255)/255,(value&255)/255,((value>>24)&255)/255];
}
function authoredNumber(value:unknown,omitted:number):number|undefined{
  if(value===undefined)return omitted;
  return typeof value==='number'&&Number.isFinite(value)?value:undefined;
}

/** colorTexture paints carry no image. The two discs on Anime Villainy are this
 * path: stored gray 0xff222222, brightness 0.08151093439363861, influence omitted
 * because the preserved material file stores 1. */
export function admitCompiledSolidColorPaint(project:Project):void{
  const doc=project.preview.compiled_document;
  const graph=doc&&project.compiled_scenes?.[doc];
  if(!doc||!graph)return;
  let admitted=false;
  for(const asset of graph.materials){
    if(asset.model!=='colorPaintMaterial'||project.preview.materials[asset.identifier])continue;
    let properties:Record<string,unknown>;
    try{properties=JSON.parse(compiledNode(project,asset.pointer).properties_json);}catch{continue;}
    const textureId=properties.diffuseTextureIdentifier??properties.diffuseTextureName;
    const empty=properties.diffuseTextureIdentifier===undefined&&properties.diffuseTextureName===undefined;
    if(!empty&&(typeof textureId!=='string'||!textureId.startsWith('colorTexture:')))continue;
    if(properties.blendMode!==undefined&&properties.blendMode!=='alpha')continue;
    const transform=properties.diffuseTextureTransform;
    if(transform&&typeof transform==='object'){
      const record=transform as Record<string,unknown>;
      const drifted=(Object.keys(identity) as (keyof typeof identity)[]).some(key=>record[key]!==undefined&&record[key]!==identity[key]);
      if(drifted)continue;
    }
    let color:ReturnType<typeof argb>=[1,1,1,1];
    if(!empty){
      const texture=graph.textures.find(item=>item.identifier===textureId&&item.model==='colorTexture');
      if(!texture)continue;
      try{color=argb(JSON.parse(compiledNode(project,texture.pointer).properties_json).color);}catch{continue;}
    }
    const brightness=authoredNumber(properties.paintBrightness,1);
    const influence=authoredNumber(properties.backgroundInfluence,1);
    const opacity=authoredNumber(properties.opacity??properties.transparency,1);
    if(!color||brightness===undefined||influence===undefined||opacity===undefined||opacity<0||opacity>1)continue;
    const cull=properties.cullMode==='front'||properties.cullMode==='none'||properties.cullMode==='back'?properties.cullMode:'back';
    const material:PreviewMaterial={
      source_node_id:`${doc}#${asset.pointer}`,
      name:typeof properties.name==='string'?properties.name:asset.identifier,
      kind:'unlit',
      color,
      color_encoding:'linear',
      emissive:[brightness,influence,0,1],
      emissive_strength:1,
      metallic:0,
      roughness:1,
      shininess:0,
      opacity,
      blend_mode:'alpha',
      cull_mode:cull,
      double_sided:properties.doubleSided===true,
      depth_test:(properties.depthTestEnabled??properties.readDepth)===true,
      depth_write:(properties.depthWriteEnabled??properties.writeDepth)===true,
      alpha_test:0,
      vertex_color_enabled:false,
      omitted_features:[empty?'compiledColorPaintMissingDiffuse':'compiledColorPaintSolid'],
      diffuse_texture_id:null,
      diffuse_texture_transform:{...identity},
      specular_color:null,
    };
    project.preview.materials[asset.identifier]=material;
    admitted=true;
  }
  if(!admitted)return;
  const file=Object.values(project.preview.materials).some(material=>material.omitted_features.includes('compiledColorPaintFile'));
  const next=file
    ?'Packaged color paint uses the recovered camera luminance. Solid colorTexture paint uses the recovered camera luminance.'
    :'Solid colorTexture paint uses the recovered camera luminance.';
  const stale=['Compiled material model is not rendered: colorPaintMaterial','Packaged color paint uses the recovered camera luminance. Solid colorTexture paint remains unresolved.'];
  const index=project.preview.notes.findIndex(note=>stale.includes(note));
  if(index>=0)project.preview.notes[index]=next;
  else project.preview.notes.push(next);
}
