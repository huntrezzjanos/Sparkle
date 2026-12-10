import type {Project,SceneNode} from './core';
import {mainSourceScene} from './source-scene';
import {sourceSectionOwner} from './material-textures';
import defaultUrl from './artwork/layout-controls/FacebookSans_A_Bd.ttf?url';
import catalog from './stock-fonts.json';

export type StockFont=typeof catalog[number];
export const defaultFontIdentity='com.facebook.editor.fonts.facebooksans-bold';
export const stockFonts=new Map(catalog.map(font=>[font.identity,font]));
const assets=import.meta.glob<string>('./artwork/stock-fonts/*.ttf',{query:'?url',import:'default',eager:true});
const requested=new Map<string,Promise<Uint8Array>>();
const faces=new Map<string,Promise<string>>();

export function projectFonts(project:Project,sceneNode?:SceneNode):SceneNode[]{
  const owner=sceneNode&&sourceSectionOwner(project,sceneNode,'scene');
  const group=sceneNode?owner&&project.nodes.find(n=>n.parent===owner.id&&n.model==='fonts'):mainSourceScene(project)?.fonts;
  return group?project.nodes.filter(n=>n.parent===group.id&&
    !!n.identifier&&['font','local_font_model','external_font_model'].includes(n.model)):[];
}

export function stockFontBytes(font:StockFont):Promise<Uint8Array>{
  let pending=requested.get(font.identity);
  if(!pending){
    const url=font.identity===defaultFontIdentity?defaultUrl:assets['./artwork/stock-fonts/'+font.filename];
    pending=fetch(url).then(async response=>{
      if(!response.ok)throw Error('Could not open '+font.label+'.');
      const data=await response.arrayBuffer();
      const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),v=>v.toString(16).padStart(2,'0')).join('');
      if(digest!==font.sha256)throw Error('The file for '+font.label+' differs from the original font.');
      return new Uint8Array(data);
    }).catch(error=>{requested.delete(font.identity);throw error;});
    requested.set(font.identity,pending);
  }
  return pending;
}

export function studioFontFamily(font:StockFont):Promise<string>{
  let pending=faces.get(font.identity);
  if(!pending){
    const family='Sparkle '+font.label;
    pending=stockFontBytes(font).then(bytes=>new FontFace(family,bytes as BufferSource).load()).then(face=>{
      document.fonts.add(face);return family;
    }).catch(error=>{faces.delete(font.identity);throw error;});
    faces.set(font.identity,pending);
  }
  return pending;
}
