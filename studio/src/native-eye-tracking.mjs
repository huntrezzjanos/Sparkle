/** v181 high-resolution live centers. Binding: live-eye-binding-2026-11-03.json.
 * Unlike neutral fallback, these use vertices 74/119 and 616/661. The original
 * computes in native units before multiplying by float32(1/960).
 */
export const eyeTrackingModelSha256='052c4fde170242899cec82a7c84d3ffb8aad168ffb5f75f9673e67a7c52ab7e0';
export const eyeTrackingIndices={left:[74,119],right:[616,661]};
const irisModelDigest='c4a02df9d79a08c856f5be65ec5cfef6b61140fb0386da9bd8d6b3c9fa10f729';

/** Original Studio observations in input-image pixels, ordered by Spark's contour tables. */
export async function createIrisObserver(api, model) {
 if (!(model instanceof Uint8Array) || typeof api.compat_iris_observe !== 'function') {
  throw new Error('Iris tracking core and model are required together');
 }
 const digest=await crypto.subtle.digest('SHA-256',model);
 if ([...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join('')!==irisModelDigest) {
  throw new Error('Unknown Spark iris model');
 }
 const encoder=new TextEncoder(),decoder=new TextDecoder();
 function allocate(size) {
  const p=api.compat_alloc(size);
  if (!p) throw new Error('Iris tracker allocation failed');
  return p;
 }
 const modelPtr=allocate(model.length);
 new Uint8Array(api.memory.buffer,modelPtr,model.length).set(model);
 let imagePtr=0,imageSize=0,closed=false;
 return {
  observe(gray,{width,height,stride=width,landmarks,compact=false}) {
   if (closed) throw new Error('Iris tracker disposed');
   if (!(gray instanceof Uint8Array) || !Number.isInteger(width) || width<1 ||
       !Number.isInteger(height) || height<1 || !Number.isInteger(stride) || stride<width ||
       gray.length!==stride*height || gray.length>64*1024*1024) throw new Error('Invalid iris image');
   if (gray.length!==imageSize) {
    const next=allocate(gray.length);
    if (imagePtr) api.compat_free(imagePtr,imageSize);
    imagePtr=next;imageSize=gray.length;
   }
   const bytes=encoder.encode(JSON.stringify({width,height,stride,compact,landmarks}));
   const p=allocate(bytes.length);
   let q=0,n=0;
   try {
    new Uint8Array(api.memory.buffer,imagePtr,imageSize).set(gray);
    new Uint8Array(api.memory.buffer,p,bytes.length).set(bytes);
    const packed=api.compat_iris_observe(modelPtr,model.length,imagePtr,imageSize,p,bytes.length);
    q=Number(packed&0xffffffffn);n=Number(packed>>32n);
    const response=JSON.parse(decoder.decode(new Uint8Array(api.memory.buffer,q,n)));
    if (!response.ok) throw new Error(response.error);
    return response.result;
   } finally {
    api.compat_free(p,bytes.length);
    if (q) api.compat_free(q,n);
   }
  },
  dispose() {
   if (closed) return;
   closed=true;
   if (imagePtr) api.compat_free(imagePtr,imageSize);
   api.compat_free(modelPtr,model.length);
  }
 };
}
export function nativeEyeCenter(a,b){
 const f=Math.fround,scale=f(1/960);
 return nativeEyeCenterRaw(a,b).map(v=>f(v*scale));
}
/** Original face-local center before the native 1/960 world-unit conversion. */
export function nativeEyeCenterRaw(a,b){
 const f=Math.fround,center=a.map((v,i)=>f(f(f(v)+f(b[i]))*f(.5)));
 center[2]=f(center[2]+f(-9.6));
 return center;
}
export function trackedEyeCenters(positions){
 if(positions.length!==1293*3)throw new Error('Unsupported native eye topology');
 const result={schema:'spark-revival.tracked-eyes.v1'};
 for(const side of ['left','right']){
  const [a,b]=eyeTrackingIndices[side].map(index=>Array.from(positions.slice(index*3,index*3+3)));
  if([...a,...b].some(v=>!Number.isFinite(v)))throw new Error('Nonfinite native eye vertices');
  result[side]=nativeEyeCenter(a,b);
  if(result[side].some(v=>!Number.isFinite(v)))throw new Error('Nonfinite native eye result');
 }
 return result;
}
