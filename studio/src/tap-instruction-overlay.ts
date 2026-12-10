import type {Project} from './core';
import {TapInstruction} from './tap-instruction';
import './tap-instruction.css';

export class TapInstructionOverlay {
  readonly element=document.createElement('span');
  private project?:Project;
  private instruction?:TapInstruction;
  private presented=false;
  private start=performance.now();
  constructor(){
    this.element.className='spark-instruction';
    this.element.setAttribute('role','status');
    this.element.hidden=true;
  }
  setPresentation(enabled:boolean){this.presented=enabled;this.render();}
  load(project:Project){
    if(!this.presented||this.project===project)return;
    this.project=project;
    this.instruction=TapInstruction.from(project);
    this.reset();
  }
  tap(){
    if(!this.instruction)return false;
    this.instruction.tap();
    this.render();
    return true;
  }
  reset(){this.start=performance.now();this.instruction?.reset();this.render();}
  sample(seconds?:number){
    if(!this.instruction)return;
    const visible=this.instruction.visible;
    this.instruction.sample(seconds??(performance.now()-this.start)/1000);
    if(visible!==this.instruction.visible)this.render();
  }
  private render(){
    this.element.hidden=!this.presented||!this.instruction?.visible;
    this.element.textContent=this.instruction?.label??'';
  }
}
