import * as THREE from 'three';
import type {Project} from './core';

// A Spark surface with its material explicitly turned off is different
// from a raw glTF primitive that has no Spark surface record at all.
export function emptySparkSlots(project:Project){
  const byId=new Map(project.nodes.map(n=>[n.id,n]));
  const slots=new Map<string,boolean[]>();
  for(const n of project.nodes){
    if(n.model!=='surface'||!n.parent)continue;
    const parent=byId.get(n.parent);
    const mesh=parent?.model==='surfaces'&&parent.parent?byId.get(parent.parent):parent;
    if(mesh?.model!=='mesh'||mesh.document!==n.document)continue;
    const surface=JSON.parse(n.properties_json);
    const compiled=project.preview.compiled_document===n.document;
    const empty=!surface.materialIdentifier&&
      (compiled?surface.isMaterialIdentifierEnabled!==true:surface.isMaterialIdentifierEnabled===false);
    const list=slots.get(mesh.id)??[];
    list.push(empty);slots.set(mesh.id,list);
  }
  return (nodeId:string,index:number,count:number)=>{
    const rows=slots.get(nodeId);
    return rows?.length===count&&rows[index]===true;
  };
}

/** v181 FallbackTextureProvider: original 141d55ee0 loop, 64x64 RGBA8.
 * Every byte is checked against the guarded original instruction capture.
 */
export function sparkFallbackPixels():Uint8Array {
  const pixels=new Uint8Array(64*64*4);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const offset=4*(64*y+x),light=((x>>>2)+(y>>>2))&1;
    pixels[offset]=light?234:60;pixels[offset+1]=light?234:62;
    pixels[offset+2]=light?234:63;pixels[offset+3]=255;
  }
  return pixels;
}

export const sparkFallbackVertexGLSL=`
varying vec2 sparkFallbackUV;
void main(){
  sparkFallbackUV=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`;
export const sparkFallbackFragmentGLSL=`
uniform sampler2D diffuseTexture;
uniform bool hasTextureCoordinate;
varying vec2 sparkFallbackUV;
void main(){
  gl_FragColor=hasTextureCoordinate?texture2D(diffuseTexture,sparkFallbackUV):vec4(1.0);
}`;

export function createSparkFallbackTexture():THREE.DataTexture {
  const texture=new THREE.DataTexture(sparkFallbackPixels(),64,64,THREE.RGBAFormat,THREE.UnsignedByteType);
  // Original populate resets sampler bytes +90..+94 to zero after upload.
  // Original sampler constructor maps these to nearest, repeat, no mipmaps.
  texture.minFilter=THREE.NearestFilter;texture.magFilter=THREE.NearestFilter;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.generateMipmaps=false;
  texture.colorSpace=THREE.NoColorSpace;texture.flipY=false;texture.premultiplyAlpha=false;
  texture.name='Spark preserved fallback checkerboard';texture.needsUpdate=true;return texture;
}

export function createSparkFallbackMaterial(texture:THREE.DataTexture,hasUV:boolean):THREE.ShaderMaterial {
  // FallbackSurface samples diffuseTexture.valueOr(white), with no lighting.
  // Depth-enable/write are explicitly set by1412b97f0. Original defaults use
  // compare3 (LEQUAL) and disable culling. Opaque pixels make blending inert.
  // Final native framebuffer/output transfer remains a separate fidelity task.
  const material=new THREE.ShaderMaterial({name:'Recovered Spark fallback surface',
    uniforms:{diffuseTexture:{value:texture},hasTextureCoordinate:{value:hasUV}},
    vertexShader:sparkFallbackVertexGLSL,fragmentShader:sparkFallbackFragmentGLSL,
    side:THREE.DoubleSide,depthTest:true,depthWrite:true,depthFunc:THREE.LessEqualDepth,
    transparent:false,blending:THREE.NoBlending,toneMapped:false});
  material.userData.sparkFallback=true;return material;
}
