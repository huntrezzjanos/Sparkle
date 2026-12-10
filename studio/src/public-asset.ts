/** Application-owned resource, rooted at the configured deployment subpath. */
export function publicAsset(path:string):string {
  if(!path.startsWith('/')||path.startsWith('//')||path.includes('..'))throw new Error('Invalid application asset path');
  // The standalone online viewer shares the already-published tracking and
  // artwork assets with the collection mirror, while keeping its matching
  // compatibility core beside its own HTML bundle.
  const routeLocal=path==='/core.wasm'||path==='/studio-core.wasm'||path.startsWith('/assets/studio/dolapo/')||path.startsWith('/assets/studio/builtin-env/');
  const base=routeLocal?import.meta.env.BASE_URL:(import.meta.env.VITE_PUBLIC_ASSET_BASE||import.meta.env.BASE_URL);
  return base.replace(/\/$/,'')+path;
}
