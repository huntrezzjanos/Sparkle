import {readAssetBytes} from './asset-download.mjs';
// Preserve stored pixel values. GPU row orientation and original mip generation
// belong to the rendering integration; this loader performs neither conversion.
export async function loadEnvironmentPixels(entry, baseUrl, fetcher = fetch) {
  if (!entry || !Number.isInteger(entry.width) || !Number.isInteger(entry.height) ||
      entry.width < 1 || entry.height < 1 || entry.width > 8192 || entry.height > 8192 ||
      !/^[a-f0-9]{64}$/.test(entry.sha256) || entry.file !== entry.sha256+'.rgba8' ||
      !['linear','rgbd'].includes(entry.colorEncoding)) throw new Error('Invalid environment pixel metadata');
  const data = await readAssetBytes(entry,baseUrl,entry.width*entry.height*4,fetcher);
  const buffer = data.buffer;
  if (buffer.byteLength !== entry.width*entry.height*4) throw new Error('Environment pixel dimensions do not match');
  const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256',buffer))].map(b=>b.toString(16).padStart(2,'0')).join('');
  if (digest !== entry.sha256) throw new Error('Environment pixel fingerprint mismatch');
  return {width:entry.width,height:entry.height,colorEncoding:entry.colorEncoding,
    layout:'rgba8-top-down-straight-encoded',data:new Uint8Array(buffer)};
}
