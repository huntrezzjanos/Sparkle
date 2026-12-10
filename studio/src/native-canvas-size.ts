import type {SourceFields} from './source-inspector-fields';

// The original 390 × 844 sharing simulator saves a 390 × 777 safe canvas
// centered 8.5 design points above the full-screen center.
export const capturedSafeArea={width:390,height:844,top:25,bottom:42};
export function canvasSizeChange(data:SourceFields,safe:boolean,device:{width:number;height:number}){
  const nativeFrame=device.width===capturedSafeArea.width&&device.height===capturedSafeArea.height;
  const top=safe&&nativeFrame?capturedSafeArea.top:0,bottom=safe&&nativeFrame?capturedSafeArea.bottom:0;
  const transform=data.transform as Record<string,number>|undefined;
  return {width:device.width,height:device.height-top-bottom,...(transform?{transform:{...transform,y:Math.fround((bottom-top)*Number(transform.sy??1)/2)}}:{})};
}
export function screenFrameForCanvas(canvas:SourceFields){
  const safe=canvas.sizingMode===1||canvas.sizingMode==='safe_touch_area';
  if(safe&&canvas.width===390&&canvas.height===777)return {height:844,y:8.5};
  return {height:Number(canvas.height),y:0};
}
