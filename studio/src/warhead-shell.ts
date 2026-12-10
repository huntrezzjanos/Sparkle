import * as THREE from 'three';
import type {Project} from './core';
import shellUrl from './artwork/warhead-shell-base.png?url';
import normalUrl from './artwork/warhead-shell-normal.png?url';

// The PNG is a sidecar of the archived nuke(2) project. The mobile package
// retains its texture record but omits the image itself.
export async function warheadShellTexture(project:Project){
  if(project.source_sha256!=='a212cc05a668a13946d41f26eb4229bbe4722e0b7767bcbcae6e018612227406')return null;
  const shell=project.preview.materials['metallicRoughnessPbrMaterial:862245-5c728855-0bb0-492c-93c6-9a5562ab7ec0'];
  const node=shell&&project.nodes.find(n=>n.id===shell.source_node_id);
  if(!node)return null;
  const source=JSON.parse(node.properties_json);
  if(!source.isBaseColorTextureIdentifierEnabled||source.baseColorTextureName!=='texture:862243-5c728855-0bb0-492c-93c6-9a5562ab7ec0')return null;
  const texture=await new THREE.TextureLoader().loadAsync(shellUrl);
  texture.flipY=false;
  texture.colorSpace=THREE.LinearSRGBColorSpace;
  texture.minFilter=texture.magFilter=THREE.LinearFilter;
  texture.generateMipmaps=false;
  let normalMap:THREE.Texture|undefined;
  const normalScale=source.normalTextureScale;
  if(source.isNormalTextureIdentifierEnabled&&source.normalTextureName==='texture:862300-5c728855-0bb0-492c-93c6-9a5562ab7ec0'&&Number.isFinite(normalScale)){
    normalMap=await new THREE.TextureLoader().loadAsync(normalUrl);
    normalMap.flipY=false;
    normalMap.colorSpace=THREE.NoColorSpace;
    normalMap.premultiplyAlpha=false;
    normalMap.minFilter=normalMap.magFilter=THREE.LinearFilter;
    normalMap.generateMipmaps=false;
  }
  return {material:node.id,texture,normalMap,normalScale};
}
