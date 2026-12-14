type Row=Record<string,any>;
export const earlyScreenVersions=new Set([66,67,68,73,96,98]);

/** FBFX before v73 uses a dimen record for each size. Later files split the
 * number and unit. A flexible pixel field means fill. A relative field
 * carries its actual percentage. Offsets are always dimen records here. */
export function legacyRectangle(rect:Row,version:number){
  if(!earlyScreenVersions.has(version)||rect.horizontalAlignment!==1||rect.verticalAlignment!==1||rect.fillMode!==0||
    ['pinnedBottom','pinnedTop','pinnedLeft','pinnedRight'].some(key=>rect[key])||!rect.isMaterialIdentifierEnabled||
    ![rect.scaleX,rect.scaleY,rect.rotation].every(n=>typeof n==='number'&&Number.isFinite(Math.fround(n))))
    throw Error('The legacy image writer needs a centered, unpinned rectangle and an assigned material.');
  const dimen=(unit:string,value?:number)=>({modelName:'dimen',unit,...(value===undefined?{}:{value})});
  function read(field:string){
    const d=rect[field];
    if(d?.unit?.multiplier!==1||![10,20].includes(d.unit.unitBase)||typeof d.value!=='number'||!Number.isFinite(Math.fround(d.value)))
      throw Error('Unsupported rectangle '+field+' unit.');
    return {unit:d.unit.unitBase===20?'percent':'px',value:d.value as number};
  }
  function dimension(axis:'width'|'height',flex:unknown){
    const dim=read(axis);
    if(flex===true&&dim.unit==='px'){dim.value=100;dim.unit='percent';}
    if(dim.value<0)throw Error('Negative rectangle '+axis+'.');
    return version<73?{[axis]:dimen(dim.unit,dim.value)}:{[axis]:dim.value,[axis+'Unit']:dim.unit};
  }
  function offset(key:string){
    const dim=read(key);
    return dim.value===0?dimen(version===66?'m':'px'):dimen(dim.unit,dim.value);
  }
  const t=rect.transform??{};
  // The editable renderer applies the layout rotation and scale after
  // the stored matrix. Reject shear, which cannot fit a single transform.
  if(rect.rotation&&((t.sx??1)!==(t.sy??1)||t.rx||t.ry))throw Error('The rectangle has two incompatible rotation and scale transforms.');
  const pose={...t,sx:(t.sx??1)*rect.scaleX,sy:(t.sy??1)*rect.scaleY,rz:(t.rz??0)+rect.rotation};
  if(![pose.sx,pose.sy,pose.rz].every(n=>Number.isFinite(Math.fround(n))))throw Error('Rectangle transform is outside the supported range.');
  return {pose,fields:{
    ...dimension('width',rect.usesFlexibleWidth),...dimension('height',rect.usesFlexibleHeight),
    horizontalAlignment:'center',verticalAlignment:'center',scalingOption:'ignore',
    marginBottom:dimen('m'),marginTop:dimen('m'),marginStart:dimen('m'),marginEnd:dimen('m'),
    xOffset:offset('positionX'),yOffset:offset('positionY'),materialIdentifier:rect.materialIdentifier
  }};
}
