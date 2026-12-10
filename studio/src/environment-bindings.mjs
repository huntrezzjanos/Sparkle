// Resolve saved bindings without converting rotations or substituting defaults.
// The runtime adapter applies the recovered rotation; native mip generation is unresolved.
export function resolveEnvironmentBindings(sourceDocuments,{fallbackSceneEnvironment=false}={}) {
  const environments = new Map(), textures = new Map(), materials = [], issues = [], sceneLights = [];
  const visit = value => {
    if (!value || typeof value !== 'object') return;
    if (value.modelName === 'environment_texture_model' && typeof value.identifier === 'string') {
      if (environments.has(value.identifier)) throw new Error('Duplicate environment identifier: '+value.identifier);
      environments.set(value.identifier, value);
    }
    if (fallbackSceneEnvironment && value.modelName === 'environment_light_source_model' &&
        value.isEnvironmentTextureIdentifierEnabled === true) sceneLights.push(value);
    if (Array.isArray(value)) value.forEach(visit);
    else Object.values(value).forEach(visit);
  };
  for (const [path, document] of Object.entries(sourceDocuments)) {
    if (path.endsWith('.arproj')) visit(document.content);
    if (fallbackSceneEnvironment && path.endsWith('.scene')) visit(document.content);
    if (path.endsWith('.texture')) textures.set(path,document.content);
  }
  const sceneLight=sceneLights.length===1?sceneLights[0]:null;
  for (const [path, document] of Object.entries(sourceDocuments)) {
    const material = document.content;
    if (!path.endsWith('.material') || material.environmentEnabled !== true) continue;
    const environmentId=material.environmentTextureName || sceneLight?.environmentTextureName;
    const environment = environments.get(environmentId);
    if (!environment) {issues.push({material:path,reason:'Missing environment',identifier:environmentId});continue;}
    const bindings = {};
    for (const role of ['diffuse','specular']) {
      const flag = 'is'+role[0].toUpperCase()+role.slice(1)+'EnvironmentTextureIdentifierEnabled';
      if (material[flag] === true) {issues.push({material:path,role,reason:'Individual environment texture override is not resolved yet'});continue;}
      const texturePath = environment[role+'EnvironmentTextureIdentifier'];
      const texture = textures.get(texturePath);
      if (!texture) {issues.push({material:path,role,reason:'Missing texture document',path:texturePath});continue;}
      bindings[role] = {
        document:texturePath,identifier:texture.identifier,assetLocator:texture.assetLocator,
        colorEncoding:texture.colorEncoding,alphaPremultiplicationMode:texture.alphaPremultiplicationMode,
        width:texture.width,height:texture.height,coordMapping:texture.coordMapping,
        filter:texture.filter,uWrapMode:texture.uWrapMode,vWrapMode:texture.vWrapMode,
        hasOfflineMipmaps:texture.hasOfflineMipmaps,
        sourceTransform:structuredClone(material[role+'EnvironmentTextureTransform'] ??
          (material.environmentTextureName?null:sceneLight?.environmentTextureTransform) ?? null),
      };
    }
    materials.push({document:path,identifier:material.identifier,environmentIdentifier:environment.identifier,
      environmentName:environment.name,bindings});
  }
  return {materials,issues};
}
