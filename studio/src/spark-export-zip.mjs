import {unzipSync} from 'fflate';
import deflater from 'pako/lib/deflate.js';

// The v178 Windows exporter stores the wrapper and deflates the playback ZIP
// with zlib level 6, window bits 15 and memory level 9. Keep the source
// project's compressed bytes intact inside the outer wrapper.
const table=Uint32Array.from({length:256},(_,i)=>{
  let crc=i;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);return crc;
});
function crc32(bytes){let crc=0xffffffff;for(const b of bytes)crc=(crc>>>8)^table[(crc^b)&255];return (crc^0xffffffff)>>>0;}
const decoder=new TextDecoder('utf-8',{fatal:true}),encoder=new TextEncoder();
function zipDates(bytes){
  const dates=new Map();
  if(bytes.length<22)return dates;
  const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  let tail=bytes.length-22;
  for(;tail>=Math.max(0,bytes.length-65557);tail--)if(data.getUint32(tail,true)===0x06054b50&&tail+22+data.getUint16(tail+20,true)===bytes.length)break;
  if(tail<0||data.getUint32(tail,true)!==0x06054b50)return dates;
  let p=data.getUint32(tail+16,true);const count=data.getUint16(tail+10,true);
  for(let i=0;i<count;i++){
    if(p+46>tail||data.getUint32(p,true)!==0x02014b50)throw Error('Invalid source ZIP directory.');
    const nameLength=data.getUint16(p+28,true),length=46+nameLength+data.getUint16(p+30,true)+data.getUint16(p+32,true);
    if(p+length>tail)throw Error('Invalid source ZIP filename.');
    const name=decoder.decode(bytes.subarray(p+46,p+46+nameLength));
    dates.set(name,{time:data.getUint16(p+12,true),date:data.getUint16(p+14,true)});p+=length;
  }
  return dates;
}
function dos(parts){
  const [y,m,d,h,i,s]=parts;
  if(!parts.every(Number.isInteger)||y<1980||y>2107||m<1||m>12||d<1||d>31||h<0||h>23||i<0||i>59||s<0||s>59)throw Error('Invalid Spark ZIP date.');
  return {time:(h<<11)|(i<<5)|(s>>1),date:((y-1980)<<9)|(m<<5)|d};
}
function comparePaths(left,right){
  // Windows Spark traverses a directory before its next sibling, using
  // case-insensitive ordering within each directory.
  const parts=name=>name.replace(/\/$/,'').toUpperCase().split('/');
  const a=parts(left),b=parts(right);
  for(let i=0;i<Math.min(a.length,b.length);i++){
    if(a[i]!==b[i])return a[i]<b[i]?-1:1;
  }
  return a.length-b.length||(left<right?-1:left>right?1:0);
}
function archive(files,method,getStamp){
  const entries=[],names=Object.keys(files).sort(comparePaths);
  let localSize=0,centralSize=0;
  for(const path of names){
    const bytes=files[path],name=encoder.encode(path),packed=method?deflater.deflateRaw(bytes,{level:6,memLevel:9,windowBits:15}):bytes;
    if(!name.length||name.length>65535||entries.length===65535)throw Error('Spark archive directory exceeds ZIP32 limits.');
    const utf8=name.some(b=>b>127),stamp=getStamp(path);
    entries.push({name,bytes,packed,crc:crc32(bytes),flags:utf8?2048:0,stamp,offset:localSize,attributes:path.endsWith('/')?0x41ff0000:0x81b60000});
    localSize+=30+name.length+packed.length;centralSize+=46+name.length;
  }
  const out=new Uint8Array(localSize+centralSize+22),writer=new DataView(out.buffer);
  function header(at,e){
    writer.setUint16(at,method?20:10,true);writer.setUint16(at+2,e.flags,true);writer.setUint16(at+4,method,true);
    writer.setUint16(at+6,e.stamp.time,true);writer.setUint16(at+8,e.stamp.date,true);writer.setUint32(at+10,e.crc,true);
    writer.setUint32(at+14,e.packed.length,true);writer.setUint32(at+18,e.bytes.length,true);writer.setUint16(at+22,e.name.length,true);
  }
  let dir=localSize;
  for(const e of entries){
    writer.setUint32(e.offset,0x04034b50,true);header(e.offset+4,e);out.set(e.name,e.offset+30);out.set(e.packed,e.offset+30+e.name.length);
    writer.setUint32(dir,0x02014b50,true);writer.setUint16(dir+4,0x033f,true);header(dir+6,e);
    writer.setUint32(dir+38,e.attributes,true);writer.setUint32(dir+42,e.offset,true);out.set(e.name,dir+46);dir+=46+e.name.length;
  }
  writer.setUint32(dir,0x06054b50,true);writer.setUint16(dir+8,entries.length,true);writer.setUint16(dir+10,entries.length,true);
  writer.setUint32(dir+12,centralSize,true);writer.setUint32(dir+16,localSize,true);return out;
}
function projectArchive(files,stamps,fallback){
  const entries=Object.assign(Object.create(null),files);
  for(const name of Object.keys(files)){
    for(let i=name.indexOf('/');i>=0;i=name.indexOf('/',i+1)){
      const folder=name.slice(0,i+1);
      if(!entries[folder])entries[folder]=new Uint8Array();
    }
  }
  return archive(entries,8,name=>stamps.get(name)??fallback);
}
function fileStamp(time){
  const date=new Date(time),year=date.getFullYear();
  if(!Number.isFinite(year)||year<1980)return dos([1980,1,1,0,0,0]);
  if(year>2107)return dos([2107,12,31,23,59,58]);
  return dos([year,date.getMonth()+1,date.getDate(),date.getHours(),date.getMinutes(),date.getSeconds()]);
}
export function writeSparkProject(files,modified,rootModified){
  const stamps=new Map();
  for(const [name,time] of modified)stamps.set(name,fileStamp(time));
  return projectArchive(files,stamps,fileStamp(rootModified));
}
export function omitProjectFiles(project,names){
  const files=unzipSync(project),stamps=zipDates(project);
  for(const name of names)delete files[name];
  return archive(files,8,name=>stamps.get(name));
}
/** Build all three profiles only after the source compiler has confirmed that
 * every emitted asset has identical native bytes for Basic, ETC and PVR. */
export function writeIdenticalEffectProfiles(header, editable, members, timestamp){
  return writeEffectProfiles(header,editable,{basic:members,etc:members,pvr:members},timestamp);
}
export function writeEffectProfiles(header,editable,profiles,timestamp){
  const stamp=fileStamp(timestamp);
  const members={[header.files.project]:editable,'export.json':encoder.encode(JSON.stringify(header))};
  const deviceArchives=new Map();
  for(const target of ['basic','etc','pvr']){
    const entries=profiles[target];
    if(!deviceArchives.has(entries))deviceArchives.set(entries,archive(entries,8,()=>stamp));
    members[header.files[target]]=deviceArchives.get(entries);
  }
  return archive(members,0,()=>stamp);
}
export function packRecoveredMembers(files,compressed,timestamp){
  const stamp=fileStamp(timestamp);
  return archive(files,compressed?8:0,()=>stamp);
}
function sourceStamps(project){
  const dates=zipDates(project),paths=new Map();
  // Folder input can have one embedded project archive with separate assets.
  const nestedName=[...dates.keys()].find(k=>k.endsWith('.arproj'));
  let nestedDates=new Map();
  if(nestedName){
    const nested=unzipSync(project,{filter:m=>m.name===nestedName})[nestedName];
    if(nested?.[0]===80&&nested[1]===75)nestedDates=zipDates(nested);
  }
  for(const index of [dates,nestedDates])for(const [name,stamp] of index){
    if(!name.endsWith('/'))paths.set(name,stamp);
  }
  return paths;
}
/** Input is a verified, freshly compiled Rust package. No reference export is used. */
export function writeSparkExport(compiled,assetSources,start,end,finishClock,rebuildEditable=false,planeWriter){
  const files=unzipSync(compiled),meta=JSON.parse(decoder.decode(files['export.json']));
  let editable=files[meta.files.project];
  const build=dos(start),finished=dos(end);
  if(planeWriter){
    if(planeWriter.source.extension==='arprojpkg')editable=planeWriter.source.bytes;
    else{
      const members=unzipSync(editable),names=Object.keys(members).filter(n=>n.endsWith('.arproj'));
      if(names.length!==1)throw Error('Generated package has no unique editable source.');
      members[names[0]]=planeWriter.source.bytes;
      editable=projectArchive(members,zipDates(editable),build);
    }
    files[meta.files.project]=editable;
  }
  if(rebuildEditable){
    editable=projectArchive(unzipSync(editable),zipDates(editable),build);
    files[meta.files.project]=editable;
  }
  const source=sourceStamps(editable);
  if(planeWriter?.capabilities){
    meta.capabilities=planeWriter.capabilities(meta.capabilities);
    files['export.json']=encoder.encode(JSON.stringify(meta));
  }
  if(finishClock){
    meta.exportUnixTimestamp=finishClock.unixSeconds;
    meta.exportDate=finishClock.exportDate;
    files['export.json']=encoder.encode(JSON.stringify(meta));
  }
  const names=[meta.files.basic,meta.files.pvr,meta.files.etc];
  const first=files[names[0]];
  function packProfile(bytes){
    const members=unzipSync(bytes);
    if(planeWriter)members['main.json']=planeWriter.playback(members['main.json']);
    if(planeWriter?.manifest)members['manifest.json']=planeWriter.manifest(members['manifest.json']);
    for(const [name,asset] of Object.entries(planeWriter?.assets??{})){
      const existing=members[name];
      if(existing&&(existing.length!==asset.data.length||!existing.every((b,i)=>b===asset.data[i])))throw Error('A native asset filename refers to two different resources.');
      members[name]=asset.data;
    }
    return archive(members,8,name=>{
      const path=assetSources[name]??planeWriter?.assets?.[name]?.locator;
      return path?(source.get(path)??source.get('internal/'+path)??build):build;
    });
  }
  const playback=packProfile(first);
  for(const name of names){
    const bytes=files[name];
    const same=bytes===first||(bytes.length===first.length&&bytes.every((value,i)=>value===first[i]));
    files[name]=same?playback:packProfile(bytes);
  }
  return archive(files,0,name=>name==='export.json'?finished:build);
}
