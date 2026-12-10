import {unzipSync} from 'fflate';
import {projectRoots} from './project-folder';

const mib=1024*1024;
const ignored=new Set(['.git','.svn','node_modules','__macosx']);
const directory=(name:string)=>name.slice(0,name.lastIndexOf('/')+1);

/** Represent a desktop project folder ZIP as the same relative File tree
 * supplied by a directory picker. A wrapper folder is optional. */
export function readProjectZip(bytes:Uint8Array,modified:number):File[]{
  if(bytes.byteLength>64*mib)throw Error('The ZIP exceeds the 64 MiB packed project limit.');
  let expanded=0;
  const names=new Map<string,string>(),paths=new Set<string>();
  const members=unzipSync(bytes,{filter:member=>{
    const name=member.name.replaceAll('\\','/');
    if(name.endsWith('/'))return false;
    const parts=name.split('/'),leaf=parts.at(-1)!;
    if(name.includes(':')||name.includes('\0')||parts.some(p=>!p||p==='.'||p==='..'))throw Error('The ZIP has an invalid project path.');
    if(parts.some(p=>ignored.has(p.toLowerCase()))||leaf==='.DS_Store'||leaf.startsWith('._'))return false;
    if(paths.has(name))throw Error('The ZIP contains the same project path twice: '+name);
    paths.add(name);names.set(member.name,name);
    expanded+=member.originalSize;
    if(expanded>64*mib)throw Error('The ZIP expands beyond the 64 MiB project limit.');
    return true;
  }});
  const files=Object.entries(members).map(([key,data])=>{
    const name=names.get(key)!;
    const file=new File([data.slice().buffer],name.split('/').at(-1)!,{lastModified:modified});
    Object.defineProperty(file,'webkitRelativePath',{value:'Project/'+name});
    return file;
  });
  if(!projectRoots(files).length)throw Error('This ZIP contains no .arproj project. Choose a ZIP of the original Spark project folder.');
  return files;
}

/** A single project keeps every file below its root, including the artist's
 * own notes. A collection of projects uses the existing project chooser. */
export async function singleZippedProject(files:File[],modified:number){
  const roots=projectRoots(files);
  if(roots.length!==1)return;
  const root=roots[0],base=directory(root.webkitRelativePath);
  const pack:Record<string,Uint8Array>=Object.create(null),times=new Map<string,number>();
  for(const file of files){
    if(!file.webkitRelativePath.startsWith(base))continue;
    const name=file.webkitRelativePath.slice(base.length);
    pack[name]=new Uint8Array(await file.arrayBuffer());times.set(name,file.lastModified);
  }
  if(Object.keys(pack).length===1)return root;
  const {writeSparkProject}=await import('./spark-export-zip.mjs');
  const bytes=writeSparkProject(pack,times,modified);
  if(bytes.length>64*mib)throw Error('The selected project exceeds the 64 MiB packed project limit.');
  return new File([bytes],root.name.replace(/\.arproj$/i,'.arprojpkg'),{type:'application/zip',lastModified:modified});
}
