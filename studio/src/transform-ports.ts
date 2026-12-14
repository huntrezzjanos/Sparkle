// v171 templates and split v181 graphs can spell the same property and
// variant as an enum number or an enum name. Do not rewrite existing enums.
export const transformKeys=['position','scale','rotation'] as const;
export type TransformKey=typeof transformKeys[number];
export const transformLabels=['3D Position','3D Scale','Rotation'] as const;
export function transformPort(p:Record<string,unknown>){
  if(p.modelName!=='consumer_patch_model')return;
  const i=p.variantInfo===10&&typeof p.objectProperty==='number'?p.objectProperty-1:
    p.variantInfo==='local_transform'?transformKeys.findIndex(k=>k===p.objectProperty):-1;
  if(Number.isInteger(i)&&i>=0&&i<3)return transformKeys[i];
}
export function vectorPortRows(p:Record<string,unknown>){
  const field=transformPort(p);
  if(field)return [{tag:'101',name:transformLabels[transformKeys.indexOf(field)],direction:'input',types:['vec3']}];
  if(p.modelName!=='template_patch_model')return;
  const pack=p.templateId==='builtin.group.pack',unpack=p.templateId==='builtin.group.shaderVectorUnpack';
  if(!pack&&!unpack)return;
  const dimension=p.variantInfo===14||p.variantInfo==='vec3'?3:p.variantInfo===13||p.variantInfo==='vec2'?2:
    unpack&&(p.variantInfo===15||p.variantInfo==='vec4')?4:0;
  if(!dimension)return;
  const components=['X','Y','Z','W'].slice(0,dimension).map((name,i)=>({
    tag:String(i+(pack?1:100)),direction:pack?'input':'output',types:['float'],name
  }));
  // Pack with tag 13 can also concatenate a Vec2 and a number.
  // Keep its native polymorphic schema rather than narrowing the sockets.
  if(pack&&dimension===2)return;
  return [{tag:pack?'100':'1',direction:pack?'output':'input',types:['vec'+dimension],name:'Vector'},...components];
}
