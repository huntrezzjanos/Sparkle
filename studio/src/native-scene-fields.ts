import type {Project,SceneNode} from './core';
import {mainSourceScene} from './source-scene';
import {renderRectangleDimensions} from './rectangle-inspector';
import {renderSceneTags} from './native-scene-tags';
import {renderCanvasLayout,renderStackLayout,renderFontSize,renderTextAlignment,renderMaxLines} from './native-layout-fields';
import {sourceLayouts,earlyScreenParent} from './native-layout-tree';
import {renderDynamicInsert} from './native-dynamic-text';
import {projectFonts,stockFonts,type StockFont} from './stock-fonts';
import {renderLayoutTransforms} from './two-d-transforms';
import {sourcePointParticleBinding} from './source-particles';
import {check,choice,enumeration,inspectorRow,inspectorSection,packedColor,scalar,type SourceEdit,type SourceFields} from './source-inspector-fields';

const fields=(node:SceneNode):SourceFields=>JSON.parse(node.properties_json);
const cameraSelectableModels=new Set([
  'ambient_light_source_model','directional_light_source_model','point_light_source_model','spot_light_source_model',
  'plane','sceneObject','facetracker','facehigh','text_extrusion_model','vector_object_model','composition_model',
  'rectangle_model','two_d_stack_model','2_d_text_model','audiosource','emitter','handtracker'
]);
function cameraVisibility(host:HTMLElement,value:unknown,edit:SourceEdit){
  const numeric=typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<=0xffffffff;
  const names=typeof value==='string'?value.split('|').filter(Boolean):[];
  if(!numeric&&(typeof value!=='string'||names.some(name=>name!=='back'&&name!=='front')))return;
  const cameras=inspectorSection(host,'Enable For',false);
  for(const [name,label,bit] of [['front','Front Camera',2],['back','Back Camera',1]] as const){
    const selected=numeric?((value as number)&bit)!==0:names.includes(name);
    check(cameras,label,selected,enabled=>{
      if(numeric){
        const mask=value as number;
        edit({cameraVisibility:(enabled?mask|bit:mask&~bit)>>>0});
      }else{
        const next=new Set(names);
        if(enabled)next.add(name);else next.delete(name);
        edit({cameraVisibility:['back','front'].filter(side=>next.has(side)).join('|')});
      }
    });
  }
}
function typography(host:HTMLElement,project:Project,node:SceneNode,data:SourceFields,edit:SourceEdit,pickFont?:(font:StockFont)=>void){
  const group=inspectorSection(host,'Typography');
  let text:HTMLTextAreaElement|undefined;
  if(typeof data.text==='string'){
    const input=document.createElement('textarea');input.rows=2;input.value=data.text;
    input.onchange=()=>edit({text:input.value});inspectorRow(group,'Text',input);
    text=input;
  }
  if(data.isDynamicText!==true)check(group,'Editable',data.editable,value=>edit({editable:value}));
  if(text)renderDynamicInsert(group,text,data,edit);
  if(typeof data.fontIdentifier==='string'){
    const fonts=projectFonts(project),options:[string,string][]=fonts.map(n=>[n.identifier!,n.name]);
    const existing=new Set(fonts.map(n=>fields(n).fontIdentity));
    if(pickFont){
      for(const font of stockFonts.values())if(font.identity!=='com.facebook.editor.fonts.ardsfonticons'&&!existing.has(font.identity))options.push([font.identity,font.label]);
    }
    choice(group,'Font',data.fontIdentifier,options,value=>{
      const local=fonts.find(n=>n.identifier===value&&n.model==='local_font_model');
      const font=stockFonts.get(local?String(fields(local).fontIdentity):value);
      if(font&&pickFont)pickFont(font);else edit({fontIdentifier:value});
    });
  }
  if(node.model==='2_d_text_model')renderFontSize(group,data,edit);
  else scalar(group,'Font Size',data.fontSize,value=>edit({fontSize:value}),{min:1});
  packedColor(group,'Color',data.color,value=>edit({color:value}));
  if(node.model==='2_d_text_model')renderTextAlignment(group,data,edit);
  scalar(group,'Line Spacing',data.lineSpacing,value=>edit({lineSpacing:value}));
  scalar(group,'Letter Spacing',data.letterSpacing,value=>edit({letterSpacing:value}));
  if(node.model==='2_d_text_model')renderMaxLines(group,data,edit);
}
function particleFields(host:HTMLElement,data:SourceFields,edit:SourceEdit,legacy=false){
  const emitter=inspectorSection(host,'Emitter'),particle=inspectorSection(host,'Particle');
  if(!legacy){
    enumeration(emitter,'Type','emitter.emissionType',data,[[0,'point','Point'],[2,'plane','Plane'],[3,'ring','Ring']],edit);
    enumeration(emitter,'Space','emitter.spaceType',data,[[0,'world_space','World'],[1,'local_space','Local']],edit);
  }
  for(const [parent,rows] of [[emitter,[['Birthrate','spawnRate'],['Birthrate variation','spawnRateDelta'],['Speed','velocity'],['Speed variation','velocityDelta']]],
    [particle,[['Scale','scale'],['Scale variation','scaleDelta'],['Lifespan','lifetime'],['Lifespan variation','lifetimeDelta']]]] as const){
    for(const [label,field] of rows){
      const key='emitter.'+field,percent=field.endsWith('Delta');
      scalar(parent,label,data[key],value=>edit({[key]:value}),{min:0,...(percent?{factor:100,max:100}:{})});
    }
  }
  for(const axis of ['X','Y','Z']){
    for(const [prefix,label] of [['velocityAngle','Spray angle'],['velocityAngleDelta','Spray angle variation']]){
      const key='emitter.'+prefix+axis;scalar(emitter,label+' '+axis,data[key],value=>edit({[key]:value}));
    }
  }
  if(legacy){
    if(data['emitter.emissionType']===2){
      // The old Plane emitter stores bounds along X and Z. Keep a translated
      // emission area centered at its existing position when resizing it.
      for(const [axis,label] of [['X','Width'],['Z','Depth']]){
        const lo='emitter.minPosition'+axis,hi='emitter.maxPosition'+axis;
        const a=data[lo],b=data[hi];
        if(typeof a!=='number'||typeof b!=='number'||a>b)continue;
        const center=(a+b)/2;
        scalar(emitter,label,b-a,width=>edit({[lo]:center-width/2,[hi]:center+width/2}),{min:0});
      }
      const drag=inspectorSection(host,'Drag',data.isDragActive===true);
      check(drag,'Damping',data.isDragActive,value=>edit({isDragActive:value}));
      if(data.isDragActive)for(const [field,label] of [['linearDamping','Linear'],['rotationalDamping','Rotational']]){
        const key='emitter.'+field;
        scalar(drag,label,data[key],value=>edit({[key]:value}),{min:0});
        scalar(drag,label+' variation',data[key+'Delta'],value=>edit({[key+'Delta']:value}),{factor:100,min:0,max:100});
      }
    }else for(const [field,label] of [['innerRadius','Inner radius'],['outerRadius','Outer radius']]){
      const key='emitter.'+field;
      scalar(emitter,label,data[key],value=>edit({[key]:value}),{min:0});
    }
    for(const [field,label] of [['initialRotation','Initial rotation'],['initialRotationDelta','Rotation variation'],
      ['rotationalVelocity','Angular velocity'],['rotationalVelocityDelta','Angular velocity variation']]){
      for(const axis of ['X','Y','Z']){
        const key='emitter.'+field+axis;
        scalar(particle,label+' '+axis,data[key],value=>edit({[key]:value}));
      }
    }
    if(data['emitter.emissionType']!==2)return;
  }else{
    check(emitter,'Warmup',data.isWarmupActive,value=>edit({isWarmupActive:value}));
    if(data.isWarmupActive)scalar(emitter,'Warmup duration',data['emitter.warmupDuration'],value=>edit({'emitter.warmupDuration':value}),{min:0});
    check(particle,'Billboarding',data['emitter.billboarding'],value=>edit({'emitter.billboarding':value}));
  }
  const force=inspectorSection(host,'Force',data.isForceActive===true);
  check(force,'Acceleration',data.isForceActive,value=>edit({isForceActive:value}));
  if(data.isForceActive)for(const axis of ['X','Y','Z']){
    const key='emitter.gravity'+axis;scalar(force,'Strength '+axis,data[key],value=>edit({[key]:value}));
  }
}
export function renderNativeSceneFields(host:HTMLElement,project:Project,node:SceneNode,data:SourceFields,edit:SourceEdit,pickFont?:(font:StockFont)=>void){
  const parent=earlyScreenParent(project,node);
  if(parent){
    renderRectangleDimensions(host,data,fields(parent),edit);
    renderLayoutTransforms(host,node,data,edit,true);
    return;
  }
  const scope=mainSourceScene(project);
  if(scope?.version!==171&&scope?.version!==181&&sourcePointParticleBinding(project,node,data)){
    particleFields(host,data,edit,true);
  }
  if(!scope||scope.scene.document!==node.document||!node.pointer.startsWith(scope.scene.pointer+'/children/'))return;
  if(scope.version!==171&&scope.version!==181){
    // Archived monolithic schemas share these fields, but their object templates
    // and higher-level layout/material controls are not interchangeable.
    if(['camera','focalDistance','facetracker','facehigh','plane'].includes(node.model))cameraVisibility(host,data.cameraVisibility,edit);
    if(scope.version>=133&&Array.isArray(data.tags))renderSceneTags(host,project,node,data.tags,edit);
    return;
  }
  if(node.model==='composition_model')renderCanvasLayout(host,data,edit);
  if(['two_d_stack_model','2_d_text_model','rectangle_model'].includes(node.model)){
    let ancestor=project.nodes.find(n=>n.id===node.parent);
    while(ancestor&&ancestor.model!=='composition_model')ancestor=project.nodes.find(n=>n.id===ancestor!.parent);
    const parent=project.nodes.find(n=>n.id===node.parent),inStack=parent?.model==='two_d_stack_model';
    const layout=parent&&sourceLayouts(project).get(parent.id)?.layout;
    if(ancestor)renderRectangleDimensions(host,data,layout?{width:layout.width,height:layout.height}:fields(ancestor),edit,!inStack);
    renderLayoutTransforms(host,node,data,edit);
    if(!inStack){
      const pins=inspectorSection(host,'Pinning',false);
      for(const direction of ['Left','Right','Top','Bottom']){
        const key='pinned'+direction;check(pins,direction,data[key],value=>edit({[key]:value}));
      }
    }
    if(node.model==='two_d_stack_model')renderStackLayout(host,data,edit);
  }
  if(node.model==='text_extrusion_model'||node.model==='2_d_text_model'){
    if(node.model==='text_extrusion_model')scalar(host,'Depth',data.depth,value=>edit({depth:value}),{min:0});
    typography(host,project,node,data,edit,pickFont);
  }
  if(node.model==='microphone_model')check(host,'Disable Mic',data.disabled,value=>edit({disabled:value}));
  if(node.model==='audiosource')scalar(host,'Volume',data.volume,value=>edit({volume:value}),{min:0,max:100,factor:100});
  if(node.model==='spot_light_source_model'){
    scalar(host,'Outer Angle',data.angleOuterDegrees,value=>edit({angleOuterDegrees:value}),{min:Number(data.angleInnerDegrees??0),max:180});
    scalar(host,'Inner Angle',data.angleInnerDegrees,value=>edit({angleInnerDegrees:value}),{min:0,max:Number(data.angleOuterDegrees??180)});
  }
  if(node.model==='emitter')particleFields(host,data,edit);
  if(cameraSelectableModels.has(node.model))cameraVisibility(host,data.cameraVisibility,edit);
  renderSceneTags(host,project,node,data.tags,edit);
}
