import type {CompatibilityCore,Project,SceneNode} from './core';
import {packagedBlockDefinition} from './legacy-block-scale';
import {applyAssetPackage} from './native-asset-package';
import {check,inspectorRow,inspectorSection,scalar} from './source-inspector-fields';
import type {AuthoredChange} from './spark-authoring';

const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
const tags=['double','vec2','vec3','vec4','bool'];

export function renderBlockInputs(host:HTMLElement,core:CompatibilityCore,project:Project,node:SceneNode,apply:(change:()=>AuthoredChange)=>void){
  if(node.model!=='block_scene_model'||!node.identifier)return;
  const definition=packagedBlockDefinition(project,core,node);
  if(!definition?.isBlockDocument)return;
  let groups=[definition];
  for(const model of ['scene','block_root_object_model','block_inputs_model']){
    groups=groups.flatMap(g=>(g.children??[]).filter(child=>child.modelName===model));
    if(groups.length!==1)return;
  }
  const ports=groups[0].children??[],overrides=JSON.parse(node.properties_json).customPortValues;
  if(overrides!==undefined&&(!overrides||typeof overrides!=='object'||Array.isArray(overrides)))return;
  let section:HTMLElement|undefined;
  for(const port of ports){
    const {identifier,name,defaultValue}=port;
    if(port.modelName!=='block_port_model'||!identifier?.startsWith('block_port_model:')||!name||
        ports.some(p=>p!==port&&p.identifier===identifier)||defaultValue?.type===undefined)continue;
    const type=defaultValue.type,tag=tags[type],key=identifier.replace('block_port_model:','block_input_port_model:');
    const saved=overrides?.[key],value=saved?saved.v:defaultValue.value;
    const info=port.children?.find(n=>n.modelName==='port_value_type_info_model');
    if(!tag||info?.type!==type||(saved&&saved.t!==tag))continue;
    const vector=Array.isArray(value)&&type>=1&&type<=3&&value.length===type+1&&value.every(finite);
    if(!(type===0&&finite(value)||type===4&&typeof value==='boolean'||vector))continue;
    const panel=section??=inspectorSection(host,'Inputs');
    const write=(v:unknown)=>apply(()=>{
      const patch={[key]:{t:tag,v}};
      const change=overrides?{pointer:node.pointer+'/customPortValues',properties_json:JSON.stringify(patch)}:
        {pointer:node.pointer,properties_json:JSON.stringify({customPortValues:patch})};
      return applyAssetPackage(core,project,[{document:node.document,...change}],{},node.identifier!);
    });
    if(type===4){check(panel,name,value,write);continue;}
    if(type===0){
      const lo=info.minimumValue?.value,hi=info.maximumValue?.value;
      const style=port.children?.find(n=>n.modelName==='port_widget_style_info_model')?.widgetStyle;
      scalar(panel,name,value,write,{min:finite(lo)?lo:undefined,max:finite(hi)?hi:undefined,slider:style===2});
      continue;
    }
    const v=value as number[],color=type===3&&info.rawSubtype===1;
    if(color&&v.slice(0,3).every(c=>c>=0&&c<=1)){
      const swatch=document.createElement('input');swatch.type='color';
      swatch.value='#'+v.slice(0,3).map(c=>Math.round(c*255).toString(16).padStart(2,'0')).join('');
      swatch.onchange=()=>write([1,3,5].map(i=>parseInt(swatch.value.slice(i,i+2),16)/255).concat(v[3]));
      inspectorRow(panel,name,swatch);
      scalar(panel,name+' alpha',v[3],a=>write([...v.slice(0,3),a]),{min:0,max:1});
    }else{
      v.forEach((c,i)=>scalar(panel,name+' '+'XYZW'[i],c,newValue=>write(v.map((old,j)=>i===j?newValue:old))));
    }
  }
}
