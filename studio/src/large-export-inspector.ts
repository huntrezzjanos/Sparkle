import {showFileSettings} from './native-file-settings';
import './project-properties.css';
import './large-export-inspector.css';

/** A large export can be inspected independently of the open editing document. */
export function showLargeExportSettings(file:File){
  const dialog=document.createElement('dialog');
  dialog.className='large-export-inspector';
  const title=document.createElement('h2');
  title.id='large-export-title';title.textContent=file.name;
  dialog.setAttribute('aria-labelledby',title.id);
  const detail=document.createElement('p');
  detail.textContent='Read-only export settings. This file exceeds the 64 MiB editor import limit.';
  const close=document.createElement('button');close.type='button';close.textContent='Close';
  close.onclick=()=>dialog.close();
  const content=document.createElement('div');content.className='large-export-content';
  const footer=document.createElement('footer');footer.append(close);
  dialog.append(title,detail,content,footer);
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);
  showFileSettings(content,undefined,file);
  dialog.showModal();
}
