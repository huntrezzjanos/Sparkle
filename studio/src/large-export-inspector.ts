import {getArchive,showFileSettings} from './native-file-settings';
import {browserProjectLimit,isLargeBrowserExport} from './platform';
import {downloadCopy} from './studio-save';
import './project-properties.css';
import './large-export-inspector.css';

/** Recover only the source member. The playback archive may exceed Studio's import limit. */
export function showExportRecovery(file:File,open:(project:File)=>Promise<boolean>){
  const large=isLargeBrowserExport(file);
  const dialog=document.createElement('dialog');
  dialog.className='large-export-inspector';
  const title=document.createElement('h2');
  title.id='large-export-title';title.textContent=file.name;
  dialog.setAttribute('aria-labelledby',title.id);
  const detail=document.createElement('p');
  detail.textContent='Looking for an editable project…';
  detail.setAttribute('role','status');
  const status=document.createElement('p');status.setAttribute('role','status');
  status.hidden=true;
  function report(message:string){
    status.hidden=false;status.textContent=message;
  }
  const launch=document.createElement('button');launch.type='button';launch.textContent='Open Project';
  launch.className='recover-open';
  const download=document.createElement('button');download.type='button';download.textContent='Download .arprojpkg';
  download.hidden=launch.hidden=true;
  const close=document.createElement('button');close.type='button';close.textContent='Close';
  close.onclick=()=>dialog.close();
  const content=document.createElement('div');content.className='large-export-content';
  const footer=document.createElement('footer');footer.append(close,download,launch);
  dialog.append(title,detail,status);
  if(large){
    const summary=document.createElement('p');
    summary.textContent='Read-only export settings. This file exceeds the 64 MiB editor import limit.';
    dialog.append(summary,content);
    showFileSettings(content,undefined,file);
  }
  dialog.append(footer);
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
  void getArchive(file).then(archive=>{
    if(!dialog.open)return;
    const source=archive.project();
    if(!source){
      detail.textContent='This export does not include an editable project. You can still try opening the effect in the Viewer.';
      return;
    }
    const fits=source.size<=browserProjectLimit;
    const size=source.size<1048576?Math.ceil(source.size/1024)+' KiB':(source.size/1048576).toFixed(1)+' MiB';
    detail.textContent=source.name+' · '+size;
    report(fits?'Open a separate copy of the original project or download it with its bundled assets.':
      'This project exceeds the 64 MiB editor limit. You can download the original package.');
    download.hidden=false;launch.hidden=!fits;
    let project:File|undefined;
    async function recover(edit:boolean){
      if(launch.disabled||!source)return;
      launch.disabled=download.disabled=true;
      report('Checking the project package…');
      try{
        project??=await source.read();
        if(!dialog.open)return;
        if(!edit){
          downloadCopy(project);report('Download started for '+project.name);return;
        }
        report('Opening the project…');
        close.disabled=true;
        dialog.oncancel=event=>event.preventDefault();
        if(await open(project))dialog.close();
        else report('The current workspace was kept open.');
      }catch(error){
        report(error instanceof Error?error.message:String(error));
      }finally{
        dialog.oncancel=null;
        close.disabled=launch.disabled=download.disabled=false;
      }
    }
    launch.onclick=()=>void recover(true);
    download.onclick=()=>void recover(false);
  }).catch(error=>{detail.textContent=error instanceof Error?error.message:String(error);});
}
