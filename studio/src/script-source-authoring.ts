import {unzipSync,zipSync} from 'fflate';
import {md5} from '@noble/hashes/legacy';
import {bytesToHex} from '@noble/hashes/utils';
import type {CompatibilityCore,Project,SceneNode} from './core';

const encoder=new TextEncoder();
const decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
type ScriptLocation={locator:string;archivePath:string;source:string};

function assetLocator(node:SceneNode):string{
  if(node.model!=='script')throw new Error('Select a JavaScript or TypeScript script asset.');
  const properties=JSON.parse(node.properties_json) as Record<string,unknown>;
  const reference=properties.referenceLocator&&typeof properties.referenceLocator==='object'
    ?(properties.referenceLocator as Record<string,unknown>).path:undefined;
  const locator=typeof properties.assetLocator==='string'?properties.assetLocator:reference;
  if(typeof locator!=='string'||!/^.+\.(?:js|ts)$/i.test(locator))throw new Error('The selected script does not have a JavaScript or TypeScript source path.');
  if(locator.replaceAll('\\','/').split('/').some(part=>part==='..'))throw new Error('The script source path leaves its project folder.');
  return locator;
}

export function readScriptSource(core:CompatibilityCore,project:Project,node:SceneNode):ScriptLocation{
  const locator=assetLocator(node);
  if(!project.package)throw new Error('This script refers to an external file. Open or attach its project folder to include the source before editing it.');
  const entry=core.packageAssets(project.package,[locator])[locator];
  if(!entry||typeof entry.data_hex!=='string'||!/^(?:[0-9a-f]{2})*$/i.test(entry.data_hex))throw new Error('The script source file is not present in the opened project package.');
  const bytes=new Uint8Array(entry.data_hex.length/2);
  for(let index=0;index<bytes.length;index++)bytes[index]=Number.parseInt(entry.data_hex.slice(index*2,index*2+2),16);
  return {locator,archivePath:entry.path,source:decoder.decode(bytes)};
}

function packagePath(files:Record<string,Uint8Array>,location:ScriptLocation):string{
  if(Object.hasOwn(files,location.archivePath))return location.archivePath;
  const suffix='/'+location.locator.replaceAll('\\','/').replace(/^\//,'');
  const candidates=Object.keys(files).filter(path=>path.replaceAll('\\','/').endsWith(suffix));
  if(candidates.length!==1)throw new Error('The saved package does not contain one unambiguous copy of '+location.locator+'.');
  return candidates[0];
}

/** Replace only the selected packaged script, preserving the full native project tree. */
export function saveScriptSource(core:CompatibilityCore,project:Project,node:SceneNode,source:string):Project{
  const location=readScriptSource(core,project,node),bytes=encoder.encode(source);
  const changed=core.edit(project,node.id,JSON.stringify({assetDataHash:bytesToHex(md5(bytes))}));
  const native=core.exportNative(changed);
  if(native.extension!=='arprojpkg')throw new Error('The script and its source must be in a packaged .arprojpkg before editing. Attach the project folder or save a project copy first.');
  const files=unzipSync(native.bytes),target=packagePath(files,location);
  files[target]=bytes;
  const saved=core.import(zipSync(files,{level:6}),project.name+'.arprojpkg');
  saved.name=project.name;
  const savedNode=saved.nodes.find(item=>item.model==='script'&&item.identifier===node.identifier);
  if(!savedNode)throw new Error('The edited script could not be found after reopening the native package.');
  if(readScriptSource(core,saved,savedNode).source!==source)throw new Error('The edited script source did not survive native package reopen.');
  return saved;
}
