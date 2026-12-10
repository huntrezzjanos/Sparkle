export type CustomDevice={id:string;name:string;platform:string;width:number;height:number;scale:number};
export type Preferences={pan:number;orbit:number;zoom:number;invertZoom:boolean;animateView:boolean;realTimeValues:boolean;hideDistantPorts:boolean;preserveLogs:boolean;energySaving:boolean;devices:CustomDevice[];device:string};
const key='sparkle.editor.preferences.v1';
const defaults:Preferences={pan:0,orbit:0,zoom:0,invertZoom:false,animateView:true,realTimeValues:true,hideDistantPorts:true,preserveLogs:false,energySaving:true,devices:[],device:''};
export const defaultDevice:CustomDevice={id:'',name:'iPhone 13 Pro',platform:'iOS',width:390,height:844,scale:3};
function validDevice(v:unknown):v is CustomDevice {
  if(!v||typeof v!=='object')return false;
  const d=v as CustomDevice;
  return typeof d.id==='string'&&!!d.id&&typeof d.name==='string'&&!!d.name.trim()&&typeof d.platform==='string'&&
    [d.width,d.height].every(n=>Number.isInteger(n)&&n>0)&&Number.isFinite(d.scale)&&d.scale>0;
}
function read():Preferences{
  const value:Preferences={...defaults,devices:[]};
  try{
    const saved=JSON.parse(localStorage.getItem(key)??'{}');
    for(const k of ['pan','orbit','zoom'] as const)if(Number.isFinite(saved[k]))value[k]=Math.min(20,Math.max(0,saved[k]));
    for(const k of ['invertZoom','animateView','realTimeValues','hideDistantPorts','preserveLogs','energySaving'] as const)if(typeof saved[k]==='boolean')value[k]=saved[k];
    if(Array.isArray(saved.devices))value.devices=saved.devices.filter(validDevice);
    if(value.devices.some(d=>d.id===saved.device))value.device=saved.device;
  }catch{/* Preferences still work for this session when browser storage is unavailable. */}
  return value;
}
export const editorPreferences=read();
export function updatePreferences(values:Partial<Preferences>){
  Object.assign(editorPreferences,values);
  try{localStorage.setItem(key,JSON.stringify(editorPreferences));}catch{/* Keep the current session's choices. */}
  document.dispatchEvent(new Event('sparkle-preferences-changed'));
}
export function currentDevice(){return editorPreferences.devices.find(d=>d.id===editorPreferences.device)??defaultDevice;}
