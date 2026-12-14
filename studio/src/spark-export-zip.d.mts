export function writeSparkExport(compiled:Uint8Array,assetSources:Record<string,string>,start:number[],end:number[],finishClock?:{unixSeconds:number;exportDate:string},rebuildEditable?:boolean,planeWriter?:import('./source-plane-export').PlaneArchiveWriter):Uint8Array<ArrayBuffer>;
export function writeSparkProject(files:Record<string,Uint8Array>,modified:Map<string,number>,rootModified:number):Uint8Array<ArrayBuffer>;
export function writeIdenticalEffectProfiles(header:{files:{basic:string;pvr:string;etc:string;project:string}},editable:Uint8Array,members:Record<string,Uint8Array>,timestamp:number):Uint8Array<ArrayBuffer>;
export function writeEffectProfiles(header:{files:{basic:string;pvr:string;etc:string;project:string}},editable:Uint8Array,profiles:Record<'basic'|'etc'|'pvr',Record<string,Uint8Array>>,timestamp:number):Uint8Array<ArrayBuffer>;
export function omitProjectFiles(project:Uint8Array,names:ReadonlySet<string>):Uint8Array<ArrayBuffer>;
export function packRecoveredMembers(files:Record<string,Uint8Array>,compressed:boolean,timestamp:number):Uint8Array<ArrayBuffer>;
