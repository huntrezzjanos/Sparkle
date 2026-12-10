import {parse} from 'acorn';
import type {CompatibilityCore,Project} from './core';
import {assetBytes} from './compiled-values';
import {indexLegacyPorts} from './legacy-ports';
import type {PatchProgram,PatchTerm} from './patch-material';

type Ast={type:string;[key:string]:any};
const name=(n:Ast|undefined)=>n?.type==='Identifier'?n.name:undefined;
const property=(n:Ast|undefined)=>n?.type==='MemberExpression'&&!n.computed?name(n.property):undefined;
const isCall=(n:Ast|undefined,member:string)=>n?.type==='CallExpression'&&property(n.callee)===member;
const literal=(n:Ast|undefined)=>n?.type==='Literal'?n.value:undefined;
const expressions=(body:Ast[])=>(body??[]).filter(n=>n.type==='ExpressionStatement'&&!n.directive).map(n=>n.expression as Ast);

/** Recognize the saved get-texture loop and cyclic diffuse assignment without
 * running archived JavaScript or inferring behavior from an effect name. */
function readCycle(source:string){
  if(source.length>65536)return;
  const {body}=parse(source,{ecmaVersion:2020}) as unknown as {body:Ast[]};
  if(body.some(n=>!['VariableDeclaration','ForStatement','ExpressionStatement'].includes(n.type)))return;
  const declarations=new Map<string,Ast>();
  for(const node of body.filter(n=>n.type==='VariableDeclaration'))for(const entry of node.declarations){
    const id=name(entry.id);
    if(!id||!entry.init||declarations.has(id))return;
    declarations.set(id,entry.init);
  }
  const from=(identifier:string|undefined,module:string)=>{
    const init=identifier&&declarations.get(identifier);
    return init&&init.type==='CallExpression'&&name(init.callee)==='require'&&init.arguments.length===1&&literal(init.arguments[0])===module;
  };
  const loops=body.filter(n=>n.type==='ForStatement');
  if(loops.length!==1)return;
  const loop=loops[0],iteration=loop.init?.declarations?.[0],index=name(iteration?.id);
  const countName=name(loop.test?.right),count=literal(declarations.get(countName));
  if(!index||loop.init.declarations.length!==1||literal(iteration.init)!==0||loop.test?.operator!=='<'||
    name(loop.test.left)!==index||loop.update?.operator!=='++'||name(loop.update.argument)!==index||
    !Number.isInteger(count)||count<2||count>7||loop.body?.body?.length!==1)return;
  const append=expressions(loop.body.body)[0],array=name(append?.callee?.object);
  const arrayInit=declarations.get(array);
  if(!isCall(append,'push')||append.arguments.length!==1||arrayInit?.type!=='ArrayExpression'||arrayInit.elements.length)return;
  const fetch=append.arguments[0],format=fetch?.arguments?.[0],sum=format?.callee?.object;
  if(!isCall(fetch,'get')||!from(name(fetch.callee.object),'Textures')||fetch.arguments.length!==1||
    !isCall(format,'toString')||format.arguments.length||sum?.operator!=='+'||name(sum.left)!==index||literal(sum.right)!==1)return;
  const assignments=expressions(body);
  if(assignments.length!==2)return;
  const [initial,subscribe]=assignments,material=name(initial.left?.object),selection=name(initial.right?.property);
  const getMaterial=declarations.get(material);
  const assign=(node:Ast|undefined)=>node?.type==='AssignmentExpression'&&node.operator==='='&&
    property(node.left)==='diffuse'&&name(node.left.object)===material&&node.right?.type==='MemberExpression'&&
    node.right.computed&&name(node.right.object)===array&&name(node.right.property)===selection;
  if(!material||!selection||!assign(initial)||literal(declarations.get(selection))!==0||
    !isCall(getMaterial,'get')||!from(name(getMaterial!.callee.object),'Materials')||getMaterial!.arguments.length!==1)return;
  const materialName=literal(getMaterial!.arguments[0]);
  const event=subscribe.callee?.object,callback=subscribe.arguments?.[0];
  if(!isCall(subscribe,'subscribe')||subscribe.arguments.length!==1||!isCall(event,'getPulseValue')||
    !from(name(event.callee.object),'Patches')||event.arguments.length!==1||callback?.params?.length||callback?.body?.body?.length!==2)return;
  const pulse=literal(event.arguments[0]),[increment,apply]=expressions(callback.body.body);
  if(!assign(apply)||increment?.operator!=='='||name(increment.left)!==selection||increment.right?.operator!=='%'||
    name(increment.right.right)!==countName||increment.right.left?.operator!=='++'||!increment.right.left.prefix||
    name(increment.right.left.argument)!==selection||typeof pulse!=='string'||typeof materialName!=='string')return;
  return {pulse,materialName,names:Array.from({length:count},(_,i)=>String(i+1))};
}

export function scriptTextureCycle(project:Project,core:CompatibilityCore){
  const pkg=project.package,compiled=project.preview.compiled_document;
  if(!pkg)return;
  const doc=compiled??pkg.root_document,rows=project.nodes.filter(n=>n.document===doc);
  const scripts=rows.filter(n=>n.model==='script');
  if(scripts.length!==1)return;
  const props=JSON.parse(scripts[0].properties_json),locator=compiled?props.fileName:props.assetLocator;
  if(typeof locator!=='string'||!/\.js$/i.test(locator))return;
  const asset=core.packageAssets(pkg,[locator])[locator];
  if(!asset||asset.bytes>65536)return;
  const cycle=readCycle(new TextDecoder().decode(assetBytes(asset.data_hex)));
  if(!cycle)return;
  if(compiled){
    const components=new Map(rows.filter(n=>n.model==='component').map(n=>[n.identifier,JSON.parse(n.properties_json)]));
    const sinks=[...components.values()].filter(n=>n.type==='builtin.toScript'&&
      JSON.parse(n.parameters).name===cycle.pulse&&JSON.parse(n.parameters).type==='Trigger');
    if(sinks.length!==1)return;
    const edge=sinks[0].inputs?.find((p:{name:string})=>p.name==='input')?.connection;
    const tap=edge&&components.get(edge.componentIdentifier);
    const enabled=tap?.inputs?.find((p:{name:string})=>p.name==='enabled')?.connection;
    const value=enabled&&components.get(enabled.componentIdentifier);
    if(edge?.portName!=='event'||tap?.type!=='builtin.tapGesture'||enabled?.portName!=='signal'||
       value?.type!=='builtin.constantBoolSignal'||![true,'true'].includes(JSON.parse(value.parameters).value))return;
  }else{
    const receivers=rows.filter(n=>n.model==='script_patch_write_variable_model'&&n.name===cycle.pulse&&
      JSON.parse(n.properties_json).type===1);
    const graphs=rows.filter(n=>n.model==='patch_graph_model');
    if(receivers.length!==1||graphs.length!==1)return;
    const index=indexLegacyPorts(project,graphs[0]);
    const sinks=index.patches.filter(n=>{
      const props=JSON.parse(n.properties_json);
      return props.prototype==='builtin.toScript'&&props.dataModelIdentifier===receivers[0].identifier;
    });
    if(sinks.length!==1)return;
    const tap=index.terminal(index.input(sinks[0],100));
    if(tap.input||tap.tag!==100||JSON.parse(tap.owner.properties_json).prototype!=='builtin.tapGesture')return;
    const enabled=index.terminal(index.input(tap.owner,1));
    if(!enabled.input||enabled.value?.value!==true)return;
  }
  const materials=rows.filter(n=>n.name===cycle.materialName&&n.model==='defaultMaterial');
  if(materials.length!==1)return;
  const terms:PatchTerm[]=[{op:'uv',width:2},{op:'tapCounter',width:1,values:[cycle.names.length]}];
  for(const name of cycle.names){
    const matches=rows.filter(n=>n.model==='texture'&&n.name===name);
    if(matches.length!==1)return;
    const fields=JSON.parse(matches[0].properties_json),file=compiled?fields.fileName:fields.assetLocator;
    if(typeof file!=='string'||!/\.(png|jpe?g)$/i.test(file)||![undefined,1,'bilinear'].includes(fields.filter)||
      ![undefined,0,'linear'].includes(fields.colorEncoding)||![undefined,0,'clamp'].includes(fields.sWrapMode??fields.uWrapMode)||
      ![undefined,0,'clamp'].includes(fields.tWrapMode??fields.vWrapMode)||fields.hasOfflineMipmaps)return;
    terms.push({op:'image',width:4,args:[0],key:file,sampler:[1,0,0]});
  }
  terms.push({op:'option',width:4,args:[1,...cycle.names.map((_,i)=>i+2)]});
  const program:PatchProgram={terms,output:terms.length-1};
  return {...cycle,locator,material:materials[0],program};
}
