import {parse} from 'acorn';

type Ast={type:string;start:number;end:number;[key:string]:any};
const nativeModules=new Set(['Scene','Patches','Reactive','FaceTracking','NativeUI','Textures','Diagnostics']);
const prefix='this.exportedVariables=(function(){\n"use strict";\n',suffix='\nreturn {};\n})();\n';

/** Only the module shape produced by this writer. The returned text still
 * goes through the restricted signal AST interpreter, never eval(). */
export function deviceModuleSource(program:string){
  if(program.startsWith(prefix)&&program.endsWith(suffix))return program.slice(prefix.length,-suffix.length);
}

/** Build a self-contained CommonJS side-effect module for Spark's native JS
 * loader. Native imports stay external. Unresolved project imports and syntax
 * requiring another transpiler must never silently become an empty module. */
export function nativeSideEffectModule(source:string){
  if(source.length>262144)throw Error('The native script exceeds this compiler’s single-module limit.');
  const tree=parse(source,{ecmaVersion:2020}) as unknown as Ast;
  const nodes:Ast[]=[],parents=new Map<Ast,Ast>();
  function visit(node:Ast,parent?:Ast){
    nodes.push(node);
    if(parent)parents.set(node,parent);
    for(const value of Object.values(node)){
      for(const child of Array.isArray(value)?value:[value]){
        if(child&&typeof child==='object'&&typeof child.type==='string')visit(child,node);
      }
    }
  }
  visit(tree);
  const occurrences=new Map<string,number[]>();
  for(const id of nodes.filter(node=>node.type==='Identifier')){
    const parent=parents.get(id);
    if(parent?.type==='MemberExpression'&&parent.property===id&&!parent.computed||
      parent?.type==='Property'&&parent.key===id&&!parent.computed&&!parent.shorthand)continue;
    const positions=occurrences.get(id.name)??[];
    if(positions.length<2)positions.push(id.start);
    occurrences.set(id.name,positions);
  }
  const modules=new Set<string>(),constNames=new Set<string>(),declarations:Ast[]=[];
  for(const node of nodes){
    const parent=parents.get(node);
    if(node.type==='VariableDeclaration'&&node.kind==='const'){
      if(parent?.type!=='Program'&&!(parent?.type==='BlockStatement'&&
        ['FunctionDeclaration','FunctionExpression'].includes(parents.get(parent)?.type??'')))
        throw Error('A block-scoped script declaration needs the full JavaScript compiler.');
      for(const declaration of node.declarations){
        if(declaration.id.type!=='Identifier')throw Error('Destructured script declarations need the full JavaScript compiler.');
        const name=declaration.id.name;
        if(occurrences.get(name)?.some(start=>start!==declaration.id.start&&start<declaration.end))
          throw Error('The script references '+name+' before its declaration is initialized.');
        constNames.add(name);
      }
      declarations.push(node);
    }
    if(node.type==='Identifier'&&node.name==='require'){
      const item=parent?.arguments?.[0];
      if(parent?.type!=='CallExpression'||parent.callee!==node||parent.arguments.length!==1||
        item?.type!=='Literal'||!nativeModules.has(item.value))throw Error('The script imports a dependency outside the supported native modules.');
      modules.add(item.value);
    }
    if(node.type==='Identifier'&&['eval','Function','module','exports','arguments'].includes(node.name))
      throw Error('This script requires full module or evaluation semantics.');
    if(node.type==='WithStatement'||node.type==='ThisExpression')throw Error('This script uses an unverified execution context.');
  }
  for(const node of nodes){
    if(node.type==='AssignmentExpression'||node.type==='UpdateExpression'){
      const target=node.left??node.argument;
      if(target.type==='Identifier'&&constNames.has(target.name))throw Error('Cannot lower a reassigned constant.');
    }
    if(node.type==='ForInStatement'&&node.left.type==='Identifier'&&constNames.has(node.left.name))
      throw Error('Cannot lower a reassigned loop constant.');
  }
  let body=source;
  for(const declaration of declarations.reverse())
    body=body.slice(0,declaration.start)+'var'+body.slice(declaration.start+5);
  // Parse the exact generated wrapper in strict ES5 mode. Spark v181's own
  // webpack output is a strict ES5 module using require() and exportedVariables.
  const program=prefix+body+suffix;
  try{parse(program,{ecmaVersion:5});}catch{throw Error('The script uses syntax outside the verified ES5 native profile.');}
  return {bytes:new TextEncoder().encode(program),modules:[...modules]};
}
