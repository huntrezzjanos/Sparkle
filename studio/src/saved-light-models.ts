import type {CompatibilityCore,LightModel,LightUniformRecord,Project} from './core';

export interface LightNodeState {globalMatrix:number[];visible:boolean}
export interface SavedLightContext {
  linearizeColors:boolean;
  cameraView:number[];
  camera:'front'|'back';
  output:'preview'|'capture';
  nodeState:(id:string)=>LightNodeState|undefined;
}
export interface SavedLightResult {
  records:LightUniformRecord[];
  bindings:{nodeId:string;name:string;recordIndex:number}[];
  issues:{nodeId:string;message:string}[];
}

/** Bridge the explicit ambient/directional fields used by Gaze into the native
 * numerical path. Runtime visibility/global transforms come from the caller.
 * Saved point/spot attenuationDistance and degree conversion remain unresolved.
 * This does not select a shader, supply shadow factors or alter source data. */
export function savedLightRecords(core:CompatibilityCore,project:Project,context:SavedLightContext):SavedLightResult {
  const result:SavedLightResult={records:[],bindings:[],issues:[]};
  const models:LightModel[]=[];
  for(const node of project.nodes){
    if(!['ambient_light_source_model','directional_light_source_model','point_light_source_model','spot_light_source_model'].includes(node.model))continue;
    const issue=(message:string)=>result.issues.push({nodeId:node.id,message:`${node.name}: ${message}`});
    let p:Record<string,unknown>;
    try{p=JSON.parse(node.properties_json);if(!p||typeof p!=='object'||Array.isArray(p))throw new Error();}
    catch{issue('Invalid saved light properties.');continue;}
    const state=context.nodeState(node.id);
    if(!state){issue('Current scene transform and visibility are unavailable.');continue;}
    if(!state.visible||p.hidden===true)continue;
    // Known saved masks are explicit. Unknown tokens remain an issue instead
    // of silently converting a possibly different original visibility rule.
    const masks:[string,string,string[]][]=[['cameraVisibility',context.camera,['front','back']],['outputVisibility',context.output,['preview','capture']]];
    let visible=true,valid=true;
    for(const [key,selected,allowed] of masks){
      const value=p[key];
      if(typeof value!=='string'||value.split('|').some(token=>!allowed.includes(token))){issue(`Unresolved ${key} mask.`);valid=false;break;}
      if(!value.split('|').includes(selected))visible=false;
    }
    if(!valid||!visible)continue;
    if(node.model==='point_light_source_model'||node.model==='spot_light_source_model'){
      issue('Saved attenuation/degree conversion is not yet connected; use explicit runtime fields for numerical tests.');continue;
    }
    if(typeof p.color!=='string'||!/^0x[0-9a-fA-F]{8}$/.test(p.color)||typeof p.intensity!=='number'||!Number.isFinite(p.intensity)){
      issue('Explicit packed color and finite intensity are required.');continue;
    }
    if(!Array.isArray(p.tags)||p.tags.length!==0){issue('Tagged light filtering is not yet resolved.');continue;}
    if(p.castShadow!==undefined&&p.castShadow!==false){issue('Saved shadow projection and sampling are not yet connected.');continue;}
    const common={color_argb:Number.parseInt(p.color.slice(2),16),intensity:p.intensity};
    const model:LightModel=node.model==='ambient_light_source_model'?{kind:'ambient',...common}:
      {kind:'directional',...common,global_matrix:state.globalMatrix};
    models.push(model);result.bindings.push({nodeId:node.id,name:node.name,recordIndex:models.length-1});
  }
  // Keep errors visible and all-or-nothing for this frame; never retain stale
  // light records after a bad transform/property update.
  result.records=core.lightModels({linearize_colors:context.linearizeColors,camera_view:context.cameraView,models});
  return result;
}
