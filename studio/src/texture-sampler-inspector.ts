import {inspectorRow,inspectorSection,type SourceEdit,type SourceFields} from './source-inspector-fields';

const filterNames=['nearest','bilinear','bilinear_mipmap','trilinear'];
const filterLabels=['Nearest','Bilinear','Bilinear + Mipmap','Trilinear'];
const wrapNames=['clamp','repeat','mirror'];
const wrapLabels=['Clamp','Repeat','Mirror'];

export function renderTextureSampler(host:HTMLElement,fields:SourceFields,edit:SourceEdit){
  function select(parent:HTMLElement,title:string,key:string,names:string[],labels:string[]){
    const value=fields[key];
    const index=typeof value==='number'?value:names.indexOf(value==='bilinear+mipmap'?'bilinear_mipmap':String(value));
    if(!Number.isInteger(index)||index<0||index>=names.length)return;
    const input=document.createElement('select');
    for(const [i,label] of labels.entries())input.add(new Option(label,String(i)));
    input.value=String(index);
    input.onchange=()=>{
      const ordinal=input.selectedIndex;
      if(ordinal>=0)edit({[key]:typeof value==='number'?ordinal:names[ordinal]});
    };
    inspectorRow(parent,title,input);
  }
  if(fields.filter!==undefined){
    select(inspectorSection(host,'Sampling'),'Texture filtering','filter',filterNames,filterLabels);
  }
  if(fields.uWrapMode!==undefined||fields.vWrapMode!==undefined){
    const section=inspectorSection(host,'Tiling Mode');
    select(section,'U Tiling Mode','uWrapMode',wrapNames,wrapLabels);
    select(section,'V Tiling Mode','vWrapMode',wrapNames,wrapLabels);
  }
}
