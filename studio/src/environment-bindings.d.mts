import type {EnvironmentBinding} from './environment-library.mjs';
export interface SourceEnvironmentMaterial {
 document:string;identifier:string;environmentIdentifier:string;environmentName:string;
 bindings:Partial<Record<'diffuse'|'specular',Omit<EnvironmentBinding,'pixels'>>>;
}
export function resolveEnvironmentBindings(documents:Record<string,{content:unknown}>,
 options?:{fallbackSceneEnvironment?:boolean}):{
 materials:SourceEnvironmentMaterial[];issues:{material:string;role?:string;reason:string}[];
};
