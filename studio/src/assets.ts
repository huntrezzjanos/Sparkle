import {publicAsset} from './public-asset';
import * as THREE from 'three';
import {splitGlbSurfaces,glbPrimitiveMaterialInfo,type EmbeddedGltfMaterial} from './glb-surfaces.mjs';
import {readAssetBytes,type AssetTransport} from './asset-download.mjs';
import type {CompatibilityCore, PackageAsset, PreservedPackage, Project} from './core';
interface Asset extends AssetTransport {sha256:string;bytes:number;vertex_count:number;triangle_count:number}
interface Catalog {schema:string;source_document_hashes:Record<string,string>;assets:Record<string,Asset>}
export interface Geometry {geometry:THREE.BufferGeometry;triangles:number;vertices:number;surfaces?:Geometry[];embeddedMaterialIndex?:number|null;embeddedMaterialInfo?:EmbeddedGltfMaterial|null}

/** Documented Spark Plane scripting default (width=height=0.1). Native generator layout unresolved. */
export const SPARK_DEFAULT_PLANE_LOCATOR='spark-procedural:plane-0.1x0.1';

/** Bind only the explicit local preservation catalog; never fetch project paths as URLs. */
export class AssetLibrary {
  private catalogs=new Map<string,Promise<Catalog>>();
  private cache=new Map<string,Promise<Geometry>>();
  private packageCache?:{source:PreservedPackage;locators:string;assets:Record<string,PackageAsset>};
  private externalProject?:Project;
  private externalMeshes=new Map<string,()=>Promise<Geometry>>();
  private externalGeometry=new Map<string,Promise<Geometry>>();
  setExternalMeshes(project:Project,meshes?:Map<string,()=>Promise<Geometry>>){
    for(const task of this.externalGeometry.values())void task.then(value=>{
      for(const surface of value.surfaces??[value])surface.geometry.dispose();
    },()=>{});
    this.externalGeometry=new Map();this.externalProject=project;this.externalMeshes=meshes??new Map();
  }
  private proceduralPlane?:Geometry;
  constructor(private core:CompatibilityCore){}
  /** Unit Spark default plane: documented 0.1x0.1 size, particle-captured quad winding/UVs. */
  defaultPlane():Geometry{
    if(this.proceduralPlane)return this.proceduralPlane;
    // Particle-session native absent-prefab quad used positions[-1,1,0; -1,-1,0; 1,-1,0; 1,1,0],
    // UVs[0,0;0,1;1,1;1,0], indices[0,1,3,2,3,1]. Scale that 2x2 square to the Plane default.
    const half=0.05;
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute([-half,half,0,-half,-half,0,half,-half,0,half,half,0],3));
    geometry.setAttribute('normal',new THREE.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1],3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,0,1,1,1,1,0],2));
    geometry.setIndex([0,1,3,2,3,1]);
    geometry.computeBoundingBox();geometry.computeBoundingSphere();
    geometry.userData.preservedAsset=false;geometry.userData.sparkProceduralPlane=true;
    this.proceduralPlane={geometry,vertices:4,triangles:2};
    return this.proceduralPlane;
  }
  private async loadCatalog(base:string):Promise<Catalog>{
    let catalog=this.catalogs.get(base);
    if(!catalog){catalog=fetch(base+'/catalog.json').then(async r=>{
      if(!r.ok)throw new Error('Preserved asset catalog is missing; rebuild the editor.');
      const data=await r.json() as Catalog;
      if(data.schema!=='spark-revival-assets/0.1'||!Object.keys(data.source_document_hashes).length)throw new Error('Unsupported asset catalog.');
      return data;
    }).catch(error=>{this.catalogs.delete(base);throw error;});this.catalogs.set(base,catalog);}
    return catalog;
  }
  async bind(project:Project,additionalLocators:string[]=[]):Promise<(locator:string)=>Promise<Geometry>>{
    if(project.package)return this.bindPackage(project,additionalLocators);
    if(project.preview.nodes.some(node=>node.asset_locator===SPARK_DEFAULT_PLANE_LOCATOR)){
      // A native Plane needs no external asset. Loose projects can also contain
      // GLBs, which still require their own validated catalog on first use.
      let catalog:ReturnType<AssetLibrary['bindCatalog']>|undefined;
      return locator=>{
        if(locator===SPARK_DEFAULT_PLANE_LOCATOR)return Promise.resolve(this.defaultPlane());
        catalog??=this.bindCatalog(project);
        return catalog.then(load=>load(locator));
      };
    }
    return this.bindCatalog(project);
  }
  private async bindCatalog(project:Project):Promise<(locator:string)=>Promise<Geometry>>{
    // Bundle roots are application-controlled, never imported project strings.
    const roots=['/assets/gaze','/assets/tinsel'].map(publicAsset);
    const results=await Promise.allSettled(roots.map(base=>this.loadCatalog(base)));
    const matches=results.flatMap((result,i)=>result.status==='fulfilled'&&Object.entries(result.value.source_document_hashes)
      .every(([name,hash])=>project.source_documents[name]?.original_sha256===hash)?[{base:roots[i],catalog:result.value}]:[]);
    if(matches.length!==1)throw new Error('No unambiguous verified local asset bundle matches this project generation.');
    const {base,catalog}=matches[0];
    return locator=>{
      const asset=catalog.assets[locator];
      if(!asset)throw new Error(`No staged mesh for ${locator}`);
      if(!/^[a-f0-9]{64}\.glb$/.test(asset.file)||asset.file!==asset.sha256+'.glb')throw new Error('Invalid catalog asset path.');
      let cached=this.cache.get(asset.sha256);
      if(!cached){cached=this.read(base,asset).catch(error=>{this.cache.delete(asset.sha256);throw error;});this.cache.set(asset.sha256,cached);}
      return cached;
    };
  }
  private readMeshAssets(source:PreservedPackage,locators:string[]):Record<string,PackageAsset>{
    try{return this.core.packageAssets(source,locators);}
    catch(error){
      if(!(error instanceof Error))throw error;
      const missing=error.message.startsWith('Missing or ambiguous packaged asset:');
      if(missing&&locators.length===1)return {};
      if((!missing&&error.message!=='Requested asset bytes exceed 64 MiB')||locators.length<2)throw error;
      const middle=Math.floor(locators.length/2);
      return {...this.readMeshAssets(source,locators.slice(0,middle)),...this.readMeshAssets(source,locators.slice(middle))};
    }
  }
  private bindPackage(project:Project,additionalLocators:string[]):(locator:string)=>Promise<Geometry>{
    const source=project.package!;
    const fromPreview=project.preview.nodes.flatMap(n=>n.asset_locator?[n.asset_locator]:[]);
    const fromGltf=project.preview.compiled_document?[]:project.nodes.filter(n=>n.model==='gltf').map(n=>{
      const value=JSON.parse(n.properties_json).assetLocator;
      if(typeof value!=='string'||!value)throw new Error('Packaged prefab has no source asset locator.');
      return value;
    });
    const external=this.externalProject===project?this.externalMeshes:undefined;
    const externalGeometry=this.externalGeometry;
    const locators=[...new Set([...fromGltf,...fromPreview,...additionalLocators])].filter(locator=>!locator.startsWith('spark-procedural:')&&!external?.has(locator)).sort();
    const key=JSON.stringify(locators),saved=this.packageCache;
    if(!saved||saved.locators!==key||saved.source.sha256!==source.sha256||saved.source.archive_hex!==source.archive_hex||
      saved.source.root_document!==source.root_document||saved.source.source_member!==source.source_member){
      this.packageCache={source,locators:key,assets:this.readMeshAssets(source,locators)};
    }
    const assets=this.packageCache!.assets;
    return locator=>{
      if(locator===SPARK_DEFAULT_PLANE_LOCATOR)return Promise.resolve(this.defaultPlane());
      if(locator.startsWith('spark-procedural:'))return Promise.reject(new Error('Unsupported procedural mesh locator.'));
      const loadExternal=external?.get(locator);
      if(loadExternal){
        let pending=externalGeometry.get(locator);
        if(!pending){pending=loadExternal().catch(error=>{externalGeometry.delete(locator);throw error;});externalGeometry.set(locator,pending);}
        return pending;
      }
      const asset=assets[locator];
      if(!asset)return Promise.reject(new Error('No packaged mesh for '+locator));
      let cached=this.cache.get(asset.sha256);
      if(!cached){cached=Promise.resolve().then(()=>{
        if(asset.data_hex.length!==asset.bytes*2||!/^[0-9a-f]*$/.test(asset.data_hex))throw new Error('Invalid packaged asset bytes.');
        const bytes=new Uint8Array(asset.bytes);
        for(let i=0;i<bytes.length;i++)bytes[i]=parseInt(asset.data_hex.slice(i*2,i*2+2),16);
        return this.decode(bytes,asset);
      }).catch(error=>{this.cache.delete(asset.sha256);throw error;});this.cache.set(asset.sha256,cached);}
      return cached;
    };
  }
  private async read(base:string,asset:Asset):Promise<Geometry>{
    const bytes=await readAssetBytes(asset,new URL(base+'/',location.href),asset.bytes);
    return this.decode(bytes,asset);
  }
  private async decode(bytes:Uint8Array,asset:{bytes:number;sha256:string;vertex_count?:number;triangle_count?:number}):Promise<Geometry>{
    if(bytes.length!==asset.bytes)throw new Error('Mesh byte count differs from preservation record.');
    const parts=splitGlbSurfaces(bytes);
    const materialInfo=glbPrimitiveMaterialInfo(bytes);
    if(parts.length!==materialInfo.length)throw new Error('GLB material/primitive count mismatch.');
    if(parts.length>1){
      const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(bytes)))].map(x=>x.toString(16).padStart(2,'0')).join('');
      if(hash!==asset.sha256)throw new Error('Multisurface mesh fingerprint differs from preservation record.');
      const decoded=parts.map(part=>this.core.mesh(part));
      const vertices=decoded.reduce((n,s)=>n+s.vertex_count,0),triangles=decoded.reduce((n,s)=>n+s.triangle_count,0);
      if((asset.vertex_count!==undefined&&asset.vertex_count!==vertices)||(asset.triangle_count!==undefined&&asset.triangle_count!==triangles))throw new Error('Multisurface geometry count differs from preservation record.');
      const surfaces=decoded.map((data,index)=>this.geometry(data,materialInfo[index]));
      return {geometry:surfaces[0].geometry,vertices,triangles,surfaces};
    }
    let data:ReturnType<CompatibilityCore['mesh']>;
    try{data=this.core.mesh(bytes);}
    catch(error){
      if(!/Unsupported mesh attribute: (JOINTS_0|WEIGHTS_0)/.test(String(error)))throw error;
      const copy=new Uint8Array(bytes);
      const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',copy));
      if(Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')!==asset.sha256)
        throw Error('Skinned mesh fingerprint differs from preservation record.');
      const {openLargeGlb}=await import('./large-glb');
      const decoded=await openLargeGlb(new Blob([copy]),()=>{},true);
      if((asset.vertex_count!==undefined&&asset.vertex_count!==decoded.vertices)||
        (asset.triangle_count!==undefined&&asset.triangle_count!==decoded.triangles)){
        decoded.geometry.dispose();
        throw Error('Skinned mesh geometry count differs from preservation record.');
      }
      return decoded;
    }
    if(data.source_sha256!==asset.sha256||(asset.vertex_count!==undefined&&data.vertex_count!==asset.vertex_count)||
      (asset.triangle_count!==undefined&&data.triangle_count!==asset.triangle_count))throw new Error('Mesh fingerprint or geometry count differs from preservation record.');
    return this.geometry(data,materialInfo[0]);
  }
  private geometry(data:ReturnType<CompatibilityCore['mesh']>,embeddedMaterialInfo?:EmbeddedGltfMaterial|null):Geometry{
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(data.positions,3));geometry.setIndex(data.indices);
    if(data.normals)geometry.setAttribute('normal',new THREE.Float32BufferAttribute(data.normals,3));else geometry.computeVertexNormals();
    if(data.tangents)geometry.setAttribute('tangent',new THREE.Float32BufferAttribute(data.tangents,4));
    if(data.uvs)geometry.setAttribute('uv',new THREE.Float32BufferAttribute(data.uvs,2));
    if(data.colors)geometry.setAttribute('color',new THREE.Float32BufferAttribute(data.colors,4));
    geometry.computeBoundingBox();geometry.computeBoundingSphere();geometry.userData.preservedAsset=true;
    return {geometry,vertices:data.vertex_count,triangles:data.triangle_count,...(embeddedMaterialInfo!==undefined?{embeddedMaterialIndex:embeddedMaterialInfo?.index??null,embeddedMaterialInfo}:{})};
  }
}
