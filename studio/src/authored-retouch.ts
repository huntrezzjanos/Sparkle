import * as THREE from 'three';
import type {CompatibilityCore,FaceTopologyOptions,Project,SceneNode} from './core';
import type {RetouchSurface} from './face-retouch';
import {authoredFaceProcessors} from './authored-face-passes';
import {linearClampSampler} from './source-file-textures';
import {encodedImageSize,premultiplyRgba8} from './compiled-image-textures';
import {assetBytes} from './compiled-values';

export interface AuthoredRetouchMask {
  locator:string;
  width:number;
  height:number;
  topology:FaceTopologyOptions;
}

function uniqueDependency(project:Project,document:string,model:string,identifier:unknown):SceneNode|undefined {
  if(typeof identifier!=='string'||!identifier)return;
  const found=project.nodes.filter(node=>node.document===document&&node.model===model&&node.identifier===identifier);
  return found.length===1?found[0]:undefined;
}

/** Preserved projects identify a face pass, its material, and its texture in the
 * same authoring document. The image is in the package at the texture's own
 * assetLocator. Compiled exports use a separately named, sometimes resized PNG. */
export function authoredRetouchSurfaces(project:Project,passes=authoredFaceProcessors(project)):RetouchSurface[]{
  if(!project.package||!passes.size)return [];
  const faces=new Map(project.preview.nodes.filter(n=>n.face).map(n=>[n.id,n]));
  const nodes=new Map(project.nodes.map(n=>[n.id,n]));
  const surfaces:RetouchSurface[]=[];
  for(const [id,pass] of passes){
    if(pass!=='retouchingProcessor')continue;
    const node=nodes.get(id),preview=faces.get(id),face=preview?.face;
    if(!node||!preview?.visible||!face||!face.material_enabled||face.face_id!==0||
       face.resolution!=='high'||face.distortion_mode!=='vertex')continue;
    const object=JSON.parse(node.properties_json);
    if(object.isMaterialIdentifierEnabled!==true)continue;
    const material=uniqueDependency(project,node.document,'retouchingMaterial',object.materialIdentifier);
    if(!material)continue;
    const m=JSON.parse(material.properties_json);
    const intensity=m.smoothingFactor;
    if(typeof intensity!=='number'||!Number.isFinite(intensity)||intensity<=0||intensity>1||
       typeof m.fullFrameSmoothing!=='boolean')continue;
    const tracker=uniqueDependency(project,node.document,'facetracker',object.drivingTrackerIdentifier);
    if(tracker&&node.parent===tracker.id&&(JSON.parse(tracker.properties_json).faceId??0)!==0)continue;
    const mask=authoredFacePassMask(project,node.document,m,face);
    if(!mask)continue;
    surfaces.push({node:id,texture:m.diffuseTextureName,intensity,fullFrame:m.fullFrameSmoothing,authored:mask});
  }
  return surfaces;
}

/** Resolve a camera pass image and sampler in the owning document. */
export function authoredFacePassMask(project:Project,document:string,material:Record<string,any>,
  face:NonNullable<Project['preview']['nodes'][number]['face']>):AuthoredRetouchMask|undefined {
  const transform=material.diffuseTextureTransform;
  if(material.isDiffuseTextureIdentifierEnabled!==true||!transform||transform.scaleU!==1||transform.scaleV!==1||
     transform.offsetU!==0||transform.offsetV!==0||(transform.rotation??0)!==0)return;
  const image=uniqueDependency(project,document,'texture',material.diffuseTextureName);
  if(!image)return;
  const t=JSON.parse(image.properties_json);
  if(!linearClampSampler(t)||t.alphaPremultiplicationMode!==2||typeof t.assetLocator!=='string'||
     !/\.png$/i.test(t.assetLocator)||!Number.isSafeInteger(t.width)||!Number.isSafeInteger(t.height)||
     t.width<1||t.height<1||t.width>4096||t.height>4096||t.width*t.height>4194304)return;
  const {eyes_mode,mouth_mode,draw_halo}=face;
  return {locator:t.assetLocator,width:t.width,height:t.height,topology:{eyes_mode,mouth_mode,draw_halo}};
}

export function loadAuthoredFacePassMask(core:CompatibilityCore,project:Project,mask:AuthoredRetouchMask):THREE.DataTexture{
  if(!project.package)throw Error('This project has no packaged face pass image.');
  const asset=core.packageAssets(project.package,[mask.locator])[mask.locator];
  if(!asset)throw Error('Missing saved face pass texture '+mask.locator);
  const bytes=assetBytes(asset.data_hex),size=encodedImageSize(bytes);
  if(bytes.length!==asset.bytes||size.kind!=='png'||size.width!==mask.width||size.height!==mask.height)
    throw Error('The saved face pass texture dimensions do not match its PNG.');
  const decoded=core.png(bytes);
  if(decoded.source_sha256!==asset.sha256||decoded.rgba.length!==size.width*size.height*4)
    throw Error('Face pass texture integrity check failed.');
  // In the paired exports authored alpha mode 2 corresponds to fbfx's
  // shouldPremultiply. FaceRetouch samples the red channel after GPU upload.
  const rgba=Uint8Array.from(decoded.rgba);
  premultiplyRgba8(rgba);
  const texture=new THREE.DataTexture(rgba,size.width,size.height,THREE.RGBAFormat,THREE.UnsignedByteType);
  texture.colorSpace=THREE.NoColorSpace;
  texture.wrapS=texture.wrapT=THREE.ClampToEdgeWrapping;
  texture.minFilter=texture.magFilter=THREE.LinearFilter;
  texture.generateMipmaps=false;texture.premultiplyAlpha=false;texture.flipY=false;texture.unpackAlignment=1;
  texture.userData.sparkSourcePassMaskHash=asset.sha256;
  texture.needsUpdate=true;
  return texture;
}
