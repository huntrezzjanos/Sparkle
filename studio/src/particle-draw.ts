import * as THREE from 'three';
import type {CompatibilityCore} from './core';
import type {ParticleFrame} from './particle-session';
import {particleProjectedDepth} from './particle-session';
import {sparkParticleGLSL} from './particle-shader.mjs';

const inputs=`
attribute vec4 sparkRecord0,sparkRecord1,sparkRecord2,sparkRecord3,sparkRecord4,sparkRecord5;
varying vec4 sparkParticleTint;
${sparkParticleGLSL}
`;
const initialize=`
vec4 sparkRecords[6];
sparkRecords[0]=sparkRecord0;sparkRecords[1]=sparkRecord1;sparkRecords[2]=sparkRecord2;
sparkRecords[3]=sparkRecord3;sparkRecords[4]=sparkRecord4;sparkRecords[5]=sparkRecord5;
#ifdef USE_TANGENT
vec4 sparkLocalTangent=tangent;
#else
vec4 sparkLocalTangent=vec4(1,0,0,1);
#endif
#ifdef SPARK_BILLBOARD
// v181 uploads the inverse model-view basis with translation cleared.
mat4 sparkBasis=mat4(inverse(mat3(modelViewMatrix)));
#else
mat4 sparkBasis=mat4(1.0);
#endif
SparkParticleVertex sparkVertex=sparkParticleVertex(sparkRecords,sparkBasis,vec4(position,1.0),normal,sparkLocalTangent);
sparkParticleTint=sparkVertex.color;
`;

function recoveredParticleOutput(material:THREE.Material){
 if(!(material instanceof THREE.ShaderMaterial))return;
 const family=material.userData.sparkMaterialFamily;
 if(family!=='default'&&family!=='classicPbr')return;
 if(!material.vertexShader.includes('vec4 p=vec4(position,1.0);')||
    !material.vertexShader.includes('normalize(normalMatrix*normal)'))return;
 // Both recovered lighting families feed their surface result to a common
 // output stage. ParticleColor multiplies that result before opacity/transfer.
 return ['SparkMaterialOutput outputStage=sparkMaterialOutput(r.color,','gl_FragColor=vec4(r.color.rgb,']
   .find(entry=>material.fragmentShader.includes(entry));
}

/** Original particle transformer + final material color modulation.
 * Material lighting/output transfer still use the host adapter. Null atlas only. */
export function applyParticleMaterial(material:THREE.Material,billboarding=false){
 if(material.userData.sparkParticle)throw new Error('Particle material already bound.');
 const fallback=material instanceof THREE.ShaderMaterial&&material.userData.sparkFallback;
 const recoveredOutput=recoveredParticleOutput(material);
 if(!fallback&&!recoveredOutput&&!(material instanceof THREE.MeshBasicMaterial||material instanceof THREE.MeshPhongMaterial||material instanceof THREE.MeshStandardMaterial))throw new Error('Unsupported particle material implementation.');
 if(material.alphaTest!==0)throw new Error('Particle alpha-test composition is not yet supported.');
 const previous=material.onBeforeCompile,cache=material.customProgramCacheKey();
 material.onBeforeCompile=(shader,renderer)=>{
  previous.call(material,shader,renderer);
  const main=/void\s+main\s*\(\s*\)\s*\{/;
  if(!main.test(shader.vertexShader))throw new Error('Particle vertex entry is missing.');
  shader.vertexShader=(billboarding?'#define SPARK_BILLBOARD\n':'')+inputs+shader.vertexShader.replace(main,'void main(){\n'+initialize);
  if(recoveredOutput){
   shader.vertexShader=shader.vertexShader.replace('vec4 p=vec4(position,1.0);','vec4 p=sparkVertex.position;')
     .replace('normalize(normalMatrix*normal)','normalize(normalMatrix*sparkVertex.normal)');
   shader.fragmentShader='varying vec4 sparkParticleTint;\n'+shader.fragmentShader.replace(recoveredOutput,
     'r.color*=sparkParticleTint;\n '+recoveredOutput);
  }else if(fallback){
   const target='projectionMatrix*modelViewMatrix*vec4(position,1.0)';
   if(!shader.vertexShader.includes(target))throw new Error('Unsupported fallback vertex source.');
   shader.vertexShader=shader.vertexShader.replace(target,'projectionMatrix*modelViewMatrix*sparkVertex.position');
   shader.fragmentShader='varying vec4 sparkParticleTint;\n'+shader.fragmentShader.replace(/}\s*$/,'gl_FragColor*=sparkParticleTint;\n}');
  }else{
   if(!shader.vertexShader.includes('#include <begin_vertex>')||!shader.fragmentShader.includes('#include <opaque_fragment>'))throw new Error('Unsupported host particle shader.');
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed=sparkVertex.position.xyz;')
    .replace('#include <beginnormal_vertex>',`vec3 objectNormal=sparkVertex.normal;
#ifdef USE_TANGENT
vec3 objectTangent=sparkVertex.tangent.xyz;
#endif`);
   // Original entry point: material -> particle color -> alpha -> premultiply -> delinearize.
   // Host opacity is already linear multiplication. Move its premultiplication before transfer.
   shader.fragmentShader='varying vec4 sparkParticleTint;\n'+shader.fragmentShader
    .replace('#include <premultiplied_alpha_fragment>','')
    .replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor*=sparkParticleTint;\n#include <premultiplied_alpha_fragment>');
  }
 };
 material.customProgramCacheKey=()=>cache+(billboarding?'|spark-particle-billboard-v1':'|spark-particle-nonbillboard-v1');
 material.forceSinglePass=true;material.userData.sparkParticle=true;material.needsUpdate=true;
}

/** One instanced draw per emitter, retaining the exact preserved prefab streams.
 * Instance records, not object matrices, drive the original vertex transformer. */
export class ParticleDraw {
 readonly mesh:THREE.Mesh<THREE.InstancedBufferGeometry,THREE.Material>;
 private data?:THREE.InstancedInterleavedBuffer;
 private capacity=0;
 private radius:number;
 private disposed=false;
 constructor(private core:CompatibilityCore,base:THREE.BufferGeometry,material:THREE.Material,sourceId:string,billboarding=false,alternate?:THREE.Material){
  applyParticleMaterial(material,billboarding);
  if(alternate&&recoveredParticleOutput(alternate))applyParticleMaterial(alternate,billboarding);
  const geometry=new THREE.InstancedBufferGeometry();
  for(const [key,attribute] of Object.entries(base.attributes))geometry.setAttribute(key,attribute.clone());
  if(base.index)geometry.setIndex(base.index.clone());
  geometry.instanceCount=0;geometry.boundingBox=new THREE.Box3();geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),0);
  base.computeBoundingSphere();this.radius=base.boundingSphere!.radius+base.boundingSphere!.center.length();
  this.mesh=new THREE.Mesh(geometry,material);this.mesh.name='Recovered particles';this.mesh.userData.sourceId=sourceId;
  this.mesh.visible=false;
  // Billboard offsets cancel the object's scale, so emitter-local bounds cannot cull them.
  if(billboarding)this.mesh.frustumCulled=false;
  this.mesh.userData.particleEmitter=true;
  // Mesh.raycast does not evaluate instance attributes. Do not report false prefab hits.
  this.mesh.raycast=()=>{};
 }
 update(frame:ParticleFrame,view:readonly number[],projection:readonly number[],visible:boolean){
  if(this.disposed)throw new Error('Particle draw is disposed.');
  const count=frame.records.length;
  if(count!==frame.particles.length||count>65536)throw new Error('Invalid particle draw frame.');
  // Perspective camera adapter uses original mode2 comparator. Original service enum routing remains unverified.
  const order=this.core.particleSort({mode:2,records:frame.particles.map(p=>({id:p.particle.id,z:p.particle.position[2],
   projected_depth:particleProjectedDepth(p.particle.position,view,projection)}))});
  const geometry=this.mesh.geometry;
  if(count>this.capacity){
   // Dispose the previous GPU buffers before replacing attributes; the geometry remains reusable.
   if(this.data)geometry.dispose();
   this.capacity=Math.max(32,2**Math.ceil(Math.log2(count)));
   this.data=new THREE.InstancedInterleavedBuffer(new Float32Array(this.capacity*24),24,1).setUsage(THREE.DynamicDrawUsage);
   for(let i=0;i<6;i++)geometry.setAttribute('sparkRecord'+i,new THREE.InterleavedBufferAttribute(this.data,4,i*4));
  }
  const bounds=geometry.boundingBox!;bounds.makeEmpty();const minimum=new THREE.Vector3(),maximum=new THREE.Vector3();
  order.forEach((index,i)=>{
   const r=frame.records[index];if(r.length!==24||r.some(v=>!Number.isFinite(v)))throw new Error('Invalid particle record.');
   this.data!.array.set(r,i*24);
   const radius=Math.abs(r[7])*this.radius;
   bounds.expandByPoint(minimum.set(r[4]-radius,r[5]-radius,r[6]-radius));
   bounds.expandByPoint(maximum.set(r[4]+radius,r[5]+radius,r[6]+radius));
  });
  if(this.data){this.data.clearUpdateRanges();if(count)this.data.addUpdateRange(0,count*24);this.data.needsUpdate=true;}
  geometry.instanceCount=count;if(count)bounds.getBoundingSphere(geometry.boundingSphere!);else geometry.boundingSphere!.radius=0;
  this.mesh.visible=visible&&count>0;
 }
 dispose(){if(this.disposed)return;this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();this.disposed=true;}
}
