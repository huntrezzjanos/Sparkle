import {createIrisObserver,eyeTrackingModelSha256,nativeEyeCenterRaw,trackedEyeCenters} from './native-eye-tracking.mjs';
// v181 map96 contour binding for v01_high_end. Mode 1 is the native eight
// triangle table; map68 lacks the four contour IDs used only by this table.
const irisLogicalIds={left:[36,76,37,77,38,78,39,41,79,40],right:[45,82,44,81,43,80,42,46,83,47]};
const irisVertexIds={left:[74,115,116,156,117,118,119,377,160,1232],right:[616,657,658,698,659,660,661,913,702,1204]};
const irisTriangles96=[[0,1,7],[1,2,7],[7,2,8],[8,2,3],[8,3,9],[9,3,4],[9,4,5],[9,5,6]];
/** Stateful recovered Spark 3D fit and face deformation; no browser or Node dependencies. */
export async function createFaceMeshSession({wasm,pdm,template,irisModel}) {
 const pdmSha=[...new Uint8Array(await crypto.subtle.digest('SHA-256',pdm))].map(x=>x.toString(16).padStart(2,'0')).join('');
 const eyesSupported=pdmSha===eyeTrackingModelSha256;
 const {instance:{exports:api}}=await WebAssembly.instantiate(wasm,{});
 let irisObserver=irisModel?await createIrisObserver(api,irisModel):null;
 let disposed=false,previous;
 const encoder=new TextEncoder(),decoder=new TextDecoder();
 function allocate(bytes){const p=api.compat_alloc(bytes.length);if(!p)throw new Error('Allocation failed');new Uint8Array(api.memory.buffer,p,bytes.length).set(bytes);return p;}
 const pp=allocate(pdm),tp=allocate(template);
 function call(name,request,model){
  const bytes=encoder.encode(JSON.stringify(request)),p=allocate(bytes);let q=0,n=0;
  try{const r=model?api[name](model[0],model[1],p,bytes.length):api[name](p,bytes.length);q=Number(r&0xffffffffn);n=Number(r>>32n);const result=JSON.parse(decoder.decode(new Uint8Array(api.memory.buffer,q,n)));if(!result.ok)throw new Error(JSON.stringify(result));return result;}
  finally{api.compat_free(p,bytes.length);if(q)api.compat_free(q,n);}
 }
 function trackedEyeRotations(framePositions,landmarks,imageIris){
  if(!imageIris?.available||landmarks.length!==100)return undefined;
  const slots=Array.from({length:10},(_,index)=>index);
  const result={};
  for(const side of ['left','right']){
   // The native solver reads only these ten matched 2D/3D points.
   const vertices=irisVertexIds[side].map(i=>framePositions.slice(i*3,i*3+3));
   const points=irisLogicalIds[side].map(i=>landmarks[i]);
   const iris=call('compat_iris_position',{landmarks:points,vertices,logical_ids:slots,vertex_ids:slots,triangles:irisTriangles96,iris:imageIris.eyes[side==='left'?0:1].slice(0,2)}).result;
   const [a,b]=[vertices[0],vertices[6]];
   const centerNative=nativeEyeCenterRaw(a,b);
   result[side]=call('compat_eye_rotation',{iris_native:iris.iris_native,center_native:centerNative}).result.quaternion;
  }
  return result;
 }
 const options={iterations:3,eigenvalue_regularization:true,lambda_identity:5,lambda_expression:.0025,dump_identity:1,dump_expression:1,reprojection_threshold:.015};
 function acquisitionPose(inputs){
  const points={image_points:inputs.correspondences.image_points,object_points:inputs.correspondences.object_points};
  const initial=call('compat_initial_pose',points).pose;
  const refined=call('compat_refine_pose',{quaternion:initial.quaternion,translation:initial.translation,...points,scale:5/inputs.camera.fx,iterations:2}).refinement;
  return call('compat_shape_numerics',{operation:'tracking-pose',...refined.pose}).result;
 }
 return {
  async enableIrisModel(model){
   if(disposed)throw new Error('Face mesh session disposed');
   if(irisObserver)return;
   const observer=await createIrisObserver(api,model);
   if(disposed){observer.dispose();throw new Error('Face mesh session disposed');}
   irisObserver=observer;
  },
  update({landmarks,width,height,gray,stride=width}){
   if(disposed)throw new Error('Face mesh session disposed');
   try{
    if(landmarks.length!==100||landmarks.some(p=>p.length!==2||!p.every(Number.isFinite)))throw new Error('Expected100finite2Dlandmarks');
    const inputs=call('compat_pose_inputs',{model:'v01_high_end',landmarks:landmarks.slice(0,68),frame:{width,height,rotation:0}},[pp,pdm.length]);
    const carried=!!previous;
    const fitWith=(prior)=>call('compat_shape_fit',{model:'v01_high_end',pose:prior?prior.pose:acquisitionPose(inputs),identity:prior?prior.identity:Array(28).fill(0),expressions:prior?prior.expressions:Array(7).fill(0),image_points:landmarks.slice(0,68),camera:inputs.camera,options:prior?{...options,iterations:2,reprojection_threshold:.01}:options},[pp,pdm.length]).result;
    let fit=fitWith(previous),fallback=false;
    if(carried&&!fit.within_threshold){fit=fitWith(undefined);fallback=true;}
    previous=fit.within_threshold?fit:undefined;
    if(!previous)return {accepted:false,historyCarried:carried,fallback,fit};
    const camera=inputs.camera;if(camera.fx!==camera.fy)throw new Error('Unequal camera focal lengths unsupported');
    const frame=call('compat_face_frame',{positions:fit.vertices.flat(),matrix:poseMatrix(fit.pose),camera:[camera.fx,camera.cx,camera.cy],landmarks,regions:true},[tp,template.length]).frame;
    const eyes=eyesSupported?trackedEyeCenters(frame.positions):undefined;
    if(eyes && irisObserver && gray){
     eyes.imageIris=irisObserver.observe(gray,{width,height,stride,landmarks});
     eyes.rotation=trackedEyeRotations(frame.positions,landmarks,eyes.imageIris);
    }
    return {accepted:true,historyCarried:carried,fallback,fit,camera,positions:frame.scaled_positions,matrix:frame.scaled_matrix,eyes};
   }catch(error){previous=undefined;throw error;}
  },
  clear(){previous=undefined;},
  dispose(){if(disposed)return;disposed=true;previous=undefined;irisObserver?.dispose();api.compat_tracking_model_cache_clear?.();api.compat_free(pp,pdm.length);api.compat_free(tp,template.length);}
 };
}
function poseMatrix(pose){const f=Math.fround,[x,y,z,w]=pose.quaternion.map(f),xx=f(x+x),yy=f(y+y),zz=f(z+z),x2=f(x*xx),xw=f(xx*w);
 return [f(1-f(f(yy*y)+f(zz*z))),f(f(x*yy)+f(w*zz)),f(f(x*zz)-f(yy*w)),0,f(f(x*yy)-f(w*zz)),f(1-f(f(zz*z)+x2)),f(f(y*zz)+xw),0,f(f(x*zz)+f(yy*w)),f(f(y*zz)-xw),f(1-f(f(yy*y)+x2)),0,...pose.translation.map(f),1];}

