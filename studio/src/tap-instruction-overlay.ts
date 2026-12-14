import type {Project} from './core';
import {TapInstruction} from './tap-instruction';
import {sourceCameraInstruction} from './camera-instruction';
import type {CameraSide} from './source-camera-visibility';
import './tap-instruction.css';

export class TapInstructionOverlay {
  readonly element=document.createElement('span');
  private project?:Project;
  private instruction?:TapInstruction;
  private cameraInstruction?:ReturnType<typeof sourceCameraInstruction>;
  private side:CameraSide='front';
  private presented=false;
  private start=performance.now();
  constructor(){
    this.element.className='spark-instruction';
    this.element.setAttribute('role','status');
    this.element.hidden=true;
  }
  setPresentation(enabled:boolean){
    if(this.presented===enabled)return;
    this.presented=enabled;
    if(enabled)this.readProject();
    else this.render();
  }
  load(project:Project){
    if(this.project===project)return;
    this.project=project;
    if(this.presented)this.readProject();
  }
  private readProject(){
    this.cameraInstruction=this.project&&sourceCameraInstruction(this.project);
    this.instruction=this.project&&!this.cameraInstruction?TapInstruction.from(this.project):undefined;
    this.reset();
  }
  tap(){
    if(!this.instruction?.tap())return false;
    this.render(this.instruction.label,this.instruction.visible);
    return true;
  }
  reset(){
    this.start=performance.now();
    this.cameraInstruction?.reset();
    this.instruction?.reset();
    this.sample(0);
  }
  setCameraSide(side:CameraSide,seconds?:number){
    if(this.side===side)return;
    this.side=side;
    this.sample(seconds);
  }
  sample(seconds=(performance.now()-this.start)/1000){
    if(!this.presented)return;
    if(this.cameraInstruction){
      const {label,visible}=this.cameraInstruction.sample(seconds,this.side);
      this.render(label,visible);
    }else if(this.instruction){
      this.instruction.sample(seconds);
      this.render(this.instruction.label,this.instruction.visible);
    }else this.render();
  }
  private render(label='',visible=false){
    const hidden=!this.presented||!visible;
    if(this.element.hidden!==hidden)this.element.hidden=hidden;
    if(this.element.textContent!==label)this.element.textContent=label;
  }
}
