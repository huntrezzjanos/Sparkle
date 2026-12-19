import type {PatchProgram, PatchTerm} from './patch-material';

type Fields = Record<string, unknown>;
type Socket = {componentIdentifier: string; portName: string};
type Component = {id: string; type: string; params: Fields; inputs: Map<string, Socket>};
const record = (v: unknown): v is Fields => !!v && typeof v === 'object' && !Array.isArray(v);
const isSocket = (v: unknown): v is Socket => record(v) && typeof v.componentIdentifier === 'string' && typeof v.portName === 'string';
const operations: Record<string, string> = {
  binaryScalarAddOperator: 'add', binaryScalarSubOperator: 'sub',
  binaryScalarMulOperator: 'mul', binaryScalarDivOperator: 'div', binaryScalarModOperator:'mod', mathMin: 'min', mathMax: 'max',
  mathPow: 'pow',
};
// Shader blend ordinals differ from the render state's material blend ordinals.
const shaderBlendOperations: Readonly<Partial<Record<number, string>>> = {
  0:'blendNormal', 1:'blendAdd', 2:'blendSubtract', 3:'blendDifference', 4:'blendMultiply',
  5:'blendScreen', 6:'blendPlusDarker', 7:'blendDivide', 8:'blendDodge', 9:'blendBurn',
  10:'blendMin', 11:'blendMax', 12:'blendOverlay',
};
const filters=['nearest','bilinear','bilinear+mipmap','trilinear'];
const wraps=['clamp','repeat','mirror'];
function samplerOrdinal(value:unknown, names:string[], defaultValue:number){
  if(value===undefined)return defaultValue;
  return typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<names.length?value:names.indexOf(String(value));
}

// The compiled document stores named connections separately from the scene tree.
// Index one document at a time so identical identifiers in different packages cannot collide.
export class CompiledScreenGraph {
  private components = new Map<string, Component>();
  private sinks = new Map<string, Component[]>();
  private baseColorSinks = new Map<string, Component[]>();
  private cameras = new Set<string>();
  private images = new Map<string,{path:string;sampler:[number,number,number]}>();
  constructor(root: unknown,private readonly scriptOutputs:ReadonlySet<string>=new Set()) {
    const pending = [root];
    while (pending.length) {
      const row = pending.pop();
      if (!record(row)) continue;
      if (Array.isArray(row.children)) for (const child of row.children) pending.push(child);
      if (typeof row.identifier !== 'string') continue;
      if (row.modelName === 'cameraTexture') this.cameras.add(row.identifier);
      if(row.modelName==='texture'){
        const path=row.fileName??row.assetLocator;
        const sampler:[number,number,number]=[
          samplerOrdinal(row.filter,filters,1),samplerOrdinal(row.sWrapMode??row.uWrapMode,wraps,0),
          samplerOrdinal(row.tWrapMode??row.vWrapMode,wraps,0)
        ];
        if(typeof path==='string'&&/\.(png|jpe?g|ktx)$/i.test(path)&&sampler.every(v=>v>=0)&&
          [undefined,0,'linear'].includes(row.colorEncoding as string|number|undefined)&&
          [undefined,0,'none'].includes(row.coordMapping as string|number|undefined)&&row.hasOfflineMipmaps!==true)
          this.images.set(row.identifier,{path,sampler});
      }
      if (row.modelName !== 'component' || typeof row.type !== 'string') continue;
      const id = row.identifier;
      if (this.components.has(id)) throw Error('Duplicate patch identifier.');
      const params = JSON.parse(typeof row.parameters === 'string' ? row.parameters : '{}');
      if (!record(params)) throw Error('Invalid patch parameters.');
      const inputs = new Map<string, Socket>();
      for (const input of Array.isArray(row.inputs) ? row.inputs : []) {
        if (!record(input) || typeof input.name !== 'string' || !isSocket(input.connection)) continue;
        if (inputs.has(input.name)) throw Error('Ambiguous patch input.');
        inputs.set(input.name, input.connection);
      }
      const node = {id, type: row.type, params, inputs};
      this.components.set(id, node);
      const slot = params.textureSlotName;
      const table = slot === 'diffuseTexture' && node.type === 'builtin.shaders.diffuseTextureSlot' ? this.sinks :
        slot === 'baseColorTexture' && node.type === 'builtin.shaders.baseColorTextureSlot' ? this.baseColorSinks : undefined;
      if (table && typeof params.materialId === 'string') {
        const sinks = table.get(params.materialId) ?? [];
        sinks.push(node);
        table.set(params.materialId, sinks);
      }
    }
  }

  hasDiffuseMaterial(id:string){return this.sinks.has(id);}

  hasBaseColorMaterial(id:string){return this.baseColorSinks.has(id);}

  material(id: string, baseColor=false, surfacePose=false): PatchProgram {
    const sinks = (baseColor ? this.baseColorSinks : this.sinks).get(id);
    if (sinks?.length !== 1) throw Error('A single compiled diffuse patch connection is required.');
    const terms: PatchTerm[] = [];
    const shared = new Map<string, number>(), memo = new Map<string, number>(), active = new Set<string>();
    const add = (op: string, width: number, args: number[] = [], values?: number[], key?: string,sampler?:PatchTerm['sampler']) => {
      const term = {op, width, args, values, key,sampler}, hash = JSON.stringify(term);
      const previous = shared.get(hash);
      if (previous !== undefined) return previous;
      if (terms.length >= 1024) throw Error('Screen patch exceeds the shader instruction budget.');
      terms.push(term); shared.set(hash, terms.length - 1);
      return terms.length - 1;
    };
    const input = (node: Component, pin: string) => {
      const socket = node.inputs.get(pin);
      if (!socket) throw Error('Missing ' + pin + ' on ' + node.type + '.');
      return socket;
    };
    const linked = (socket: Socket) => {
      const node = this.components.get(socket.componentIdentifier);
      if (!node) throw Error('Missing connected patch.');
      return node;
    };
    const constant = (fields: unknown, width: number) => {
      const values = Array.isArray(fields) ? fields : [fields];
      if (values.length !== width || !values.every(v => typeof v === 'number' && Number.isFinite(Math.fround(v)))) throw Error('Invalid patch constant.');
      return add('constant', width, [], values);
    };
    const checkWidth = (index: number, width: number) => {
      if (terms[index].width !== width) throw Error('Incompatible patch input dimensions.');
      return index;
    };
    const matches = (socket: Socket, type: string, port: string) => linked(socket).type === 'builtin.' + type && socket.portName === port;
    const bool=(value:unknown)=>{
      if(value===true||value==='true')return true;
      if(value===false||value==='false')return false;
      throw Error('Invalid boolean patch parameter.');
    };
    const enabledTap = (socket: Socket) => {
      if (!matches(socket, 'tapGesture', 'event')) return false;
      const enable = input(linked(socket), 'enabled');
      return matches(enable, 'constantBoolSignal', 'signal') && [true,'true'].includes(linked(enable).params.value as boolean|string);
    };
    const blinkEvent=(socket:Socket)=>{
      if(!matches(socket,'blink','event'))return false;
      const face=input(linked(socket),'face');
      if(!matches(face,'facePicker','face'))return false;
      const picker=linked(face),index=input(picker,'faceIndex');
      return matches(index,'constantScalarSignal','signal')&&linked(index).params.value===0&&
        matches(input(picker,'data'),'faceTracker','data');
    };
    const blinkToggle=(socket:Socket)=>{
      if(!matches(socket,'toggle','state'))return false;
      const node=linked(socket);
      return blinkEvent(input(node,'trigger'))&&['turnon','turnoff'].every(name=>matches(input(node,name),'triggerStub','signal'));
    };
    let visits = 0;
    const compile = (socket: Socket, uv: number): number => {
      const node = linked(socket), port = socket.portName;
      const cacheKey = JSON.stringify([node.id, port, uv]), cached = memo.get(cacheKey);
      if (cached !== undefined) return cached;
      if (active.has(node.id) || active.size >= 192 || ++visits > 4096) throw Error('Cyclic or oversized screen patch.');
      active.add(node.id);
      const read = (name: string, width?: number, coords = uv) => {
        const index = compile(input(node, name), coords);
        if(width!==undefined&&terms[index].width!==width)throw Error(node.type+' '+name+' receives '+terms[index].width+' components; expected '+width+'.');
        return index;
      };
      const out = (name: string) => {if (port !== name) throw Error('Unsupported ' + node.type + ' output ' + port + '.');};
      const kind = node.type.startsWith('builtin.') ? node.type.slice(8) : '';
      let result: number;
      if (Object.hasOwn(operations, kind)) {
        out('result'); const a = read('left'), b = read('right'), x = terms[a].width, y = terms[b].width;
        if (x !== y && x !== 1 && y !== 1) throw Error('Incompatible vector operands.');
        result = add(operations[kind], Math.max(x, y), [a,b]);
      } else switch (kind) {
        case 'mathFloor':case 'mathRound':{
          out('result');const arg=read('left');result=add(kind==='mathFloor'?'floor':'round',terms[arg].width,[arg]);break;
        }
        case 'mathAbs':case 'mathSign':{
          out('result');const arg=read('left');result=add(kind==='mathAbs'?'abs':'sign',terms[arg].width,[arg]);break;
        }
        case 'binaryScalarEqOperator':
          out('result');result=add('equal',1,[read('left',1),read('right',1)]);break;
        case 'negation':
          out('notSignal');result=add('equal',1,[read('signal',1),constant(0,1)]);break;
        case 'IfThenElseOperator':{
          out('result');const condition=read('condition',1),yes=read('then'),no=read('else',terms[yes].width);
          result=add('ifElse',terms[yes].width,[condition,yes,no]);break;
        }
        case 'shaders.fragmentStage':
          // This evaluator already executes the graph per fragment.
          out('out0');result=read('in0');break;
        case 'shaderDerivative': {
          out('out0');
          const mode=node.params.derivativeType;
          const op=mode===0?'dFdx':mode===1?'dFdy':mode===2?'fwidth':undefined;
          if(!op)throw Error('Unimplemented shader derivative mode.');
          const source=read('in0');
          result=add(op,terms[source].width,[source]);
          break;
        }
        case 'vec4Pack':
          out('vec4');result=add('pack',4,['x','y','z','w'].map(k=>read(k,1)));break;
        case 'shaders.colorSpaceConvert':{
          out('out0');const color=read('in0'),from=node.params.inColorSpace,to=node.params.outColorSpace;
          const arg=terms[color].width===4?add('swizzle',3,[color],undefined,'rgb'):checkWidth(color,3);
          if(![0,1,2].includes(from as number)||![0,1,2].includes(to as number))throw Error('Unknown shader color space.');
          if(from===to){result=color;break;}
          const rgb=from===0?arg:add(from===1?'hsvToRgb':'hslToRgb',3,[arg]);
          const converted=to===0?rgb:add(to===1?'rgbToHsv':'rgbToHsl',3,[rgb]);
          result=terms[color].width===4?add('pack',4,[converted,add('swizzle',1,[color],undefined,'w')]):converted;break;
        }
        case 'constantBoolSignal':out('signal');result=constant(Number(bool(node.params.value)),1);break;
        case 'constantScalarSignal': case 'constantVec2Signal': case 'constantVec3Signal': case 'constantVec4Signal':
          out('signal'); result = constant(node.params.value, kind === 'constantScalarSignal' ? 1 : Number(kind[11])); break;
        case 'shaderAttribute':
          out('out0'); if (node.params.variableId !== 3) throw Error('Screen patch uses another shader attribute.');
          result = uv; break;
        case 'shaders.gradient':
          out('out0');
          if(node.params.type===2){result=add('gradientCircular',1,[uv]);break;}
          if(node.params.type!==0&&node.params.type!==1)throw Error('Unsupported gradient shape.');
          result=add('swizzle',1,[uv],undefined,node.params.type===0?'x':'y');break;
        case 'mathSmoothStep':
          out('result');result=add('smoothStep',1,[read('left',1),read('right',1),read('third',1)]);break;
        case 'mathToRange':
          out('result');result=add('mix',1,[read('right',1),read('third',1),read('left',1)]);break;
        case 'mathMix': {
          out('result');
          const start=read('left'),width=terms[start].width;
          result=add('mix',width,[start,read('right',width),read('third',1)]);
          break;
        }
        case 'expSmoothScalar': {
          out('output');
          const damping=node.params.damping;
          if(typeof damping!=='number'||!Number.isFinite(damping)||damping<0)
            throw Error('Invalid exponential smoothing time constant.');
          result=add('expSmooth',1,[read('input',1)],[damping]);
          break;
        }
        case 'shaders.fromRange': case 'shaders.clamp': case 'shaders.mix': {
          out('out0');
          const args=['in0','in1','in2'].map(k=>read(k)),width=Math.max(...args.map(i=>terms[i].width));
          if(args.some(i=>terms[i].width!==width&&terms[i].width!==1))throw Error('Incompatible shader operand dimensions.');
          if(kind==='shaders.mix'&&(terms[args[0]].width!==width||terms[args[1]].width!==width))throw Error('Mismatched mix endpoints.');
          result=add(kind.slice(8),width,args);break;
        }
        case 'deviceInfo': out('screenSize'); result = add('screenSize', 2); break;
        case 'runtime': out('time');result=add('runtimeSeconds',1);break;
        case 'blink':
          if(!blinkEvent(socket))throw Error('Unimplemented blink event source.');
          result=add('blinkCount',1);break;
        case 'toggle':
          if(!blinkToggle(socket))throw Error('Unimplemented toggle input.');
          result=add('mod',1,[read('trigger',1),constant(2,1)]);break;
        case 'sparkle.scriptScalar':
        case 'sparkle.blockScalar':
          out('value');
          if(typeof node.params.name!=='string'||!node.params.name)throw Error('Missing scalar input name.');
          result=add(kind.slice(8),1,[],undefined,node.params.name);break;
        case 'fromScript':
          out('output');
          if(node.params.type!=='Scalar'||typeof node.params.name!=='string'||!this.scriptOutputs.has(node.params.name))
            throw Error('Unsupported scripted patch output.');
          result=add('scriptScalar',1,[],undefined,node.params.name);break;
        case 'shaders.texture':{
          out('out0');const id=node.params.textureId,image=typeof id==='string'?this.images.get(id):undefined;
          if(image)result=add('image',4,[uv],undefined,image.path,image.sampler);
          else if(typeof id==='string'&&this.cameras.has(id))result=add('camera',4,[uv]);
          else throw Error('Compiled patch needs another texture source.');
          break;
        }
        case 'shaders.vectorSwizzler': {
          out('out0'); const source = read('in0'), mask = input(node,'in1'), key = linked(mask).params.value;
          if (!matches(mask,'constantStringSignal','signal') || typeof key !== 'string' || !/^([xyzw01]{1,4}|[rgba01]{1,4})$/.test(key) ||
              [...key].some(c => Math.max('xyzw'.indexOf(c),'rgba'.indexOf(c)) >= terms[source].width)) throw Error('Unsupported channel selection '+String(key)+' for width '+terms[source].width+'.');
          if(/[01]/.test(key)){
            const parts=[...key].map(c=>c==='0'||c==='1'?constant(Number(c),1):add('swizzle',1,[source],undefined,c));
            result=parts.length===1?parts[0]:add('pack',parts.length,parts);
          }else result = add('swizzle', key.length, [source], undefined, key);
          break;
        }
        case 'pointPack': out('point'); result = add('pack',3,[read('x',1),read('y',1),read('z',1)]); break;
        case 'transformSignal': {
          // Rotation is measured in radians. Any unit conversion or offset
          // belongs to the authored graph downstream of this component.
          const transform=input(node,'transform');
          if(!surfacePose||!/^rotation[XYZ]$/.test(port)||!matches(transform,'face','transform'))
            throw Error('Unsupported material transform signal.');
          const face=input(linked(transform),'face');
          if(!matches(face,'facePicker','face'))throw Error('Unsupported material face selection.');
          const picker=linked(face),index=input(picker,'faceIndex');
          if(!matches(index,'constantScalarSignal','signal')||linked(index).params.value!==0||
             !matches(input(picker,'data'),'faceTracker','data'))throw Error('Expected the first tracked face.');
          result=add('faceRotation',1,[],undefined,port.slice(-1).toLowerCase());
          break;
        }
        case '2DPointPack': out('point'); result = add('pack', 2, [read('x',1),read('y',1)]); break;
        case 'shaders.textureSampler': out('out0'); result = read('in0', undefined, read('in1',2)); break;
        case 'shaders.textureTransform': {
          out('out0'); const socket = input(node,'in1'), trans = linked(socket);
          if (!matches(socket,'2DTransformPack','transform')) throw Error('Compiled texture transform is unavailable.');
          const param = (k: string, w: number) => checkWidth(compile(input(trans,k),uv),w);
          const rotation = param('rotation',1);
          if (terms[rotation].op !== 'constant' || terms[rotation].values?.[0] !== 0) throw Error('Rotated texture transform is unavailable.');
          const coords = add('inverseScaleUV', 2, [uv,param('translation',2),param('scale',2),param('pivot',2)]);
          result = read('in0', undefined, coords); break;
        }
        case 'shaders.sdfCircle':
          out('out0');result=add('sdfCircle',1,[uv,read('in0',2),read('in1',1)]);break;
        case 'shaders.sdfRectangle': case 'shaders.sdfPolygon': case 'shaders.sdfEllipse': {
          out('out0'); if (kind !== 'shaders.sdfEllipse' && node.params.sdfVariant !== 0) throw Error('Unsupported distance-field variant.');
          const args = [uv,read('in0',2)];
          if (kind === 'shaders.sdfPolygon') args.push(read('in1',1),read('in2',1));
          else args.push(read('in1',2));
          result = add(kind.slice(8),1,args); break;
        }
        case 'timeDriverWithEnabled':{
          out('driver');
          const reset=input(node,'reset');
          if(!matches(input(node,'reverse'),'triggerStub','signal')||(!matches(reset,'triggerStub','signal')&&!blinkEvent(reset)))
            throw Error('Unimplemented time-driver trigger.');
          const args=[read('duration',1),read('enabled',1)];
          if(blinkEvent(reset))args.push(read('reset',1));
          result=add('timeDriver',1,args,[Number(bool(node.params.looped)),Number(bool(node.params.mirrored))]);break;
        }
        case 'panGesture':{
          out('offset');const reset=input(node,'reset'),enable=input(node,'enabled');
          if(!matches(enable,'constantBoolSignal','signal')||!bool(linked(enable).params.value)||
             !(enabledTap(reset)||matches(reset,'triggerStub','signal')))throw Error('Unimplemented pan gesture input.');
          result=add('panOffset',2,[],[Number(enabledTap(reset))]);break;
        }
        case 'binaryScalarLtOperator':out('result');result=add('less',1,[read('left',1),read('right',1)]);break;
        case 'pulse':
          if(!['onEvent','offEvent'].includes(port))throw Error('Unsupported pulse output '+port+'.');
          result=add('edgePulse',1,[read('signal',1)],[Number(port==='onEvent')]);break;
        case 'random':
          out('output');
          // Independent Random patches can have identical input connections.
          result=add('sampleRandom',1,[read('randomize',1),read('min',1),read('max',1)],undefined,node.id);break;
        case 'counter': {
          out('count'); const limit = node.params.maxCount,tap=input(node,'increase');
          const toggle=matches(tap,'tapGesture','event')&&blinkToggle(input(linked(tap),'enabled'))?input(linked(tap),'enabled'):undefined;
          if ((!enabledTap(tap)&&!toggle) || !matches(input(node,'decrease'),'triggerStub','signal') ||
              !matches(input(node,'jump'),'triggerStub','signal') || typeof limit !== 'number' || !Number.isSafeInteger(limit) || limit < 1 || limit > 65536)
            throw Error('Compiled counter uses another trigger or range.');
          result = add('tapCounter',1,toggle?[checkWidth(compile(toggle,uv),1)]:[],[limit]); break;
        }
        case 'pinchGesture': {
          out('scale'); const enable = input(node,'enabled'), reset = input(node,'reset');
          if (!matches(enable,'constantBoolSignal','signal') || ![true,'true'].includes(linked(enable).params.value as boolean|string) ||
              !(enabledTap(reset) || matches(reset,'triggerStub','signal'))) throw Error('Pinch uses another trigger.');
          result = add('pinch',1,[],[enabledTap(reset) ? 1 : 0]); break;
        }
        case 'optionPicker': {
          out('output'); const selector = read('option',1), options: number[] = [];
          for (let i=1; node.inputs.has('value' + i) && i<=32; i++) options.push(read('value'+i));
          if (!options.length || node.inputs.size !== options.length+1 || options.some(i=>terms[i].width !== terms[options[0]].width) ||
              (terms[selector].op === 'tapCounter' && terms[selector].values![0] > options.length)) throw Error('Patch options or selection are unavailable.');
          result = add('option',terms[options[0]].width,[selector,...options]); break;
        }
        case 'shaders.blend': {
          out('out0'); const src = read('in0'), dst = read('in1'), mode = node.params.mode;
          const op=typeof mode==='number'?shaderBlendOperations[mode]:undefined;
          if (!op||[src,dst].some(i=>![3,4].includes(terms[i].width))) throw Error('Compiled blend mode '+mode+' or color widths '+terms[src].width+'/'+terms[dst].width+' are unavailable.');
          result = add(op,Math.max(terms[src].width,terms[dst].width),[src,dst]); break;
        }
        default: throw Error('Unimplemented patch ' + node.type + '.');
      }
      active.delete(node.id); memo.set(cacheKey,result);
      return result;
    };
    const value = compile(input(sinks[0],'in0'),add('uv',2));
    const output = terms[value].width === 3 ? add('pack',4,[value,constant(1,1)]) : checkWidth(value,4);
    return {terms,output};
  }
}

