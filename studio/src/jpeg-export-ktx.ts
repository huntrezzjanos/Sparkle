// RGB encoders for the KTX 1 device records. The basic profile stays a browser
// image. Each compressed target receives real blocks, not a renamed image file.
// The inverse layout is checked by compat-core's ktx.rs in the test suite.
export type RGBImage={width:number;height:number;data:Uint8ClampedArray};
function validate({width:w,height:h,data}:RGBImage){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>1024||h>1024||data.length!==w*h*4)
  throw Error('Invalid RGB device texture dimensions.');
}
function ktx(w:number,h:number,format:number,size:number){
 const pvr=format!==0x9274,offset=pvr?100:68;
 const bytes=new Uint8Array(offset+size),v=new DataView(bytes.buffer);
 bytes.set([171,75,84,88,32,49,49,187,13,10,26,10]);
 [0x04030201,0,1,0,format,0x1907,w,h,0,0,1,1,pvr?32:0].forEach((n,i)=>v.setUint32(12+i*4,n,true));
 if(pvr){
  const pair=new TextEncoder().encode('KTXorientation\0S=r,T=d,R=i\0');
  v.setUint32(64,pair.length,true);
  bytes.set(pair,68);
 }
 v.setUint32(offset-4,size,true);
 return {bytes,v,offset};
}
const etcTables=[[2,8],[5,17],[9,29],[13,42],[18,60],[24,80],[33,106],[47,183]];
const clamp=(n:number)=>Math.max(0,Math.min(255,n));
const sq=(x:number)=>x*x;
/** ETC2 RGB8, individual mode. Select the split by color separation and the
 * intensity table by squared residual across all eight pixels of each half. */
export function etcTexture(image:RGBImage):Uint8Array{
 validate(image);
 const {data,width:w,height:h}=image,bw=Math.ceil(w/4),bh=Math.ceil(h/4);
 const {bytes,offset,v}=ktx(w,h,0x9274,bw*bh*8);
 const px=new Int32Array(16),total=new Int32Array(12);
 let pos=offset;
 for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){
  total.fill(0);
  for(let i=0;i<16;i++){
   const a=i>>2,b=i&3,idx=(Math.min(y+b,h-1)*w+Math.min(x+a,w-1))*4;
   px[i]=idx;
   for(let c=0;c<3;c++){
    total[c+(a>>1)*3]+=data[idx+c];
    total[c+6+(b>>1)*3]+=data[idx+c];
   }
  }
  const separation=(s:number)=>sq(total[s]-total[s+3])+sq(total[s+1]-total[s+4])+sq(total[s+2]-total[s+5]);
  const flip=separation(6)>separation(0)?1:0;
  let hi=flip,lo=0;
  for(let side=0;side<2;side++){
   const at=6*flip+3*side,r=Math.round(total[at]/136),g=Math.round(total[at+1]/136),b=Math.round(total[at+2]/136);
   hi|=(r<<24|g<<16|b<<8)<<((1-side)*4);
   let best=Infinity,choice=0,bits=0;
   for(let q=0;q<8;q++){
    const [small,large]=etcTables[q];
    let loss=0,word=0;
    for(let j=0;j<8;j++){
     const i=flip?(j>>1)*4+(j&1)+2*side:j+8*side;
     const k=px[i],dr=data[k],dg=data[k+1],db=data[k+2];
     const delta=dr+dg+db-17*(r+g+b);
     const high=2*Math.abs(delta)>3*(small+large);
     const adjust=(delta<0?-1:1)*(high?large:small);
     loss+=sq(clamp(r*17+adjust)-dr)+sq(clamp(g*17+adjust)-dg)+sq(clamp(b*17+adjust)-db);
     if(loss>=best)break;
     if(high)word|=1<<i;
     if(delta<0)word|=1<<(16+i);
    }
    if(loss<best){best=loss;choice=q;bits=word;}
   }
   hi|=choice<<(side===0?5:2);
   lo|=bits;
  }
  v.setUint32(pos,hi);v.setUint32(pos+4,lo);pos+=8;
 }
 return bytes;
}
function morton(x:number,y:number,side:number){
 let result=0,shift=0;
 for(let bit=1;bit<side;bit*=2,shift++)result|=((y&bit)|((x&bit)<<1))<<shift;
 return result|((x|y)>>shift)<<(2*shift);
}
/** Opaque PVRTC1. Quantize a pair of representative colors per block, then
 * choose modulation against the same bilinear endpoint interpolation that
 * a PVRTC sampler uses. The low flag bit of endpoint A selects direct mode. */
export function pvrTexture(image:RGBImage,twoBpp:boolean):Uint8Array{
 validate(image);
 const {data,width:w,height:h}=image,tw=twoBpp?8:4,bw=w/tw,bh=h/4;
 if(w!==h||w<tw*2||w&(w-1))throw Error('PVRTC needs a square power of two image.');
 const {bytes,offset,v}=ktx(w,h,twoBpp?0x8c01:0x8c00,bw*bh*8);
 const endpoints=new Uint8Array(bw*bh*6),sums=new Int32Array(6);
 const word=(x:number,y:number)=>offset+morton(x,y,bw)*8;
 const lum=(i:number)=>data[i]+2*data[i+1]+data[i+2];
 for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){
  const start=4*(y*4*w+x*tw);
  let mean=0,count=0;
  for(let j=0;j<4;j++)for(let i=0;i<tw;i++)mean+=lum(start+4*(j*w+i));
  mean/=4*tw;sums.fill(0);
  for(let j=0;j<4;j++)for(let i=0;i<tw;i++){
   const k=start+4*(j*w+i),which=lum(k)<mean?0:3;
   if(!which)count++;
   for(let c=0;c<3;c++)sums[which+c]+=data[k+c];
  }
  const base=word(x,y),index=(y*bw+x)*6;
  for(let side=0;side<2;side++){
   const n=side?tw*4-count:count||tw*4;
   let code=0x8000;
   for(let channel=0;channel<3;channel++){
    const blueA=channel===2&&side===0;
    const value=sums[(side||!count?3:0)+channel]/n;
    const q=Math.round(value*(blueA?15:31)/255);
    const bits=blueA?q*2:q;
    code|=bits<<((2-channel)*5);
    const component=bits|(blueA?q>>3:0);
    endpoints[index+3*side+channel]=component*8+(component>>2);
   }
   v.setUint16(base+4+side*2,code,true);
  }
 }
 const colors=new Float32Array(6);
 for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){
  let bits=0;
  for(let j=0;j<4;j++)for(let i=0;i<tw;i++){
   const bx=x-(i<tw/2?1:0),by=y-(j<2?1:0);
   const x0=bx&(bw-1),x1=(bx+1)&(bw-1),y0=(by&(bh-1))*bw,y1=((by+1)&(bh-1))*bw;
   const fx=((i+tw/2)%tw)/tw,fy=((j+2)%4)/4;
   const idx=4*((y*4+j)*w+x*tw+i);
   for(let c=0;c<6;c++)colors[c]=(1-fy)*((1-fx)*endpoints[6*(x0+y0)+c]+fx*endpoints[6*(x1+y0)+c])+
      fy*((1-fx)*endpoints[6*(x0+y1)+c]+fx*endpoints[6*(x1+y1)+c]);
   let dot=0,norm=0;
   for(let c=0;c<3;c++){
    const d=colors[c+3]-colors[c];
    dot+=d*(data[idx+c]-colors[c]);norm+=d*d;
   }
   const code=twoBpp?Number(dot>norm*.5):dot<=norm*3/16?0:dot<=norm*.5?1:dot<=norm*13/16?2:3;
   bits|=code<<((j*tw+i)*(twoBpp?1:2));
  }
  v.setUint32(word(x,y),bits,true);
 }
 return bytes;
}
