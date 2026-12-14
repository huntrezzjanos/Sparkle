type Fields=Record<string,any>;

/**
 * An imported image has *two* different identities. The source locator on the
 * collection points to the file the artist imported. The GPU texture comes
 * from the processed, separately hashed RGB image in internal/.
 */
export function dependentImage(t:Fields,section:string,collections:Fields[]){
 const m=t.children?.[0],id=m?.assetDataHash;
 const owners=collections.filter(c=>c.modelName==='asset_collection_model'&&c.identifier===t.sourceIdentifier);
 const owner=owners[0],refs=(owner?.children as Fields[]|undefined)?.filter(c=>
  c.modelName==='file_reference_model'&&c.identifier===t.originalFileReference&&
  c.sourceIdentifier===owner.identifier&&c.assetDataHash===t.originalFileHash);
 if(!section||!t.sourceIdentifier||!t.originalFileReference||owners.length!==1||refs?.length!==1||
    !/^[0-9a-f]{32}$/.test(t.originalFileHash)||!Array.isArray(owner.textures)||
    !owner.textures.every((v:unknown)=>typeof v==='string')||owner.textures.filter((v:string)=>v===section).length!==1||
    t.isExternalAsset!==false||!/^[0-9a-f]{32}$/.test(id)||t.assetLocator!==id+'.png'||
    t.assetDataHash!==undefined&&t.assetDataHash!==id||m.detectedOriginalFormat!=='png')
  throw Error('Invalid embedded texture or collection reference on '+t.name+'.');
 return {row:{...t,assetDataHash:id} as Fields,locator:'internal/'+t.assetLocator,owner};
}

/** Admit truecolor 8-bit images only. Do not silently flatten keyed alpha. */
export function verifyEmbeddedRgb(data:Uint8Array,width:number,height:number){
 const v=new DataView(data.buffer,data.byteOffset,data.byteLength);
 if(data.length>=45&&v.getUint32(0)===0x89504e47&&v.getUint32(4)===0x0d0a1a0a&&
    v.getUint32(8)===13&&v.getUint32(12)===0x49484452&&v.getUint32(16)===width&&
    v.getUint32(20)===height&&data[24]===8&&data[25]===2){
  for(let p=33;p+12<=data.length;){
   const len=v.getUint32(p),tag=v.getUint32(p+4);
   if(p+len+12>data.length||tag===0x74524e53)break;
   if(tag===0x49444154&&len>0)return;
   p+=len+12;
  }
 }
 throw Error('Expected a matching, opaque RGB PNG for the embedded texture.');
}
