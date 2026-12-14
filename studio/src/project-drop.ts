type DroppedProject = {file:File} | {folder:File[]};

/** Capture file handles during the drop event. Browsers clear DataTransfer
 * once the handler yields, even if directory enumeration is still in flight. */
export async function readDroppedProject(transfer:DataTransfer):Promise<DroppedProject> {
  const items = Array.from(transfer.items).filter(item => item.kind === 'file');
  const files = Array.from(transfer.files);
  if (Math.max(items.length, files.length) !== 1) {
    throw Error('Drop one project file or its containing folder.');
  }
  const entry = items[0]?.webkitGetAsEntry?.();
  if (!entry?.isDirectory) {
    const file = files[0] ?? items[0]?.getAsFile();
    if (!file || !/\.(arproj(?:pkg)?|arexport|arfx|json|zip)$/i.test(file.name)) {
      throw Error('Choose a Spark project, export, or project folder.');
    }
    return {file};
  }
  const folder:File[] = [];
  const pending = [entry];
  while (pending.length) {
    const next = pending.pop()!;
    if (next.isDirectory) {
      if (['.git','.svn','node_modules','__macosx'].includes(next.name.toLowerCase())) continue;
      const reader = (next as FileSystemDirectoryEntry).createReader();
      // Chromium returns batches. Stopping after the first silently drops assets.
      while (true) {
        const batch = await new Promise<FileSystemEntry[]>((resolve,reject) => reader.readEntries(resolve,reject));
        if (!batch.length) break;
        for (const child of batch) pending.push(child);
      }
    } else if (next.isFile) {
      const file = await new Promise<File>((resolve,reject) => (next as FileSystemFileEntry).file(resolve,reject));
      Object.defineProperty(file,'webkitRelativePath',{value:next.fullPath.replace(/^\//,'')});
      folder.push(file);
    }
  }
  return {folder};
}
