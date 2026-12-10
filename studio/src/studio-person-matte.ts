import {PersonMatteInference} from './person-matte-inference';
import {publicAsset} from './public-asset';

/** Both Studio viewports receive the same decoded frame. Run the mask once,
 * keeping only the newest pending frame while the detector or tracker runs. */
export class StudioPersonMatte {
  private model=new PersonMatteInference(new URL(publicAsset('/person-matte/'),location.href));
  private previous?:Float32Array;
  private last?:{image:HTMLCanvasElement;time:number;width:number;height:number;revision:number};
  private pending?:{image:HTMLCanvasElement;time:number;revision:number};
  private busy=false;
  private generation=0;
  private failed=false;
  private closed=false;
  private canvas=document.createElement('canvas');
  constructor(private apply:(mask:Float32Array,time:number,revision:number)=>void,private error:(message:unknown)=>void){}
  reset(){
    ++this.generation;this.previous=undefined;this.pending=undefined;this.last=undefined;this.failed=false;
  }
  dispose(){
    this.reset();this.closed=true;
    if(!this.busy)this.model.dispose();
  }
  frame(image:HTMLCanvasElement,time:number,revision:number){
    const old=this.last;
    if(old&&(old.image!==image||old.revision!==revision||old.width!==image.width||old.height!==image.height||
        time<old.time||time-old.time>0.5))this.reset();
    else if(old?.time===time)return;
    if(this.failed||this.closed)return;
    this.last={image,time,revision,width:image.width,height:image.height};
    this.pending={image,time,revision};void this.flush();
  }
  private async flush(){
    if(this.busy||!this.pending)return;
    this.busy=true;const {image,time,revision}=this.pending;this.pending=undefined;
    const generation=this.generation;
    try{
      const {width,height}=image;
      if(this.canvas.width!==width||this.canvas.height!==height){this.canvas.width=width;this.canvas.height=height;}
      const ctx=this.canvas.getContext('2d',{willReadFrequently:true})!;
      ctx.drawImage(image,0,0);
      const pixels=ctx.getImageData(0,0,width,height).data;
      const mask=await this.model.run({width,height,rgba:new Uint8Array(pixels.buffer,pixels.byteOffset,pixels.byteLength)},this.previous);
      if(this.generation===generation){this.previous=mask;this.apply(mask,time,revision);}
    }catch(error){
      if(this.generation===generation){this.failed=true;this.pending=undefined;this.error(error);}
    }finally{this.busy=false;if(this.closed)this.model.dispose();else void this.flush();}
  }
}
