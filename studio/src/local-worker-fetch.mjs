/** Tracking resources are local to the mirror's origin. Keep dependency
 * diagnostics inside that boundary too; never follow a server redirect out.
 * Installed before constructing the detector, whose logger starts a timer.
 */
export function installLocalWorkerFetch(scope){
  const origin=new URL(scope.location.href).origin;
  const original=scope.fetch.bind(scope);
  scope.fetch=async(input,init)=>{
    const url=new URL(input instanceof Request?input.url:input,scope.location.href);
    if(!['http:','https:'].includes(url.protocol)||url.origin!==origin)
      throw new TypeError('Tracking only loads resources from this website.');
    return original(input instanceof Request?input:url,{...init,redirect:'error'});
  };
}
