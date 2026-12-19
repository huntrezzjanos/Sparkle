import type {Project,SceneNode} from './core';

type Fields=Record<string,unknown>;
export interface ShaderSocket {
  tag:string;name:string;direction:'input'|'output';types:string[];
  parameter:string;constant?:{t:string;v:unknown};min?:number;max?:number;
}
const one=<T>(items:T[])=>items.length===1?items[0]:undefined;
const scalar=(value:unknown)=>typeof value==='number'&&Number.isFinite(value)?value:undefined;
const field=(record:unknown)=>record&&typeof record==='object'&&'value' in record?record.value:undefined;

// Shader inputs are ordered within shaderInputPorts. Positions start at one,
// in units of 256. The single return socket uses a different tag namespace.
// Both numeric (171) and named (174/181) enums are found in Studio projects.
export function shaderInterface(project:Project,objects:Set<string>,patch:Fields){
  if(patch.modelName!=='shader_code_patch_model'||typeof patch.object!=='string'||typeof patch.shaderInterface!=='string')return;
  const asset=one(project.nodes.filter(n=>objects.has(n.document)&&n.identifier===patch.object&&n.model==='shader_code_asset_model'));
  if(!asset)return;
  const children=(parent:SceneNode)=>project.nodes.filter(n=>n.document===asset.document&&n.parent===parent.id);
  const entry=one(children(asset).filter(n=>n.identifier===patch.shaderInterface&&n.model==='shader_interface_model'));
  if(!entry)return;
  const metadata=JSON.parse(asset.properties_json),signature=JSON.parse(entry.properties_json);
  if(typeof metadata.moduleName!=='string'||metadata.moduleName!==signature.linkageName)return;
  const inputs=one(children(entry).filter(n=>n.model==='shaderInputPorts'));
  const outputs=one(children(entry).filter(n=>n.model==='shaderOutputPorts'));
  if(!inputs||!outputs)return;
  const ordered=(parent:SceneNode)=>children(parent).sort((a,b)=>Number(a.pointer.split('/').at(-1))-Number(b.pointer.split('/').at(-1)));
  const args=ordered(inputs),returns=ordered(outputs);
  if(args.some(n=>n.model!=='shader_input_port_model')||returns.length!==1||returns[0].model!=='shader_output_port_model')return;
  const sockets:ShaderSocket[]=[];
  for(const [i,node] of [...args,...returns].entries()){
    const port=JSON.parse(node.properties_json),type=port.valueType,raw=field(port.defaultValue);
    const input=i<args.length;
    const label=typeof port.description==='string'&&port.description.trim()&&port.description.length<=44?port.description.trim():node.name;
    const socket:ShaderSocket={tag:input?String(256*(i+1)):'16777216',name:label,parameter:node.name,direction:input?'input':'output',types:[]};
    if(type===18||type==='texture_2d'||type===15||type==='lambda_vec2_to_vec4'){
      socket.types=['texture','color'];
    }else if(type===0||type==='float'||(type===undefined&&input&&scalar(raw)!==undefined)){
      socket.types=['float'];
      if(input&&scalar(raw)!==undefined){
        socket.constant={t:'double',v:raw};
        socket.min=scalar(field(port.minimumValue));socket.max=scalar(field(port.maximumValue));
      }
    }else if(['vec2','vec3','vec4','color'].includes(type)){
      socket.types=[type==='vec4'?'color':type];
      const t=type==='color'?'vec4':type;
      if(input&&Array.isArray(raw)&&raw.length===Number(t.at(-1))&&raw.every(Number.isFinite))
        socket.constant={t,v:raw.slice()};
    }
    sockets.push(socket);
  }
  return {asset,metadata,signature,sockets};
}
