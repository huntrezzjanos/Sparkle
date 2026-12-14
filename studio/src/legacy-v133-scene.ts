/** The SDK 133 FBFX reader expects transforms, surfaces and blendShapes as
 * properties, while the earlier writers used child groups for all three. */
import {particle133,finite133} from './legacy-v133-particle';
export {finite133};
type Row=Record<string,any>;
const children=(n:Row):Row[]=>n.children??[];
export function section133(root:Row,model:string):Row{
  const list=children(root).filter(n=>n.modelName===model);
  if(list.length!==1)throw Error('Expected one v133 '+model+' section.');
  return list[0];
}
export function rows133(root:Row,model:string):Row[]{return children(section133(root,model));}
function transform(p:Row){
  const result:Row={modelName:'transform'};
  for(const a of ['x','y','z']){
    const axis=a.toUpperCase(),v=finite133(p[a]),r=finite133(p['r'+a]),s=finite133(p['s'+a]);
    // v133 and the later legacy writer both suppress near-zero FBX noise.
    if(Math.abs(v)>1e-10)result[a]=v;
    if(Math.abs(r)>1e-10)result['rotation'+axis]=r;
    if(Math.abs(s-1)>1e-10)result['scale'+axis]=s;
  }
  return result;
}

export function scene133(root:Row,prefabs:Map<string,number>,materials:Map<string,string>,layers:Set<string>){
  const cameras:string[]=[],seen=new Set<string>();
  function visit(n:Row,tracker?:Row):Row{
    const kinds=new Map(Object.entries({scene:'scene',device:'sceneObject',camera:'camera',focalDistance:'focalDistance',
      microphone_model:'sceneObject',sceneObject:'sceneObject',directional_light_source_model:'directionalLightSource',
      '3_d_object_instance_model':'master3_d_object_model',mesh:'mesh',facetracker:'facetracker',facehigh:'facehigh',emitter:'particleSystem'}));
    const modelName=kinds.get(n.modelName),identifier=n.identifier;
    if(!modelName||!identifier||seen.has(identifier)||n.cameraVisibility!==3||n.outputVisibility!==3||
      !Array.isArray(n.tags)||n.tags.length||n.layerIdentifier&&!layers.has(n.layerIdentifier)||
      Object.values(n.animationMask??{}).some(Boolean)||n.castShadow||n.receiveShadow||n.renderPassIdentifiers?.length||
      ![undefined,2].includes(n.renderPass)&&!(modelName==='facehigh'&&[5,8].includes(n.renderPass)))
      throw Error('Unsupported v133 scene settings on '+(n.name??n.modelName)+'.');
    seen.add(identifier);
    const record:Row={modelName,identifier,name:n.name,layerIdentifier:n.layerIdentifier,transform:transform(n.transform),
      tags:[],renderPassIdentifiers:[],visibility:{modelName:'visibility'},outputVisibility:{modelName:'outputVisibility'},
      animationMask:{modelName:'animationMask'}};
    if(n.hidden)record.hidden=true;
    if(modelName==='camera'){
      if(n.projectionType!==0||n.updateSource!==0)throw Error('Unsupported v133 camera.');
      cameras.push(identifier);
    }
    if(modelName==='directionalLightSource'){
      const near=finite133(n.shadowNear),side=finite133(n.shadowFrustumSize),intensity=finite133(n.intensity);
      if(n.shadowBias!==0||n.shadowTextureSize!==256)throw Error('Unsupported v133 shadow settings.');
      const shadowParams={modelName:'shadowParams',shadowNear:near,shadowFar:near+finite133(n.shadowFrustumDepth),
        shadowHeight:side,shadowWidth:side,shadowIntensity:finite133(n.shadowStrength)};
      Object.assign(record,{color:n.color,layers:[],uses_layers:true,shadowParams});
      if(intensity!==1)record.intensity=intensity;
    }
    if(modelName==='facetracker'){
      if(!Number.isInteger(n.faceId)||n.faceId<0||n.faceId>4)throw Error('Invalid v133 face slot.');
      if(n.faceId)record.faceId=n.faceId;
      tracker=n;
    }
    let nested=children(n);
    if(modelName==='particleSystem'){
      // Unassigned particle systems are present in source and device records.
      // Preserve them without manufacturing a material or a fallback texture.
      if(!n.isMaterialIdentifierEnabled||n.materialIdentifier&&!materials.has(n.materialIdentifier)||n.particlePrefabIdentifier&&!prefabs.has(n.particlePrefabIdentifier))
        throw Error('Missing particle asset on '+n.name+'.');
      Object.assign(record,particle133(n));
    }
    if(modelName==='facehigh'||modelName==='mesh'){
      const shapes=rows133(n,'blend_shapes_model'),ids=new Set<string>();
      if(n.useEmbeddedBlendshapes||shapes.length>64||modelName==='mesh'&&shapes.length)throw Error('Unsupported v133 deformation on '+n.name+'.');
      record.blendShapes=shapes.map(s=>{
        if(!s.identifier||s.modelName!=='blendShape'||ids.has(s.identifier)||prefabs.get(s.prefabIdentifier)!==1||
          (s.nodeName??'')!==''||(s.surfaceIndex??0)!==0)throw Error('Unsupported v133 blend shape on '+n.name+'.');
        ids.add(s.identifier);
        const weight=finite133(s.weight);
        return {modelName:'blendShape',identifier:s.identifier,prefabIdentifier:s.prefabIdentifier,...(weight?{weight}:{})};
      });
      nested=nested.filter(v=>v.modelName!=='blend_shapes_model');
    }
    if(modelName==='mesh'){
      const surfaces=rows133(n,'surfaces');
      if(!surfaces.length||surfaces.length!==prefabs.get(n.prefabIdentifier))throw Error('Missing geometry or surfaces for '+n.name+'.');
      record.prefabIdentifier=n.prefabIdentifier;
      record.skeletonIdentifier='';
      record.surfaces=surfaces.map(s=>{
        const {identifier,modelName,name,materialIdentifier}=s;
        if(modelName!=='surface'||!identifier||s.joints?.length||s.surfaceGroupIdentifier||
           materialIdentifier&&(!s.isMaterialIdentifierEnabled||!materials.has(materialIdentifier)))
          throw Error('Invalid v133 mesh material on '+n.name+'.');
        return {identifier,modelName,name,materialIdentifier,joints:[]};
      });
      nested=nested.filter(v=>v.modelName!=='surfaces');
    }
    if(modelName==='facehigh'){
      const mat=materials.get(n.materialIdentifier);
      if(!mat||!n.isMaterialIdentifierEnabled||n.faceDistortionMode!==1||n.faceMeshResolution!==2||
        n.extractedTextureIdentifiers?.length||!tracker||tracker.identifier!==n.drivingTrackerIdentifier||n.faceId!==tracker.faceId||
        (n.renderPass===8)!==(mat==='blendShapeToWarpMapMaterial')||(n.renderPass===5)!==(mat==='retouchingMaterial')||
        ![1,2,3].includes(n.eyesMode)||![1,2,3].includes(n.mouthMode))throw Error('Invalid v133 face binding on '+n.name+'.');
      if(n.faceId)record.faceId=n.faceId;
      if(n.renderPass===8)record.renderPass='preProcessorWarp';
      if(n.renderPass===5)record.renderPass='retouchingProcessor';
      record.materialIdentifier=n.materialIdentifier;
      // Empty mouth and filled eyes are defaults in this version.
      const modes=['','patched','filled','empty'];
      record.indicesType={modelName:'faceIndices',...(n.drawHalo?{halo:'on'}:{}),
        ...(n.eyesMode!==2?{eyes:modes[n.eyesMode]}:{}),...(n.mouthMode!==3?{mouth:modes[n.mouthMode]}:{})};
    }
    record.children=nested.map(v=>visit(v,tracker));
    return record;
  }
  const scene=visit(section133(root,'scene'));
  if(cameras.length!==1)throw Error('Expected one v133 camera.');
  return {scene,cameraIdentifier:cameras[0]};
}
