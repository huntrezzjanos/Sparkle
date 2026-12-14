// An ordinary native project. The two props are children of independent
// null objects. All motion is in the saved patches, with no external assets.
export async function makeDanceProject(server,core){
  const {newSparkDocument,insertSceneObject,createMaterial}=await server.ssrLoadModule('/src/spark-authoring.ts');
  const {mainSourceScene}=await server.ssrLoadModule('/src/source-scene.ts');
  const {currentPatchProgram}=await server.ssrLoadModule('/src/current-patch-program.ts');
  let p=newSparkDocument(core);
  const objects=[];
  for(const side of ['Right','Left']){
    const parent=insertSceneObject(core,p,'','Null Object');
    const prop=insertSceneObject(core,parent.project,parent.select,'Plane');
    const plane=prop.project.nodes.find(n=>n.id===prop.select);
    p=createMaterial(core,prop.project,plane).project;
    const asset=JSON.parse(p.nodes.find(n=>n.id===plane.id).properties_json).materialIdentifier;
    objects.push({side,asset,object:p.nodes.find(n=>n.id===parent.select),plane});
  }
  const {owner,manifest,focus}=mainSourceScene(p);
  const depth=-p.preview.nodes.find(n=>n.id===focus.id).transform.position[2];
  const vp=structuredClone(currentPatchProgram(p,owner.document));
  const graph=vp.graphs[0];
  graph.subpatches=[];vp.patches=[];vp.connections=[];
  const id=model=>model+':1-'+crypto.randomUUID();
  function add(name,x,y,fields,modelName='template_patch_model'){
    const identifier=id(modelName);
    vp.patches.push({identifier,modelName,name,position:[x,y],values:[],...fields});
    graph.subpatches.push(identifier);
    return identifier;
  }
  function link(fromPatch,fromPort,toPatch,toPort=1){
    const modelName='patch_connection_model';
    vp.connections.push({modelName,identifier:id(modelName),fromPatch,fromPort:String(fromPort),toPatch,toPort:String(toPort)});
  }
  const finder=add('Body Finder',0,160,{templateId:'builtin.bodyFinder'});
  const picker=add('Body Select',260,160,{templateId:'builtin.bodySelect'});
  link(finder,100,picker);
  const changes=[];
  function edit(node,fields){changes.push({document:node.document,pointer:node.pointer,properties_json:JSON.stringify(fields)});}
  function op(type,x,y,value){
    return add(type==='Sub'?'Subtract':'Multiply',x,y,{templateId:'builtin.variadicMath'+type,
      variantInfo:0,variadicInfo:{input:2},values:[{port:'2',value:{t:'double',v:value}}]});
  }
  for(const [i,{object,plane,side,asset}] of objects.entries()){
    const y=i*300;
    edit(object,{name:side+' wrist'});
    edit(plane,{name:side+' diamond',transform:{...JSON.parse(plane.properties_json).transform,rz:Math.PI/4,sx:.25,sy:.25}});
    edit(p.nodes.find(n=>n.identifier===asset),{name:i?'Orchid':'Lime',lightingEnabled:false,diffuseFactor:i?0xffff00ff:0xff00ff00});
    const arm=add(side+' Arm 2D',520,y+60,{templateId:'builtin.body'+side+'Arm2D'});
    const split=add('Unpack',790,y+90,{templateId:'builtin.group.shaderVectorUnpack',variantInfo:13});
    const pack=add('Pack',1400,y+60,{templateId:'builtin.group.pack',variantInfo:14});
    const target=add('3D Position',1580,y+60,{object:object.identifier,objectProperty:1,variantInfo:10,
      values:[{port:'101',value:{t:'vec3',v:[0,0,0]}}]},'consumer_patch_model');
    link(picker,100,arm);link(arm,102,split);
    // Sparkle's default 390 x 844 screen and 1:1 calibrated recordings.
    // The native graph converts screen points into focal-plane meters.
    for(const axis of [0,1]){
      const base=op('Sub',990,y+axis*135,axis?422:195);
      const scale=op('Mul',1190,y+axis*135,(axis?-1:1)*depth/844);
      link(split,100+axis,base);link(base,100,scale);link(scale,100,pack,1+axis);
    }
    link(pack,100,target,101);
  }
  edit(owner,{visual_programming:vp});
  edit(manifest,{effectUsesBodyTracking:true,effectUsesBodyTracking2DKeyPoints:true});
  p=core.import(new TextEncoder().encode(JSON.stringify({...p,edits:[...p.edits,...changes]})));
  return core.exportNative(p).bytes;
}
