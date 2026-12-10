import type {CompatibilityCore,Project} from './core';
import {compiledBlockTextureRoutes,type CompiledBlockTextureRoute} from './compiled-block-texture-routes';

/** Exact packaged bytes for compiled block Texture input routes. Frame choice
 * is supplied by a later signal evaluator; frameRate alone does not drive it. */
export class CompiledBlockTextureAssets {
  readonly routes:readonly CompiledBlockTextureRoute[];
  private readonly bytesByFile:Map<string,Uint8Array>;
  private readonly routesByKey:Map<string,CompiledBlockTextureRoute>;

  private constructor(routes:CompiledBlockTextureRoute[],bytesByFile:Map<string,Uint8Array>){
    this.routes=routes;
    this.bytesByFile=bytesByFile;
    this.routesByKey=new Map();
    for(const route of routes){
      const key=this.key(route.material_key,route.port_name);
      if(this.routesByKey.has(key))throw new Error('Duplicate compiled block texture route: '+key);
      this.routesByKey.set(key,route);
    }
  }
  private key(materialKey:string,portName:string){return materialKey+'\0'+portName;}

  static load(project:Project,core:Pick<CompatibilityCore,'packageAssets'>):CompiledBlockTextureAssets {
    const resolved=compiledBlockTextureRoutes(project);
    if(resolved.issues.length)throw new Error('Compiled block texture routes are unresolved: '+resolved.issues.join(' | '));
    if(!resolved.routes.length)return new CompiledBlockTextureAssets([],new Map());
    if(!project.package)throw new Error('Compiled effect has no preserved package for Texture inputs');
    const files=[...new Set(resolved.routes.flatMap(route=>route.frame_files))];
    const assets=core.packageAssets(project.package,files);
    const bytesByFile=new Map<string,Uint8Array>();
    for(const file of files){
      const asset=assets[file];
      if(!asset||!Number.isSafeInteger(asset.bytes)||asset.bytes<0||
        asset.data_hex.length!==asset.bytes*2||!/^[0-9a-f]*$/i.test(asset.data_hex))
        throw new Error('Compiled block image is missing or malformed: '+file);
      const bytes=new Uint8Array(asset.bytes);
      for(let i=0;i<bytes.length;i++)bytes[i]=Number.parseInt(asset.data_hex.slice(i*2,i*2+2),16);
      if(bytes.length<8||bytes[0]!==137||bytes[1]!==80||bytes[2]!==78||bytes[3]!==71||
        bytes[4]!==13||bytes[5]!==10||bytes[6]!==26||bytes[7]!==10)
        throw new Error('Compiled block image is not a PNG: '+file);
      bytesByFile.set(file,bytes);
    }
    return new CompiledBlockTextureAssets(resolved.routes,bytesByFile);
  }

  /** Require an evaluated integer frame index. Clamping, wrapping and
   * automatic 25-fps advancement would invent unverified Spark behavior. */
  frame(materialKey:string,portName:string,index:number):{file:string;bytes:Uint8Array} {
    const route=this.routesByKey.get(this.key(materialKey,portName));
    if(!route)throw new Error('Compiled block material has no Texture route');
    if(!Number.isSafeInteger(index)||index<0||index>=route.frame_files.length)
      throw new Error('Compiled sequence frame index is outside saved frames');
    const file=route.frame_files[index],bytes=this.bytesByFile.get(file);
    if(!bytes)throw new Error('Compiled block image bytes disappeared: '+file);
    return {file,bytes:bytes.slice()};
  }
  get imageCount(){return this.bytesByFile.size;}
}
