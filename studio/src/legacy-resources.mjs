// Lower compatibility records from an editable Spark v161 root and its own files.
// The stock compiler evidence covers lossless PNG profiles and the flags admitted here.
const flagNames = {
  effectUsesFaceTracker3D: 'faceTracker3D',
  effectUsesImageBasedLighting: 'imageBasedLighting',
  effectUsesPBRMaterial: 'pbrMaterial',
};
const supportedFlags = new Set([
  ...Object.keys(flagNames),'effectUsesAutomaticInstructions','effectUsesFaceExtraction',
  'effectUsesFaceTracker','effectUsesInstruction','effectUsesWarpSmoothing',
]);
function group(root, type) {
  const result = root.children.filter(node => node.modelName === type);
  if (result.length !== 1) throw new Error('Expected one authored '+type+' group.');
  return result[0];
}
function text(row, key) {
  if (typeof row[key] !== 'string') throw new Error('Missing '+key+' in '+row.modelName+'.');
  return row[key];
}
function manifest(root) {
  const src = group(root, 'manifest');
  if (src.engineSDKVersion !== '161.0') throw new Error('Unexpected authored engine SDK version.');
  for (const [key,val] of Object.entries(src)) {
    if (key.startsWith('effectUses') && val === true && !supportedFlags.has(key)) throw new Error('Unverified capability '+key+'.');
  }
  const capabilities = [];
  if (src.effectUsesFaceTracker) {
    const maxFaces=src.faceTrackerMaxFaces, minVersion=src.faceTrackerMinVersion;
    if (!Number.isInteger(maxFaces) || !Number.isInteger(minVersion) || maxFaces < 1 || minVersion < 1) throw new Error('Invalid face tracker settings.');
    capabilities.push({name:'faceTracker', config:{maxFaces,minVersion,minNMLMLVersion:String(minVersion*1000)}});
  }
  if (src.effectUsesInstruction) {
    if (src.instructionTokens!=null && (!Array.isArray(src.instructionTokens) || src.instructionTokens.length)) throw new Error('Custom v161 instruction tokens require a native mapping.');
    const config={dynamic:{tokens:[]}};
    for (const [name,field] of [['Face','Face'],['Hand','Hand'],['Person','Person'],['Body','Body'],['Image','AnImage']]) {
      const front=src['instructionFind'+field+'FrontCameraEnabled'], back=src['instructionFind'+field+'BackCameraEnabled'];
      if (typeof front !== 'boolean' || typeof back !== 'boolean') throw new Error('Missing instruction camera settings for '+name+'.');
      config['find'+name]={frontCameraEnabled:front,backCameraEnabled:back};
    }
    capabilities.push({name:'instruction',config});
  }
  for (const [field,name] of Object.entries(flagNames)) if (src[field]) capabilities.push({name});
  const additionalEnabledChanges=src.additionalEnabledChanges??[];
  if (!Array.isArray(additionalEnabledChanges)) throw new Error('Invalid authored capability changes.');
  return {version:1,requiredSdkVersion:src.engineSDKVersion,capabilities,additionalEnabledChanges};
}
function attribution(root) {
  const credits = group(root,'asset_attributions_model').children??[];
  if (!credits.length) return null;
  const licenses = [];
  let matched=0;
  for (const license of group(root,'licenses_model').children??[]) {
    const related = credits.filter(c=>c.licenseModelIdentifier===license.identifier);
    if (!related.length) continue;
    const attributedAssets = related.map(c=>({
      assetAuthor:text(c,'assetAuthor'), assetIdentifier:text(c,'assetModelIdentifier'),
      assetName:text(c,'assetTitle'), assetURL:text(c,'assetURLString'),
    }));
    licenses.push({identifier:text(license,'slug'),name:text(license,'name'),url:text(license,'linkURLString'),attributedAssets});
    matched+=related.length;
  }
  if (matched!==credits.length) throw new Error('Unresolved or ambiguous authored attribution license.');
  return {version:1,licenses};
}
function pngTexture(t,configs,getAsset,md5,files) {
  if (t.isExternalAsset || t.excludeFromPackage || !t.assetLocator?.endsWith('.png') ||
      t.alphaPremultiplicationMode!==1 || t.coordMapping!==1 || t.uWrapMode!==1 || t.vWrapMode!==0 ||
      ![0,2].includes(t.colorEncoding) || ![1,3].includes(t.filter)) throw new Error('Unsupported authored texture settings for '+t.name+'.');
  const variants=t.exportConfigurations?.map(id=>configs.get(id));
  if (!variants || variants.length!==3 || new Set(variants.map(v=>v?.targetFormat)).size!==3 ||
      variants.some(v=>!v||!v.active||v.method!==2||v.compressionFormat!==0||v.maxResolution!==0||![0,1,2].includes(v.targetFormat))) throw new Error('This texture requires a different device encoder: '+t.name);
  const o={modelName:'texture',identifier:text(t,'identifier'),name:text(t,'name'),originalHeight:t.height,originalWidth:t.width,
    alphaPremultiplicationMode:'none',coordMapping:'equirectangular',sWrapMode:'repeat'};
  if (t.colorEncoding===2) o.colorEncoding='RGBD';
  if (t.filter===3) o.filter='trilinear';
  if (t.excludeDuringExport) return o;
  const b=getAsset(t.assetLocator);
  if (!b || b.length<24) throw new Error('Missing authored PNG '+t.assetLocator+'.');
  const view=new DataView(b.buffer,b.byteOffset,b.byteLength);
  if (view.getUint32(0)!==0x89504e47 || view.getUint32(4)!==0x0d0a1a0a || view.getUint32(12)!==0x49484452 ||
      view.getUint32(16)!==t.width || view.getUint32(20)!==t.height) throw new Error('PNG header disagrees with source dimensions for '+t.name+'.');
  const hash=md5(b);
  if (!/^[0-9a-f]{32}$/.test(hash)) throw new Error('Invalid texture digest.');
  o.fileName=hash+'.png';
  files.set(o.fileName,b);
  return o;
}
export function compileV161Metadata(root,geometry,getAsset,contentMD5) {
  if (root.version?.prod!==161) throw new Error('Expected a v161 editable project.');
  const records=group(root,'textures').children??[];
  const configs=new Map((group(root,'exportConfig').children??[]).map(t=>[t.identifier,t]));
  const sources=new Set(records.filter(t=>t.modelName==='texture').map(t=>t.identifier));
  const files=new Map(),textures=[];
  for (const t of records) {
    switch(t.modelName) {
      case 'texture':
        textures.push(pngTexture(t,configs,getAsset,contentMD5,files));
        break;
      case 'image_sourced_texture_model': {
        const binding=geometry.faceExtractionById.get(t.identifier);
        if (!binding) throw new Error('Unresolved source image region '+t.name+'.');
        textures.push(binding);
        break;
      }
      case 'environment_texture_model':
        for (const ref of ['diffuseEnvironmentTextureIdentifier','previewEnvironmentTextureIdentifier','specularEnvironmentTextureIdentifier']) {
          if (!sources.has(t[ref])) throw new Error('Unresolved environment input '+ref+'.');
        }
        break;
      default: throw new Error('No v161 texture mapping for '+t.modelName+'.');
    }
  }
  textures.sort((a,b)=>a.identifier<b.identifier?-1:a.identifier>b.identifier?1:0);
  return {textures,manifest:manifest(root),attribution:attribution(root),files};
}
export function compileLegacyResources(root,getAsset,digest,geometry) {
  const result=compileV161Metadata(root,geometry,getAsset,digest);
  const names=new Set(result.manifest.capabilities.map(c=>c.name));
  const capabilities=['faceTracker','faceTracker3D','instruction','imageBasedLighting','pbrMaterial'].filter(name=>names.has(name));
  return {...result,capabilities};
}
