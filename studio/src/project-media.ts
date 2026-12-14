// Creators frequently store example videos and thumbnails beside the project.
// This check runs only after the compiler resolves all resources it consumes.
// Leave the opened files and ordinary Save output untouched. Do not ship
// unrelated camera footage in the editable copy inside a shared effect.
export function unreferencedMedia(names:string[],files:Record<string,Uint8Array>,root:unknown,includeUnusedTextures=false){
  const omitted=new Set<string>();
  if(!names.length)return omitted;
  const references=JSON.stringify(root).normalize('NFC').toLowerCase();
  for(const path of names){
    const name=path.normalize('NFC').toLowerCase();
    const inTextures=includeUnusedTextures&&/^textures\/[^./\\:\x00-\x1f][^/\\:\x00-\x1f]*\.(?:png|jpe?g)$/.test(name);
    const leaf=inTextures?name.slice('textures/'.length):name;
    if(!/^[^/\\:\x00-\x1f]+\.(mov|mp4|jpg|jpeg|png)$/i.test(leaf)||leaf.startsWith('.')||
        references.includes(leaf)||references.includes(encodeURIComponent(leaf).toLowerCase()))continue;
    const b=files[path];
    if(!b||b.byteLength<12)continue;
    if(/\.(mov|mp4)$/.test(name)){
      if(String.fromCharCode(b[4],b[5],b[6],b[7])!=='ftyp')continue;
    }else if(name.endsWith('.png')){
      if(![137,80,78,71,13,10,26,10].every((n,i)=>n===b[i]))continue;
    }else if(b[0]!==255||b[1]!==216||b[2]!==255)continue;
    omitted.add(path);
  }
  return omitted;
}
