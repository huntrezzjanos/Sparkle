import {ExtrudeGeometry, ShapeGeometry, ShapePath, type BufferGeometry, type Shape} from 'three';
import type {Project,SceneNode} from './core';
import type {TextFace} from './stock-text-outlines';
import {defaultFontIdentity,projectFonts,stockFonts} from './stock-fonts';
import face from './artwork/layout-controls/FacebookSans_A_Bd.outlines.json';

// The outlines are in original TrueType font units and include composite glyphs.
// The resource is loaded with this module only for scenes containing 3D Text.
interface Outlines {
  unitsPerEm:number; ascent:number; descent:number; lineGap:number; capHeight:number;
  characters:Record<string,string>; glyphs:Record<string,[number,Array<number|string>]>;
  kerningClasses:Record<string,number>; kerning:Record<string,number>[];
}
const outlines=face as unknown as Outlines;
const defaultFace:TextFace={...outlines,identity:defaultFontIdentity,
  glyph(char){const index=outlines.characters[char]??outlines.characters['\0'];const [advance,commands]=outlines.glyphs[index];return {index,advance,commands};},
  kern(left,right){const group=outlines.kerningClasses[left];return group===undefined?0:outlines.kerning[group][right]??0;}};
export const textSurfaces=['text_extrusion_front_model','text_extrusion_side_model','text_extrusion_back_model'] as const;

function letterShapes(commands:Array<string|number>,x:number,y:number,scale:number):Shape[]{
  const path=new ShapePath();
  let i=0;
  const nextX=()=>x+(commands[i++] as number)*scale;
  const nextY=()=>y+(commands[i++] as number)*scale;
  while(i<commands.length){
    switch(commands[i++]){
      case 'm': path.moveTo(nextX(),nextY());break;
      case 'l': path.lineTo(nextX(),nextY());break;
      case 'q': path.quadraticCurveTo(nextX(),nextY(),nextX(),nextY());break;
      case 'c': path.bezierCurveTo(nextX(),nextY(),nextX(),nextY(),nextX(),nextY());break;
      case 'z': path.currentPath?.closePath();break;
      default: throw Error('Invalid font outline.');
    }
  }
  return path.toShapes();
}

/** Three supplies one material group for both caps. Spark assigns each cap
 * and the side wall separately. Counter holes keep their side-wall material. */
function assignSurfaceGroups(geometry:BufferGeometry){
  const groups=geometry.groups.slice(),normals=geometry.getAttribute('normal');
  geometry.clearGroups();
  for(const g of groups){
    if(g.materialIndex===1){geometry.addGroup(g.start,g.count,1);continue;}
    let first=g.start,slot=normals.getZ(first)>0?0:2;
    for(let v=g.start+3;v<g.start+g.count;v+=3){
      const next=normals.getZ(v)>0?0:2;
      if(next!==slot){geometry.addGroup(first,v-first,slot);first=v;slot=next;}
    }
    if(g.count)geometry.addGroup(first,g.start+g.count-first,slot);
  }
}

function assignedFont(project:Project,node:SceneNode){
  const reference=JSON.parse(node.properties_json).fontIdentifier;
  const record=projectFonts(project,node).find(n=>n.identifier===reference&&n.model==='local_font_model');
  return record&&stockFonts.get(JSON.parse(record.properties_json).fontIdentity);
}
export async function loadSourceTextExtrusion(project:Project,node:SceneNode){
  const face=assignedFont(project,node);
  if(!face)throw Error('The assigned font outline is unavailable.');
  const font=face.identity===defaultFontIdentity?defaultFace:await (await import('./stock-text-outlines')).stockTextOutlines(face);
  return sourceTextExtrusion(project,node,font);
}
export function sourceTextExtrusion(project:Project,node:SceneNode,font=defaultFace){
  const fields=JSON.parse(node.properties_json);
  if(assignedFont(project,node)?.identity!==font.identity)throw Error('The assigned font outline is unavailable.');
  if(typeof fields.text!=='string'||fields.isDynamicText===true)throw Error('The text source is unavailable.');
  // The stock insert has no size field. Its on-face width in the v181 simulator
  // is consistent with the 40-unit text size used by the stock text tool.
  const size=fields.fontSize??40,depth=fields.depth??10,tracking=fields.letterSpacing??0,leading=fields.lineSpacing??0;
  if(![size,depth,tracking,leading].every(Number.isFinite)||size<=0||depth<0)throw Error('Invalid text size, depth or spacing.');
  const scale=size/font.unitsPerEm,lineAdvance=(font.ascent-font.descent+font.lineGap)*scale+leading;
  const lines=fields.text.replace(/\r\n?/g,'\n').split('\n'),shapes:Shape[]=[];
  let pathValues=0;
  for(let line=0;line<lines.length;line++){
    let x=0,previous:string|undefined;
    for(const char of lines[line]){
      const {index:key,advance,commands}=font.glyph(char);
      pathValues+=commands.length;
      if(pathValues>300000)throw Error('The text exceeds the preview geometry limit.');
      if(previous!==undefined)x+=font.kern(previous,key)*scale;
      if(commands.length)shapes.push(...letterShapes(commands,x,-line*lineAdvance,scale));
      x+=advance*scale+tracking;previous=key;
    }
  }
  if(!shapes.length)return;
  const geometry=depth===0?new ShapeGeometry(shapes,6):new ExtrudeGeometry(shapes,{depth,bevelEnabled:false,curveSegments:6});
  if(depth===0){geometry.clearGroups();geometry.addGroup(0,geometry.index!.count,0);}else assignSurfaceGroups(geometry);
  // v181's selected Text starts at the top left. Keep the typeface's side
  // bearings and baseline so leading spaces, accents and new lines keep position.
  geometry.translate(0,-font.capHeight*scale,-depth);
  geometry.computeBoundingBox();
  return geometry;
}
