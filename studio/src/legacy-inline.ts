/** SDK 73 stores its generated equirectangular maps in the .arproj, even
 * when every ordinary file texture and the script are external. */
type Row=Record<string,any>;
function children(group:Row):Row[]{return group.children??[]}

/** The SDK 73 bounding-box source stores both eyes and mouth as patched.
 * A filled extraction with the same numeric mode is a different contract. */
export function validLegacyFaceCopy(texture:Row,face:Row){
  if(texture.copyMode===1)return face.eyesMode===1&&face.mouthMode===1;
  return texture.copyMode===0&&face.eyesMode!==1&&face.mouthMode!==1;
}
export function inlineEnvironment(root:Row){
  const textures:Row[]=children(children(root).find(section=>section.modelName==='textures')??{});
  return root.version?.prod===73&&textures.some(node=>node.modelName==='environment_texture_model')&&
    textures.some(node=>node.modelName==='texture'&&node.coordMapping===1&&!node.isExternalAsset);
}

/** Bridge types come from the author's declarations. The device script stays
 * a packaged asset. Compilation must never execute the author's JavaScript. */
export function inlineTextBridge(scripts:Row[],manifest:Row){
  if(!manifest.effectUsesNativeUIControlEditableText)return;
  if(!manifest.effectUsesNativeUIControl||!manifest.effectUsesJavascriptToPatchesBridging)
    throw Error('Editable text requires Native UI and the patch bridge.');
  const tables=scripts.filter(node=>node.modelName==='script_bridging_variables_model');
  if(tables.length!==1)throw Error('Missing or ambiguous editable text bridge.');
  const output=new Set<string>(),bools=new Set<string>(),triggers=new Set<string>(),inputs=new Set<string>();
  const seen=new Set<string>();
  for(const variable of children(tables[0])){
    const {modelName,type,name}=variable;
    const group=modelName==='script_patch_read_variable_model'?(type===0?bools:type===5?output:undefined):
      modelName==='script_patch_write_variable_model'?(type===1?triggers:type===5?inputs:undefined):undefined;
    if(!group||typeof name!=='string'||!name||seen.has(name))throw Error('Unsupported or repeated text bridge variable.');
    seen.add(name);group.add(name);
  }
  if(!seen.size)throw Error('No script bindings in this legacy text bridge.');
  return {output,bools,triggers,inputs};
}

export function inlineImageSettings(textures:Row[],config:Row[]){
  const retained=new Set<string>(),seen=new Set<string>();
  for(const texture of textures){
    if(texture.modelName!=='texture')continue;
    const {identifier,coordMapping,compressionType}=texture;
    const configs=config.filter(row=>row.textureName===identifier);
    if(typeof identifier!=='string'||seen.has(identifier))throw Error('Invalid embedded texture identifier.');
    seen.add(identifier);
    if(!configs.length&&compressionType===0&&coordMapping===0)continue;
    if(compressionType!==2||configs.length!==3||![0,1,2].every(i=>configs.some(row=>row.targetFormat===i))||
        configs.some(row=>row.modelName!=='textureExportConfig'||row.active!==true||row.isTextureIdentifierEnabled!==(coordMapping===1)||
          row.method!==(coordMapping===1?2:0)||row.maxResolution!==0||row.compressionFormat!==0||row.useDithering))
      throw Error('Unsupported per-profile legacy texture configuration.');
    if(coordMapping===0)retained.add(identifier);
  }
  if(config.some(row=>!seen.has(row.textureName)))throw Error('Legacy texture export configuration refers to a missing texture.');
  return retained;
}

/** The existing Basis pipeline encodes the opaque ETC2 profile using the
 * ETC1 subset. Native SDK 73 identifies that same RGB block layout as ETC1
 * in the basic profile. PVRTC and the ETC2 entry keep separate headers. */
export function inlineBasicETC(etc:Uint8Array){
  if(etc.byteLength<76||new DataView(etc.buffer,etc.byteOffset,etc.byteLength).getUint32(28,true)!==0x9274)
    throw Error('Only opaque ETC1-compatible blocks can be stored in the basic profile.');
  const basic=new Uint8Array(etc);
  new DataView(basic.buffer).setUint32(28,0x8d64,true);
  return basic;
}
