// The native writer omits default screen-space mode and zero dimension values.
function dimension(unit,value) {
  if(!Number.isFinite(value))throw Error("Non-finite canvas dimension.");
  return {modelName:"dimen",unit,...(value===0?{}:{value})};
}
function savedDimension(value) {
  if(!value || value.unit?.multiplier!==1 || ![10,20].includes(value.unit.unitBase))
    throw Error("Unsupported canvas dimension unit.");
  return dimension(value.unit.unitBase===20?"percent":"m",value.value);
}
// Reproduce the order used by ScreenCanvas for old 2D fields that can
// coexist with a scene transform in a modern file. The temporary scene
// object passes this pose to the native transform writer. Keep the original
// fields untouched in the copy inside the export.
function rectanglePose(n,changes) {
  const t=n.transform;
  const finite=x=>Number.isFinite(x)&&Number.isFinite(Math.fround(x));
  if(!t||![n.scaleX,n.scaleY,n.rotation,t.sx,t.sy,t.rz].every(finite))
    throw Error("Invalid rectangle transform.");
  if(n.scaleX===1&&n.scaleY===1&&n.rotation===0)return;
  if(n.rotation!==0&&(t.sx!==t.sy||t.rx||t.ry))
    throw Error("Cannot combine this rectangle rotation with its existing transform.");
  const sx=n.scaleX*t.sx,sy=n.scaleY*t.sy,rz=n.rotation+t.rz;
  if(![sx,sy,rz].every(finite))throw Error("Invalid combined rectangle transform.");
  changes.transform={...t,sx,sy,rz};
}
export function canvasLayoutRecord(n,parent,changes) {
  if(n.modelName==="composition_model"){
    if(![0,1].includes(n.spaceMode)||n.sizingMode!==0||![n.width,n.height].every(v=>Number.isFinite(v)&&v>0))
      throw Error("Unsupported canvas sizing or space mode.");
    return {modelName:"canvas",height:n.height,width:n.width,...(n.spaceMode===1?{renderMode:"worldSpace"}:{})};
  }
  if(n.modelName!=="rectangle_model")return;
  if(parent?.modelName!=="composition_model" || ![parent.width,parent.height].every(v=>Number.isFinite(v)&&v>0) ||
    n.horizontalAlignment!==1 || n.verticalAlignment!==1 || n.fillMode!==0 || n.locksAspectRatio ||
    n.pinnedBottom || n.pinnedTop || n.pinnedLeft || n.pinnedRight || !n.isMaterialIdentifierEnabled ||
    typeof n.materialIdentifier!=="string")
    throw Error("Unsupported native rectangle layout.");
  rectanglePose(n,changes);
  function size(key,flex){
    const d=savedDimension(n[key]);
    if(n[key].value<0)throw Error("Negative rectangle size.");
    if(!flex||d.unit==="percent")return d;
    return dimension("percent",100);
  }
  const offset=axis=>{
    const val=n["position"+axis],original=savedDimension(val);
    if(val.value!==0||original.unit==="percent")return original;
    return dimension("m",n.transform[axis.toLowerCase()]);
  };
  for(const edge of ["Left","Right","Top","Bottom"])
    if(n["pinned"+edge+"Value"]?.value!==0)throw Error("Unsupported rectangle margins.");
  return {modelName:"image",materialIdentifier:n.materialIdentifier,
    horizontalAlignment:"center",verticalAlignment:"center",width:size("width",n.usesFlexibleWidth),height:size("height",n.usesFlexibleHeight),
    marginBottom:{modelName:"dimen"},marginEnd:{modelName:"dimen"},marginStart:{modelName:"dimen"},marginTop:{modelName:"dimen"},
    xCenterOffset:savedDimension(n.pinnedHorizontalCenterValue),yCenterOffset:savedDimension(n.pinnedVerticalCenterValue),
    xEndOffset:savedDimension(n.pinnedRightValue),yEndOffset:savedDimension(n.pinnedBottomValue),xOffset:offset("X"),yOffset:offset("Y")};
}
