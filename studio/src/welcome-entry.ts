import {isLargeBrowserExport} from './platform';
import {recoverProject} from './project-recovery';
import {productName} from '../package.json';
import {openTemplate} from './studio-templates';
import {showStudioWelcome} from './studio-welcome';
import {readDroppedProject} from './project-drop';
import {listRecentProjects, readRecentProject, type RecentProject} from './welcome-recent';

type WelcomeInput={file:File;name?:string;parentPath?:string;original?:File}|{folder:File[]};

export function openWelcome(): void {
  const app = document.querySelector<HTMLElement>('#app')!;
  const host = document.createElement('div');
  const picker = document.createElement('input');
  picker.type = 'file';
  picker.accept = '.arproj,.arprojpkg,.arexport,.arfx,.json,.zip';
  picker.id = 'welcome-project-file';
  picker.hidden = true;
  const folderPicker=document.createElement('input');
  folderPicker.type='file';folderPicker.id='welcome-project-folder';folderPicker.hidden=true;
  const supportsFolders='webkitdirectory' in folderPicker;
  if(supportsFolders)folderPicker.webkitdirectory=true;
  document.body.append(host, picker,folderPicker);
  app.hidden = true;
  document.title = productName;
  let busy = false;
  let finished = false;
  let recent: RecentProject[] = [];

  const welcome = showStudioWelcome(host, {
    recent,
    create: () => { void enter(); },
    useTemplate: template => { void enter(() => openTemplate(template)); },
    open: () => { if (!busy) picker.click(); },
    openFolder: supportsFolders?()=>{if(!busy)folderPicker.click();}:undefined,
    recoverProject:()=>{if(!busy)recoverProject(openRecovered,welcome.setError);},
    openRecent: id => {
      const row = recent.find(item => item.id === id);
      if (row) void enter(async () => {
        const file = await readRecentProject(id);
        if (!file) throw Error('This project is no longer in this browser. Choose Open to select the file.');
        return {file, name:row.name, parentPath:row.parentPath};
      });
    },
  });

  picker.onchange = () => {
    const file = picker.files?.[0];
    picker.value = '';
    if (file) void enter(async () => ({file}));
  };
  host.addEventListener('dragover',event=>{
    if(!event.dataTransfer?.types.includes('Files'))return;
    event.preventDefault();
    event.dataTransfer.dropEffect=busy?'none':'copy';
  });
  host.addEventListener('drop',event=>{
    const transfer=event.dataTransfer;
    if(!transfer?.types.includes('Files'))return;
    event.preventDefault();
    void enter(()=>readDroppedProject(transfer));
  });
  folderPicker.onchange=()=>{
    const folder=Array.from(folderPicker.files??[]);
    folderPicker.value='';
    if(folder.length)void enter(async()=>({folder}));
  };

  // The panel can open files even when private browsing disables recent history.
  void listRecentProjects().then(rows => {
    if (!finished) { recent = rows; welcome.setRecent(rows); }
  }).catch(() => {});

  async function openRecovered(file:File,original:File){
    await enter(async()=>({file,parentPath:original.name,original}),true);
    return finished;
  }

  async function enter(input?: () => Promise<WelcomeInput>,fromRecovery=false): Promise<void> {
    if (busy || finished) return;
    busy = true;
    welcome.setError('');
    welcome.setBusy(true);
    try {
      const chosen = input && await input();
      if(chosen&&!('folder' in chosen)&&isLargeBrowserExport(chosen.file)){
        recoverProject(openRecovered,welcome.setError,chosen.file);return;
      }
      // Give WebGL real layout dimensions during initialization, while keeping
      // the Welcome controls in place until the selected action succeeds.
      app.style.visibility = 'hidden';
      app.inert = true;
      app.hidden = false;
      const studio = await import('./main');
      await studio.initializeStudio();
      if (chosen&&'folder' in chosen) {
        if(!await studio.openProjectFolder(chosen.folder))return;
      } else if(chosen && !await studio.openStudioFile(chosen.file,chosen.name,chosen.parentPath,chosen.original))return;
      finished = true;
      welcome.destroy();
      host.remove();
      picker.remove();
      folderPicker.remove();
      app.inert = false;
      app.style.removeProperty('visibility');
      studio.startRecording();
      document.title = studio.studioWindowTitle();
      app.querySelector<HTMLElement>('.spark-menu > .menu > button')?.focus({preventScroll:true});
    } catch (error) {
      if(fromRecovery)throw error;
      welcome.setError(error instanceof Error ? error.message : String(error));
    } finally {
      if(!finished){
        app.hidden=true;app.inert=false;app.style.removeProperty('visibility');
        document.title=productName;welcome.setBusy(false);
      }
      busy = false;
    }
  }
}

