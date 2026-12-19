type Row=Record<string,any>;
const defaults={scaleU:1,scaleV:1,offsetU:0,offsetV:0};
const axes=Object.keys(defaults) as (keyof typeof defaults)[];
type SlotTransform={key:string;values:Partial<typeof defaults>};
type Binding={id:string;transforms:SlotTransform[];emissive?:{id:string;model:string}};
const slots=['diffuse','emissive','multiply','normal','specular','reflective'];

function table(doc:Row,kind:string){
  const result=new Map<string,Row>();
  const sections:Row[]=doc.children.filter((c:Row)=>c.modelName===kind);
  if(sections.length!==1)throw Error('Expected one '+kind+' section for block materials.');
  for(const item of sections[0].children??[]){
    if(typeof item.identifier!=='string'||!item.identifier||result.has(item.identifier))
      throw Error('Missing or ambiguous '+kind+' identifier in the block host.');
    result.set(item.identifier,item);
  }
  return result;
}

/** Project only the v171 fields the scene writer cannot consume. Native FBFX
 * keeps independent texture transforms on all six material slots, even the inactive ones.
 * The source document here is the private shell copy, never the saved file. */
export function prepareMakeupSlots(doc:Row):(out:Row)=>void{
  const bindings:Binding[]=[];
  const materials=table(doc,'materials'),textures=table(doc,'textures');
  for(const [id,m]of materials){
    if(!['defaultMaterial','dependent_material_model'].includes(m.modelName))continue;
    const binding:Binding={id,transforms:[]};
    for(const slot of slots){
      const key=slot+'TextureTransform',uv=m[key];
      if(!uv||!axes.some(axis=>uv[axis]!==undefined&&uv[axis]!==defaults[axis]))continue;
      if(uv.rotation||Object.keys(uv).some(key=>!(key in defaults)&&key!=='rotation'))
        throw Error('Unverified block material transform on '+m.name+'.');
      const values:Partial<typeof defaults>={};
      for(const axis of axes){
        const value=uv[axis]??defaults[axis];
        if(!Number.isFinite(value)||!Number.isFinite(Math.fround(value)))throw Error('Invalid block material transform on '+m.name+'.');
        if(value!==defaults[axis])values[axis]=Math.fround(value);
      }
      binding.transforms.push({key:slot==='reflective'?'environmentTextureTransform':key,values});
    }
    if(m.emissiveTextureName!==undefined){
      const texture=textures.get(m.emissiveTextureName);
      // "souce" is the spelling in the device profile for a live face texture.
      const model=texture?.modelName==='image_sourced_texture_model'?'souceImageRegionTexture':'texture';
      if(!m.emissiveEnabled||!m.isEmissiveTextureIdentifierEnabled||!texture||
         !['image_sourced_texture_model','texture'].includes(texture.modelName))
        throw Error('Unsupported or missing block emissive texture on '+m.name+'.');
      binding.emissive={id:texture.identifier,model};
    }
    if(binding.transforms.length||binding.emissive)bindings.push(binding);
  }
  for(const {id,transforms,emissive}of bindings){
    const m=materials.get(id)!;
    for(const {key}of transforms){
      const uv=m[key==='environmentTextureTransform'?'reflectiveTextureTransform':key];
      Object.assign(uv,defaults);
    }
    if(emissive){
      delete m.emissiveTextureName;
      m.isEmissiveTextureIdentifierEnabled=false;
    }
  }
  return out=>{
    if(!bindings.length)return;
    const compiled=table(out,'materials'),images=table(out,'textures');
    for(const {id,transforms,emissive}of bindings){
      const m=compiled.get(id);
      if(m?.modelName!=='defaultMaterial')throw Error('Missing compiled block material '+id+'.');
      for(const {key,values}of transforms){
        const uv=m[key];
        if(uv?.modelName!=='textureTransform'||Object.keys(uv).length!==1)
          throw Error('Unexpected compiled block texture transform on '+m.name+'.');
        Object.assign(uv,values);
      }
      if(emissive){
        if(m.emissiveTextureIdentifier!==undefined||images.get(emissive.id)?.modelName!==emissive.model)
          throw Error('Missing or conflicting compiled emissive binding on '+m.name+'.');
        m.emissiveTextureIdentifier=emissive.id;
      }
    }
  };
}
