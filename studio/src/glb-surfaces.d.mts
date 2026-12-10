export function splitGlbSurfaces(bytes:Uint8Array):Uint8Array[];
export function glbPrimitiveMaterials(bytes:Uint8Array):(number|null)[];
export interface EmbeddedGltfMaterial {index:number;name:string;baseColorFactor:[number,number,number,number];metallicFactor:number;roughnessFactor:number;emissiveFactor:[number,number,number];alphaMode:'OPAQUE'|'MASK'|'BLEND';alphaCutoff:number;doubleSided:boolean}
export function glbPrimitiveMaterialInfo(bytes:Uint8Array):(EmbeddedGltfMaterial|null)[];
