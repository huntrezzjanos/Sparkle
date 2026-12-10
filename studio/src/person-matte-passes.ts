export const MATTE_RENDER_SIZE=512;
const FLOAT_EPSILON=2**-23;

/** v181 host 0x14a937ef0 sends 0, 1, 2, or bypass pass 3 at stock defaults. */
export function mattePassIndices(edgeSoftness:number,dilationWidth:number):readonly number[]{
  const defaults=Math.abs(Math.fround(edgeSoftness)-1)<=FLOAT_EPSILON&&
    Math.abs(Math.fround(dilationWidth)-Math.fround(1.8))<=FLOAT_EPSILON;
  return defaults?[3]:[0,1,2];
}

type MattePass =
  | {kind:'threshold'; edgeSoftness:number}
  | {kind:'dilate'; kernelWidth:number}
  | {kind:'erode'};

function readLinear(pixels:Float32Array,width:number,height:number,x:number,y:number):number{
  x=Math.min(width-1,Math.max(0,x));
  y=Math.min(height-1,Math.max(0,y));
  const left=Math.floor(x),top=Math.floor(y);
  const right=Math.min(left+1,width-1),bottom=Math.min(top+1,height-1);
  const fx=x-left,fy=y-top;
  const upper=pixels[top*width+left]*(1-fx)+pixels[top*width+right]*fx;
  const lower=pixels[bottom*width+left]*(1-fx)+pixels[bottom*width+right]*fx;
  return upper*(1-fy)+lower*fy;
}

/** One native Spark segmentation processor pass. The caller supplies the
 * pass order and texture size. Repeat boundaries use a linear clamp sampler. */
export function applyMattePass(
  source:Float32Array,width:number,height:number,pass:MattePass
):Float32Array {
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<=0||height<=0||
    source.length!==width*height||source.some(value=>!Number.isFinite(value)||value<0||value>1))
    throw new Error('Invalid person matte.');
  if(pass.kind==='threshold'){
    if(!Number.isFinite(pass.edgeSoftness)||pass.edgeSoftness<0)
      throw new Error('Invalid person matte edge softness.');
    if(pass.edgeSoftness===0)return Float32Array.from(source,alpha=>alpha<0.5?0:1);
    const edgeLow=0.5-pass.edgeSoftness/2;
    return Float32Array.from(source,alpha=>{
      const t=Math.min(1,Math.max(0,(alpha-edgeLow)/pass.edgeSoftness));
      return t*t*(3-2*t);
    });
  }
  const radius=pass.kind==='erode'?1.74:pass.kernelWidth;
  if(!Number.isFinite(radius)||radius<0)throw new Error('Invalid person matte kernel width.');
  // The native texture-space stride is kernelWidth / (textureSize * 0.5).
  const stride=2*radius;
  const dilating=pass.kind==='dilate';
  const result=new Float32Array(source.length);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    let value=dilating?0:1;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const sample=readLinear(source,width,height,x+dx*stride,y+dy*stride);
      value=dilating?Math.max(value,sample):Math.min(value,sample);
    }
    result[y*width+x]=value;
  }
  return result;
}

