import type {Project,SceneNode} from './core';
import {transitionLabels} from './patch-signals';
import {indexLegacyPorts,type LegacyPin} from './legacy-ports';

type Parameters=Record<string,unknown>;
type Schema={inputs:[number,string][];outputs:Record<number,string>;params?:Parameters};
type Input={identifier:string;name:string;modelName:'inputPort';connection:{componentIdentifier:string;modelName:'connection';portName:string}};
export type LegacyComponent={identifier:string;name:string;modelName:'component';type:string;parameters:string;inputs:Input[]};
const columns=(names:string,start:number)=>names?names.split(' ').map((name,i):[number,string]=>[i+start,name]):[];
function layout(inputs='',outputs='',start=1,params?:Parameters):Schema{
  return {inputs:columns(inputs,start),outputs:Object.fromEntries(columns(outputs,100)),params};
}
// Source port tags and device input order are independent, e.g. Face Picker.
const schemas=new Map<string,Schema>([
  ['faceTracker',{inputs:[],outputs:{101:'data'}}],
  ['facePicker',{inputs:[[2,'data'],[1,'faceIndex']],outputs:{100:'face'}}],
  ['face',layout('face','transform')],
  ['eyeball',{inputs:[[1,'face']],outputs:{102:'leftEyeballCenterPosition',103:'rightEyeballCenterPosition',104:'leftEyeballRotation',105:'rightEyeballRotation'}}],
  ['transformSignal',layout('transform','x y z scaleX scaleY scaleZ rotationX rotationY rotationZ')],
  ['pointSignal',layout('point','x y z')],
  ['pointPack',layout('x y z','point')],
  ['vec4Pack',layout('x y z w','vec4')],
  ['2DPointPack',layout('x y','point',0)],
  ['binaryScalarMulOperator',layout('left right','result')],
  ['binaryScalarDivOperator',layout('left right','result')],
  ['binaryScalarAddOperator',layout('left right','result')],
  ['animation',layout('progress sampler','value')],
  ['mathMix',layout('left right third','result')],
  ['mathSmoothStep',layout('left right third','result')],
  ['mathToRange',layout('left right third','result')],
  ['IfThenElseOperator',layout('condition then else','result')],
  ['shaders.fragmentStage',layout('in0','out0')],
  ['shaders.sdfCircle',layout('in0 in1','out0')],
  ['shaders.sdfRotation',layout('in0 in1 in2','out0')],
  ['shaders.sdfScale',layout('in0 in1 in2','out0')],
  ['shaders.sdfStar',layout('in0 in1 in2 in3','out0')],
  ['shaders.textureSampler',layout('in0 in1','out0')],
  ['shaders.vectorSwizzler',layout('in0 in1','out0')],
]);
const fields=(n:SceneNode)=>JSON.parse(n.properties_json);
function literal(pin:LegacyPin){
  const {type,value}=pin.value;
  if((type===0||type===5)&&Number.isFinite(value))return value;
  if(type>=1&&type<=3&&Array.isArray(value)&&value.length===type+1&&value.every(Number.isFinite))return value;
  if(type===4&&typeof value==='boolean')return String(value);
  if(type===6&&typeof value==='string')return value;
  throw Error('Unsupported signal constant on '+pin.id);
}

/** Compile the complete legacy graph, including editable values inside nested
 * groups. Opaque handles share type 9 and must agree on their real subtype.
 * Do not guess a constant or drop an edge when an endpoint is unknown. */
export function compileLegacySignals(project:Project,graph:SceneNode):LegacyComponent[]{
  const {patches,pins,wires,input,upstream,terminal}=indexLegacyPorts(project,graph);
  const rows=project.nodes.filter(n=>n.document===graph.document);
  const byId=new Map(rows.map(n=>[n.id,n])),records=new Map<string,SceneNode>();
  const types=new Map<string,{type:number;rawSubtype:number;minimumValue?:{value:number};maximumValue?:{value:number}}>();
  for(const n of rows){
    if(n.identifier){
      if(records.has(n.identifier))throw Error('Duplicate model identifier '+n.identifier);
      records.set(n.identifier,n);
    }
    if(n.model==='port_value_type_info_model'&&n.parent)types.set(n.parent,fields(n));
  }
  const info=(id:string)=>types.get(records.get(id)?.id??'');
  for(const id of wires.keys()){
    const to=pins.get(id),from=to&&upstream(to);
    if(!to||!from)throw Error('Unresolved editable graph endpoint.');
    // Inside a group, the outer input feeds a group.input patch (and the
    // group.output patch feeds the outer output). Check both owner and role.
    const groupOf=(pin:LegacyPin)=>byId.get(pin.owner.parent??'')?.parent;
    if(from.input&&(groupOf(to)!==from.owner.id||fields(to.owner).prototype!=='builtin.group.input')||
      !to.input&&(groupOf(from)!==to.owner.id||fields(from.owner).prototype!=='builtin.group.output'))
      throw Error('Wrong wire direction on '+id);
    const a=info(from.id),b=info(id);
    if(a?.type===9||b?.type===9){
      if(a?.type!==9||b?.type!==9||!Number.isInteger(a.rawSubtype)||a.rawSubtype!==b.rawSubtype)
        throw Error('Incompatible typed signal on '+id);
    }
  }
  const containers=new Set(patches.map(p=>byId.get(p.parent??'')?.parent));
  const graphValues=fields(graph).valuesMap??{};
  function schema(n:SceneNode,op:string):Schema{
    const known=schemas.get(op);
    if(known)return known;
    // The nested public patch can forward its settings through several saved
    // group ports. Only constants may become device component parameters.
    const setting=(tag:number)=>{
      const port=terminal(input(n,tag));
      if(!port.input)throw Error('Dynamic animation setting on '+n.name);
      return port.value;
    };
    if(op==='timeDriverWithEnabled'){
      const looped=setting(2),mirrored=setting(3);
      if(looped.type!==4||mirrored.type!==4||typeof looped.value!=='boolean'||typeof mirrored.value!=='boolean')
        throw Error('Invalid loop configuration on '+n.name);
      return {inputs:[[1,'duration'],[4,'enabled'],[6,'reverse'],[5,'reset']],outputs:{100:'driver'},
        params:{looped:String(looped.value),mirrored:String(mirrored.value)}};
    }
    if(op==='sampler'){
      const curve=setting(3);
      if(curve.type!==5||typeof curve.value!=='number'||!Number.isInteger(curve.value)||!transitionLabels[curve.value])
        throw Error('Invalid transition curve on '+n.name);
      return layout('start end','sampler',1,{curve:curve.value});
    }
    const get=(tag:number)=>literal(input(n,tag));
    const id=fields(n).dataModelIdentifier;
    if(/^variadicMath(Mul|Div|Add)$/.test(op)){
      const inputsCount=Number(get(0));
      if(!Number.isInteger(inputsCount)||inputsCount<2||inputsCount>8)throw Error('Invalid variadic operand count.');
      return layout(Array.from({length:inputsCount},(_,i)=>'value'+(i+1)).join(' '),'output',1,{inputsCount});
    }
    if(op==='shaderAttribute')return layout('','out0',1,{variableId:get(1)});
    if(id&&records.has(id)){
      if(op==='sceneObject')return layout('','',1,{identifier:id});
      if(op==='faceid')return layout('face','',100,{identifier:id});
      if(/^sceneObject(Position|Rotation|Scale)[XYZ]$/.test(op))return layout('signal','',2,{identifier:id});
      if(op==='shaders.diffuseTextureSlot')return layout('in0','',1,{materialId:id,textureSlotName:get(2)});
      if(/^block(Input|Output)(Inside|Outside)$/.test(op)){
        const port=records.get(id)!,outside=op.endsWith('Outside'),sink=op==='blockInputOutside'||op==='blockOutputInside';
        const f=fields(port),typeInfo=info(id),type=['Scalar','Vec2','Vec3','Vec4','Boolean','','String'][f.defaultValue.type];
        if(port.model!=='block_port_model'||!type||get(1)!==id||!f.name)throw Error('Invalid block socket '+id);
        const params:Parameters={name:f.name,type};
        if(outside){
          const parent=byId.get(port.parent??''),host=byId.get(parent?.parent??'');
          if(host?.model!=='block_scene_object_model'||!host.identifier)throw Error('Missing block owner '+id);
          params.targetBlockInstanceIdentifier=host.identifier;
        }
        if(sink)return layout('input','',100,params);
        const valueTag=outside?4:3;
        const range=(tag:number,fallback:number|undefined)=>{
          const pin=input(n,tag);
          return graphValues[pin.id]!==undefined?literal(pin):fallback??null;
        };
        return layout('','output',1,{...params,value:get(valueTag),minValue:range(valueTag+1,typeInfo?.minimumValue?.value),maxValue:range(valueTag+2,typeInfo?.maximumValue?.value)});
      }
    }
    throw Error('Unsupported legacy patch '+op+' on '+n.name);
  }
  const leaves=new Map<string,{node:SceneNode;type:string;schema:Schema}>();
  for(const n of patches){
    if(containers.has(n.id))continue;
    const type=fields(n).prototype;
    if(type==='builtin.group.input'||type==='builtin.group.output'||type==='builtin.comment')continue;
    if(!type?.startsWith('builtin.')||!n.identifier)throw Error('Unknown legacy patch '+n.name);
    leaves.set(n.identifier,{node:n,type,schema:schema(n,type.slice(8))});
  }
  const stubs=new Map<string,LegacyComponent>(),components:LegacyComponent[]=[];
  for(const [identifier,{node,type,schema}] of leaves){
    const inputs=schema.inputs.map(([tag,name]):Input=>{
      const local=input(node,tag),source=terminal(local);
      let componentIdentifier:string,portName:string;
      if(source.input){
        componentIdentifier='stub:'+source.id;portName='signal';
        const trigger=type==='builtin.timeDriverWithEnabled'&&(tag===5||tag===6);
        if(trigger&&(source.value.type!==4||source.value.value!==false))throw Error('Unsupported trigger constant on '+source.id);
        const kind=['Scalar','Vec2','Vec3','Vec4','Bool','Scalar','String'][source.value.type];
        if(!kind||info(source.id)?.type===9)throw Error('Missing signal on '+source.id);
        // The newer device profile keeps the stub prefix in the display name too.
        stubs.set(componentIdentifier,{identifier:componentIdentifier,name:project.versions[0]>=170?componentIdentifier:source.id,modelName:'component',
          type:trigger?'builtin.triggerStub':'builtin.constant'+kind+'Signal',parameters:JSON.stringify(trigger?{}:{value:literal(source)}),inputs:[]});
      }else{
        componentIdentifier=source.owner.identifier!;
        const output=leaves.get(componentIdentifier)?.schema.outputs[source.tag];
        if(!output)throw Error('Unsupported signal output '+source.tag+' on '+source.owner.name);
        portName=output;
      }
      return {identifier:local.id,name,modelName:'inputPort',connection:{componentIdentifier,modelName:'connection',portName}};
    });
    components.push({identifier,name:identifier,modelName:'component',type,inputs,parameters:JSON.stringify(schema.params??{})});
  }
  return components.concat([...stubs.values()]);
}
