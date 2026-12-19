import {faceSlotUv} from './face-extraction';
import type {CompatibilityCore,CompiledSceneAsset,PreviewMaterial,Project} from './core';
import {CompiledFields,compiledNode} from './compiled-values';
import {extractionSource} from './face-extraction';

/** Older importers omit the entire PBR surface for a scalar clear coat or
 * treat a live face extraction as a missing file. Read the device node and its
 * constructor defaults. Other extensions and unbound texture slots retain
 * their existing diagnostics. */
export function recoverCompiledPbrSurfaces(project:Project,core:CompatibilityCore):void{
  const doc=project.preview.compiled_document,graph=doc&&project.compiled_scenes?.[doc];
  if(!graph||!project.package)return;
  const missing=graph.materials.filter(a=>a.model==='metallicRoughnessPbrMaterial'&&!project.preview.materials[a.identifier]);
  if(!missing.length)return;
  const defaults=core.compiledMaterialDefaults('metallicRoughnessPbrMaterial').fields;
  const stale=new Set<string>();
  for(const asset of missing){
    try{
      const node=compiledNode(project,asset.pointer),f=new CompiledFields(JSON.parse(node.properties_json),defaults);
      const coat=f.boolean('clearcoatEnabled'),base=f.text('baseColorTextureIdentifier'),emission=f.text('emissiveTextureIdentifier');
      if(!coat&&!base&&!emission)continue;
      if(['sheenEnabled','transmissionEnabled','specularEnabled','iorEnabled'].some(k=>f.boolean(k)))continue;
      const allowed=['baseColorTextureIdentifier','emissiveTextureIdentifier','diffuseEnvironmentTextureIdentifier','specularEnvironmentTextureIdentifier'];
      if(Object.keys(defaults).some(k=>k.endsWith('TextureIdentifier')&&!allowed.includes(k)&&f.text(k)))continue;
      if(f.integer('base.colorMask')!==15||f.boolean('base.composableParams'))continue;
      for(const [id,transform] of [[base,'baseColorTextureTransform'],[emission,'emissiveTextureTransform']]){
        if(!id)continue;
        extractionSource(project,id);
        if(!identityTextureTransform(f,transform))throw new Error('Nonidentity face extraction');
      }
      const name=f.text('base.name');
      project.preview.materials[asset.identifier]={
        source_node_id:node.id,name,kind:'pbr',color:argb(f.color('baseColorFactor'))!,
        color_encoding:f.enumeration('colorEncoding').name==='sRGB'?'srgb':'linear',
        emissive:argb(f.color('emissiveFactor'))!,emissive_strength:f.number('emissiveStrength'),
        metallic:f.number('metallicFactor'),roughness:f.number('roughnessFactor'),shininess:f.number('base.shadingParams.shininessFactor'),
        clearcoat:coat?{strength:f.number('clearcoatFactor'),roughness:f.number('clearcoatRoughnessFactor')}:undefined,
        opacity:f.number('base.opacity'),blend_mode:f.enumeration('blendMode').name,cull_mode:f.enumeration('base.cullMode').name,
        double_sided:f.boolean('base.doubleSided'),depth_test:f.boolean('base.depthTestEnabled'),depth_write:f.boolean('base.depthWriteEnabled'),
        alpha_test:f.boolean('base.alphaTestEnabled')?f.number('base.alphaTestThreshold'):0,vertex_color_enabled:f.boolean('vertexColorEnabled'),
        omitted_features:['compiledHostShading'],diffuse_texture_id:base||null,emissive_face_texture_id:emission||null,diffuse_texture_transform:null
      };
      stale.add(`${asset.identifier}: Compiled material extension is not rendered: clearcoatEnabled`);
      stale.add(`${name}: unsupported compiled image texture binding; material omitted`);
    }catch{continue;}
  }
  if(stale.size)project.preview.notes=project.preview.notes.filter(n=>!stale.has(n));
}

const diffuseTransformFields=['offsetU','offsetV','scaleU','scaleV','rotation'] as const;
const identityTextureTransform=(fields:CompiledFields,prefix:string)=>
  fields.number(`${prefix}.offsetU`)===0&&fields.number(`${prefix}.offsetV`)===0&&
  fields.number(`${prefix}.rotation`)===0&&fields.number(`${prefix}.scaleU`)===1&&
  fields.number(`${prefix}.scaleV`)===1;
function argb(value:unknown):[number,number,number,number]|undefined{
  if(typeof value!=='number'||!Number.isSafeInteger(value)||value<0||value>0xffffffff)return undefined;
  return [((value>>16)&255)/255,((value>>8)&255)/255,(value&255)/255,((value>>>24)&255)/255];
}
function fileTextureIds(project:Project):Set<string>{
  const doc=project.preview.compiled_document,graph=doc?project.compiled_scenes?.[doc]:undefined;
  return new Set((graph?.textures??[]).filter(texture=>texture.model==='texture'&&
    !!texture.file_name&&/\.(png|jpe?g|ktx)$/i.test(texture.file_name)).map(texture=>texture.identifier));
}

/**
 * Older shipped WASM builds reject DefaultMaterial128 when an authored
 * multiplyTextureIdentifier is present. The package and compiled graph remain
 * intact, so recreate the same preview projection from captured defaults.
 * The Rust importer remains authoritative whenever it already admitted a row.
 */
export function recoverCompiledMultiplyMaterials(project:Project,core:CompatibilityCore):number{
  const doc=project.preview.compiled_document,graph=doc&&project.compiled_scenes?.[doc];
  if(!doc||!graph||!project.package)return 0;
  const defaults=core.compiledMaterialDefaults('defaultMaterial'),fileIds=fileTextureIds(project);
  const faceIds=new Set(graph.textures.filter(texture=>texture.model==='souceImageRegionTexture').map(texture=>texture.identifier));
  const recovered:string[]=[];
  const resolvedNotes=new Set<string>();
  for(const asset of graph.materials){
    if(asset.model!=='defaultMaterial'||project.preview.materials[asset.identifier])continue;
    try{
      const node=compiledNode(project,asset.pointer);
      const props=JSON.parse(node.properties_json);
      const fields=new CompiledFields(props,defaults.fields);
      const faceId=fields.text('base.diffuseTextureIdentifier');
      const sharedFace=faceIds.has(faceId)&&fields.text('emissiveTextureIdentifier')===faceId&&
        !!faceSlotUv(props.diffuseTextureTransform)&&!!faceSlotUv(props.emissiveTextureTransform);
      const multiplyId=fields.text('multiplyTextureIdentifier');
      if(!sharedFace&&(!multiplyId||!fileIds.has(multiplyId)))continue;

      const lighting=fields.boolean('lightingEnabled'),omitted=['compiledHostShading'];
      const image_textures:NonNullable<PreviewMaterial['image_textures']>={};
      let emissive_face_texture_id:string|null=null,specularColorTexture:string|null=null,unsupported=false;
      for(const key of Object.keys(defaults.fields).filter(field=>field.endsWith('TextureIdentifier'))){
        const reference=fields.text(key);
        if(!reference||key==='base.diffuseTextureIdentifier')continue;
        if(key==='emissiveTextureIdentifier'&&lighting){
          if(!sharedFace&&!identityTextureTransform(fields,'emissiveTextureTransform')){unsupported=true;break;}
          if(faceIds.has(reference))emissive_face_texture_id=reference;
          else image_textures.emissive={texture_id:reference,scale:1};
          continue;
        }
        if(key==='normalTextureIdentifier'){
          if(!lighting||!identityTextureTransform(fields,'normalTextureTransform')){unsupported=true;break;}
          image_textures.normal={texture_id:reference,scale:fields.number('normalTextureScale')};
          continue;
        }
        if(key==='multiplyTextureIdentifier'){
          if(!identityTextureTransform(fields,'multiplyTextureTransform')){unsupported=true;break;}
          const mode=fields.enumeration('multiplyMode').value;
          if(![0,1,2,3].includes(mode)){unsupported=true;break;}
          image_textures.multiply={texture_id:reference,scale:1};
          continue;
        }
        if(key==='specularTextureIdentifier'){
          if(!identityTextureTransform(fields,'specularTextureTransform')){unsupported=true;break;}
          specularColorTexture=reference;
          omitted.push('compiledSpecularColorTextureHostPhong');
          continue;
        }
        if(key==='diffuseEnvironmentTextureIdentifier'||key==='specularEnvironmentTextureIdentifier'){
          omitted.push(key);
          continue;
        }
        // Match the native material parser's fail-closed behavior for every
        // other non-empty texture slot.
        unsupported=true;
        break;
      }
      if(unsupported)continue;

      const diffuseId=fields.text('base.diffuseTextureIdentifier');
      const diffuseTransform:Record<string,number>={};
      for(const key of diffuseTransformFields)diffuseTransform[key]=fields.number(`base.diffuseTextureTransform.${key}`);
      let diffuse_texture_id:string|null=diffuseId||null;
      if(diffuseId&&fileIds.has(diffuseId)){
        if(!identityTextureTransform(fields,'base.diffuseTextureTransform'))continue;
        image_textures.diffuse={texture_id:diffuseId,scale:1};
        diffuse_texture_id=null;
      }
      if(diffuse_texture_id&&(!faceIds.has(diffuse_texture_id)||
          !sharedFace&&!identityTextureTransform(fields,'base.diffuseTextureTransform')))continue;
      if(Object.values(image_textures).some(binding=>!fileIds.has(binding.texture_id)))continue;
      if(fields.integer('base.colorMask')!==15||fields.boolean('base.composableParams'))continue;

      let specular_color=argb(fields.color('base.shadingParams.specularFactor'));
      if(!specular_color)continue;
      if(specularColorTexture){
        const matches=graph.textures.filter(texture=>texture.identifier===specularColorTexture&&texture.model==='colorTexture');
        if(matches.length!==1)continue;
        const colorNode=compiledNode(project,matches[0].pointer),color=argb((JSON.parse(colorNode.properties_json) as Record<string,unknown>).color);
        if(!color)continue;
        specular_color=[specular_color[0]*color[0],specular_color[1]*color[1],specular_color[2]*color[2],specular_color[3]*color[3]];
      }
      const color=(value:number)=>argb(value);
      const material:PreviewMaterial={
        source_node_id:node.id,
        name:fields.text('base.name'),
        kind:lighting?'phong':'unlit',
        color:color(fields.color('base.shadingParams.diffuseFactor'))!,
        color_encoding:fields.enumeration('colorEncoding').name==='sRGB'?'srgb':'linear',
        emissive:color(fields.color('base.shadingParams.emissiveFactor'))!,
        emissive_strength:1,
        metallic:0,
        roughness:1,
        shininess:fields.number('base.shadingParams.shininessFactor'),
        opacity:Math.max(0,Math.min(1,fields.number('base.opacity'))),
        blend_mode:fields.enumeration('blendMode').name,
        cull_mode:fields.enumeration('base.cullMode').name,
        double_sided:fields.boolean('base.doubleSided'),
        depth_test:fields.boolean('base.depthTestEnabled'),
        depth_write:fields.boolean('base.depthWriteEnabled'),
        alpha_test:fields.boolean('base.alphaTestEnabled')?fields.number('base.alphaTestThreshold'):0,
        vertex_color_enabled:false,
        omitted_features:omitted,
        diffuse_texture_id,
        texture_bindings:{},
        emissive_face_texture_id,
        diffuse_texture_transform:diffuseTransform,
        image_textures,
        specular_color,
      };
      project.preview.materials[asset.identifier]=material;
      recovered.push(asset.identifier);
      if(sharedFace)resolvedNotes.add(material.name+': unsupported compiled diffuse texture binding; material omitted');
    }catch{
      // A malformed or unsupported material stays omitted, like the native path.
    }
  }
  if(recovered.length){
    const stale=new Set(recovered.map(id=>`${id}: Compiled texture slot is not rendered: multiplyTextureIdentifier`));
    project.preview.notes=project.preview.notes.filter(note=>!stale.has(note)&&!resolvedNotes.has(note));
  }
  return recovered.length;
}
