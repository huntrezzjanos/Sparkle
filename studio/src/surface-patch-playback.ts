import type {Material,Mesh,Object3D,Texture} from 'three';
import {Euler,Matrix4} from 'three';
import type {CompatibilityCore,Project} from './core';
import {CompiledScreenGraph} from './compiled-screen-program';
import {legacyScreenProgram} from './legacy-screen-program';
import {PatchMaterial,isStaticSurfaceProgram,type PatchProgram} from './patch-material';
import {compiledNativeUiPreview} from './native-ui-preview';

/** Run supported time-driven diffuse graphs on geometry while the host material
 * continues to own lighting, blend, depth, and independent alpha inputs. */
export function surfacePatchPlayback(project:Project,core:CompatibilityCore,groups:Map<string,Object3D>,issues:string[],
  materialBases?:ReadonlyMap<Material,Material>, materialPairs?:Map<Material,Material>,
  sourcePrograms:ReadonlyMap<Material,PatchProgram>=new Map(),
  programOwners?:ReadonlyMap<PatchProgram,Project>){
  if(!project.package&&!sourcePrograms.size)return;
  const document=project.preview.compiled_document;
  const owners=new Map(project.nodes.map(node=>[node.id,node]));
  const targets=new Map<Material,{id:string;name:string;baseColor:boolean;mesh:Mesh}>();
  for(const node of project.preview.nodes){
    if(node.model!=='plane'&&(!document||!node.face))continue;
    const record=owners.get(node.id),group=groups.get(node.id);
    if(!record||!group)continue;
    const fields=JSON.parse(record.properties_json);
    if(fields.isMaterialIdentifierEnabled===false)continue;
    const key=fields.materialIdentifier??node.material_ids[0];
    const material=project.preview.materials[key],model=material&&owners.get(material.source_node_id)?.model;
    const baseColor=!!document&&!!node.face&&model==='metallicRoughnessPbrMaterial';
    if(!material||(!baseColor&&(node.model!=='plane'||model!=='defaultMaterial')))continue;
    for(const child of group.children){
      const mesh=child as Mesh;
      if(!mesh.isMesh||!mesh.geometry.hasAttribute('uv')||Array.isArray(mesh.material))continue;
      const host=baseColor?(materialBases?.get(mesh.material)??mesh.material):mesh.material;
      if(baseColor?'isMeshStandardMaterial' in host:('isMeshPhongMaterial' in host||'isMeshBasicMaterial' in host))
        targets.set(host,{id:material.source_node_id,name:node.name,baseColor,mesh});
    }
  }
  if(!targets.size&&!sourcePrograms.size)return;
  const compiled=document?new CompiledScreenGraph(JSON.parse(project.source_documents[document].original_json),
    new Set(compiledNativeUiPreview(project,core)?.names)):undefined;
  const programs=new Map<string,PatchProgram|undefined>();
  const patches:PatchMaterial[]=[];
  const loads:Promise<void>[]=[];
  let disposed=false;
  // A modern graph can drive several surfaces with the same material.
  // Keep its event history and uniforms shared across all such draws.
  const active=new Map<PatchProgram,PatchMaterial>();
  for(const [material,program] of sourcePrograms){
    targets.delete(material);
    try{
      let patch=active.get(program);
      if(!patch){
        patch=new PatchMaterial(core,programOwners?.get(program)??project,program,1);
        active.set(program,patch);patches.push(patch);
      }
      const source=patch;
      loads.push(source.ready.then(()=>{if(!disposed)source.bindAnimatedDiffuse(material);})
        .catch(error=>{if(!disposed)issues.push('Source surface patch: '+String(error));}));
    }catch(error){issues.push('Source surface patch: '+String(error));}
  }
  for(const [material,{id,name,baseColor,mesh}] of targets){
    const owner=owners.get(id)!;
    try{
      if(!programs.has(id)){
        programs.set(id,undefined);
        if(compiled&&!(baseColor?compiled.hasBaseColorMaterial(owner.identifier!):compiled.hasDiffuseMaterial(owner.identifier!)))continue;
        programs.set(id,compiled?.material(owner.identifier!,baseColor,true)??legacyScreenProgram(project,owner,true));
      }
      const program=programs.get(id);
      if(!program||isStaticSurfaceProgram(program)||program.terms.some(t=>
        ['camera','screenSize','pinch','panOffset','edgePulse','sampleRandom'].includes(t.op)))continue;
      const patch=new PatchMaterial(core,project,program,1);
      patches.push(patch);
      loads.push(patch.ready.then(()=>{
        if(disposed)return;
        // Early editable default materials store diffuseFactor as RGB24.
        // The paired FBFX supplies alpha=255 and retains transparency separately.
        const source=JSON.parse(owner.properties_json);
        if(!compiled&&Number.isInteger(source.diffuseFactor)&&source.diffuseFactor>=0&&source.diffuseFactor<=0xffffff&&
          Number.isFinite(source.transparency))material.opacity=source.transparency;
        patch.bindAnimatedDiffuse(material);
        if(baseColor){
          // The recovered PBR shader cannot bind a patch sampler. Keep this
          // surface on its patched host material when changing lighting modes.
          materialPairs?.delete(material);
          mesh.material=material;
        }
      })
        .catch(error=>{if(!disposed)issues.push(name+' diffuse patch: '+String(error));}));
    }catch(error){issues.push(name+' diffuse patch: '+String(error));}
  }
  if(!patches.length)return;
  const posePatches=patches.filter(p=>p.signals.usesFacePose);
  const rotation=new Euler(),world=new Matrix4(),axes=new Matrix4().makeScale(1,-1,-1);
  return {
    ready:Promise.all(loads),
    facePose(matrix?:ArrayLike<number>){
      if(!posePatches.length)return;
      // Match the first-face basis and Euler order in EyelidTransforms.
      const valid=matrix?.length===16&&Array.prototype.every.call(matrix,Number.isFinite);
      if(valid){
        world.fromArray(matrix!).premultiply(axes).extractRotation(world);
        rotation.setFromRotationMatrix(world,'ZYX');
      }
      for(const p of posePatches)p.signals.faceRotation(valid?rotation:undefined);
    },
    get count(){return patches.filter(patch=>patch.loaded).length;},
    get handlesTap(){return patches.some(patch=>patch.loaded&&patch.handlesTap);},
    get handlesGestures(){return patches.some(patch=>patch.loaded&&patch.signals.handlesGestures);},
    event(name:string,on:boolean){for(const patch of active.values())patch.signals.event(name,on);},
    cameraImage(texture:Texture|null){for(const patch of active.values())if(patch.needsCamera)patch.setCamera(texture);},
    get usesBlink(){return patches.some(patch=>patch.loaded&&patch.usesBlink);},
    step(seconds:number,blinkCount=0){
      for(const patch of patches){patch.signals.trackedBlink(blinkCount);patch.signals.step(seconds);}
    },
    tap(blinkCount=0){
      let handled=false;
      for(const patch of patches)if(patch.loaded&&patch.handlesTap){
        patch.signals.trackedBlink(blinkCount);patch.tap();handled=true;
      }
      return handled;
    },
    restart(){for(const patch of patches)patch.restart();},
    scriptScalars(values:ReadonlyMap<string,number>){for(const patch of patches)patch.signals.scriptScalars(values);},
    dispose(){disposed=true;for(const patch of patches)patch.dispose();},
  };
}
