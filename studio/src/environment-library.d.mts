import type {Project} from './core';
export interface EnvironmentCatalog {schema:string;layout:string;textures:unknown[]}
export interface EnvironmentPixels {width:number;height:number;colorEncoding:string;layout:string;data:Uint8Array}
export interface EnvironmentBinding {
  document:string;identifier:string;assetLocator:string;sourceTransform:Record<string,unknown>|null;
  width:number;height:number;colorEncoding:string;alphaPremultiplicationMode:string;
  coordMapping:string;filter:string;uWrapMode:string;vWrapMode:string;hasOfflineMipmaps:boolean;pixels:EnvironmentPixels;
}
export interface EnvironmentMaterial {document:string;identifier:string;environmentIdentifier:string;environmentName:string;bindings:Partial<Record<'diffuse'|'specular',EnvironmentBinding>>}
export interface EnvironmentAssets {materials:Map<string,EnvironmentMaterial>;issues:{material:string;role?:string;reason:string}[];uniqueTextures:number}
export function environmentSourceDocuments(project:Project,sourceHashes:Record<string,string>):Record<string,{content:unknown}>;
export function bindEnvironmentAssets(project:Project,catalog:EnvironmentCatalog,sourceHashes:Record<string,string>,baseUrl:URL,fetcher?:typeof fetch):Promise<EnvironmentAssets>;
