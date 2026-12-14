type Row=Record<string,any>;
type Scale={key:string;u:number;v:number};
type Binding={id:string;scales:Scale[];emissive?:{id:string;model:string}};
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
 * keeps independent scales on all six transforms, even the inactive ones.
 * The source document here is the private shell copy, never the saved file. */
export function prepareMakeupSlots(doc:Row):(out:Row)=>void{
  const bindings:Binding[]=[];
  const materials=table(doc,'materials'),textures=table(doc,'textures');
  for(const [id,m]of materials){
    if(!['defaultMaterial','dependent_material_model'].includes(m.modelName))continue;
    const binding:Binding={id,scales:[]};
    for(const slot of slots){
      const key=slot+'TextureTransform',uv=m[key];
      if(!uv||uv.scaleU===1&&uv.scaleV===1)continue;
      if(!Number.isFinite(uv.scaleU)||!Number.isFinite(uv.scaleV)||uv.rotation!==0||uv.offsetU!==0||uv.offsetV!==0)
        throw Error('Unverified block material transform on '+m.name+'.');
      binding.scales.push({key:slot==='reflective'?'environmentTextureTransform':key,u:uv.scaleU,v:uv.scaleV});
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
    if(binding.scales.length||binding.emissive)bindings.push(binding);
  }
  for(const {id,scales,emissive}of bindings){
    const m=materials.get(id)!;
    for(const {key}of scales){
      const uv=m[key==='environmentTextureTransform'?'reflectiveTextureTransform':key];
      uv.scaleU=uv.scaleV=1;
    }
    if(emissive){
      delete m.emissiveTextureName;
      m.isEmissiveTextureIdentifierEnabled=false;
    }
  }
  return out=>{
    if(!bindings.length)return;
    const compiled=table(out,'materials'),images=table(out,'textures');
    for(const {id,scales,emissive}of bindings){
      const m=compiled.get(id);
      if(m?.modelName!=='defaultMaterial')throw Error('Missing compiled block material '+id+'.');
      for(const {key,u,v}of scales){
        const uv=m[key];
        if(uv?.modelName!=='textureTransform'||Object.keys(uv).length!==1)
          throw Error('Unexpected compiled block texture transform on '+m.name+'.');
        if(u!==1)uv.scaleU=u;
        if(v!==1)uv.scaleV=v;
      }
      if(emissive){
        if(m.emissiveTextureIdentifier!==undefined||images.get(emissive.id)?.modelName!==emissive.model)
          throw Error('Missing or conflicting compiled emissive binding on '+m.name+'.');
        m.emissiveTextureIdentifier=emissive.id;
      }
    }
  };
}
