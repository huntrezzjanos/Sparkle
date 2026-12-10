// In-memory landmark tracking session. Detector acquisition is supplied by caller.
// Scheduling and whole native pipeline parity remain separate integration work.
export async function createLandmarkSession({wasm,model,means,references,mode,maxOutsideFraction,hash,trace}) {
 const assert={ok:(v,m='Invalid tracker state')=>{if(!v)throw new Error(m);},equal:(a,b,m='Tracker result mismatch')=>{if(a!==b)throw new Error(m);}};
 const encoder=new TextEncoder(),decoder=new TextDecoder();
 const diagnostics=typeof hash==='function';hash??=()=>null;
 assert.ok(Number.isInteger(mode)&&mode>=0&&mode<=255&&Number.isFinite(maxOutsideFraction),'Explicit tracking configuration required');
 const floatBytes=values=>{const b=new Uint8Array(values.length*4),v=new DataView(b.buffer);values.forEach((x,i)=>v.setFloat32(i*4,x,true));return b;};
 const {instance}=await WebAssembly.instantiate(wasm,{}),api=instance.exports;
 const modelPtr=api.compat_alloc(model.length);new Uint8Array(api.memory.buffer,modelPtr,model.length).set(model);
 const selectionIndices=[4,5,10,13,14,16,18,19,22,25,28,31,37];
 let imagePtr=0,imageCapacity=0;
function call(name,request,image){
  const started=trace?performance.now():0;
  const bytes=encoder.encode(JSON.stringify(request)),ptr=api.compat_alloc(bytes.length);assert.ok(ptr);let output=0,length=0;
  try{
    new Uint8Array(api.memory.buffer,ptr,bytes.length).set(bytes);
    if(image){
      assert.ok(image.length<=64*1024*1024,'Tracking image exceeds byte budget');
      if(image.length>imageCapacity){
        const next=api.compat_alloc(image.length);assert.ok(next,'Image allocation failed');
        if(imagePtr)api.compat_free(imagePtr,imageCapacity);
        imagePtr=next;imageCapacity=image.length;
      }
      new Uint8Array(api.memory.buffer,imagePtr,image.length).set(image);
    }
    const encoded=trace?performance.now():0;
    const packed=image?api[name](modelPtr,model.length,imagePtr,image.length,ptr,bytes.length):['compat_image_cascade','compat_tracking_confidence','compat_contour_estimate','compat_extra_pipeline'].includes(name)?api[name](modelPtr,model.length,ptr,bytes.length):api[name](ptr,bytes.length);
    const computed=trace?performance.now():0;
    output=Number(packed&0xffffffffn);length=Number(packed>>32n);
    const result=JSON.parse(decoder.decode(new Uint8Array(api.memory.buffer,output,length)));
    if(result.ok!==true)throw new Error(JSON.stringify(result));
    if(trace)trace({name,encode_ms:encoded-started,kernel_ms:computed-encoded,decode_ms:performance.now()-computed,input_bytes:bytes.length,output_bytes:length,...(image?{image_bytes:image.length}: {})});
    return result;
  }finally{api.compat_free(ptr,bytes.length);if(output)api.compat_free(output,length);}
}
function augment(entry,image,landmarks,scale){
  const request={width:entry.width,height:entry.height,stride:entry.stride,landmarks,scale};
  return api.compat_extra_pipeline_image?call('compat_extra_pipeline_image',request,image).shape:call('compat_extra_pipeline',{...request,image:Array.from(image)}).shape;
}
function unpack(packed){const p=Number(packed&0xffffffffn),n=Number(packed>>32n);try{return JSON.parse(decoder.decode(new Uint8Array(api.memory.buffer,p,n)));}finally{api.compat_free(p,n);}}
const decoded=unpack(api.compat_alignment_model(modelPtr,model.length));assert.equal(decoded.ok,true);
const f=Math.fround;
let previousPose=0;
const templateImage=t=>({width:t.width,height:t.height,stride:t.width*4,element_bytes:4,pixels:Array.from(floatBytes(t.pixels))});
const floatTemplate=t=>{const b=new Uint8Array(t.pixels),view=new DataView(b.buffer);return {width:t.width,height:t.height,stride:t.width,pixels:Array.from({length:b.length/4},(_,i)=>view.getFloat32(i*4,true))};};

 let previous=[],previousJaw=[],previousExtra=[],saved,active=false,disposed=false;
 function clear(){previous=[];previousJaw=[];previousExtra=[];saved=undefined;previousPose=0;active=false;}
 function check(entry,bytes){assert.ok(!disposed,'Session disposed');assert.ok(Number.isInteger(entry.width)&&Number.isInteger(entry.height)&&Number.isInteger(entry.stride)&&entry.width>0&&entry.height>0&&entry.width<=16384&&entry.height<=16384&&entry.stride>=entry.width&&bytes.length>=entry.stride*entry.height,'Invalid frame');}
 function initialize(first,entry0,image0,templateBytes){
  check(entry0,image0);clear();
  assert.ok(first.confidence.adjusted>=Math.fround(.05),'Acquisition confidence rejected');
  assert.equal(templateBytes.length,first.template.width*first.template.height*4,'Invalid template size');
  previous=first.source_landmarks.map(p=>p.map(f));previousJaw=first.source_contour.map(p=>p.map(f));
  assert.equal(previous.length,51);assert.equal(previousJaw.length,17);
  const initialValidity=call('compat_tracking_validity',{width:entry0.width,height:entry0.height,mode,points:mode===2?previous:previousJaw,max_outside_fraction:maxOutsideFraction,confidence:first.confidence.adjusted}).validity;
  assert.ok(initialValidity.accepted,'Acquisition geometry rejected');
  const view=new DataView(templateBytes.buffer,templateBytes.byteOffset,templateBytes.byteLength);
  saved={width:first.template.width,height:first.template.height,stride:first.template.width,pixels:Array.from({length:templateBytes.length/4},(_,i)=>view.getFloat32(i*4,true))};
  let acquisitionAugmented;
  acquisitionAugmented=augment(entry0,image0,[...previousJaw,...previous],first.contour_scale);
  assert.equal(acquisitionAugmented.landmarks.length,100);
  previousJaw=acquisitionAugmented.landmarks.slice(0,17).map(p=>p.map(f));
  previous=acquisitionAugmented.landmarks.slice(17,68).map(p=>p.map(f));
  previousExtra=acquisitionAugmented.landmarks.slice(68).map(p=>p.map(f));

  active=true;return acquisitionAugmented;
 }
 function track(entry,bytes){
  check(entry,bytes);assert.ok(active,'Tracking requires acquisition');const start=performance.now();
  try {
    const selection=call('compat_tracking_selection',{points:selectionIndices.map(i=>previous[i]),references,previous_pose:previousPose}).selection;
    // Recovered orientation's poses 0..3 pass through unchanged. Avoid sending
    // a complete image/template through JSON merely to return identical bytes.
    const mirrored=selection.selected_pose===4;
    const prepared=mirrored?call('compat_tracking_orientation',{prepare:{pose:selection.selected_pose,image:{width:entry.width,height:entry.height,stride:entry.stride,element_bytes:1,pixels:Array.from(bytes)},template:templateImage(saved),parts:[previous,[],[]]}}).state:{pose:selection.selected_pose,mirrored:false,image:{stride:entry.stride,pixels:bytes},parts:[previous,[],[]]};
    const pose=prepared.pose,mean=means[pose],poseModel=decoded.model.cascades.find(c=>c.pose===pose&&c.w);
    assert.ok(poseModel,`Missing tracking model for pose ${pose}`);
    if(mirrored)saved=floatTemplate(prepared.template);
    const workingBytes=mirrored?new Uint8Array(prepared.image.pixels):bytes;
    let crop,frame,pyramid,matched,initialized,cascade,confidence,nextSaved,contour,contourScale;
    if(api.compat_tracking_frame){
      const tracked=call('compat_tracking_frame',{width:entry.width,height:entry.height,stride:prepared.image.stride,pose,previous:prepared.parts[0],reference:mean,saved,diagnostics},workingBytes).tracking;
      crop=tracked.crop;frame={warp:tracked.warp,landmarks:tracked.normalized_previous,image:{pixels:tracked.diagnostics?.normalized_image}};
      pyramid=[null,{pixels:tracked.diagnostics?.half_image}];matched=tracked.matched;initialized=tracked.initialized;
      cascade={landmarks:tracked.landmarks,features:tracked.diagnostics?.features};confidence=tracked.confidence;
      nextSaved=tracked.saved;contour={landmarks:tracked.contour};contourScale=tracked.contour_scale===null?null:f(tracked.contour_scale);
    }else{
      crop=call('compat_tracking_crop',{width:entry.width,height:entry.height,points:prepared.parts[0],pose,model_version:decoded.model.version}).crop;
      const [left,top,right,bottom]=crop.inclusive,width=right-left+1,height=bottom-top+1,pixels=[];
      for(let y=top;y<=bottom;y++)pixels.push(...workingBytes.subarray(y*prepared.image.stride+left,y*prepared.image.stride+right+1));
      frame=call('compat_normalize_frame',{image:{width,height,stride:width,pixels},reference:mean,previous:crop.local_points}).frame;
      pyramid=call('compat_gray_pyramid',frame.image).pyramid;
      matched=call('compat_template_match',{image:pyramid[1],saved,points:frame.landmarks}).matched;
      initialized=call('compat_tracking_initialize',{previous:matched.points,mean_shape:mean}).initialized;
      cascade=call('compat_image_cascade',{pose,start:poseModel.detect_iterations,end:poseModel.detect_iterations+poseModel.tracking_iterations,landmarks:initialized,pyramid}).cascade;
      confidence=call('compat_tracking_confidence',{pose,features:cascade.features,motion:matched.motion,fast_motion:15,blur_threshold:f(1e-4)}).confidence;
    }
    if(confidence.adjusted<Math.fround(.05)){clear();return {accepted:false,reason:'confidence',confidence,index:entry.index};}
    const previousTemplateHash=hash(floatBytes(saved.pixels));
    saved=nextSaved??call('compat_template_save',{image:pyramid[1],points:cascade.landmarks}).saved;
    contourScale??=f(f(frame.warp.fit.scale[0]+frame.warp.fit.scale[1])/2);
    // Spark shares the FRONTAL contour model across all tracking poses.
    contour??=call('compat_contour_estimate',{pose:0,pyramid,landmarks:cascade.landmarks,scale:contourScale}).contour;
    const [left,top,right,bottom]=crop.inclusive,lo=[left,top],hi=[right,bottom];
    const toSource=points=>call('compat_transform_points',{points,affine:frame.warp.point_inverse}).points.map(p=>[f(p[0]+left),f(p[1]+top)]);
    const restoredParts=[toSource(cascade.landmarks),toSource(contour.landmarks),[]];
    const restored=mirrored?call('compat_tracking_orientation',{restore:{mirrored:true,working_pose:pose,width:entry.width,template:templateImage(saved),parts:restoredParts}}).state:{pose,parts:restoredParts};
    if(mirrored)saved=floatTemplate(restored.template);
    const [restoredCurrent,restoredJaw]=restored.parts.map(part=>part.map(p=>p.map(f)));
    const augmented=augment(entry,bytes,[...restoredJaw,...restoredCurrent],contourScale);
    assert.equal(augmented.landmarks.length,100);
    const rawJaw=augmented.landmarks.slice(0,17).map(p=>p.map(f)),rawCurrent=augmented.landmarks.slice(17,68).map(p=>p.map(f)),rawExtra=augmented.landmarks.slice(68).map(p=>p.map(f));
    const smooth=(part,history,current)=>call('compat_temporal_filter',{version:decoded.model.version,pose:restored.pose,part,scale:contourScale,previous:history,current}).points.map(p=>p.map(f));
    const current=smooth(0,previous,rawCurrent),jaw=smooth(1,previousJaw,rawJaw),extra=smooth(2,previousExtra,rawExtra);
    const validity=call('compat_tracking_validity',{width:entry.width,height:entry.height,mode,points:mode===2?current:jaw,max_outside_fraction:maxOutsideFraction,confidence:confidence.adjusted}).validity;
    if(!validity.accepted){clear();return {accepted:false,reason:'outside-image',validity,confidence,index:entry.index};}
    previousPose=restored.pose;
    assert.ok([...current.flat(),...jaw.flat()].every(Number.isFinite));
    const displacement=current.map((p,i)=>Math.hypot(p[0]-previous[i][0],p[1]-previous[i][1]));
    const result={accepted:true,validity,restored_internal:restoredCurrent,restored_contour:restoredJaw,raw_extra:rawExtra,source_extra:extra,previous_extra:previousExtra,landmarks:[...jaw,...current,...extra],raw_landmarks:rawCurrent,raw_contour:rawJaw,smoothing_scale:contourScale,previous_contour:previousJaw,selection,working_pose:pose,restored_pose:restored.pose,mirrored,index:entry.index,input_sha256:entry.sha256,warp:frame.warp,previous,
      crop:[...lo,...hi],template_match:matched,confidence,previous_template_sha256:previousTemplateHash,saved_template:{width:saved.width,height:saved.height,sha256:hash(floatBytes(saved.pixels))},source_contour:jaw,normalized_previous:frame.landmarks,initialized,normalized:cascade.landmarks,source_landmarks:current,
      normalized_image_sha256:diagnostics?hash(new Uint8Array(frame.image.pixels)):null,half_image_sha256:diagnostics?hash(new Uint8Array(pyramid[1].pixels)):null,
      feature_sha256_f32:diagnostics?hash(floatBytes(cascade.features)):null,
      mean_displacement:displacement.reduce((a,b)=>a+b,0)/51,maximum_displacement:Math.max(...displacement),milliseconds:performance.now()-start};
    previous=current;previousJaw=jaw;previousExtra=extra;

    return result;

  }catch(error){clear();throw error;}
 }
 function acquireDetection(entry,bytes,{box,inverseScale}){
  check(entry,bytes);clear();
  assert.ok(Array.isArray(box)&&box.length===4&&box.every(Number.isFinite)&&Number.isFinite(inverseScale)&&inverseScale>0,'Invalid detector box');
  const [x,y,w,h]=[box[0],box[1],f(box[2]-box[0]),f(box[3]-box[1])].map(v=>Math.trunc(f(v*inverseScale)));
  assert.ok(w>0&&h>0,'Empty detector box');
  const sx=f(w*f(.0047)),sy=f(h*f(.005));
  const tx=f(f(f(w*f(.0024))+f(f(w-1)*.5))+x),ty=f(f(f(h*f(.0553))+f(f(h-1)*.5))+y);
  const seed=means[0].map(p=>[f(f(p[0]*sx)+tx),f(f(p[1]*sy)+ty)]);
  try {
   const cropFor=points=>{
    const crop=call('compat_tracking_crop',{width:entry.width,height:entry.height,points,pose:0,model_version:decoded.model.version}).crop;
    const [left,top,right,bottom]=crop.inclusive,width=right-left+1,height=bottom-top+1,pixels=[];
    for(let y=top;y<=bottom;y++)pixels.push(...bytes.subarray(y*entry.stride+left,y*entry.stride+right+1));
    return {left,top,image:{width,height,stride:width,pixels},points:crop.local_points};
   };
   const poseModel=decoded.model.cascades.find(c=>c.pose===0&&c.w),reference=means[0];
   const detectedCrop=cropFor(seed);
   const scale=call('compat_detection_scale',{reference,points:detectedCrop.points}).scale;
   const image=call('compat_detection_resize',{image:detectedCrop.image,scale:scale.forward[0]}).image;
   const initial=call('compat_transform_points',{points:detectedCrop.points,affine:scale.forward}).points;
   const detectionPyramid=call('compat_gray_pyramid',image).pyramid;
   const detection=call('compat_image_cascade',{pose:0,start:0,end:poseModel.detect_iterations,landmarks:initial,pyramid:detectionPyramid}).cascade;
   const detectionSource=call('compat_transform_points',{points:detection.landmarks,affine:scale.inverse}).points.map(p=>[f(p[0]+detectedCrop.left),f(p[1]+detectedCrop.top)]);
   const crop=cropFor(detectionSource);
   const frame=call('compat_normalize_frame',{image:crop.image,reference,previous:crop.points}).frame;
   const initialized=call('compat_tracking_initialize',{previous:frame.landmarks,mean_shape:reference}).initialized;
   const pyramid=call('compat_gray_pyramid',frame.image).pyramid;
   const cascade=call('compat_image_cascade',{pose:0,start:poseModel.detect_iterations,end:poseModel.detect_iterations+poseModel.tracking_iterations,landmarks:initialized,pyramid}).cascade;
   const confidence=call('compat_tracking_confidence',{pose:0,features:cascade.features,motion:0,fast_motion:15,blur_threshold:f(1e-4)}).confidence;
   if(confidence.adjusted<f(.05))return {accepted:false,reason:'confidence',confidence};
   const contourScale=f(f(frame.warp.fit.scale[0]+frame.warp.fit.scale[1])/2);
   const contour=call('compat_contour_estimate',{pose:0,pyramid,landmarks:cascade.landmarks,scale:contourScale}).contour;
   const toSource=points=>call('compat_transform_points',{points,affine:frame.warp.point_inverse}).points.map(p=>[f(p[0]+crop.left),f(p[1]+crop.top)]);
   const first={source_landmarks:toSource(cascade.landmarks),source_contour:toSource(contour.landmarks),contour_scale:contourScale,confidence};
   const validity=call('compat_tracking_validity',{width:entry.width,height:entry.height,mode,points:mode===2?first.source_landmarks:first.source_contour,max_outside_fraction:maxOutsideFraction,confidence:confidence.adjusted}).validity;
   if(!validity.accepted)return {accepted:false,reason:'outside-image',confidence,validity};
   const template=call('compat_template_save',{image:pyramid[1],points:cascade.landmarks}).saved;
   first.template={width:template.width,height:template.height};
   const augmented=initialize(first,entry,bytes,floatBytes(template.pixels));
   return {accepted:true,seed,acquisition:first,augmented,template_sha256:hash(floatBytes(template.pixels)),validity};
  }catch(error){clear();throw error;}
 }
 return {initialize,acquireDetection,track,clear,get active(){return active;},dispose(){if(!disposed){clear();api.compat_tracking_model_cache_clear?.();if(imagePtr)api.compat_free(imagePtr,imageCapacity);imagePtr=0;imageCapacity=0;api.compat_free(modelPtr,model.length);disposed=true;}}};
}
