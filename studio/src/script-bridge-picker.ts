import {parse} from 'acorn';
import {assetBytes} from './compiled-values';
import type {CompatibilityCore,Project} from './core';
import {patchProgramOwner} from './patch-program-owner';
import {nativeTexturePickerScript} from './sticker-picker';

type Row=Record<string,any>;
type Picker={textures:string[];variable:string;selectedIndex:number};
type Target={nodeId:string;index:number};
const only=<T>(items:T[])=>items.length===1?items[0]:undefined;
const path=(n:Row|undefined):string=>{
  if(n?.type==='Identifier')return n.name;
  if(n?.type==='MemberExpression'&&!n.computed)return path(n.object)+'.'+n.property.name;
  return '';
};
const call=(n:Row|undefined,name:string)=>n?.type==='CallExpression'&&path(n.callee)===name;
const fn=(n:Row)=>['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(n.type);
const body=(n:Row):Row[]=>n.body.type==='BlockStatement'?n.body.body:[{type:'ExpressionStatement',expression:n.body}];
const declared=(rows:Row[])=>rows.filter(n=>n.type==='VariableDeclaration'&&n.kind==='const').flatMap(n=>n.declarations as Row[]);

/** Read Promise.all's ordered texture results, then resolve the actual items
 * sent to NativeUI. No script or author-supplied callback is evaluated. */
export function scriptBridgePicker(source:string):Picker|undefined{
  if(source.length>65536)return;
  try{
    const statements=(parse(source,{ecmaVersion:2020}) as unknown as {body:Row[]}).body;
    const globals=declared(statements);
    const moduleAlias=(name:string)=>only(globals.filter(d=>call(d.init,'require')&&d.init.arguments[0]?.value===name))?.id.name;
    const tex=moduleAlias('Textures'),ui=moduleAlias('NativeUI'),patches=moduleAlias('Patches');
    if(!tex||!ui||!patches)return;
    const all=only(statements.map(s=>s.expression).filter(n=>n?.type==='CallExpression'&&
      n.callee?.property?.name==='then'&&call(n.callee.object,'Promise.all')));
    // Preserve support for older authored scripts using other initialization patterns.
    if(!all)return nativeTexturePickerScript(source);
    const textureList=all.callee.object.arguments[0];
    if(textureList?.type!=='ArrayExpression'||!textureList.elements.length||textureList.elements.length>64)return;
    const textures=textureList.elements.map((item:Row)=>call(item,tex+'.findFirst')&&item.arguments.length===1?item.arguments[0].value:undefined);
    if(!textures.every((name:unknown)=>typeof name==='string'&&name.length))return;
    const callback=(node:Row)=>node.type==='Identifier'?only(statements.filter(s=>fn(s)&&s.id?.name===node.name))??only(globals.filter(d=>d.id.name===node.name))?.init:node;
    const ready=callback(all.arguments[0]);
    if(!ready||!fn(ready)||ready.params.length!==1)return;
    const list=ready.params[0],rows=body(ready);
    const values=new Map<string,Row>();
    const resolve=(n:Row|undefined)=>n?.type==='Identifier'?values.get(n.name):n;
    const props=(n:Row|undefined,key:string)=>{
      const obj=resolve(n);
      if(obj?.type!=='ObjectExpression'||obj.properties.some((p:Row)=>p.type!=='Property'||p.kind!=='init'||p.computed))return;
      return resolve(only<Row>(obj.properties.filter((p:Row)=>(p.key.name??p.key.value)===key))?.value);
    };
    const itemIndex=(n:Row)=>{
      if(n.type==='MemberExpression'&&n.computed&&list.type==='Identifier'&&path(n.object)===list.name)return resolve(n.property)?.value;
      if(list.type==='ArrayPattern'&&n.type==='Identifier')return list.elements.findIndex((v:Row)=>v?.name===n.name);
    };
    const remember=(d:Row)=>{
      if(d.id.type==='Identifier'&&d.init)values.set(d.id.name,resolve(d.init)??d.init);
    };
    for(const d of globals)remember(d);
    let picker=ui+'.picker',selectedIndex:number|undefined,items:string[]|undefined,variable:string|undefined;
    for(const row of rows){
      if(row.type==='VariableDeclaration'&&row.kind==='const'){
        for(const d of row.declarations){
          if(path(d.init)===ui+'.picker')picker=d.id.name;
          remember(d);
        }
        continue;
      }
      const expr=row.expression;if(!expr)return;
      if(call(expr,picker+'.configure')){
        if(items)return;
        const config=expr.arguments[0],index=props(config,'selectedIndex'),array=props(config,'items');
        if(array?.type!=='ArrayExpression'||!array.elements.length||array.elements.length>64)return;
        const names:string[]=[];
        for(const entry of array.elements){
          const slot=props(entry,'image_texture');if(!slot)return;
          const key=itemIndex(slot);
          if(!Number.isSafeInteger(key)||key<0||key>=textures.length)return;
          names.push(textures[key]);
        }
        if(!Number.isSafeInteger(index?.value)||index!.value<0||index!.value>=names.length)return;
        items=names;selectedIndex=index!.value;
      }else if(expr.type==='AssignmentExpression'&&path(expr.left)===picker+'.visible'){
        if(resolve(expr.right)?.value!==true)return;
      }else if(expr.type==='CallExpression'&&expr.callee?.property?.name==='subscribe'&&call(expr.callee.object,picker+'.selectedIndex.monitor')){
        const change=callback(expr.arguments[0]);
        if(variable||!change||!fn(change)||change.params.length!==1||change.params[0].type!=='Identifier')return;
        const write=only(body(change))?.expression;
        if(!call(write,patches+'.inputs.setScalar')||write.arguments.length!==2||
          path(write.arguments[1])!==change.params[0].name+'.newValue')return;
        const name=resolve(write.arguments[0])?.value;
        if(typeof name!=='string'||!name)return;
        variable=name;
      }else return;
    }
    if(items&&selectedIndex!==undefined&&variable)return {textures:items,selectedIndex,variable};
  }catch{return;}
}

/** Resolve a single scalar bridge in the current editable document. Keep
 * block IDs out of the root namespace. Disconnected and multiply-driven
 * inputs must never activate stale original wires. */
export function stickerPicker(project:Project,core:CompatibilityCore){
  try{
    const pkg=project.package;
    if(!pkg||project.preview.compiled_document)return;
    const owner=only(project.nodes.filter(n=>n.document===pkg.root_document&&n.model==='document'&&n.pointer===''));
    if(!owner)return;
    const scope=patchProgramOwner(project,owner);
    if(!scope)return;
    const rows=project.nodes.filter(n=>scope.objectDocuments.has(n.document));
    const scripts=rows.filter(n=>n.model==='script');
    const candidate=only(scripts.flatMap(script=>{
      const locator=JSON.parse(script.properties_json).assetLocator;
      if(!locator||typeof locator!=='string')return [];
      const asset=core.packageAssets(pkg,[locator])[locator];
      if(!asset||asset.bytes>65536)return [];
      const value=scriptBridgePicker(new TextDecoder('utf-8',{fatal:true}).decode(assetBytes(asset.data_hex)));
      return value?[value]:[];
    }));
    if(!candidate)return;
    const variable=only(rows.filter(n=>n.model==='script_patch_read_variable_model'&&n.name===candidate.variable&&
      [5,'scalar'].includes(JSON.parse(n.properties_json).type)));
    if(!variable?.identifier)return;
    const bridge=only(rows.filter(n=>n.id===variable.parent&&n.model==='script_bridging_variables_model'));
    if(!bridge?.identifier)return;
    const {patches,connections:edges}=scope.program;
    if(!Array.isArray(patches)||!Array.isArray(edges))return;
    const byId=new Map<string,Row>(patches.map(p=>[p.identifier,p]));
    if(byId.size!==patches.length)return;
    const targets:Target[]=[],used=new Set<string>(),counts=new Set<number>();
    for(const sender of patches.filter(p=>p.templateId==='builtin.group.optionSender')){
      const wire=only(edges.filter(e=>e.toPatch===sender.identifier&&e.toPort==='1'));
      if(!wire||wire.fromPort!==variable.identifier)continue;
      const reader=byId.get(wire.fromPatch);
      if(reader?.modelName!=='script_read_variable_patch_model'||reader.object!==bridge.identifier||
        (reader.variables??reader.object)!==bridge.identifier)continue;
      const enabled=sender.values?.find((v:Row)=>v.port==='2')?.value;
      if(enabled&&(enabled.t!=='bool'||enabled.v!==true)||edges.some(e=>e.toPatch===sender.identifier&&e.toPort==='2'))return;
      for(const edge of edges.filter(e=>e.fromPatch===sender.identifier)){
        const sink=byId.get(edge.toPatch);
        if(sink?.modelName!=='consumer_patch_model'||sink.objectProperty!==0||edge.toPort!=='101')continue;
        const obj=only(rows.filter(n=>n.identifier===sink.object));
        const index=Number(edge.fromPort)-101;
        if(!obj||!Number.isInteger(index)||index<0||index>63||String(index+101)!==edge.fromPort||
          used.has(obj.id)||edges.filter(e=>e.toPatch===sink.identifier&&e.toPort==='101').length!==1)return;
        used.add(obj.id);counts.add(index);
        targets.push({nodeId:obj.id,index});
      }
    }
    if(!candidate.textures.every((_,i)=>counts.has(i)))return;
    targets.sort((a,b)=>a.index-b.index);
    const paths:string[]=[];
    for(const name of candidate.textures){
      const icon=only(rows.filter(n=>n.model==='texture'&&n.name===name));
      if(!icon)return;
      const file=JSON.parse(icon.properties_json).assetLocator;
      if(typeof file!=='string'||!file)return;
      paths.push(file);
    }
    const assets=core.packageAssets(pkg,[...new Set(paths)]);
    if(paths.some(p=>!assets[p]||assets[p].bytes>2097152))return;
    return {...candidate,targets,icons:paths.map(file=>assetBytes(assets[file].data_hex))};
  }catch{return;}
}
