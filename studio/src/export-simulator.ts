import type {CompatibilityCore,Project} from './core';
import type {ViewerImport} from './export-playback';
import type {RecoveredEffects} from './recovered-effect';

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

  async scene(core:CompatibilityCore,project:Project,recovered?:RecoveredEffects):Promise<SimulatorScene>{
    const editable:SimulatorScene={project,source:'editable',detail:'Editable scene'};
    const fallback=(error:unknown):SimulatorScene=>({...editable,detail:'Editable scene · '+(error instanceof Error?error.message:String(error))});
    const warp=!project.preview.compiled_document&&project.package&&project.source_extension!=='arexport'&&
      project.versions.length===1&&(project.versions[0]===133||
        project.versions[0]===135&&project.nodes.some(n=>n.model==='block_scene_object_model'));
    const sequence=!project.preview.compiled_document&&project.package&&project.source_extension==='arprojpkg'&&
      project.versions.length===1&&project.versions[0]===171&&project.nodes.some(n=>n.model==='sequenceTexture');
    const activeBlocks=!project.preview.compiled_document&&project.package&&project.source_extension==='arprojpkg'&&
      project.versions.length===1&&[171,178].includes(project.versions[0])&&
      project.nodes.some(n=>n.model==='block_scene_model')&&project.nodes.some(n=>n.model==='consumer_patch_model');
    const fromSource=async()=>{
      if(activeBlocks){
        // Rebuild from this edit only. Never encode mobile textures for the
        // simulator or replace the editable scene tree with the device scene.
        const {compileMakeupBlocks}=await import('./makeup-export');
        const output=await compileMakeupBlocks(core,project,true);
        if(output)return this.read(core,project,new File([output.bytes as BlobPart],'simulation.arexport'));
      }
      if(sequence){
        const {sequenceSimulator}=await import('./sequence-export');
        const file=await sequenceSimulator(core,project);
        if(file)return this.read(core,project,file);
      }
      if(!warp)return editable;
      if(project.versions[0]===133){
        const {simulateV133}=await import('./legacy-v133-export');
        return this.read(core,project,await simulateV133(core,core.exportNative(project)));
      }
      const output=await core.compileEffect(project);
      return this.read(core,project,new File([output.bytes as BlobPart],'simulation.arexport'));
    };
    if(recovered?.original(project)){
      if(this.edited?.project===project)return this.edited.scene;
      // Keep the hierarchy editable. Only the phone preview uses the linked
      // playback profile, and only when it accounts for the current edit.
      const scene=recovered.simulation(core,project).then(async file=>{
        if(!file)return fromSource();
        const result=await this.read(core,project,file);
        return result.source==='compiled'?{...result,detail:'Recovered project · '+result.detail}:editable;
      }).catch(fallback);
      this.edited={project,scene};
      return scene;
    }
    if(warp||sequence||activeBlocks){
      if(this.edited?.project===project)return this.edited.scene;
      const scene=fromSource().catch(fallback);
      this.edited={project,scene};
      return scene;
    }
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

