// Native v161 monolithic authored scene -> FBFX scene, material and layer records.
// Inputs contain no device data. Unknown active features stop export.
const mdl=modelName=>({modelName});
const children=n=>n.children??[];
const id=(n,modelName=n.modelName)=>({modelName,identifier:n.identifier,...(n.name?{name:n.name}:{})});
const fail=s=>{throw Error('v161 source export: '+s);};
const sorted=a=>a.sort((a,b)=>a.identifier<b.identifier?-1:a.identifier>b.identifier?1:0);
const group=(root,name)=>{const all=children(root).filter(n=>n.modelName===name);return all.length===1?all[0]:fail('missing or duplicate '+name);};
function nonDefault(out,key,value,fallback){
  if(value===undefined||value===null)return;
  if(!Number.isFinite(value))fail('invalid '+key);
  if(value!==fallback)out[key]=value;
}
function packed(value){
  if(!Number.isInteger(value)||value<0||value>0xffffffff)fail('invalid packed color');
  return value;
}
function rotation(value){
  const out=mdl('rotation3D');
  for(const k of ['rotationX','rotationY','rotationZ'])nonDefault(out,k,value?.[k],0);
  return out;
}
function boundEnvironment(dest,node,textureIndex){
  if(!node.environmentTextureName)return;
  const env=textureIndex.get(node.environmentTextureName);
  if(env?.modelName!=='environment_texture_model')fail('unknown environment '+node.environmentTextureName);
  for(const key of ['diffuseEnvironmentTextureIdentifier','specularEnvironmentTextureIdentifier']){
    if(!textureIndex.has(env[key]))fail('missing environment resource '+key);
    dest[key]=env[key];
  }
}
const classicPrefixes=['diffuse','emissive','environment','multiply','normal','specular'];
const pbrPrefixes=['baseColor','diffuse','emissive','metallicRoughness','normal','occlusion'];
const blends=new Map([[0,null],[3,'screen'],[4,'replace'],[5,'alpha'],[6,'associativeAlpha']]);
function material(node,textureIndex){
  const pbr=node.modelName==='metallicRoughnessPbrMaterial';
  if(!pbr && !['dependent_material_model','defaultMaterial'].includes(node.modelName))fail('material '+node.modelName);
  if(node.cullMode!==0 || !blends.has(node.blendMode))fail('unimplemented culling or blend mode on '+node.name);
  if(['invertMultiply','alphaTestEnabled','sheenEnabled','iorEnabled','transmissionEnabled','clearcoatEnabled','specularEnabled'].some(key=>node[key]===true)
    ||Object.entries(node).some(([key,v])=>key.startsWith('writesToColorBuffer')&&v===false))fail('unsupported material flags on '+node.name);
  const out=id(node,pbr?'metallicRoughnessPbrMaterial':'defaultMaterial');
  const mode=blends.get(node.blendMode);if(mode)out.blendMode=mode;
  for(const [source,target] of [['readDepth','depthTestEnabled'],['writeDepth','depthWriteEnabled'],['doubleSided','doubleSided'],['vertexColorEnabled','vertexColorEnabled']]){
    if(node[source])out[target]=true;
  }
  nonDefault(out,'opacity',node.transparency,1);
  for(const prefix of pbr?pbrPrefixes:classicPrefixes){
    const key=prefix+'TextureTransform',value=node[prefix==='environment'?'reflectiveTextureTransform':key];
    if(value && Object.entries(value).some(([field,v])=>v!==(field==='scaleU'||field==='scaleV'?1:0)))fail('non-identity '+key);
    out[key]=mdl('textureTransform');
  }
  const lighting=mdl('materialLightingParams');
  if(pbr){
    const base=packed(node.baseColorFactor);
    if(base!==0xffffffff)out.baseColorFactor=base;
    out.emissiveFactor=node.emissiveEnabled?packed(node.emissiveFactor):0xff000000;
    for(const key of ['metallicFactor','roughnessFactor'])nonDefault(out,key,node[key],0);
    const a=rotation(node.diffuseEnvironmentTextureTransform),b=rotation(node.specularEnvironmentTextureTransform);
    if(JSON.stringify(a)!==JSON.stringify(b))fail('independent environment rotations');
    out.staticEnvironmentTextureRotation=a;
    if(node.environmentEnabled){if(node.environmentTextureName)boundEnvironment(out,node,textureIndex);else out.isEnvironmentEnabled=true;}
  }else{
    const diffuse=packed(node.diffuseFactor);
    Object.assign(lighting,{ambientFactor:diffuse,diffuseFactor:diffuse,emissiveFactor:packed(node.emissiveFactor),specularFactor:packed(node.specularFactor??0xff000000)});
    nonDefault(lighting,'shininessFactor',node.shininessFactor,1);
    if(node.multiplyMode!==2)fail('unknown classic multiply mode');
    out.multiplyMode='alphaOnly';
    if(node.lightingEnabled)out.lightingEnabled=true;
  }
  for(const [key,enabled] of Object.entries(node)){
    const match=/^is(.+)TextureIdentifierEnabled$/.exec(key);
    if(!match||!enabled)continue;
    const prefix=match[1][0].toLowerCase()+match[1].slice(1),name=node[prefix+'TextureName'];
    if(!name)continue; // Imported materials can have an enabled channel with no assigned texture.
    if(!textureIndex.has(name)||!((pbr?['baseColor']:['diffuse']).includes(prefix)))fail('unresolved texture '+prefix+' on '+node.name);
    out[prefix+'TextureIdentifier']=name;
  }
  out.shadingParams=lighting;
  return out;
}
const axes={x:'x',y:'y',z:'z',rx:'rotationX',ry:'rotationY',rz:'rotationZ',sx:'scaleX',sy:'scaleY',sz:'scaleZ'};
const nodeModels={scene:'scene',device:'sceneObject',camera:'camera',focalDistance:'focalDistance',microphone_model:'sceneObject',
  sceneObject:'sceneObject',facetracker:'facetracker',facehigh:'facehigh',mesh:'mesh','3_d_object_instance_model':'master3_d_object_model',
  ambient_light_source_model:'ambientLightSource',point_light_source_model:'pointLightSource',environment_light_source_model:'environmentLightSource'};
function sceneNode(node,context){
  const model=nodeModels[node.modelName];if(!model)fail('unknown scene object '+node.modelName);
  const out=id(node,model);
  if(node.layerIdentifier){if(!context.layerIds.has(node.layerIdentifier))fail('unresolved layer '+node.layerIdentifier);out.layerIdentifier=node.layerIdentifier;}
  if(node.cameraVisibility!==3||node.outputVisibility!==3||node.renderPassIdentifiers?.length||node.physicsEnabled||node.castShadow||node.receiveShadow)fail('unsupported scene flags on '+node.name);
  out.transform=mdl('transform');
  for(const [key,to] of Object.entries(axes)){
    const v=node.transform?.[key],fallback=key.startsWith('s')?1:0;
    if(v!==undefined&&!Number.isFinite(v))fail('non-finite transform');
    if(v!==undefined && Math.abs(v-fallback)>1e-10)out.transform[to]=v;
  }
  out.animationMask=mdl('animationMask');
  for(const axis of ['position','rotation','scale'])if(node.animationMask?.[axis])out.animationMask[axis]=true;
  out.visibility=mdl('visibility');out.outputVisibility=mdl('outputVisibility');
  if(node.hidden)out.hidden=true;
  out.tags=node.tags??[];out.renderPassIdentifiers=[];
  if(model==='facehigh'){
    if(node.faceDistortionMode!==1||node.faceMeshResolution!==2||node.drawHalo)fail('unsupported face topology');
    const indices={1:'patched',2:'filled',3:'empty'};
    if(!indices[node.eyesMode]||!indices[node.mouthMode])fail('unresolved face indices');
    out.indicesType=mdl('faceIndices');
    if(node.eyesMode!==3)out.indicesType.eyes=indices[node.eyesMode];
    if(node.mouthMode!==3)out.indicesType.mouth=indices[node.mouthMode];
    if(node.isMaterialIdentifierEnabled && node.materialIdentifier){
      if(!context.materialIds.has(node.materialIdentifier))fail('missing face material');
      out.materialIdentifier=node.materialIdentifier;
    }
    if(!out.materialIdentifier && node.extractedTextureIdentifiers?.length){
      for(const texture of node.extractedTextureIdentifiers){
        if(context.textureIndex.get(texture)?.sourceSceneObjectIdentifier!==node.identifier)fail('unresolved face extraction');
      }
      out.hidden=true;
    }
    out.blendShapes=[];
  }else if(model==='mesh'){
    if(!context.prefabIds.has(node.prefabIdentifier))fail('missing mesh prefab');
    if(node.skeletonIdentifier||node.useEmbeddedBlendshapes)fail('unimplemented skeleton or blendshapes');
    const groups=children(node).filter(c=>c.modelName==='surfaces');if(groups.length!==1)fail('unresolved mesh surfaces');
    out.prefabIdentifier=node.prefabIdentifier;out.skeletonIdentifier='';out.blendShapes=[];
    out.surfaces=children(groups[0]).map(s=>context.surfaceById.get(s.identifier)??fail('missing surface '+s.identifier));
  }else if(model==='ambientLightSource'||model==='pointLightSource'){
    out.color=packed(node.color);nonDefault(out,'intensity',node.intensity,1);
    out.layers=[];out.uses_layers=true;
    if(model==='pointLightSource'){
      if(node.attenuationConstant!==1||node.attenuationDistance!==1)fail('unsupported point attenuation');
      out.attenuation=mdl('Vector3');
      nonDefault(out.attenuation,'y',node.attenuationLinear,0);nonDefault(out.attenuation,'z',node.attenuationQuadratic,0);
    }
  }else if(model==='environmentLightSource'){
    if(!node.isEnvironmentTextureIdentifierEnabled)fail('unsupported unbound environment light');
    boundEnvironment(out,node,context.textureIndex);
    out.staticEnvironmentTextureRotation=rotation(node.environmentTextureTransform);out.layers=[];
  }
  out.children=[];
  for(const child of children(node)){
    if(child.modelName==='surfaces'&&model==='mesh')continue;
    if(child.modelName==='blend_shapes_model'&&['mesh','facehigh'].includes(model)&&!children(child).length)continue;
    out.children.push(sceneNode(child,context));
  }
  return out;
}
export function compileV161Appearance(root,geometry){
  if(root.version?.prod!==161||root.modelName!=='document')fail('expected a v161 source document');
  const textureIndex=new Map(children(group(root,'textures')).map(n=>[n.identifier,n]));
  const materials=sorted(children(group(root,'materials')).map(n=>material(n,textureIndex)));
  const layers=children(group(root,'layers')).map((layer,renderingOrder)=>({...id(layer,'layer'),hidden:layer.hidden??false,renderingOrder}));
  const context={textureIndex,layerIds:new Set(layers.map(n=>n.identifier)),materialIds:new Set(materials.map(n=>n.identifier)),
    prefabIds:new Set(geometry.prefabs.map(n=>n.identifier)),surfaceById:geometry.surfaceById};
  return {scene:sceneNode(group(root,'scene'),context),materials,layers};
}
