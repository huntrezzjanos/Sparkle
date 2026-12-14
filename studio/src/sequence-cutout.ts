import type {CompatibilityCore} from './core';

// PVRTC1 4bpp stores two bilinearly interpolated endpoints per 4x4 word.
// Punch-through mode (bit 0 of endpoint A) uses modulation 2 for zero
// alpha. The inverse bit and interpolation layout is in ktx-codecs/pvrtc.rs.
function word(x:number,y:number,side:number){
 let result=0;
 for(let bit=1,shift=0;bit<side;bit<<=1,shift++)result|=((y&bit)|((x&bit)<<1))<<shift;
 return 100+8*result;
}
type Pixels=ArrayLike<number>;
function encodeCutout(bytes:Uint8Array,rgba:Pixels,width:number){
 const candidate=bytes.slice(),view=new DataView(candidate.buffer),side=width/4;
 const endpoints=new Uint8Array(side*side*6),sums=new Float64Array(6);
 const luminance=(i:number)=>rgba[i]+2*rgba[i+1]+rgba[i+2];
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  const at=word(x,y,side);
  // Ignore RGB stored under transparent pixels. Empty words borrow
  // visible neighboring colors for their interpolated edge endpoints.
  const start=4*(4*y*width+4*x);
  let weight=0,average=0,low=0;
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
   const p=start+4*(j*width+i),a=rgba[p+3];
   if(a<128)continue;
   weight+=a;average+=a*luminance(p);
  }
  sums.fill(0);
  if(weight){
   average/=weight;
   for(let j=0;j<4;j++)for(let i=0;i<4;i++){
    const p=start+4*(j*width+i),a=rgba[p+3];
    if(a<128)continue;
    const k=luminance(p)<average?0:3;
    for(let c=0;c<3;c++)sums[k+c]+=rgba[p+c]*a;
    if(!k)low+=a;
   }
  }else{
   for(let j=-1;j<=4;j++)for(let i=-1;i<=4;i++){
    const p=4*(((4*y+j)&(width-1))*width+((4*x+i)&(width-1))),a=rgba[p+3];
    if(a<128)continue;
    weight+=a;
    for(let c=0;c<3;c++)sums[c+3]+=rgba[p+c]*a;
   }
  }
  for(let slot=0;slot<2;slot++){
   const count=(slot?weight-low:low||weight)||1,source=slot||!low?3:0;
   let bits=slot?0x8000:0x8001;
   for(let c=0;c<3;c++){
    const blueA=!slot&&c===2;
    const n=Math.round(sums[source+c]/count*(blueA?15:31)/255);
    bits|=(blueA?n<<1:n)<<((2-c)*5);
    endpoints[6*(y*side+x)+3*slot+c]=blueA?(n<<1)|(n>>3):n;
   }
   view.setUint16(at+4+2*slot,bits,true);
  }
 }
 const colors=new Uint16Array(6);
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  let bits=0;
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
   const p=4*((4*y+j)*width+4*x+i),shift=2*(j*4+i);
   if(rgba[p+3]<128){bits|=2<<shift;continue;}
   const bx=x-Number(i<2),by=y-Number(j<2),mask=side-1;
   const l=bx&mask,r=(bx+1)&mask,t=(by&mask)*side,b=((by+1)&mask)*side;
   const fx=(i+2)%4,fy=(j+2)%4;
   for(let c=0;c<6;c++){
    const q=(4-fy)*((4-fx)*endpoints[6*(t+l)+c]+fx*endpoints[6*(t+r)+c])+
                  fy*((4-fx)*endpoints[6*(b+l)+c]+fx*endpoints[6*(b+r)+c]);
    colors[c]=(q>>1)+(q>>6);
   }
   let dot=0,norm=0;
   for(let c=0;c<3;c++){
    const d=colors[c+3]-colors[c];dot+=d*(rgba[p+c]-colors[c]);norm+=d*d;
   }
   bits|=(dot<=norm/4?0:dot<=3*norm/4?1:3)<<shift;
  }
  view.setUint32(word(x,y,side),bits,true);
 }
 return candidate;
}

function error(a:Pixels,b:Pixels){
 let alpha=0,color=0;
 for(let i=0;i<a.length;i+=4){
  const aa=a[i+3],ab=b[i+3];
  alpha+=Math.abs(aa-ab);
  for(let c=0;c<3;c++)color+=Math.abs(a[i+c]*aa-b[i+c]*ab);
 }
 return {alpha,color};
}

/** Keep smooth alpha on gradients. For cutouts, choose punch-through only
 * when the actual decoded image beats the existing encoder for both alpha
 * and visible RGB. Never modify the input bytes or editable texture. */
export function preferCutout(core:CompatibilityCore,png:Uint8Array,encoded:Uint8Array){
 const header=new DataView(encoded.buffer,encoded.byteOffset,encoded.byteLength);
 if(encoded.length<100||header.getUint32(28,true)!==0x8c02||header.getUint32(60,true)!==32||
    header.getUint32(56,true)!==1)return encoded;
 const width=header.getUint32(36,true);
 if(width!==header.getUint32(40,true)||width<8||width>1024||width&(width-1)||encoded.length!==100+width*width/2)return encoded;
 const image=core.png(png);
 if(image.width!==width||image.height!==width)return encoded;
 const rgba=image.rgba;
 let min=0;
 for(let i=3;i<rgba.length;i+=4)min+=Math.min(rgba[i],255-rgba[i]);
 const baseline=error(rgba,core.ktx(encoded).rgba);
 if(min>=baseline.alpha)return encoded;
 const candidate=encodeCutout(encoded,rgba,width);
 const next=error(rgba,core.ktx(candidate).rgba);
 return next.alpha<baseline.alpha&&next.color<=baseline.color?candidate:encoded;
}
