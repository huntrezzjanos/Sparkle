import {parse} from 'acorn';
import type {CompatibilityCore,Project} from './core';
import {assetBytes} from './compiled-values';
import {indexLegacyPorts} from './legacy-ports';

type Ast={type:string;[key:string]:any};
type NativeControls={selected:number;prefix:string;pickerVariable?:string;slider?:{prefix:string;initial:number;key:string}};

function path(node:Ast|undefined):string{
  if(!node)return '';
  if(node.type==='Identifier')return node.name;
  if(node.type==='ThisExpression')return 'this';
  if(node.type==='CallExpression')return path(node.callee);
  if(node.type==='MemberExpression'&&!node.computed&&node.property.type==='Identifier')
    return path(node.object)+'.'+node.property.name;
  return '';
}

/** Recognize the archived picker/scalar and reusable per-item slider API
 * patterns without evaluating JavaScript from a project archive. */
export function nativeControlsScript(source:string):NativeControls|undefined{
  if(source.length>65536)return;
  const nodes:Ast[]=[];
  try{
    const visit=(node:unknown)=>{
      if(Array.isArray(node)){node.forEach(visit);return;}
      if(!node||typeof node!=='object')return;
      const ast=node as Ast;
      if(!ast.type)return;
      nodes.push(ast);Object.values(ast).forEach(visit);
    };
    visit(parse(source,{ecmaVersion:2020}));
  }catch{return;}
  const aliases=new Map<string,string>();
  for(const node of nodes){
    if(node.type==='VariableDeclarator'&&node.id.type==='Identifier'&&node.init?.type==='CallExpression'&&
      path(node.init.callee)==='require'&&typeof node.init.arguments[0]?.value==='string')
      aliases.set(node.init.arguments[0].value,node.id.name);
  }
  const ui=aliases.get('NativeUI'),patches=aliases.get('Patches'),textures=aliases.get('Textures');
  if(!ui||!patches||!textures)return;
  const calls=(name:string)=>nodes.filter(node=>node.type==='CallExpression'&&path(node.callee)===name);
  const bind=calls(ui+'.picker.configure'),lookup=calls(textures+'.findUsingPattern'),write=calls(patches+'.inputs.setScalar');
  if(bind.length!==1||lookup.length!==1||write.length!==1||
    !calls(ui+'.picker.selectedIndex.monitor.select.subscribe').length||
    !nodes.some(n=>n.type==='AssignmentExpression'&&path(n.left)===ui+'.picker.visible'&&n.right.value===true))return;
  const pattern=lookup[0].arguments[0]?.value,config=bind[0].arguments[0];
  if(typeof pattern!=='string'||!/^[-\w ]+\*$/.test(pattern)||config?.type!=='ObjectExpression')return;
  const property=(node:Ast,key:string)=>node.properties?.find((p:Ast)=>p.type==='Property'&&!p.computed&&(p.key.name??p.key.value)===key)?.value;
  const selected=property(config,'selectedIndex')?.value;
  if(!Number.isInteger(selected)||selected<0||!property(config,'items')||
    !nodes.some(n=>n.type==='ObjectExpression'&&property(n,'image_texture'))||
    !nodes.some(n=>n.type==='CallExpression'&&path(n.callee).endsWith('.name.localeCompare')))return;
  const target=write[0].arguments[0];
  if(target?.type==='Literal'&&typeof target.value==='string')
    return {selected,prefix:pattern.slice(0,-1),pickerVariable:target.value};
  const persistence=aliases.get('Persistence');
  const sliderCalls=calls(ui+'.slider.value.monitor.select.subscribe');
  if(target?.type!=='TemplateLiteral'||target.expressions.length!==1||target.expressions[0].type!=='Identifier'||
    target.quasis.length!==2||target.quasis[1].value.cooked!==''||!persistence||sliderCalls.length!==1||
    !calls(persistence+'.userScope.get').length||!calls(persistence+'.userScope.set').length||
    !nodes.some(n=>n.type==='AssignmentExpression'&&path(n.left)===ui+'.slider.visible'&&n.right.value===true))return;
  const settings=nodes.filter(n=>n.type==='ObjectExpression'&&property(n,'defaultSliderValue')&&property(n,'persistenceKey'));
  if(settings.length!==1)return;
  const initial=property(settings[0],'defaultSliderValue')?.value,key=property(settings[0],'persistenceKey')?.value;
  const prefix=target.quasis[0].value.cooked;
  if(typeof initial!=='number'||initial<0||initial>1||typeof key!=='string'||!key||
     typeof prefix!=='string'||!prefix)return;
  return {selected,prefix:pattern.slice(0,-1),slider:{prefix,initial,key}};
}

export function nativeUiPreview(project:Project,core:CompatibilityCore){
  const pkg=project.package;
  if(!pkg||project.preview.compiled_document)return;
  const rows=project.nodes.filter(node=>node.document===pkg.root_document);
  const root=rows.find(node=>node.model==='document'&&!node.pointer);
  if(!root?.identifier)return;
  const scripts=rows.filter(node=>node.model==='script').flatMap(node=>{
    const path=JSON.parse(node.properties_json).assetLocator;
    if(typeof path!=='string')return [];
    const entry=core.packageAssets(pkg,[path])[path];
    if(!entry||entry.bytes>65536)return [];
    const parsed=nativeControlsScript(new TextDecoder().decode(assetBytes(entry.data_hex)));
    return parsed?[parsed]:[];
  });
  if(scripts.length!==1)return;
  const config=scripts[0];
  const items=rows.filter(node=>node.model==='texture'&&node.name.startsWith(config.prefix))
    .sort((a,b)=>a.name.localeCompare(b.name));
  if(items.length<1||items.length>32||new Set(items.map(item=>item.name)).size!==items.length||config.selected>=items.length)return;
  const names=config.slider?items.map((_,index)=>config.slider!.prefix+index):[config.pickerVariable!];
  const variables=names.map(name=>rows.filter(node=>node.model==='script_patch_read_variable_model'&&node.name===name&&
    JSON.parse(node.properties_json).type===5));
  if(variables.some(groups=>groups.length!==1||!groups[0].identifier))return;
  const variableIds=new Map(variables.map(([node])=>[node.identifier!,node.name]));
  const ports=new Map<string,string>();
  for(const graph of rows.filter(node=>node.model==='patch_graph_model')){
    const index=indexLegacyPorts(project,graph);
    for(const pin of index.pins.values()){
      if(pin.input||pin.tag!==100)continue;
      const source=JSON.parse(pin.owner.properties_json);
      if(source.prototype!=='builtin.fromScript')continue;
      const name=variableIds.get(index.input(pin.owner,1).value?.value as string);
      if(name)ports.set(pin.id,name);
    }
    // Expose the same scalar at the public output of the bridging group.
    // This is where the saved graph presents Variables From Script.
    for(const wire of index.wires.values()){
      if(!ports.has(wire.from))continue;
      const receiver=index.patches.find(node=>node.identifier===wire.toOwner);
      if(!receiver||JSON.parse(receiver.properties_json).prototype!=='builtin.group.output')continue;
      const container=rows.find(node=>node.id===receiver.parent);
      const owner=rows.find(node=>node.id===container?.parent);
      if(!owner||owner.model!=='patch_model')continue;
      for(const pin of index.pins.values())if(!pin.input&&pin.owner.id===owner.id){
        const port=rows.find(node=>node.identifier===pin.id&&node.model==='port_model');
        if(port&&port.name===ports.get(wire.from))ports.set(pin.id,port.name);
      }
    }
  }
  const locators=items.map(node=>JSON.parse(node.properties_json).assetLocator);
  if(locators.some(locator=>typeof locator!=='string'||!/\.(png|jpe?g)$/i.test(locator)))return;
  const assets=core.packageAssets(pkg,locators);
  if(locators.some(locator=>!assets[locator]||assets[locator].bytes>2*1024*1024))return;
  return {
    ...config,names,ports,persistenceKey:config.slider?'sparkle-native-ui:'+root.identifier+':'+config.slider.key:undefined,
    icons:items.map((item,i)=>({name:item.name,bytes:assetBytes(assets[locators[i]].data_hex),
      mime:/\.png$/i.test(locators[i])?'image/png':'image/jpeg'})),
  };
}

const compiledControls=new WeakMap<Project,ReturnType<typeof readCompiledNativeUi>>();
export function compiledNativeUiPreview(project:Project,core:CompatibilityCore){
  if(!compiledControls.has(project)){
    try{compiledControls.set(project,readCompiledNativeUi(project,core));}
    catch{compiledControls.set(project,undefined);}
  }
  return compiledControls.get(project);
}
function readCompiledNativeUi(project:Project,core:CompatibilityCore){
  const doc=project.preview.compiled_document,pkg=project.package;
  if(!doc||!pkg)return;
  const rows=project.nodes.filter(node=>node.document===doc);
  const scripts=rows.filter(node=>node.model==='script');
  if(scripts.length!==1)return;
  const file=JSON.parse(scripts[0].properties_json).fileName;
  if(typeof file!=='string'||!/^[\w.-]+_compiled\.js$/i.test(file))return;
  const asset=core.packageAssets(pkg,[file])[file];
  if(!asset||asset.bytes>65536)return;
  const config=nativeControlsScript(new TextDecoder().decode(assetBytes(asset.data_hex)));
  if(!config)return;
  const items=rows.filter(node=>node.model==='texture'&&node.name.startsWith(config.prefix))
    .sort((a,b)=>a.name.localeCompare(b.name));
  if(!items.length||items.length>32||new Set(items.map(item=>item.name)).size!==items.length||config.selected>=items.length)return;
  const names=config.slider?items.map((_,i)=>config.slider!.prefix+i):[config.pickerVariable!];
  const outputs=rows.filter(node=>node.model==='component'&&node.properties_json.includes('builtin.fromScript')).flatMap(node=>{
    const fields=JSON.parse(node.properties_json);
    if(fields.type!=='builtin.fromScript')return [];
    const params=JSON.parse(fields.parameters);
    return params.type==='Scalar'&&typeof params.name==='string'?[params.name]:[];
  });
  if(names.some(name=>outputs.filter(output=>output===name).length!==1))return;
  const locators=items.map(node=>JSON.parse(node.properties_json).fileName);
  if(locators.some(file=>typeof file!=='string'||!/^[\w.-]+\.(png|jpe?g)$/i.test(file)))return;
  const assets=core.packageAssets(pkg,locators);
  if(locators.some(file=>!assets[file]||assets[file].bytes>2*1024*1024))return;
  return {...config,names,
    persistenceKey:config.slider?'sparkle-native-ui:viewer:'+items[0].identifier+':'+config.slider.key:undefined,
    icons:items.map((item,i)=>({name:item.name,bytes:assetBytes(assets[locators[i]].data_hex),
      mime:/\.png$/i.test(locators[i])?'image/png':'image/jpeg'}))};
}

type Controls=NonNullable<ReturnType<typeof compiledNativeUiPreview>>;
type UiState={selected:number;values:Map<string,number>};

export function initialNativeUiState(config:Controls):UiState{
  const values=new Map<string,number>();
  if(config.persistenceKey)try{
    const saved=JSON.parse(localStorage.getItem(config.persistenceKey)??'{}');
    for(const name of config.names){
      const value=saved?.[name];
      if(typeof value==='number'&&value>=0&&value<=1)values.set(name,value);
    }
  }catch{/* The original control defaults remain available. */}
  return {selected:config.selected,values};
}

export function mountNativeUi(host:HTMLElement,config:Controls,state:UiState,publish:(values:ReadonlyMap<string,number>)=>void){
  if(state.selected>=config.icons.length)state.selected=config.selected;
  host.setAttribute('aria-label','Effect controls');
  host.classList.add('native-ui-preview');
  const choices=document.createElement('div');choices.className='native-ui-picker-items';
  const urls:string[]=[];
  const buttons=config.icons.map(icon=>{
    const url=URL.createObjectURL(new Blob([Uint8Array.from(icon.bytes)],{type:icon.mime}));urls.push(url);
    const image=new Image();image.src=url;image.alt='';
    const button=document.createElement('button');button.type='button';button.setAttribute('aria-label',icon.name);
    button.append(image);choices.append(button);
    return button;
  });
  const slider=config.slider?document.createElement('input'):undefined;
  const select=(index:number)=>{
    state.selected=index;
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
    const rail=choices.getBoundingClientRect(),item=buttons[index].getBoundingClientRect();
    if(item.left<rail.left)choices.scrollLeft+=item.left-rail.left;
    else if(item.right>rail.right)choices.scrollLeft+=item.right-rail.right;
    if(slider)slider.value=String(state.values.get(config.names[index])??config.slider!.initial);
    else if(config.pickerVariable)state.values.set(config.pickerVariable,index);
    publish(state.values);
  };
  buttons.forEach((button,i)=>button.onclick=()=>select(i));
  if(slider){
    slider.type='range';slider.min='0';slider.max='1';slider.step='0.01';
    slider.setAttribute('aria-label','Adjust selected effect setting');
    slider.oninput=()=>{
      state.values.set(config.names[state.selected],slider.valueAsNumber);
      if(config.persistenceKey)try{localStorage.setItem(config.persistenceKey,JSON.stringify(Object.fromEntries(state.values)));}catch{}
      publish(state.values);
    };
    host.append(slider);
  }
  host.append(choices);host.hidden=false;select(state.selected);
  return ()=>{for(const url of urls)URL.revokeObjectURL(url);host.replaceChildren();host.hidden=true;};
}
