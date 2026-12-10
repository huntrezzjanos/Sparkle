import * as THREE from 'three';

export type GgxLookupLayout = 'rg16f' | 'rgba16f';
export const ggxLookupSourceSha256 = '8dce4cfe1375309f59f5f5d49cf7823ea48e97b72af3d2dcf2cb89b3f80ef223';

/** Owned copy of v181's 32x32 PbrLutTextureDelegate lookup.
 * Layout selection is explicit: sheen requires RGBA; the original non-sheen
 * layout also depends on a backend enum whose platform names remain unknown.
 * No row, color-space, premultiplication or mip-generation transform is applied.
 */
export class GgxLookup {
  private textures = new Map<GgxLookupLayout, THREE.DataTexture>();
  private disposed = false;
  private constructor(private source: Uint16Array) {}

  static async fromBytes(bytes: Uint8Array): Promise<GgxLookup> {
    // Copy before asynchronous verification so external writes cannot race it.
    const owned = bytes.slice();
    if (owned.byteLength !== 6144) throw new Error('Invalid preserved GGX table size.');
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', owned));
    const hash = Array.from(digest, b => b.toString(16).padStart(2, '0')).join('');
    if (hash !== ggxLookupSourceSha256) throw new Error('Preserved GGX table fingerprint mismatch.');
    const view = new DataView(owned.buffer);
    const source = new Uint16Array(3072);
    for (let i = 0; i < source.length; i++) source[i] = view.getUint16(i * 2, true);
    return new GgxLookup(source);
  }

  acquire(layout: GgxLookupLayout): THREE.DataTexture {
    if (this.disposed) throw new Error('GGX lookup is disposed.');
    if (layout !== 'rg16f' && layout !== 'rgba16f') throw new Error('Unsupported GGX texture layout.');
    const existing = this.textures.get(layout);
    if (existing) return existing;
    const channels = layout === 'rg16f' ? 2 : 4;
    const data = new Uint16Array(1024 * channels);
    for (let i = 0; i < 1024; i++) {
      data[i * channels] = this.source[i * 3];
      data[i * channels + 1] = this.source[i * 3 + 1];
      if (channels === 4) data[i * channels + 2] = this.source[i * 3 + 2];
      // Original RGBA packing stores zero alpha, not one.
    }
    const texture = new THREE.DataTexture(data, 32, 32,
      channels === 2 ? THREE.RGFormat : THREE.RGBAFormat, THREE.HalfFloatType);
    texture.name = 'Spark v181 ggxLookup ' + layout;
    texture.internalFormat = channels === 2 ? 'RG16F' : 'RGBA16F';
    texture.colorSpace = THREE.NoColorSpace;
    texture.flipY = false;
    texture.premultiplyAlpha = false;
    texture.unpackAlignment = 1;
    texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    texture.needsUpdate = true;
    this.textures.set(layout, texture);
    return texture;
  }

  dispose(): void {
    if (this.disposed) return;
    for (const texture of this.textures.values()) texture.dispose();
    this.textures.clear();
    this.source = new Uint16Array(0);
    this.disposed = true;
  }
}
