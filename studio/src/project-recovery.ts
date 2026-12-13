type OpenSource=(project:File,container:string)=>Promise<boolean>;

/** Keep the picker in the click handler, with the archive reader loaded on demand. */
export function recoverProject(open:OpenSource, onError:(message:string)=>void, original?:File){
  const inspect=async(file:File)=>{
    try{
      const {showExportRecovery}=await import('./large-export-inspector');
      showExportRecovery(file,source=>open(source,file.name));
    }catch(error){onError(error instanceof Error?error.message:String(error));}
  };
  if(original){void inspect(original);return;}
  const picker=document.createElement('input');
  picker.type='file';picker.accept='.arexport';picker.hidden=true;
  picker.onchange=()=>{
    const file=picker.files?.[0];
    picker.remove();
    if(file)void inspect(file);
  };
  picker.oncancel=()=>picker.remove();
  document.body.append(picker);
  picker.click();
}
