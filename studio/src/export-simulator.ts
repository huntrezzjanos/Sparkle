import type {CompatibilityCore,Project} from './core';
import type {ViewerImport} from './export-playback';

export interface SimulatorScene {
  project:Project;
  member?:string;
  source:'compiled'|'editable';
  detail:string;
  externalMeshes?:ViewerImport['externalMeshes'];
}

/** Selection and undo can reuse a preview. Two edits of the same original file
 * must each render their own exported bytes. */
export class ExportSimulator {
  private cached?:{sha:string;scene:Promise<SimulatorScene>};
  private edited?:{project:Project;scene:Promise<SimulatorScene>};
  private original?:{sha:string;file:File};

  setInput(project:Project,file?:File){
    this.cached=undefined;
    this.edited=undefined;
    this.original=file&&/\.arexport$/i.test(file.name)?{sha:project.source_sha256,file}:undefined;
  }

  originalFile(project:Project){
    return this.original?.sha===project.source_sha256?this.original.file:undefined;
  }

  async scene(core:CompatibilityCore,project:Project):Promise<SimulatorScene>{
    const editable:SimulatorScene={project,source:'editable',detail:'Editable scene'};
    const fallback=(error:unknown):SimulatorScene=>({...editable,detail:'Editable scene · '+(error instanceof Error?error.message:String(error))});
    if(!project.package?.source_member||project.source_extension!=='arexport'){
      return project.preview.compiled_document?{project,source:'compiled',detail:'Compiled playback'}:editable;
    }
    if(project.edits.length||Object.keys(project.package.added_files??{}).length){
      if(this.edited?.project===project)return this.edited.scene;
      const scene=this.read(core,project).catch(fallback);
      this.edited={project,scene};
      return scene;
    }
    if(this.cached?.sha===project.source_sha256)return this.cached.scene;
    const original=this.original?.sha===project.source_sha256?this.original.file:undefined;
    const pending=this.read(core,project,original).catch((error:unknown)=>{
      if(this.cached?.scene===pending)this.cached=undefined;
      return fallback(error);
    });
    this.cached={sha:project.source_sha256,scene:pending};
    return pending;
  }

  private async read(core:CompatibilityCore,project:Project,original?:File):Promise<SimulatorScene>{
    const {openViewerFile}=await import('./export-playback');
    const file=original??new File([core.exportNative(project).bytes as BlobPart],'effect.arexport');
    const result=await openViewerFile(core,file,()=>{});
    if(result.source==='editable'){
      return {source:'editable',project,detail:'Editable scene · '+(result.fallback??'This export has no compiled playback')};
    }
    const omitted=result.omitted.length;
    return {source:'compiled',project:result.project,member:result.member,externalMeshes:result.externalMeshes,
      detail:'Compiled playback · '+result.member+(omitted?' · '+omitted+' omitted resources':'')};
  }
}

