import type {Project,SceneNode} from './core';
import {sourceTextureChoices} from './material-textures';
import {addChooseImageButton,type ChooseMaterialImage} from './material-image-source';
import {check,choice,enumeration,inspectorRow,inspectorSection,packedColor,scalar,type SourceEdit,type SourceFields} from './source-inspector-fields';

const fields=(node:SceneNode):SourceFields=>JSON.parse(node.properties_json);
const blendModes=[
  [0,'add','Add'],[1,'subtract','Subtract'],[2,'multiply','Multiply'],[3,'screen','Screen'],
  [4,'replace','Replace'],[5,'alpha','Alpha'],[6,'associative_alpha','Associative Alpha']
] as const;
const cullModes=[[0,'back','Back'],[1,'front','Front']] as const;

// Spark stores a model import's material under a dependent model name.
export function isClassicMaterial(model:string){
  return model==='defaultMaterial'||model==='dependent_material_model';
}
export function isPbrMaterial(model:string){
  return model==='metallicRoughnessPbrMaterial'||model==='dependent_metallic_roughness_p_b_r_material_model';
}

function texture(parent:HTMLElement,label:string,project:Project,owner:SceneNode,data:SourceFields,idKey:string,enabledKey:string,edit:SourceEdit,choose?:ChooseMaterialImage,target=owner){
  if(typeof data[enabledKey]!=='boolean')return;
  const options=sourceTextureChoices(project,owner);
  const id=data[enabledKey]&&typeof data[idKey]==='string'?String(data[idKey]):'';
  const write=(value:string)=>edit({[idKey]:value,[enabledKey]:!!value});
  const select=choice(parent,label,id,[['','None'],...options.map(({node,reference})=>
    [node.identifier===id?id:reference,node.name] as const)],write);
  addChooseImageButton(select,label,choose&&(()=>choose(owner,target,idKey,enabledKey)));
  select.ondragover=e=>{if(e.dataTransfer?.types.includes('application/x-spark-asset'))e.preventDefault();};
  select.ondrop=e=>{const item=options.find(candidate=>candidate.node.id===e.dataTransfer?.getData('application/x-spark-asset'));
    if(item){e.preventDefault();write(item.reference);}};
}
export function materialTiling(host:HTMLElement,data:SourceFields,key:string,edit:SourceEdit){
  const saved=data[key];
  if(!saved||typeof saved!=='object'||Array.isArray(saved))return;
  const transform=saved as SourceFields,group=inspectorSection(host,'Tiling Options');
  for(const [title,u,v] of [['Tile','scaleU','scaleV'],['Offset','offsetU','offsetV']]){
    if(typeof transform[u]!=='number'&&typeof transform[v]!=='number')continue;
    const pair=document.createElement('div');pair.className='material-uv-pair';
    const row=document.createElement('div'),caption=document.createElement('span');
    row.className='spark-field material-field';caption.textContent=title;row.append(caption,pair);group.append(row);
    scalar(pair,title+' U',transform[u],value=>edit({[key]:{...transform,[u]:value}}));
    scalar(pair,title+' V',transform[v],value=>edit({[key]:{...transform,[v]:value}}));
  }
  scalar(group,'Rotation',transform.rotation,value=>edit({[key]:{...transform,rotation:value}}));
}
export function materialRendering(host:HTMLElement,data:SourceFields,edit:SourceEdit,group?:HTMLElement,advanced?:HTMLElement){
  const render=group??inspectorSection(host,'Render Options');
  if(!group){
    enumeration(render,'Blend Mode','blendMode',data,blendModes,edit);
    scalar(render,'Opacity',data.transparency,value=>edit({transparency:value}),{min:0,max:100,factor:100});
  }
  enumeration(render,'Cull Mode','cullMode',data,cullModes,edit);
  check(render,'Double Sided',data.doubleSided,value=>edit({doubleSided:value}));
  if(typeof data.alphaTestEnabled==='boolean'){
    const alpha=inspectorSection(render,'Alpha Test',data.alphaTestEnabled);
    check(alpha,'Alpha Test Enabled',data.alphaTestEnabled,value=>edit({alphaTestEnabled:value}));
    if(data.alphaTestEnabled)scalar(alpha,'Cutoff',data.alphaTestThreshold,value=>edit({alphaTestThreshold:value}),{min:0,max:100,factor:100});
  }
  const extra=advanced??inspectorSection(host,'Advanced Render Options');
  enumeration(extra,'Color Encoding','colorEncoding',data,[[0,'linear','Linear'],[1,'srgb','sRGB'],[2,'rgbd','RGBD']],edit);
  if(!advanced){
    check(extra,'Use Depth Test',data.readDepth,value=>edit({readDepth:value}));
    check(extra,'Write to Depth Buffer',data.writeDepth,value=>edit({writeDepth:value}));
  }
  const channels=['Red','Green','Blue','Alpha'];
  if(channels.some(channel=>typeof data['writesToColorBuffer'+channel]==='boolean')){
    const mask=inspectorSection(extra,'Color Mask');
    for(const channel of channels){const key='writesToColorBuffer'+channel;check(mask,channel,data[key],value=>edit({[key]:value}));}
  }
}

export function materialInputGroups(host:HTMLElement,project:Project,node:SceneNode,data:SourceFields,edit:SourceEdit,choose?:ChooseMaterialImage){
  const classic=isClassicMaterial(node.model),pbr=isPbrMaterial(node.model);
  if(!pbr&&!classic)return;
  if(pbr){
    const albedo=inspectorSection(host,'Albedo');
    check(albedo,'Vertex Color',data.vertexColorEnabled,value=>edit({vertexColorEnabled:value}));
    texture(albedo,'Albedo Texture',project,node,data,'baseColorTextureName','isBaseColorTextureIdentifierEnabled',edit,choose);
    const surface=inspectorSection(host,'Surface Parameters');
    scalar(surface,'Metallic',data.metallicFactor,value=>edit({metallicFactor:value}),{min:0,max:100,factor:100});
    scalar(surface,'Roughness',data.roughnessFactor,value=>edit({roughnessFactor:value}),{min:0,max:100,factor:100});
    scalar(surface,'Occlusion Strength',data.occlusionStrength,value=>edit({occlusionStrength:value}),{min:0,max:100,factor:100});
    texture(surface,'Metallic/Roughness Texture',project,node,data,'metallicRoughnessTextureName','isMetallicRoughnessTextureIdentifierEnabled',edit,choose);
    texture(surface,'Occlusion Texture',project,node,data,'occlusionTextureName','isOcclusionTextureIdentifierEnabled',edit,choose);
  }
  if(classic&&data.lightingEnabled===true){
    const specular=inspectorSection(host,'Specular',data.isSpecularTextureIdentifierEnabled===true);
    texture(specular,'Specular Texture',project,node,data,'specularTextureName','isSpecularTextureIdentifierEnabled',edit,choose);
    scalar(specular,'Smoothness',data.shininessFactor,value=>edit({shininessFactor:value}),{min:0,max:100,slider:true});
  }
  if(pbr||data.lightingEnabled){
    const normal=inspectorSection(host,'Normal',data.isNormalTextureIdentifierEnabled===true);
    texture(normal,'Normal Texture',project,node,data,'normalTextureName','isNormalTextureIdentifierEnabled',edit,choose);
    scalar(normal,'Normal Scale',data.normalTextureScale,value=>edit({normalTextureScale:value}));
    const emission=inspectorSection(host,'Emission',data.emissiveEnabled===true);
    check(emission,'Enable Emission',data.emissiveEnabled,value=>edit({emissiveEnabled:value}));
    packedColor(emission,'Emission Color',data.emissiveFactor,value=>edit({emissiveFactor:value}));
    texture(emission,'Emission Texture',project,node,data,'emissiveTextureName','isEmissiveTextureIdentifierEnabled',edit,choose);
  }
  if('environmentEnabled' in data){
    const environment=inspectorSection(host,'Environment',data.environmentEnabled===true);
    check(environment,'Enable Environment',data.environmentEnabled,value=>edit({environmentEnabled:value}));
  }
  if(classic){
    const alpha=inspectorSection(host,'Alpha',data.isMultiplyTextureIdentifierEnabled===true);
    check(alpha,'Invert',data.invertMultiply,value=>edit({invertMultiply:value}));
    texture(alpha,'Alpha Texture',project,node,data,'multiplyTextureName','isMultiplyTextureIdentifierEnabled',edit,choose);
  }
}

export function paintAndBlendFields(host:HTMLElement,project:Project,node:SceneNode,edit:SourceEdit,choose?:ChooseMaterialImage){
  const facePaint=node.model==='colorPaintMaterial';
  if(!facePaint&&node.model!=='blendedMaterial')return false;
  const data=fields(node),title=document.createElement('output');title.value=facePaint?'Face paint':'Blended';inspectorRow(host,'Shader Type',title);
  const paint=inspectorSection(host,facePaint?'Face Paint':'Blending');
  texture(paint,'Texture',project,node,data,'diffuseTextureName','isDiffuseTextureIdentifierEnabled',edit,choose);
  materialTiling(host,data,'diffuseTextureTransform',edit);
  const render=inspectorSection(host,'Render Options');
  // The Blended material has its own source enum. It does not use the
  // lowercase classic blend modes (including classic Add at ordinal zero).
  if(!facePaint&&typeof data.blendMode==='string')choice(render,'Blend Mode',data.blendMode,
    [['Normal','Normal'],['Add','Add']],value=>edit({blendMode:value}));
  scalar(render,'Opacity',data.transparency,value=>edit({transparency:value}),{factor:100,min:0,max:100});
  scalar(render,'BG Influence',data.backgroundInfluence,value=>edit({backgroundInfluence:value}),{factor:100,min:0,max:100});
  scalar(render,'Brightness',data.paintBrightness,value=>edit({paintBrightness:value}),{factor:100,min:0,max:100});
  // Neither family exposes the generic alpha-test selector.
  materialRendering(host,{...data,alphaTestEnabled:undefined},edit,render);
  return true;
}

/** The source serializes parameter instances below the material and declarations under its linked interface. */
export function shaderAssetFields(host:HTMLElement,project:Project,node:SceneNode,edit:(node:SceneNode,fields:SourceFields)=>void,choose?:ChooseMaterialImage){
  if(node.model!=='shader_code_asset_material_model')return false;
  const data=fields(node),set=(values:SourceFields)=>edit(node,values);
  const title=document.createElement('output');title.value='Shader Asset';inspectorRow(host,'Shader Type',title);
  const parameters=inspectorSection(host,'Parameters');
  const group=project.nodes.find(item=>item.parent===node.id&&item.model==='composed_material_parameters_model');
  const ports=group?project.nodes.filter(item=>item.parent===group.id&&item.model==='composed_material_parameter_model'):[];
  for(const port of ports){
    const saved=fields(port),raw=saved.rawValue;
    if(Array.isArray(raw)&&raw.every(n=>typeof n==='number'&&Number.isFinite(n))){
      if((saved.type===8||saved.type==='color')&&raw.length===4){
        const color=document.createElement('input');color.type='color';
        color.value='#'+raw.slice(0,3).map(n=>Math.round(Math.max(0,Math.min(1,n))*255).toString(16).padStart(2,'0')).join('');
        color.onchange=()=>edit(port,{rawValue:[...([1,3,5].map(i=>parseInt(color.value.slice(i,i+2),16)/255)),raw[3]]});
        inspectorRow(parameters,port.name,color);
      }else{
        const axes=['X','Y','Z','W'];
        raw.forEach((value,index)=>scalar(parameters,raw.length===1?port.name:port.name+' '+(axes[index]??(index+1)),value,next=>{
          const values=raw.slice();values[index]=next;edit(port,{rawValue:values});
        }));
      }
    }else if(saved.type===6||saved.type==='texture'){
      texture(parameters,port.name,project,node,saved,'textureIdentifier','isTextureIdentifierEnabled',values=>edit(port,values),choose,port);
    }
  }
  materialRendering(host,data,set);
  return true;
}
