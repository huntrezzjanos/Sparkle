import type {PreviewMaterial,Project,SceneNode} from './core';
import {materialColorEdit,materialColorHex} from './editor-values';
import {sourceBlendOrdinal} from './material-blend';
import {sectionReferences,sourceSectionOwner,sourceTextureChoices} from './material-textures';
import {addChooseImageButton,type ChooseMaterialImage} from './material-image-source';

import {paintAndBlendFields,materialInputGroups,materialRendering,materialTiling,shaderAssetFields} from './native-material-fields';
import {beginInspectorDraw,inspectorSection} from './source-inspector-fields';

type Fields = Record<string,unknown>;
type Edit = (node:SceneNode, fields:Fields)=>void;
const props = (node:SceneNode):Fields => JSON.parse(node.properties_json);
const textSurfaces=['text_extrusion_front_model','text_extrusion_side_model','text_extrusion_back_model'];
const surfaceLabels=['Front Material','Side Material','Back Material'];

/** The authored scene inserts a surfaces container; fbfx stores the same slots directly on the mesh. */
export function materialSlots(project:Project,owner:SceneNode):SceneNode[] {
  const children=project.nodes.filter(n=>n.parent===owner.id);
  if(owner.model==='text_extrusion_model')return textSurfaces.flatMap(model=>children.filter(n=>n.model===model));
  const containers=new Set(children.filter(n=>n.model==='surfaces').map(n=>n.id));
  const surfaces=project.nodes.filter(n=>n.model==='surface'&&(n.parent===owner.id||containers.has(n.parent??'')));
  if(surfaces.length)return surfaces;
  const fields=props(owner);
  return ['facehigh','rectangle_model','image','plane','two_d_stack_model','2_d_text_model','emitter'].includes(owner.model)&&
    ('materialIdentifier' in fields||'isMaterialIdentifierEnabled' in fields)?[owner]:[];
}

/** Identifier aliases can point to the same external .material. A block owns its own compiled namespace. */
export function availableMaterials(project:Project,owner:SceneNode){
  const choices=new Map<string,SceneNode>();
  const byId=new Map(project.nodes.map(n=>[n.id,n]));
  const graph=project.compiled_scenes?.[owner.document];
  if(graph){
    for(const asset of graph.materials){
      const node=byId.get(owner.document+'#'+asset.pointer);
      if(node)choices.set(asset.identifier,node);
    }
  }else{
    const root=sourceSectionOwner(project,owner,'scene');
    if(!root)return choices;
    const files=sectionReferences(project,root,'materials');
    const library=project.nodes.find(n=>n.parent===root.id&&n.model==='materials');
    for(const node of project.nodes){
      if(!node.identifier||node.category!=='material'||node.model==='materials')continue;
      const external=!node.pointer?files.get(node.document):undefined;
      const inline=library&&node.document===library.document&&node.parent===library.id;
      if(external)choices.set(external,node);
      if(external||inline)choices.set(node.identifier,node);
    }
  }
  return choices;
}

function section(host:HTMLElement,title:string){
  return inspectorSection(host,title);
}
function row(group:HTMLElement,title:string,control:HTMLElement){
  const label=document.createElement('label');label.className='spark-field material-field';
  const name=document.createElement('span');name.textContent=title;label.append(name,control);group.append(label);
}
function blendModes(compiled:boolean):[string,string][]{
  return [['alpha','Alpha'],['add','Add'],['subtract','Subtract'],['multiply','Multiply'],['screen','Screen'],
    ['replace','Replace'],[compiled?'associativeAlpha':'associative_alpha','Associative Alpha']];
}

export function renderMaterialSlots(host:HTMLElement,project:Project,owner:SceneNode,slots:SceneNode[],edit:Edit,open:(id:string)=>void){
  host.replaceChildren();if(!slots.length)return;
  const choices=availableMaterials(project,owner);
  const group=section(host,'Materials');
  const unique=[...new Set(choices.values())].sort((a,b)=>a.name.localeCompare(b.name));
  for(const [index,slot] of slots.entries()){
    const data=props(slot),hasSwitch=typeof data.isMaterialIdentifierEnabled==='boolean';
    const id=typeof data.materialIdentifier==='string'&&data.isMaterialIdentifierEnabled!==false?data.materialIdentifier:'';
    const current=choices.get(id);
    const label=slot===owner?'Material':surfaceLabels[textSurfaces.indexOf(slot.model)]??(slot.name||'Surface '+(index+1));
    const line=document.createElement('div');line.className='material-slot';
    const select=document.createElement('select');select.setAttribute('aria-label',label+' material');select.add(new Option('None',''));
    const optionKeys=new Map<string,string>();
    for(const item of unique){
      const external=!item.pointer&&item.document.endsWith('.material')?[...choices].find(([key,n])=>n===item&&key.toLowerCase().endsWith('.material'))?.[0]:undefined;
      const key=item===current?id:external??(item.identifier&&choices.get(item.identifier)===item?item.identifier:[...choices].find(([,n])=>n===item)?.[0]);
      if(!key)continue;
      optionKeys.set(item.id,key);select.add(new Option(item.name,key));
    }
    if(id&&!current)select.add(new Option(id,id));
    select.value=id;
    const assign=(key:string)=>{
      if(key===id)return;
      edit(slot,{materialIdentifier:key,...(hasSwitch?{isMaterialIdentifierEnabled:!!key}:{})});
    };
    select.onchange=()=>assign(select.value);
    line.ondragover=e=>{if(e.dataTransfer?.types.includes('application/x-spark-material')){e.preventDefault();e.dataTransfer.dropEffect='link';}};
    line.ondrop=e=>{const key=optionKeys.get(e.dataTransfer?.getData('application/x-spark-material')??'');if(key){e.preventDefault();assign(key);}};
    const reveal=document.createElement('button');reveal.type='button';reveal.className='material-reveal';reveal.textContent='↗';
    reveal.disabled=!current;reveal.title=current?'Edit '+current.name:'No resolved material';reveal.setAttribute('aria-label',reveal.title);
    reveal.onclick=()=>{if(current)open(current.id);};
    const caption=document.createElement('label');select.id='material-slot-'+index;caption.htmlFor=select.id;caption.textContent=label;
    line.append(caption,select,reveal);group.append(line);
  }
}

export function nativeMaterialUsers(project:Project,material:SceneNode):SceneNode[]{
  const byDocument=new Map<string,Map<string,SceneNode>>(),seen=new Set<string>(),users:SceneNode[]=[];
  for(const candidate of project.nodes){
    if(!candidate.properties_json.includes('materialIdentifier'))continue;
    const data=props(candidate),ref=data.materialIdentifier;
    if(typeof ref!=='string'||data.isMaterialIdentifierEnabled===false)continue;
    let choices=byDocument.get(candidate.document);
    if(!choices){choices=availableMaterials(project,candidate);byDocument.set(candidate.document,choices);}
    if(choices.get(ref)?.id!==material.id)continue;
    let user=candidate;
    if(textSurfaces.includes(user.model)||user.model==='surface'){
      user=project.nodes.find(n=>n.id===user.parent)??user;
      if(user.model==='surfaces')user=project.nodes.find(n=>n.id===user.parent)??user;
    }
    if(!seen.has(user.id)){users.push(user);seen.add(user.id);}
  }
  return users;
}
function usedBy(host:HTMLElement,project:Project,node:SceneNode,reveal?:((id:string)=>void)){
  const group=inspectorSection(host,'Used By',false);
  const users=nativeMaterialUsers(project,node);
  if(!users.length){const empty=document.createElement('small');empty.textContent='Not used by any scene object or asset.';group.append(empty);}
  for(const user of users){
    if(!reveal){const output=document.createElement('p');output.textContent=user.name;group.append(output);continue;}
    const link=document.createElement('button');link.type='button';link.textContent=user.name;link.onclick=()=>reveal(user.id);group.append(link);
  }
}
export function renderMaterialSettings(host:HTMLElement,project:Project,node:SceneNode,material:PreviewMaterial|undefined,compiled:boolean,edit:Edit,reveal?:((id:string)=>void),choose?:ChooseMaterialImage){
  beginInspectorDraw(host,node.id);
  host.replaceChildren();
  if(!compiled&&(shaderAssetFields(host,project,node,edit,choose)||paintAndBlendFields(host,project,node,values=>edit(node,values),choose))){
    usedBy(host,project,node,reveal);return;
  }
  if(!material)return;
  const properties=props(node);
  if(!compiled&&node.model==='defaultMaterial'&&typeof properties.lightingEnabled==='boolean'){
    const type=document.createElement('select');type.setAttribute('aria-label','Shader Type');
    type.add(new Option('Standard','standard'));type.add(new Option('Flat','flat'));
    type.value=properties.lightingEnabled?'standard':'flat';
    type.onchange=()=>edit(node,{lightingEnabled:type.value==='standard'});
    row(host,'Shader Type',type);
  }else if(!compiled&&node.model==='metallicRoughnessPbrMaterial'){
    const label=document.createElement('output');label.value='Physically-Based';row(host,'Shader Type',label);
  }
  const shader=section(host,'Shader Properties');
  const color=document.createElement('input');color.type='color';color.value=materialColorHex(material);
  color.setAttribute('aria-label','Material base color');
  try{materialColorEdit(material,properties,color.value,compiled);}
  catch(error){color.disabled=true;color.title=error instanceof Error?error.message:String(error);}
  color.onchange=()=>edit(node,materialColorEdit(material,properties,color.value,compiled));row(shader,'Base Color',color);
  if(!compiled&&node.model==='defaultMaterial'&&typeof properties.isDiffuseTextureIdentifierEnabled==='boolean'){
    const textures=sourceTextureChoices(project,node);
    const select=document.createElement('select');
    select.setAttribute('aria-label','Diffuse texture');select.add(new Option('None',''));
    const id=properties.isDiffuseTextureIdentifierEnabled&&typeof properties.diffuseTextureName==='string'
      ?properties.diffuseTextureName:'';
    for(const {node:texture,reference} of textures)select.add(new Option(texture.name,id&&texture.identifier===id?id:reference));
    if(id&&![...select.options].some(o=>o.value===id))select.add(new Option(id,id));
    select.value=id;
    const assign=(value:string)=>{
      if(value!==id)edit(node,{isDiffuseTextureIdentifierEnabled:!!value,diffuseTextureName:value});
    };
    select.onchange=()=>assign(select.value);
    select.ondragover=e=>{
      if(e.dataTransfer?.types.includes('application/x-spark-asset')){e.preventDefault();e.dataTransfer.dropEffect='copy';}
    };
    select.ondrop=e=>{
      const texture=textures.find(t=>t.node.id===e.dataTransfer?.getData('application/x-spark-asset'));
      if(texture){e.preventDefault();assign(texture.reference);}
    };
    row(shader,'Diffuse Texture',select);
    addChooseImageButton(select,'Diffuse Texture',choose&&(()=>choose(node,node,'diffuseTextureName','isDiffuseTextureIdentifierEnabled')));
  }
  if(material.kind==='pbr'&&(compiled||node.model!=='metallicRoughnessPbrMaterial'))for(const [key,label,value] of [
    ['metallicFactor','Metallic',material.metallic],['roughnessFactor','Roughness',material.roughness]] as const){
    const input=document.createElement('input');input.type='number';input.min='0';input.max='1';input.step='any';input.value=String(value);input.setAttribute('aria-label',label);
    input.onchange=()=>{if(input.value!==''&&input.validity.valid)edit(node,{[key]:input.valueAsNumber});};row(shader,label,input);
  }
  if(!compiled){
    materialInputGroups(shader,project,node,properties,values=>edit(node,values),choose);
    materialTiling(host,properties,material.kind==='pbr'?'baseColorTextureTransform':'diffuseTextureTransform',values=>edit(node,values));
  }
  if(!['defaultMaterial','dependent_material_model','metallicRoughnessPbrMaterial','dependent_metallic_roughness_p_b_r_material_model'].includes(node.model))return;
  const settings=section(host,'Render Options');
  const blend=document.createElement('select');blend.setAttribute('aria-label','Blend Mode');
  const current=typeof properties.blendMode==='string'?properties.blendMode:material.blend_mode;
  for(const [value,label] of blendModes(compiled))blend.add(new Option(label,value));
  if(!Array.from(blend.options).some(o=>o.value===current))blend.add(new Option(current,current));
  blend.value=current;
  blend.onchange=()=>edit(node,{blendMode:typeof properties.blendMode==='number'?sourceBlendOrdinal(blend.value):blend.value});
  row(settings,'Blend Mode',blend);
  const pair=document.createElement('div');pair.className='opacity-pair';
  const range=document.createElement('input'),number=document.createElement('input');
  range.type='range';number.type='number';
  for(const input of [range,number]){input.min='0';input.max='100';input.step=input===range?'0.1':'any';input.value=String(Number((material.opacity*100).toFixed(4)));}
  range.setAttribute('aria-label','Opacity');number.setAttribute('aria-label','Opacity percent');
  const commit=(input:HTMLInputElement)=>{if(input.value!==''&&input.validity.valid)edit(node,{[compiled?'opacity':'transparency']:input.valueAsNumber/100});};
  range.oninput=()=>{number.value=range.value;};range.onchange=()=>commit(range);number.onchange=()=>commit(number);
  const unit=document.createElement('span');unit.textContent='%';pair.append(range,number,unit);
  const opacityRow=document.createElement('div');opacityRow.className='spark-field material-field';
  const opacityLabel=document.createElement('label');range.id='material-opacity';opacityLabel.htmlFor=range.id;opacityLabel.textContent='Opacity';opacityRow.append(opacityLabel,pair);settings.append(opacityRow);
  const advanced=section(host,'Advanced Render Options');
  for(const [label,key,checked] of [
    ['Use Depth Test',compiled?'depthTestEnabled':'readDepth',material.depth_test],
    ['Write to Depth Buffer',compiled?'depthWriteEnabled':'writeDepth',material.depth_write]] as const){
    const input=document.createElement('input');input.type='checkbox';input.checked=checked;input.setAttribute('aria-label',label);
    input.onchange=()=>edit(node,{[key]:input.checked});row(advanced,label,input);
  }
  if(!compiled)materialRendering(host,properties,values=>edit(node,values),settings,advanced);
  if(!compiled)usedBy(host,project,node,reveal);
  const omitted=material.omitted_features.filter(feature=>feature!=='environmentEnabled'&&(!compiled||!['compiledHostShading','diffuseEnvironmentTextureIdentifier','specularEnvironmentTextureIdentifier'].includes(feature)));
  if(omitted.length){const note=document.createElement('p');note.className='hint';note.textContent='Unpreviewed properties: '+omitted.join(', ');host.append(note);}
}
