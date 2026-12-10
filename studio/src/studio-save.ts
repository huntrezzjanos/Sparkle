import type {NativeSparkExport} from './core';

export const workspaceExtension = 'sparkrevival.json';

export function filenameStem(name: string, extension: string): string {
  const suffix = '.' + extension;
  return name.toLowerCase().endsWith(suffix) ? name.slice(0, -suffix.length) : name;
}

export function suggestedStem(name: string): string {
  return name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-').trim().replace(/[. ]+$/g, '') || 'Untitled';
}

export function sparkExportFile(name: string, exported: NativeSparkExport): File {
  // Some native .arproj files are ZIPs; use the bytes to select their MIME type.
  const zip = exported.bytes[0] === 0x50 && exported.bytes[1] === 0x4b;
  return new File([exported.bytes.slice().buffer], suggestedStem(name) + '.' + exported.extension, {
    type: zip ? 'application/zip' : 'application/json'
  });
}

export function downloadCopy(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
}

export function chooseSaveName(stem: string, extension: string): Promise<string | undefined> {
  const dialog = document.querySelector<HTMLDialogElement>('#save-as-dialog')!;
  const name = dialog.querySelector<HTMLInputElement>('input')!;
  const suffix = dialog.querySelector<HTMLElement>('[data-extension]')!;
  const before = document.activeElement;
  name.value = suggestedStem(stem);
  name.setCustomValidity('');
  suffix.textContent = '.' + extension;
  dialog.returnValue = '';
  name.oninput = () => name.setCustomValidity('');
  dialog.querySelector('form')!.onsubmit = event => {
    if ((event.submitter as HTMLButtonElement | null)?.value !== 'save') return;
    const value = filenameStem(name.value.trim(), extension);
    if (!value || value !== suggestedStem(value) || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(value)) {
      event.preventDefault();
      name.setCustomValidity('Enter a valid file name.');
      name.reportValidity();
    }
  };
  return new Promise(resolve => {
    dialog.addEventListener('close', () => {
      if (before instanceof HTMLElement && before.isConnected) before.focus({preventScroll:true});
      resolve(dialog.returnValue === 'save' ? filenameStem(name.value.trim(), extension) : undefined);
    }, {once:true});
    dialog.showModal();
    name.focus();
    name.select();
  });
}
