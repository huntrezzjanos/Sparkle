import {parse} from 'acorn';
import type {CompatibilityCore,Project} from './core';
import {assetBytes} from './compiled-values';

type Target={nodeId:string;index:number};
type Patch={identifier:string;modelName:string;templateId?:string;variantInfo?:number;object?:string;objectProperty?:number};
type Wire={fromPatch:string;fromPort:string;toPatch:string;toPort:string};
interface Syntax {type:string;name?:string;value?:unknown;computed?:boolean;id?:Syntax;init?:Syntax;callee?:Syntax;object?:Syntax;property?:Syntax;arguments?:Syntax[];declarations?:Syntax[];body?:Syntax[];kind?:string;properties?:Syntax[];key?:Syntax}

function configuredIndex(call:Syntax,scope:Syntax|undefined){
  const constants=new Map<string,Syntax>();
  const resolve=(value:Syntax|undefined)=>value?.type==='Identifier'?constants.get(value.name!):value;
  for(const statement of scope?.body??[]){
    if(statement.type==='ExpressionStatement'&&(statement as Syntax&{expression:Syntax}).expression===call)break;
    if(statement.type!=='VariableDeclaration'||statement.kind!=='const')continue;
    for(const declaration of statement.declarations??[]){
      const value=resolve(declaration.init);
      if(value&&declaration.id?.type==='Identifier')constants.set(declaration.id.name!,value);
    }
  }
  const config=resolve(call.arguments?.[0]);
  if(config?.type!=='ObjectExpression'||config.properties?.some(p=>p.type!=='Property'||p.computed))return;
  const props=config.properties?.filter(p=>p.key?.name==='selectedIndex'||p.key?.value==='selectedIndex');
  if(props?.length!==1)return;
  const index=resolve(props[0].value as Syntax)?.value;
  if(typeof index==='number'&&Number.isInteger(index))return index;
}

function memberPath(node:Syntax|undefined):string[]{
  if(!node)return [];
  if(node.type==='Identifier'&&node.name)return [node.name];
  if(node.type==='CallExpression')return memberPath(node.callee);
  if(node.type==='MemberExpression'&&!node.computed&&node.property?.type==='Identifier'&&node.property.name){
    return [...memberPath(node.object),node.property.name];
  }
  return [];
}

/** Recognize the observed Spark NativeUI texture picker by its API behavior,
 * so equivalent user scripts do not have to match one archived byte hash. */
export function nativeTexturePickerScript(source:string){
  if(source.length>65536)return;
  try{
    const root=parse(source,{ecmaVersion:2020}) as unknown as {body:Syntax[]};
    const nodes:Syntax[]=[];
    const scopes=new WeakMap<Syntax,Syntax>();
    const visit=(value:unknown,scope?:Syntax)=>{
      if(Array.isArray(value)){for(const child of value)visit(child,scope);return;}
      if(!value||typeof value!=='object')return;
      const record=value as Record<string,unknown>;
      if(record.type==='Program'||record.type==='BlockStatement')scope=value as Syntax;
      if(typeof record.type==='string'){nodes.push(value as Syntax);if(scope)scopes.set(value as Syntax,scope);}
      for(const [key,child] of Object.entries(record))if(key!=='start'&&key!=='end')visit(child,scope);
    };
    visit(root);
    const required=new Map<string,string>();
    for(const node of nodes){
      if(node.type!=='VariableDeclarator'||node.id?.type!=='Identifier'||!node.id.name||node.init?.type!=='CallExpression')continue;
      if(memberPath(node.init.callee).join('.')==='require'&&typeof node.init.arguments?.[0]?.value==='string')required.set(node.id.name,node.init.arguments[0].value as string);
    }
    const aliases=(module:string)=>[...required].filter(([,name])=>name===module).map(([alias])=>alias);
    const ui=aliases('NativeUI'),texturesModule=aliases('Textures'),patchesModule=aliases('Patches');
    if(ui.length!==1||texturesModule.length!==1||patchesModule.length!==1)return;
    const pickerAliases=nodes.filter(node=>node.type==='VariableDeclarator'&&node.id?.type==='Identifier'&&node.id.name&&
      memberPath(node.init).join('.')===`${ui[0]}.picker`).map(node=>node.id!.name!);
    if(pickerAliases.length!==1)return;
    const picker=pickerAliases[0],textureNames:string[]=[],variableNames=new Set<string>();
    const configurations:Syntax[]=[];let subscribes=false;
    for(const node of nodes){
      if(node.type==='CallExpression'){
        const path=memberPath(node.callee);
        if(path.join('.')===`${texturesModule[0]}.findFirst`&&typeof node.arguments?.[0]?.value==='string')textureNames.push(node.arguments[0].value as string);
        if(path.join('.')===`${patchesModule[0]}.inputs.setScalar`&&typeof node.arguments?.[0]?.value==='string')variableNames.add(node.arguments[0].value as string);
        if(path.join('.')===`${picker}.configure`)configurations.push(node);
        if(path.join('.')===`${picker}.selectedIndex.monitor.subscribe`)subscribes=true;
      }
    }
    const textures=[...new Set(textureNames)],variables=[...variableNames];
    if(textures.length!==3||textureNames.length!==3||variables.length!==1||configurations.length!==1||!subscribes)return;
    const call=configurations[0],selectedIndex=configuredIndex(call,scopes.get(call));
    if(selectedIndex===undefined||selectedIndex<0||selectedIndex>=textures.length)return;
    return {variable:variables[0],textures,selectedIndex};
  }catch{return;}
}

export function stickerPicker(project:Project,core:CompatibilityCore){
  const pkg=project.package;
  if(!pkg||project.preview.compiled_document)return;
  const root=project.nodes.filter(node=>node.document===pkg.root_document);
  const candidates:{variable:string;textures:string[];selectedIndex:number;script:string;source:string}[]=[];
  for(const script of root.filter(node=>node.model==='script')){
    try{
      const locator=JSON.parse(script.properties_json).assetLocator;
      if(typeof locator!=='string')continue;
      const asset=core.packageAssets(pkg,[locator])[locator];
      if(!asset||asset.bytes>65536)continue;
      const source=new TextDecoder().decode(assetBytes(asset.data_hex));
      const detected=nativeTexturePickerScript(source);
      if(detected)candidates.push({...detected,script:script.id,source});
    }catch{}
  }
  if(candidates.length!==1)return;
  const candidate=candidates[0];
  const variables=root.filter(node=>{
    if(node.model!=='script_patch_read_variable_model'||node.name!==candidate.variable)return false;
    try{return JSON.parse(node.properties_json).type===5;}catch{return false;}
  });
  if(variables.length!==1)return;
  const variable=variables[0],bridge=root.find(node=>node.id===variable.parent);
  if(!bridge?.identifier)return;
  const sourceDocument=project.source_documents[pkg.root_document];
  if(!sourceDocument)return;
  const graph=JSON.parse(sourceDocument.original_json).visual_programming;
  if(!Array.isArray(graph?.patches)||!Array.isArray(graph.connections))return;
  const patches=new Map<string,Patch>(graph.patches.map((patch:Patch)=>[patch.identifier,patch]));
  const targets:Target[]=[];
  const wires:Wire[]=graph.connections;
  const readerIds=new Set(graph.patches.filter((patch:Patch)=>patch.modelName==='script_read_variable_patch_model'&&
    patch.object===bridge.identifier).map((patch:Patch)=>patch.identifier));
  const senders=new Set(wires.filter(input=>readerIds.has(input.fromPatch)&&input.fromPort===variable.identifier&&input.toPort==='1'&&
    patches.get(input.toPatch)?.templateId==='builtin.group.optionSender'&&patches.get(input.toPatch)?.variantInfo===2).map(input=>input.toPatch));
  for(const sender of senders){
    for(const output of wires.filter(wire=>wire.fromPatch===sender)){
      const consumer=patches.get(output.toPatch);
      if(consumer?.modelName!=='consumer_patch_model'||consumer.objectProperty!==0||output.toPort!=='101')continue;
      const node=root.find(item=>item.identifier===consumer.object);
      const index=['101','102','103'].indexOf(output.fromPort);
      if(node&&index>=0)targets.push({nodeId:node.id,index});
    }
  }
  targets.sort((a,b)=>a.index-b.index);
  if(targets.length!==3||new Set(targets.map(target=>target.index)).size!==3||targets.some((target,index)=>target.index!==index))return;
  const iconLocators=candidate.textures.map(name=>{
    const node=root.find(item=>item.model==='texture'&&item.name===name);
    return node&&JSON.parse(node.properties_json).assetLocator;
  });
  if(iconLocators.some(locator=>typeof locator!=='string'))return;
  const assets=core.packageAssets(pkg,iconLocators as string[]);
  if(iconLocators.some(locator=>!assets[locator!]))return;
  return {targets,icons:(iconLocators as string[]).map(locator=>assetBytes(assets[locator].data_hex)),variable:candidate.variable,textures:candidate.textures,selectedIndex:candidate.selectedIndex};
}
