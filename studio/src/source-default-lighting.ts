import type {MeshPhongMaterial} from 'three';
import type {Project} from './core';
import {mainSourceScene} from './source-scene';
import {sparkDirectLightGLSL} from './default-surface-shader';

/** The native default shader treats color encoding 0 as direct output.
 * Restrict the adapter to solid colors with resolved specular and light inputs. */
export function sourceDefaultMaterials(project:Project,specular:ReadonlyMap<string,number[]>){
  const result=new Set<string>();
  const source=mainSourceScene(project);
  if(!source||![171,181].includes(source.version)||project.preview.compiled_document)return result;
  const lights=project.preview.nodes.flatMap(n=>n.light?[n.light.kind]:[]);
  if(!lights.length||lights.some(kind=>kind!=='ambient'&&kind!=='directional')||
     lights.filter(kind=>kind==='directional').length>4)return result;
  for(const node of project.nodes){
    if(node.model!=='defaultMaterial'||node.document!==source.materials?.document)continue;
    const f=JSON.parse(node.properties_json);
    if(f.lightingEnabled!==true||f.colorEncoding!==0||f.isEmissiveTextureIdentifierEnabled||f.isReflectiveTextureIdentifierEnabled||
       f.isDiffuseTextureIdentifierEnabled||f.isMultiplyTextureIdentifierEnabled||f.isNormalTextureIdentifierEnabled||
       (f.isSpecularTextureIdentifierEnabled&&!specular.has(node.id)))continue;
    result.add(node.id);
  }
  return result;
}

const sourceLight=`
uniform bool sparkleSourceLights;
${sparkDirectLightGLSL}
void sparkleLitDirect(const in IncidentLight light,const in vec3 p,const in vec3 n,const in vec3 v,
  const in vec3 clearNormal,const in BlinnPhongMaterial m,inout ReflectedLight result){
  if(!sparkleSourceLights){
    RE_Direct_BlinnPhong(light,p,n,v,clearNormal,m,result);return;
  }
  result.directDiffuse+=sparkDirectLight(light.direction,light.color,n,v,
    m.diffuseColor,m.specularColor*m.specularStrength,clamp(m.specularShininess,1.0,100.0));
}
void sparkleLitAmbient(const in vec3 light,const in vec3 p,const in vec3 n,const in vec3 v,
  const in vec3 clearNormal,const in BlinnPhongMaterial m,inout ReflectedLight result){
  if(!sparkleSourceLights){
    RE_IndirectDiffuse_BlinnPhong(light,p,n,v,clearNormal,m,result);return;
  }
  result.indirectDiffuse+=light*m.diffuseColor;
}
#undef RE_Direct
#undef RE_IndirectDiffuse
#define RE_Direct sparkleLitDirect
#define RE_IndirectDiffuse sparkleLitAmbient
`;

const lit=new WeakSet<MeshPhongMaterial>();
export function bindDefaultLighting(material:MeshPhongMaterial,enabled:{value:boolean}){
  if(lit.has(material))return;
  lit.add(material);
  const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    shader.uniforms.sparkleSourceLights=enabled;
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <lights_phong_pars_fragment>','#include <lights_phong_pars_fragment>\n'+sourceLight)
      .replace('#include <colorspace_fragment>','if(!sparkleSourceLights){\n#include <colorspace_fragment>\n}');
  };
  material.customProgramCacheKey=()=>key+'|v181-solid-default';
  material.needsUpdate=true;
}

// A resolved makeup graph replaces the diffuse sampler of a Default material.
// The compiled scene lacks the source colorEncoding field. Use the same native
// direct-light stage as the editor for an otherwise solid, lit destination.
export function bindGraphLighting(target:unknown,enabled:{value:boolean}){
  const m=target as MeshPhongMaterial;
  if(m?.isMeshPhongMaterial&&!m.map&&!m.emissiveMap&&!m.normalMap&&!m.alphaMap&&
     !m.specularMap&&!m.envMap&&!m.bumpMap&&!m.lightMap&&!m.aoMap)bindDefaultLighting(m,enabled);
}
