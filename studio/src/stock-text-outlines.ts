/*! @license opentype.js 1.3.4
The MIT License (MIT)

Copyright (c) 2020 Frederik De Bleser

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

*/
import type {StockFont} from './stock-fonts';
import {stockFontBytes} from './stock-fonts';
import {parse} from './vendor/opentype-1.3.4.js';

export interface NativeGlyph {index:string;advance:number;commands:(string|number)[]}
export interface TextFace {identity:string;unitsPerEm:number;ascent:number;descent:number;lineGap:number;capHeight:number;
  glyph(char:string):NativeGlyph;kern(left:string,right:string):number}

// Read only the paths the text needs. Composite outlines are expanded by the
// parser, and kerning comes from the selected font's GPOS or legacy kern table.
const parsed=new Map<string,Promise<TextFace>>();
export function stockTextOutlines(face:StockFont):Promise<TextFace>{
  const cached=parsed.get(face.identity);
  if(cached)return cached;
  const result=stockFontBytes(face).then(bytes=>{
    const font=parse(bytes.slice().buffer),hhea=font.tables.hhea;
    const glyphs=new Map<number,NativeGlyph>();
    return {identity:face.identity,unitsPerEm:font.unitsPerEm,ascent:hhea.ascender,descent:hhea.descender,lineGap:hhea.lineGap,
      capHeight:font.tables.os2.sCapHeight||font.charToGlyph('H').getBoundingBox().y2,
      glyph(char:string){
        const glyph=font.charToGlyph(char),seen=glyphs.get(glyph.index);
        if(seen)return seen;
        const commands:(string|number)[]=[];
        for(const step of glyph.path.commands){
          switch(step.type){
            case 'M':case 'L':commands.push(step.type.toLowerCase(),step.x,step.y);break;
            case 'Q':commands.push('q',step.x1,step.y1,step.x,step.y);break;
            case 'C':commands.push('c',step.x1,step.y1,step.x2,step.y2,step.x,step.y);break;
            case 'Z':commands.push('z');break;
          }
        }
        const outline={index:String(glyph.index),advance:glyph.advanceWidth,commands};
        glyphs.set(glyph.index,outline);return outline;
      },
      kern:(left:string,right:string)=>font.getKerningValue(Number(left),Number(right))
    };
  }).catch(error=>{parsed.delete(face.identity);throw error;});
  parsed.set(face.identity,result);return result;
}
