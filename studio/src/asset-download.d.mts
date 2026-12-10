export interface AssetTransport {file:string;gzip?:{file:string;bytes:number}}
export function readAssetBytes(entry:AssetTransport,baseUrl:URL,expectedBytes:number,fetcher?:typeof fetch):Promise<Uint8Array>;
