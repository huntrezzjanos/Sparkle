import * as THREE from 'three';
import type {Project} from './core';
import type {SourceLayout} from './native-layout-tree';
import {resolveDynamicText} from './native-dynamic-text';
import {defaultFontIdentity,projectFonts,stockFonts,studioFontFamily} from './stock-fonts';
function wrappedLines(text:string,width:number,measure:(s:string)=>number){
  const output:string[]=[];
  for(const paragraph of text.split(/\r?\n/)){
    let line='';
    for(const word of paragraph.split(/(\s+)/)){
      if(!word)continue;
      if(line&&measure(line+word)>width){
        if(word.trim()){output.push(line.trimEnd());line='';}else{continue;}
      }
      for(const letter of word){
        if(line&&measure(line+letter)>width){output.push(line.trimEnd());line='';}
        if(letter.trim()||line)line+=letter;
      }
    }
    output.push(line.trimEnd());
  }
  return output;
}
export function drawSourceText(project:Project,layout:SourceLayout){
  const fields=layout.data,canvas=document.createElement('canvas');
  // Bounding the raster scale preserves the original logical layout for large
  // documents while keeping the browser texture within a portable GPU size.
  const width=Math.max(1,layout.layout.width),height=Math.max(1,layout.layout.height);
  const scale=Math.min(2,2048/width,2048/height);
  canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
  const ctx=canvas.getContext('2d')!;
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;
  const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
  const font=projectFonts(project,layout.node).find(n=>n.identifier===fields.fontIdentifier);
  const identity=font?JSON.parse(font.properties_json).fontIdentity:undefined;
  const stock=stockFonts.get(identity??(font?undefined:defaultFontIdentity));
  const paint=(fontName:string,text:string)=>{
    ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,width,height);
    const color=Number(fields.color??0xff000000)>>>0;
    ctx.fillStyle='rgba('+((color>>>16)&255)+','+((color>>>8)&255)+','+(color&255)+','+(color>>>24)/255+')';
    let size=Math.max(1,Number(fields.fontSize)||40);
    const max=fields.maxLines>0?Math.floor(fields.maxLines):Infinity;
    const h=fields.horizontalTextAlignment,v=fields.verticalTextAlignment,letterSpacing=Number(fields.letterSpacing)||0;
    let lines:string[]=[],lineHeight=size;
    const measure=(line:string)=>ctx.measureText(line).width+Math.max(0,Array.from(line).length-1)*letterSpacing;
    function layoutLines(){
      ctx.font=size+'px "'+fontName.replace(/["\\]/g,'')+'", sans-serif';
      lineHeight=size*(1+(Number(fields.lineSpacing)||0)/100);
      lines=wrappedLines(text,width,measure);
    }
    layoutLines();
    if(fields.scaleToFit)while(size>1&&(lines.length>max||size+Math.max(0,lines.length-1)*lineHeight>height)){size--;layoutLines();}
    lines=lines.slice(0,max);
    const measureGlyph=ctx.measureText('Mg'),ascent=measureGlyph.fontBoundingBoxAscent??size*.8,descent=measureGlyph.fontBoundingBoxDescent??size*.2;
    const block=ascent+descent+Math.max(0,lines.length-1)*lineHeight;
    let baseline=(v===2||v==='bottom'?height-block:v===1||v==='center'?(height-block)/2:0)+ascent;
    for(const line of lines){
      const lineWidth=measure(line);
      let x=h===2||h==='right'?width-lineWidth:h===1||h==='center'?(width-lineWidth)/2:0;
      if(!letterSpacing)ctx.fillText(line,x,baseline);else for(const ch of line){
        ctx.fillText(ch,x,baseline);x+=ctx.measureText(ch).width+letterSpacing;
      }
      baseline+=lineHeight;
    }
    texture.needsUpdate=true;
  };
  let family='',lastText:string|undefined,lastSecond=-1;
  const update=()=>{
    if(!family)return;
    const second=Math.floor(Date.now()/1000);if(lastSecond===second)return;lastSecond=second;
    const source=String(fields.text??''),text=fields.isDynamicText?resolveDynamicText(source):source;
    if(text!==lastText){paint(family,text);lastText=text;}
  };
  const ready=(stock?studioFontFamily(stock):Promise.resolve(font?.name||'sans-serif')).then(result=>{family=result;update();});
  return {material,texture,ready,update:fields.isDynamicText?update:undefined};
}
