import * as THREE from 'three';
import type {Geometry} from './assets';

// Spark emits vertex strides such as 22 bytes. Read unaligned components
// with DataView, and keep the original integer width and normalization on GPU.
type Accessor={bufferView:number;byteOffset?:number;componentType:number;normalized?:boolean;count:number;type:string;sparse?:unknown};
type View={buffer?:number;byteLength:number;byteOffset?:number;byteStride?:number};
type Primitive={mode?:number;attributes:Record<string,number>;indices:number;material?:number;targets?:unknown;extensions?:unknown};
const widths:Record<number,number>={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
const constructors:Record<number,Int8ArrayConstructor|Uint8ArrayConstructor|Int16ArrayConstructor|Uint16ArrayConstructor|Uint32ArrayConstructor|Float32ArrayConstructor>={
  5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array
};
const sizes:Record<string,number>={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
const integer=(n:unknown)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;
function loadComponent(view:DataView,kind:number,at:number){
  switch(kind){
    case 5120:return view.getInt8(at);case 5121:return view.getUint8(at);
    case 5122:return view.getInt16(at,true);case 5123:return view.getUint16(at,true);
    case 5125:return view.getUint32(at,true);case 5126:return view.getFloat32(at,true);
    default:throw Error('Unsupported GLB component type.');
  }
}
export async function openLargeGlb(blob:Blob,progress:(completed:number,total:number)=>void,sceneSkin=false):Promise<Geometry>{
  if(blob.size<28||blob.size>256*1024*1024)throw Error('Large GLB exceeds the supported resource size.');
  const header=new DataView(await blob.slice(0,20).arrayBuffer()),jsonSize=header.getUint32(12,true);
  if(header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2||header.getUint32(8,true)!==blob.size||
    header.getUint32(16,true)!==0x4e4f534a||jsonSize>4*1024*1024||jsonSize%4||jsonSize+28>blob.size)throw Error('Invalid large GLB header.');
  const gltf=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await blob.slice(20,20+jsonSize).arrayBuffer()));
  const binHeader=new DataView(await blob.slice(20+jsonSize,28+jsonSize).arrayBuffer()),binSize=binHeader.getUint32(0,true),binOffset=28+jsonSize;
  if(binHeader.getUint32(4,true)!==0x004e4942||binOffset+binSize!==blob.size||gltf.asset?.version!=='2.0'||
    gltf.buffers?.length!==1||gltf.buffers[0].uri!==undefined||!integer(gltf.buffers[0].byteLength)||
    binSize-gltf.buffers[0].byteLength<0||binSize-gltf.buffers[0].byteLength>3||gltf.nodes?.length!==1||
    Object.keys(gltf.nodes[0]).length!==1||gltf.nodes[0].mesh!==0||gltf.meshes?.length!==1||
    gltf.scenes?.[gltf.scene??0]?.nodes?.length!==1||gltf.scenes[gltf.scene??0].nodes[0]!==0||
    gltf.extensionsRequired?.length||gltf.animations?.length||gltf.skins?.length)throw Error('Unsupported large Spark mesh layout.');
  const primitives:Primitive[]=gltf.meshes[0].primitives;
  if(!Array.isArray(primitives)||!primitives.length||primitives.length>4096||!Array.isArray(gltf.accessors)||!Array.isArray(gltf.bufferViews))throw Error('Invalid large mesh surfaces.');
  const surfaces:Geometry[]=[];let vertices=0,triangles=0,allocation=0;
  const names:Record<string,[string,string[]]>={POSITION:['position',['VEC3']],NORMAL:['normal',['VEC3']],TANGENT:['tangent',['VEC4']],TEXCOORD_0:['uv',['VEC2']],COLOR_0:['color',['VEC3','VEC4']]};
  if(sceneSkin){
    names.JOINTS_0=['skinIndex',['VEC4']];
    names.WEIGHTS_0=['skinWeight',['VEC4']];
  }
  try{
    for(const primitive of primitives){
      if((primitive.mode??4)!==4||primitive.material!==undefined||primitive.targets||primitive.extensions||
        !primitive.attributes||!integer(primitive.attributes.POSITION)||!integer(primitive.indices)||
        Object.keys(primitive.attributes).some(k=>!Object.hasOwn(names,k)))throw Error('Unsupported large mesh primitive or embedded material.');
      const buffers=new Map<number,DataView>();
      async function attribute(index:number,types:string[],isIndex=false){
        const a:Accessor=gltf.accessors[index],v:View=gltf.bufferViews[a?.bufferView];
        if(!a||a.sparse||!integer(a.bufferView)||!v||(v.buffer??0)!==0||!integer(v.byteOffset??0)||
          !integer(v.byteLength)||!integer(a.byteOffset??0)||!integer(a.count)||a.count<1||!types.includes(a.type)||
          !Object.hasOwn(widths,a.componentType)||(isIndex&&(![5121,5123,5125].includes(a.componentType)||a.normalized||a.count%3)))throw Error('Invalid large mesh accessor.');
        const width=widths[a.componentType],size=sizes[a.type],stride=v.byteStride??size*width,offset=a.byteOffset??0,viewOffset=v.byteOffset??0;
        if(!integer(stride)||stride<size*width||stride>252||viewOffset+v.byteLength>gltf.buffers[0].byteLength||
          offset+(a.count-1)*stride+size*width>v.byteLength||v.byteLength>32*1024*1024||
          (a.normalized!==undefined&&typeof a.normalized!=='boolean')||(a.normalized&&[5125,5126].includes(a.componentType)))throw Error('Large mesh accessor exceeds its buffer view.');
        allocation+=a.count*size*width;if(allocation>256*1024*1024)throw Error('Decoded geometry exceeds the playback memory limit.');
        let data=buffers.get(a.bufferView);
        if(!data){data=new DataView(await blob.slice(binOffset+viewOffset,binOffset+viewOffset+v.byteLength).arrayBuffer());buffers.set(a.bufferView,data);}
        const array=new constructors[a.componentType](a.count*size);
        for(let i=0;i<a.count;i++)for(let k=0;k<size;k++){
          const value=loadComponent(data,a.componentType,offset+i*stride+k*width);
          if(a.componentType===5126&&!Number.isFinite(value))throw Error('Non-finite large mesh vertex.');
          array[i*size+k]=value;
        }
        return new THREE.BufferAttribute(array,size,a.normalized===true);
      }
      const position=await attribute(primitive.attributes.POSITION,['VEC3']);
      if(sceneSkin){
        const joints=gltf.accessors[primitive.attributes.JOINTS_0];
        const weights=gltf.accessors[primitive.attributes.WEIGHTS_0];
        if(!joints||![5121,5123].includes(joints.componentType)||joints.normalized||
          !weights||!(weights.componentType===5126||([5121,5123].includes(weights.componentType)&&weights.normalized===true)))
          throw Error('Invalid Spark joint indices or skin weights.');
      }
      if(gltf.accessors[primitive.attributes.POSITION].componentType!==5126)throw Error('Unsupported large mesh position encoding.');
      const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',position);
      try{
        for(const [key,index] of Object.entries(primitive.attributes)){
          if(key==='POSITION')continue;
          const [name,types]=names[key],data=await attribute(index,types);
          if(data.count!==position.count)throw Error('Large mesh attribute vertex count differs.');
          if(name==='skinWeight'){
            const normalized=new Float32Array(data.count*4);
            for(let i=0;i<data.count;i++){
              let total=0;
              for(let j=0;j<4;j++){
                const weight=data.getComponent(i,j);
                if(weight<0||weight>1)throw Error('Invalid vertex skin weight.');
                normalized[4*i+j]=weight;
                total+=weight;
              }
              if(Math.abs(1-total)>0.02)throw Error('Invalid total joint influence.');
              for(let j=0;j<4;j++)normalized[4*i+j]/=total;
            }
            geometry.setAttribute(name,new THREE.BufferAttribute(normalized,4));
          }else geometry.setAttribute(name,data);
        }
        const index=await attribute(primitive.indices,['SCALAR'],true);
        for(const i of index.array)if(i>=position.count)throw Error('Large mesh index exceeds its vertex count.');
        geometry.setIndex(index);
        if(!geometry.hasAttribute('normal'))geometry.computeVertexNormals();
        geometry.computeBoundingBox();geometry.computeBoundingSphere();geometry.userData.preservedAsset=true;
        surfaces.push({geometry,vertices:position.count,triangles:index.count/3,embeddedMaterialInfo:null,embeddedMaterialIndex:null});
        vertices+=position.count;triangles+=index.count/3;
      }catch(error){geometry.dispose();throw error;}
      if(surfaces.length===1||surfaces.length%8===0||surfaces.length===primitives.length){
        progress(surfaces.length,primitives.length);await new Promise(resolve=>setTimeout(resolve,0));
      }
    }
    return {geometry:surfaces[0].geometry,vertices,triangles,surfaces};
  }catch(error){for(const surface of surfaces)surface.geometry.dispose();throw error;}
}
