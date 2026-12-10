/** Split only the embedded single-node Spark GLB subset into its saved
 * primitive order. Each surface keeps only the bufferViews/accessors it
 * references, so raising the surface cap does not multiply the full BIN.
 * The Rust decoder still validates every resulting primitive and accessor. */
const MAX_SURFACES=256;
const MAX_PACKED_BYTES=64*1024*1024;

function collectAccessorIndexes(primitive){
 const indexes=new Set();
 if(Number.isInteger(primitive.indices))indexes.add(primitive.indices);
 const attributes=primitive.attributes;
 if(!attributes||typeof attributes!=='object')throw new Error('Missing surface attributes');
 for(const value of Object.values(attributes)){
  if(!Number.isInteger(value))throw new Error('Invalid surface attribute accessor');
  indexes.add(value);
 }
 return [...indexes].sort((a,b)=>a-b);
}

function packSurface(gltf,binary,primitive,remaining){
 if((primitive.mode??4)!==4)throw new Error('Only triangle surfaces are supported');
 const accessorIndexes=collectAccessorIndexes(primitive);
 const viewIndexes=[];
 const viewMap=new Map();
 for(const accessorIndex of accessorIndexes){
  const accessor=gltf.accessors?.[accessorIndex];
  if(!accessor||typeof accessor!=='object')throw new Error('Missing surface accessor');
  if(accessor.sparse)throw new Error('Sparse accessors are not supported');
  if(!Number.isInteger(accessor.bufferView))throw new Error('Accessor bufferView is required');
  if(!viewMap.has(accessor.bufferView)){
   viewMap.set(accessor.bufferView,viewIndexes.length);
   viewIndexes.push(accessor.bufferView);
  }
 }
 const ranges=[];
 let binaryLength=0;
 for(const viewIndex of viewIndexes){
  const view=gltf.bufferViews?.[viewIndex];
  if(!view||typeof view!=='object'||(view.buffer??0)!==0||!Number.isInteger(view.byteLength)||view.byteLength<=0)throw new Error('Invalid surface bufferView');
  const offset=view.byteOffset??0;
  if(!Number.isInteger(offset)||offset<0||offset+view.byteLength>binary.length)throw new Error('Surface bufferView is out of range');
  const start=binaryLength;
  const padded=(view.byteLength+3)&~3;
  ranges.push({offset,byteLength:view.byteLength,start,padded});
  binaryLength+=padded;
 }
 const accessors=accessorIndexes.map(index=>{
  const source=gltf.accessors[index];
  const {bufferView: _ignored,byteOffset=0,...rest}=source;
  return {...rest,bufferView:viewMap.get(source.bufferView),...(byteOffset?{byteOffset}:{})};
 });
 const bufferViews=ranges.map(({start,byteLength},index)=>{
  const source=gltf.bufferViews[viewIndexes[index]];
  const next={buffer:0,byteOffset:start,byteLength};
  if(source.byteStride!==undefined)next.byteStride=source.byteStride;
  if(source.target!==undefined)next.target=source.target;
  return next;
 });
 const attributeMap=Object.fromEntries(Object.entries(primitive.attributes).map(([name,index])=>[name,accessorIndexes.indexOf(index)]));
 const remapped={attributes:attributeMap};
 if(Number.isInteger(primitive.indices))remapped.indices=accessorIndexes.indexOf(primitive.indices);
 if(primitive.mode!==undefined)remapped.mode=primitive.mode;
 if(primitive.material!==undefined)remapped.material=primitive.material;
 const document={
  ...gltf,
  buffers:[{byteLength:binaryLength}],
  bufferViews,
  accessors,
  meshes:[{...gltf.meshes[0],primitives:[remapped]}],
 };
 const json=new TextEncoder().encode(JSON.stringify(document));
 const length=(json.length+3)&~3;
 const total=20+length+8+binaryLength;
 if(total>remaining)throw new Error('Split GLB exceeds the aggregate surface budget');
 const output=new Uint8Array(total);
 const header=new DataView(output.buffer);
 header.setUint32(0,0x46546c67,true);header.setUint32(4,2,true);header.setUint32(8,output.length,true);
 header.setUint32(12,length,true);header.setUint32(16,0x4e4f534a,true);
 output.fill(32,20,20+length);output.set(json,20);
 const binStart=20+length;
 header.setUint32(binStart,binaryLength,true);header.setUint32(binStart+4,0x004e4942,true);
 for(const range of ranges)output.set(binary.subarray(range.offset,range.offset+range.byteLength),binStart+8+range.start);
 return output;
}

export function splitGlbSurfaces(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<28||bytes.length>64*1024*1024)throw new Error('Invalid GLB buffer');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.length||view.getUint32(16,true)!==0x4e4f534a)throw new Error('Invalid GLB header');
 const jsonLength=view.getUint32(12,true),binHeader=20+jsonLength;
 if(jsonLength%4||binHeader+8>bytes.length||view.getUint32(binHeader+4,true)!==0x004e4942)throw new Error('Invalid embedded GLB chunks');
 const binaryLength=view.getUint32(binHeader,true);
 if(binHeader+8+binaryLength!==bytes.length)throw new Error('Unexpected GLB chunks');
 const gltf=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(20,binHeader)));
 if(gltf.nodes?.length!==1||gltf.meshes?.length!==1||JSON.stringify(gltf.nodes[0])!=='{"mesh":0}'||gltf.buffers?.length!==1||gltf.buffers[0].uri!==undefined)throw new Error('Only one embedded Spark mesh is supported');
 const primitives=gltf.meshes[0].primitives;
 if(!Array.isArray(primitives)||!primitives.length||primitives.length>MAX_SURFACES)throw new Error('Invalid surface count');
 if(primitives.length===1)return [bytes];
 const binary=bytes.subarray(binHeader+8,binHeader+8+binaryLength);
 let remaining=MAX_PACKED_BYTES;
 return primitives.map(primitive=>{
  const part=packSurface(gltf,binary,primitive,remaining);
  remaining-=part.byteLength;
  return part;
 });
}

/** Return each embedded glTF primitive's material index. `null` is the
 * normative glTF default material (not a missing Spark material binding). */
export function glbPrimitiveMaterials(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<28||bytes.length>64*1024*1024)throw new Error('Invalid GLB buffer');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.length||view.getUint32(16,true)!==0x4e4f534a)throw new Error('Invalid GLB header');
 const jsonLength=view.getUint32(12,true),binHeader=20+jsonLength;
 if(jsonLength%4||binHeader+8>bytes.length||view.getUint32(binHeader+4,true)!==0x004e4942)throw new Error('Invalid embedded GLB chunks');
 const gltf=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(20,binHeader)));
 if(gltf.nodes?.length!==1||gltf.meshes?.length!==1||JSON.stringify(gltf.nodes[0])!=='{"mesh":0}'||gltf.buffers?.length!==1||gltf.buffers[0].uri!==undefined)throw new Error('Only one embedded Spark mesh is supported');
 const primitives=gltf.meshes[0].primitives,materials=gltf.materials??[];
 if(!Array.isArray(primitives)||!primitives.length||primitives.length>MAX_SURFACES||!Array.isArray(materials))throw new Error('Invalid surface/material count');
 return primitives.map(primitive=>{
  const index=primitive.material;
  if(index===undefined)return null;
  if(!Number.isInteger(index)||index<0||index>=materials.length)throw new Error('Invalid embedded primitive material index');
  return index;
 });
}

/** Read a simple texture-free metallic-roughness material per primitive.
 * Scene-level Spark material bindings take precedence in the viewport.
 * Unsupported textures/extensions fail closed instead of changing appearance. */
export function glbPrimitiveMaterialInfo(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<28||bytes.length>64*1024*1024)throw new Error('Invalid GLB buffer');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.length||view.getUint32(16,true)!==0x4e4f534a)throw new Error('Invalid GLB header');
 const jsonLength=view.getUint32(12,true),binHeader=20+jsonLength;
 if(jsonLength%4||binHeader+8>bytes.length||view.getUint32(binHeader+4,true)!==0x004e4942)throw new Error('Invalid embedded GLB chunks');
 const gltf=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(20,binHeader)));
 if(gltf.nodes?.length!==1||gltf.meshes?.length!==1||JSON.stringify(gltf.nodes[0])!=='{"mesh":0}'||gltf.buffers?.length!==1||gltf.buffers[0].uri!==undefined)throw new Error('Only one embedded Spark mesh is supported');
 const primitives=gltf.meshes[0].primitives,materials=gltf.materials??[];
 if(!Array.isArray(primitives)||!primitives.length||primitives.length>MAX_SURFACES||!Array.isArray(materials))throw new Error('Invalid surface/material count');
 const vector=(value,fallback,count,label)=>{
  const result=value===undefined?fallback:value;
  if(!Array.isArray(result)||result.length!==count||result.some(n=>typeof n!=='number'||!Number.isFinite(n)||n<0||n>1))throw new Error('Unsupported embedded glTF '+label);
  return result;
 };
 const scalar=(value,fallback,label)=>{
  const result=value===undefined?fallback:value;
  if(typeof result!=='number'||!Number.isFinite(result)||result<0||result>1)throw new Error('Unsupported embedded glTF '+label);
  return result;
 };
 return primitives.map(primitive=>{
  const index=primitive.material;
  if(index===undefined)return null;
  if(!Number.isInteger(index)||index<0||index>=materials.length)throw new Error('Invalid embedded primitive material index');
  const material=materials[index],pbr=material?.pbrMetallicRoughness??{};
  if(!material||typeof material!=='object'||material.extensions||pbr.extensions||pbr.baseColorTexture||pbr.metallicRoughnessTexture||
     material.normalTexture||material.occlusionTexture||material.emissiveTexture)throw new Error('Unsupported embedded glTF material textures or extensions');
  const alphaMode=material.alphaMode??'OPAQUE';
  if(!['OPAQUE','MASK','BLEND'].includes(alphaMode))throw new Error('Unsupported embedded glTF alpha mode');
  if(material.doubleSided!==undefined&&typeof material.doubleSided!=='boolean')throw new Error('Invalid embedded glTF doubleSided flag');
  if(material.name!==undefined&&typeof material.name!=='string')throw new Error('Invalid embedded glTF material name');
  return {index,name:material.name??'',baseColorFactor:vector(pbr.baseColorFactor,[1,1,1,1],4,'baseColorFactor'),
   metallicFactor:scalar(pbr.metallicFactor,1,'metallicFactor'),roughnessFactor:scalar(pbr.roughnessFactor,1,'roughnessFactor'),
   emissiveFactor:vector(material.emissiveFactor,[0,0,0],3,'emissiveFactor'),alphaMode,
   alphaCutoff:scalar(material.alphaCutoff,0.5,'alphaCutoff'),doubleSided:material.doubleSided??false};
 });
}
