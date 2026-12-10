const SIZE=96;
const PIXELS=SIZE*SIZE;

interface Tensor {
  data:Float32Array;
  dims:readonly number[];
  dispose():void;
}
interface Session {
  run(input:{planar:Tensor}):Promise<{mask:Tensor}>;
  release():Promise<void>;
}
interface Ort {
  env:{wasm:{numThreads:number;wasmPaths:string}};
  InferenceSession:{create(url:string,options:{executionProviders:['wasm']}):Promise<Session>};
  Tensor:new(type:'float32',data:Float32Array,dims:number[])=>Tensor;
}

export type MatteFrame={width:number;height:number;rgba:Uint8Array};

function cameraPlane(input:MatteFrame):Float32Array {
  const {width,height,rgba}=input;
  const output=new Float32Array(PIXELS*3);
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
    const u=Math.min(width-1,Math.max(0,(x+0.5)*width/SIZE-0.5));
    const v=Math.min(height-1,Math.max(0,(y+0.5)*height/SIZE-0.5));
    const left=Math.floor(u), top=Math.floor(v);
    const right=Math.min(left+1,width-1),bottom=Math.min(top+1,height-1);
    const fx=u-left,fy=v-top;
    const rgb=[0,1,2].map(channel=>{
      const upper=rgba[(top*width+left)*4+channel]*(1-fx)+rgba[(top*width+right)*4+channel]*fx;
      const lower=rgba[(bottom*width+left)*4+channel]*(1-fx)+rgba[(bottom*width+right)*4+channel]*fx;
      return (upper*(1-fy)+lower*fy)/255;
    });
    const [r,g,b]=rgb;
    const index=y*SIZE+x;
    output[index]=0.299*r+0.587*g+0.114*b;
    output[index+PIXELS]=-0.168736*r-0.331264*g+0.5*b;
    output[index+PIXELS*2]=0.5*r-0.418688*g-0.081312*b;
  }
  return output;
}

/** Local native-model adapter. Camera planes use a diagnostic BT.601 transform
 * until the archived capture adapter has been matched. */
export class PersonMatteInference {
  private runtime?:Promise<Ort>;
  private sessions=new Map<string,Promise<Session>>();
  private disposed=false;
  constructor(private base:URL){}

  private loadOrt():Promise<Ort>{
    if(!this.runtime){
      const moduleUrl=new URL('runtime/ort.wasm.min.mjs',this.base).href;
      this.runtime=import(/* @vite-ignore */moduleUrl).then((ort:Ort)=>{
        ort.env.wasm.numThreads=1;
        ort.env.wasm.wasmPaths=new URL('runtime/',this.base).href;
        return ort;
      });
    }
    return this.runtime;
  }

  async run(frame:MatteFrame,previous?:Float32Array){
    if(this.disposed)throw Error('Person matte inference is closed.');
    const profile=previous?'track':'detect';
    const pixels=cameraPlane(frame);
    const ort=await this.loadOrt();
    if(this.disposed)throw Error('Person matte inference is closed.');
    let pending=this.sessions.get(profile);
    if(!pending){
      pending=ort.InferenceSession.create(new URL('model/'+profile+'.onnx',this.base).href,{executionProviders:['wasm']});
      this.sessions.set(profile,pending);
    }
    const session=await pending;
    if(this.disposed)throw Error('Person matte inference is closed.');
    const planar=previous?new Float32Array(4*PIXELS):pixels;
    if(previous){planar.set(pixels);planar.set(previous,3*PIXELS);}
    const tensor=new ort.Tensor('float32',planar,[1,previous?4:3,SIZE,SIZE]);
    try{
      const {mask}=await session.run({planar:tensor});
      try{
        if(mask.dims.join()!=='1,1,96,96'||!(mask.data instanceof Float32Array))throw Error('Invalid person matte output.');
        return new Float32Array(mask.data);
      }finally{mask.dispose();}
    }finally{tensor.dispose();}
  }

  dispose(){
    this.disposed=true;
    for(const pending of this.sessions.values())void pending.then(session=>session.release()).catch(()=>{});
    this.sessions.clear();
  }
}

