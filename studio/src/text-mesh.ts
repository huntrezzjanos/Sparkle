import type {BufferGeometry} from 'three';

// Text geometry is already in Spark local units. Preserve the scene transform
// separately, and index the same triangles used by the live text preview.
// One primitive per material keeps front, edge and back assignments distinct.
export function textMesh(geometry:BufferGeometry,materials:string[]){
  const pos=geometry.getAttribute('position'),count=pos.count;
  if(!count||count>1_000_000)throw Error('Text geometry exceeds the mesh export limit.');
  const groups=new Map<string,number[]>();
  for(const {start,count:length,materialIndex} of geometry.groups){
    if(!length)continue;
    const mat=materials[materialIndex??0];
    if(!mat)throw Error('Assign a material to each visible 3D Text surface before export.');
    const list=groups.get(mat)??[];
    for(let i=start;i<start+length;i++)list.push(geometry.index?geometry.index.getX(i):i);
    groups.set(mat,list);
  }
  if(!groups.size)throw Error('The 3D Text mesh has no triangles.');
  const views:object[]=[],accessors:object[]=[],chunks:Uint8Array[]=[];
  let length=0;
  function append(data:Float32Array|Uint16Array|Uint32Array,type:string,bounds={}){
    const componentType=data instanceof Float32Array?5126:data instanceof Uint16Array?5123:5125;
    const bytes=new Uint8Array(data.buffer,data.byteOffset,data.byteLength);
    chunks.push(bytes);
    views.push({buffer:0,byteOffset:length,byteLength:bytes.byteLength,target:type==='SCALAR'?34963:34962});
    length+=Math.ceil(bytes.byteLength/4)*4;
    accessors.push({bufferView:views.length-1,componentType,count:type==='SCALAR'?data.length:count,type,...bounds});
    return accessors.length-1;
  }
  geometry.computeBoundingBox();
  const box=geometry.boundingBox!;
  function attribute(name:string,type:'VEC3'|'VEC2',bounds={}){
    const attr=geometry.getAttribute(name);
    if(!attr||attr.count!==count||!('array' in attr)||!(attr.array instanceof Float32Array)||!attr.array.every(Number.isFinite))
      throw Error('Invalid 3D Text mesh attribute '+name);
    return append(attr.array,type,bounds);
  }
  const attributes={POSITION:attribute('position','VEC3',{min:box.min.toArray(),max:box.max.toArray()}),
    NORMAL:attribute('normal','VEC3'),TEXCOORD_0:attribute('uv','VEC2')};
  const primitives=Array.from(groups.values(),indices=>({
    attributes,indices:append(count<65536?new Uint16Array(indices):new Uint32Array(indices),'SCALAR')
  }));
  const json=new TextEncoder().encode(JSON.stringify({asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],
    nodes:[{mesh:0}],meshes:[{primitives}],accessors,bufferViews:views,buffers:[{byteLength:length}]}));
  const headerSize=Math.ceil(json.length/4)*4,bin=20+headerSize;
  const data=new Uint8Array(bin+8+length),header=new DataView(data.buffer);
  const uint=(i:number,value:number)=>header.setUint32(i,value,true);
  uint(0,0x46546c67);uint(4,2);uint(8,data.length);uint(12,headerSize);uint(16,0x4e4f534a);
  data.fill(32,20,bin);data.set(json,20);
  uint(bin,length);uint(bin+4,0x004e4942);
  let offset=bin+8;
  for(const chunk of chunks){data.set(chunk,offset);offset+=Math.ceil(chunk.length/4)*4;}
  return {data,bindings:[...groups.keys()]};
}
