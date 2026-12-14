import * as THREE from 'three';
import type {CompatibilityCore,Project,SceneNode} from './core';
import {BodyGraph} from './body-graph';
import type {BodyTrack} from './simulation-motion';
import type {LegacyPin} from './legacy-ports';
import {PatchMaterial,type PatchTerm} from './patch-material';
import {mainSourceScene} from './source-scene';

const finite=(v:number[],size:number)=>v.length===size&&v.every(Number.isFinite);
const blend=['blendNormal','blendAdd','blendSubtract','blendDifference','blendMultiply','blendScreen'];
type Groups=Map<string,THREE.Object3D>;

// Render the supported parts of an editable 2D body graph. No changes are
// written back to the scene. All bindings use document IDs and port wires.
export class BodyCanvas {
  active=false;
  readonly materials=new Set<PatchMaterial>();
  readonly planes=new Set<string>();
  readonly positions=new Set<string>();
  private handledMaterials=new Set<string>();
  handlesIssue(message:string){
    // The native reader reports its own unsupported expressions even after
    // the preview interpreter has bound a material. Keep unrelated issues.
    for(const name of this.handledMaterials){
      if(message===name+': Unsupported patch operation builtin.mathMix'||
        message===name+': Unsupported patch operation builtin.variadicMathMul')return true;
    }
    return false;
  }
  private masks=new Set<string>();
  private updatePose:(()=>void)[]=[];
  private invalidPose=new Set<THREE.Object3D>();
  private restore:(()=>void)[]=[];
  private paint:(()=>void)[]=[];
  private constructor(private project:Project,private core:CompatibilityCore,private groups:Groups,
      readonly canvas:SceneNode,readonly graph:BodyGraph,private issues:string[]){
    for(const p of graph.sinks.values()){
      const n=graph.target(p);
      if(n?.parent!==canvas.id)continue;
      const obj=groups.get(n.id);
      if(!obj)continue;
      const base=obj.matrix.clone(),shown=obj.visible;
      if(graph.kind(p)==='group.sceneObjectVisible'){
        try{
          const on=graph.bind(graph.input(p,101));
          this.updatePose.push(()=>{obj.visible=shown&&!!on()[0];});
          this.restore.push(()=>{obj.visible=shown;});
        }catch(error){issues.push(n.name+' · '+String(error));}
        continue;
      }
      if(graph.kind(p)!=='group.position'||n.model!=='plane')continue;
      try{
        const pos=graph.bind(graph.input(p,101));
        const scale=graph.sink(n,'group.scale'),rotation=graph.sink(n,'group.rotation');
        const size=scale&&graph.bind(graph.input(scale,101)),angles=rotation&&graph.bind(graph.input(rotation,101));
        const q=new THREE.Quaternion(),s=new THREE.Vector3(),t=new THREE.Vector3();
        const savedQ=new THREE.Quaternion(),savedS=new THREE.Vector3();
        base.decompose(t,savedQ,savedS);
        this.positions.add(p.id);
        this.updatePose.push(()=>{
          const a=angles?.(),b=size?.(),c=pos();
          const ok=finite(c,3)&&(!a||finite(a,3))&&(!b||finite(b,3));
          obj.visible=shown&&ok;
          if(!ok){this.invalidPose.add(obj);return;}
          if(a)q.setFromEuler(new THREE.Euler(...a.map(THREE.MathUtils.degToRad)));else q.copy(savedQ);
          if(b)s.fromArray(b);else s.copy(savedS);
          obj.matrix.compose(t.fromArray(c),q,s);obj.matrixWorldNeedsUpdate=true;
        });
        this.restore.push(()=>{obj.visible=shown;obj.matrix.copy(base);obj.matrixWorldNeedsUpdate=true;});
      }catch(error){issues.push(n.name+' · '+String(error));}
    }
  }
  static load(project:Project,core:CompatibilityCore,groups:Groups,issues:string[]){
    if(project.preview.compiled_document||!project.nodes.some(n=>n.model==='patch_model'&&n.properties_json.includes('builtin.bodyFinder')))return;
    const doc=mainSourceScene(project)?.owner.document;
    const nodes=project.nodes.filter(n=>n.document===doc);
    const graphs=nodes.filter(n=>n.model==='patch_graph_model');
    const canvases=nodes.filter(n=>n.model==='composition_model'&&[0,'camera_space'].includes(JSON.parse(n.properties_json).spaceMode));
    if(graphs.length!==1||canvases.length!==1)return;
    const canvas=canvases[0],{width,height}=JSON.parse(canvas.properties_json);
    if(!finite([width,height],2)||width<=0||height<=0)return;
    try{
      const graph=new BodyGraph(project,graphs[0],width,height);
      const player=new BodyCanvas(project,core,groups,canvas,graph,issues);
      if(graph.usesBody&&player.updatePose.length)return player;
    }catch(error){issues.push('Body patches · '+String(error));}
  }
  reset(){
    this.active=false;
    this.graph.reset();
    for(const reset of this.restore)reset();
  }
  seek(track:BodyTrack,frame:number){
    this.active=true;
    this.graph.seek(track,frame);
    this.apply();
  }
  present(points:number[],seconds:number,reset=false){
    this.active=true;
    this.graph.present(points,seconds,reset);
    this.apply();
  }
  private apply(){
    this.invalidPose.clear();
    for(const run of this.updatePose)run();
    // A later visibility patch must not reveal a stale position after a
    // joint leaves the frame. Hide it before sampling the render-pass mask.
    for(const obj of this.invalidPose)obj.visible=false;
    for(const apply of this.paint)apply();
  }
  private planeSize(plane:SceneNode){
    const {textureWidth:w,textureHeight:h}=JSON.parse(plane.properties_json);
    if(!finite([w,h],2)||w<=0||h<=0)throw Error('Missing plane dimensions.');
    return {width:w,height:h};
  }
  // A white unlit plane rendered against opaque black is a mask. Derive
  // the inverse sampling transform from its actual animated local matrix.
  private mask(plane:SceneNode){
    const group=this.groups.get(plane.id),{width,height}=this.planeSize(plane);
    const m=this.graph.records.get(JSON.parse(plane.properties_json).materialIdentifier);
    const fields=m&&JSON.parse(m.properties_json);
    if(plane.parent!==this.canvas.id||plane.model!=='plane'||!group||!fields||fields.lightingEnabled||
      fields.diffuseFactor!==0xffffffff||fields.isDiffuseTextureIdentifierEnabled||fields.transparency!==1||
      this.graph.sink(m!,'shaders.diffuseTextureSlot'))throw Error('Render pass needs a white unlit plane.');
    const inverse=new THREE.Matrix4();
    const sample=(axis:number)=>()=>{
      if(!group.visible||!group.matrix.determinant())return [0,0,2];
      const e=inverse.copy(group.matrix).invert().elements;
      const x=e[axis]*this.graph.width,y=e[axis+4]*this.graph.height,z=e[axis+12]-.5*(x+y);
      return [x,y,z].map(v=>v/(axis?height:width));
    };
    return [sample(0),sample(1)];
  }
  material(asset:SceneNode){
    const g=this.graph,sink=g.sink(asset,'shaders.diffuseTextureSlot');
    if(!sink)return;
    const props=JSON.parse(asset.properties_json);
    if(props.lightingEnabled||props.emissiveEnabled||props.isMultiplyTextureIdentifierEnabled||
      ![5,6].includes(props.blendMode)||!Number.isFinite(props.transparency))return;
    const terms:PatchTerm[]=[],readers=new Map<number,()=>number[]>(),masks=new Set<string>();
    function term(op:string,width:number,args:number[]=[],values?:number[]){
      if(terms.length>=128)throw Error('Large motion shader.');
      terms.push({op,width,args,values});
      return terms.length-1;
    }
    function dynamic(width:number,read:()=>number[]){
      const id=term('recordedSignal',width);
      readers.set(id,read);return id;
    }
    const uv=term('uv',2);
    const emit=(pin:LegacyPin,coord=uv,depth=0):number=>{
      if(depth>32)throw Error('Cyclic or deep motion shader.');
      if(pin.input){
        const value=g.literal(pin),v=Array.isArray(value)?value:[value];
        if(!finite(v,v.length)||!v.length||v.length>4)throw Error('Non-numeric shader constant.');
        return term('constant',v.length,[],v);
      }
      const p=pin.owner,op=g.kind(p);
      const input=(k:number)=>g.input(p,k);
      const arg=(k:number,at=coord)=>emit(input(k),at,depth+1);
      const value=(k:number)=>g.literal(input(k));
      const expect=(i:number,width:number)=>{
        if(terms[i].width!==width)throw Error('Incompatible shader input on '+p.name+'.');
        return i;
      };
      if(op==='group.texture'&&pin.tag===0&&g.target(p)?.model==='cameraTexture')return term('camera',4,[coord]);
      if(op==='group.sceneRenderPass'&&pin.tag===1){
        const source=input(160),plane=g.target(source.owner);
        if(!plane||source.input||g.kind(source.owner)!=='sceneObject'||!input(150).input||value(150)||
          JSON.stringify(value(140))!=='[0,0,0,1]'||value(170))throw Error('Unsupported render pass inputs.');
        const rows=this.mask(plane);
        masks.add(plane.id);
        return term('planeMask',4,[coord,...rows.map(fn=>dynamic(3,fn))]);
      }
      if(op==='shaders.blend'){
        const mode=value(3);
        if(typeof mode!=='number'||!Number.isInteger(mode)||!blend[mode])throw Error('Unsupported shader blend.');
        return term(blend[mode],4,[expect(arg(1),4),expect(arg(2),4)]);
      }
      if(op==='variadicMathMul'&&value(0)===2)return term('mul',4,[expect(arg(1),4),expect(arg(2),4)]);
      if(op==='shaders.sdfRectangle'&&value(3)===0)return term('sdfRectangle',1,[coord,expect(arg(1),2),expect(arg(2),2)]);
      if(op==='shaders.sdfScale'){
        const center=expect(arg(2),2),scale=expect(arg(3),2);
        const shifted=term('sdfSampleScale',2,[coord,center,scale]);
        return term('sdfScaleDistance',1,[expect(arg(1,shifted),1),scale]);
      }
      if(op==='mathStep')return term('step',1,[expect(arg(1),1),expect(arg(2),1)]);
      if(op==='mathMix'){
        const a=expect(arg(1),4),b=arg(2),t=expect(arg(3),1);
        const end=terms[b].width===1?term('pack',4,[b,b,b,b]):expect(b,4);
        return term('mix',4,[a,end,t]);
      }
      if(op==='group.animation'&&pin.tag===1001)return dynamic(1,g.bind(pin));
      throw Error('Unsupported body material operation '+op+'.');
    };
    try{
      const output=emit(g.input(sink,1));
      if(terms[output].width!==4||!readers.size)return;
      const patch=new PatchMaterial(this.core,this.project,{terms,output},props.transparency);
      this.materials.add(patch);
      if(this.project.nodes.filter(n=>n.model==='defaultMaterial'&&n.name===asset.name).length===1)
        this.handledMaterials.add(asset.name);
      for(const id of masks){this.masks.add(id);this.planes.add(id);}
      for(const [i,read] of readers){
        const uniform=patch.material.uniforms['recorded'+i];
        this.paint.push(()=>{
          const v=read();
          if(finite(v,terms[i].width))uniform.value=v.length===1?v[0]:v;
        });
      }
      return patch;
    }catch(error){this.issues.push(asset.name+' · '+String(error));}
  }
  overlays(){
    const items=[];
    for(const n of this.graph.records.values()){
      if(n.model!=='plane'||n.parent!==this.canvas.id||this.masks.has(n.id))continue;
      const obj=this.groups.get(n.id),m=this.graph.records.get(JSON.parse(n.properties_json).materialIdentifier);
      if(!obj||!m||!this.positions.has(this.graph.sink(n,'group.position')?.id??''))continue;
      try{
        const size=this.planeSize(n);
        let patch=this.material(m);
        if(!patch&&!this.graph.sink(m,'shaders.diffuseTextureSlot')&&m.model==='defaultMaterial'){
          const mat=JSON.parse(m.properties_json);
          if(!mat.isDiffuseTextureIdentifierEnabled&&!mat.lightingEnabled&&!mat.emissiveEnabled&&
            !mat.isMultiplyTextureIdentifierEnabled&&Number.isInteger(mat.diffuseFactor)&&
            [4,5,6].includes(mat.blendMode)&&Number.isFinite(mat.transparency)){
            const rgba=[16,8,0,24].map(i=>(mat.diffuseFactor>>>i&255)/255);
            patch=new PatchMaterial(this.core,this.project,{terms:[{op:'constant',width:4,values:rgba}],output:0},mat.transparency);
            this.materials.add(patch);
          }
        }
        if(!patch)continue;
        this.planes.add(n.id);
        items.push({obj,patch,...size});
      }catch(e){this.issues.push(n.name+' · '+String(e));}
    }
    return items;
  }
}
