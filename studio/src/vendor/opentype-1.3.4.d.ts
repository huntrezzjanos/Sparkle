type Move={type:'M'|'L';x:number;y:number};
type Quadratic={type:'Q';x1:number;y1:number;x:number;y:number};
type Cubic={type:'C';x1:number;y1:number;x2:number;y2:number;x:number;y:number};
interface Glyph {index:number;advanceWidth:number;path:{commands:(Move|Quadratic|Cubic|{type:'Z'})[]};getBoundingBox():{y2:number}}
interface ParsedFont {unitsPerEm:number;tables:{hhea:{ascender:number;descender:number;lineGap:number};os2:{sCapHeight?:number}};
  charToGlyph(char:string):Glyph;getKerningValue(left:number,right:number):number}
export function parse(data:ArrayBuffer):ParsedFont;
