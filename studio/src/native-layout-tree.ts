import type {Project,SceneNode} from './core';
import {mainSourceScene} from './source-scene';
import {earlyScreenVersions} from './legacy-rectangle';
import type {ScreenRectangleLayout} from './screen-rectangle-layout';

export interface SourceLayout {canvas:SceneNode;node:SceneNode;data:Record<string,any>;layout:ScreenRectangleLayout;world:boolean}
type Box={left:number;top:number;width:number;height:number};
const types=new Set(['rectangle_model','two_d_stack_model','2_d_text_model']);
// The v66 rectangle often has no transform child. The renderer attaches
// these rows to the canvas using layout fields. Keep the same hierarchy in
// Scene and Layers instead of exposing those rows as unrelated Assets.
export function includeLayoutNodes(project:Project,scene:SceneNode[]){
  if(project.preview.compiled_document||!scene.length)return scene;
  const known=new Set(scene.map(n=>n.id));
  const extra:SceneNode[]=[];
  for(const {node,data} of sourceLayouts(project).values()){
    if(!node.parent||!known.has(node.parent)||known.has(node.id)||Object.hasOwn(data,'transform'))continue;
    known.add(node.id);extra.push(node);
  }
  if(!extra.length)return scene;
  // Project order retains the relative order of siblings even when only
  // some siblings are projected from the separate transform table.
  return project.nodes.filter(n=>known.has(n.id));
}
export function earlyScreenParent(project:Project,node:SceneNode){
  if(node.model!=='rectangle_model'||project.preview.compiled_document||project.versions.length!==1||!earlyScreenVersions.has(project.versions[0]))return;
  const parent=project.nodes.find(n=>n.id===node.parent&&n.document===node.document&&n.model==='composition_model');
  if(!parent)return;
  const d=JSON.parse(node.properties_json),c=JSON.parse(parent.properties_json);
  if(c.spaceMode===0&&c.sizingMode===0&&[d.scaleX,d.scaleY,d.rotation].every(Number.isFinite)&&
      [d.width,d.height,d.positionX,d.positionY].every(x=>x?.unit?.multiplier===1&&[10,20].includes(x.unit.unitBase)&&Number.isFinite(x.value)))return parent;
}
export function hasLayoutTransforms(project:Project,node:SceneNode){
  if(!types.has(node.model))return false;
  if(earlyScreenParent(project,node))return true;
  const scope=mainSourceScene(project);
  return !!scope&&(scope.version===171||scope.version===181)&&scope.scene.document===node.document&&node.pointer.startsWith(scope.scene.pointer+'/children/');
}
export function hasScreenContent(project:Project):boolean{
  return project.preview.nodes.some(node=>project.preview.compiled_document
    ?node.model==='image':types.has(node.model));
}
const number=(value:unknown,otherwise=0)=>typeof value==='number'&&Number.isFinite(value)?value:otherwise;
export function layoutLength(value:any,extent:number,otherwise=0){
  if(typeof value==='number')return number(value,otherwise);
  if(!value||!Number.isFinite(value.value)||!value.unit)return otherwise;
  const unit=value.unit.unitBase,amount=value.value*number(value.unit.multiplier,1);
  return unit===20?extent*amount/100:unit===10?amount:otherwise;
}
function enumIndex(value:unknown,names:string[],fallback=0){
  if(typeof value==='number'&&value>=0&&value<names.length)return value;
  const i=names.indexOf(String(value));return i<0?fallback:i;
}
function childBox(d:Record<string,any>,p:Box):Box{
  let width=d.usesFlexibleWidth&&d.width?.unit?.unitBase!==20?p.width:layoutLength(d.width,p.width);
  let height=d.usesFlexibleHeight&&d.height?.unit?.unitBase!==20?p.height:layoutLength(d.height,p.height);
  const l=layoutLength(d.pinnedLeftValue,p.width),r=layoutLength(d.pinnedRightValue,p.width);
  const t=layoutLength(d.pinnedTopValue,p.height),b=layoutLength(d.pinnedBottomValue,p.height);
  if(d.pinnedLeft&&d.pinnedRight)width=Math.max(0,p.width-l-r);
  if(d.pinnedTop&&d.pinnedBottom)height=Math.max(0,p.height-t-b);
  const x=layoutLength(d.positionX,p.width),y=layoutLength(d.positionY,p.height);
  const h=enumIndex(d.horizontalAlignment,['left','center','right'],1)/2,v=enumIndex(d.verticalAlignment,['top','center','bottom'],1)/2;
  return {left:p.left+x+(d.pinnedLeft?l:d.pinnedRight?p.width-width-r:(p.width-width)*h+layoutLength(d.pinnedHorizontalCenterValue,p.width)),
    top:p.top+y+(d.pinnedTop?t:d.pinnedBottom?p.height-height-b:(p.height-height)*v+layoutLength(d.pinnedVerticalCenterValue,p.height)),width,height};
}
function distribute(parent:Record<string,any>,outer:Box,boxes:Box[]){
  if(!boxes.length)return;
  const vertical=enumIndex(parent.direction,['horizontal','vertical'],1)===1;
  const top=layoutLength(parent.paddingTop,outer.height),left=layoutLength(parent.paddingLeft,outer.width);
  const width=Math.max(0,outer.width-left-layoutLength(parent.paddingRight,outer.width));
  const height=Math.max(0,outer.height-top-layoutLength(parent.paddingBottom,outer.height));
  const mode=enumIndex(parent.childDistribute,['start','center','end','space_between','space_around','space_evenly']);
  const count=boxes.length,main=vertical?height:width,cross=vertical?width:height;
  const offset=enumIndex(parent.childAlignment,['start','center','end'])/2;
  let gap=mode<3?layoutLength(parent.gap,main):0;
  const free=main-boxes.reduce((s,b)=>s+(vertical?b.height:b.width),0)-gap*(count-1);
  let pos=mode===1?free/2:mode===2?free:0;
  if(free>0&&mode===3&&count>1)gap=free/(count-1);
  if(free>0&&mode===4){gap=free/count;pos=gap/2;}
  if(free>0&&mode===5){gap=free/(count+1);pos=gap;}
  for(const box of boxes){
    const across=(cross-(vertical?box.width:box.height))*offset;
    box.left=outer.left+left+(vertical?across:pos);box.top=outer.top+top+(vertical?pos:across);
    pos+=(vertical?box.height:box.width)+gap;
  }
}
const cache=new WeakMap<Project,Map<string,SourceLayout>>();
export function sourceLayouts(project:Project):Map<string,SourceLayout>{
  const old=cache.get(project);if(old)return old;
  const result=new Map<string,SourceLayout>();cache.set(project,result);
  const children=new Map<string,SceneNode[]>();
  for(const n of project.nodes)if(n.parent&&types.has(n.model)){
    const siblings=children.get(n.parent)??[];siblings.push(n);children.set(n.parent,siblings);
  }
  for(const canvas of project.nodes.filter(n=>n.model==='composition_model')){
    const config=JSON.parse(canvas.properties_json),base:Box={left:0,top:0,width:number(config.width),height:number(config.height)};
    if(base.width<=0||base.height<=0)continue;
    const world=config.spaceMode===1||config.spaceMode==='world_space';
    function descend(parent:SceneNode,p:Box,d:Record<string,any>){
      const nodes=children.get(parent.id)??[];
      const fields=nodes.map(n=>JSON.parse(n.properties_json)),boxes=fields.map(v=>childBox(v,p));
      if(parent.model==='two_d_stack_model')distribute(d,p,boxes);
      nodes.forEach((node,i)=>{
        const box=boxes[i];
        result.set(node.id,{canvas,node,data:fields[i],world,layout:{canvasWidth:base.width,canvasHeight:base.height,
          width:box.width,height:box.height,x:box.left+box.width/2-base.width/2,y:base.height/2-box.top-box.height/2}});
        descend(node,box,fields[i]);
      });
    }
    descend(canvas,base,config);
  }
  return result;
}
