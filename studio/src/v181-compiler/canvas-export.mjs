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
export function canvasLayoutRecord(n,parent) {
  if(n.modelName==="composition_model"){
    if(![0,1].includes(n.spaceMode)||n.sizingMode!==0||![n.width,n.height].every(v=>Number.isFinite(v)&&v>0))
      throw Error("Unsupported canvas sizing or space mode.");
    return {modelName:"canvas",height:n.height,width:n.width,...(n.spaceMode===1?{renderMode:"worldSpace"}:{})};
  }
  if(n.modelName!=="rectangle_model")return;
  if(parent?.modelName!=="composition_model" || ![parent.width,parent.height].every(v=>Number.isFinite(v)&&v>0) ||
    n.horizontalAlignment!==1 || n.verticalAlignment!==1 || n.fillMode!==0 || n.locksAspectRatio ||
    n.pinnedBottom || n.pinnedTop || n.pinnedLeft || n.pinnedRight || !n.isMaterialIdentifierEnabled ||
    typeof n.materialIdentifier!=="string" || n.rotation!==0 || n.scaleX!==1 || n.scaleY!==1)
    throw Error("Unsupported native rectangle layout.");
  function size(key,flex){
    const d=savedDimension(n[key]);
    if(!flex||d.unit==="percent")return d;
    return dimension("percent",n[key].value/parent[key]*100);
  }
  const offset=axis=>{
    const val=n["position"+axis],original=savedDimension(val);
    if(val.value!==0||original.unit!=="m")throw Error("Unsupported rectangle position units.");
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
