/** Matches the staged OpenCV grayscale reference; original camera conversion
 * is still unverified. Canvas supplies top-down, unpremultiplied RGBA bytes. */
export function prepareTrackingPixels(width:number,height:number,rgba:Uint8Array|Uint8ClampedArray){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>1920||height>1080||!(rgba instanceof Uint8Array||rgba instanceof Uint8ClampedArray)||rgba.length!==width*height*4)throw new Error('Invalid tracking pixels');
 const gray=new Uint8Array(width*height),bgr=new Uint8Array(width*height*3);
 for(let i=0;i<gray.length;i++){
  const s=i*4,d=i*3,r=rgba[s],g=rgba[s+1],b=rgba[s+2];
  bgr[d]=b;bgr[d+1]=g;bgr[d+2]=r;
  gray[i]=(r*9798+g*19235+b*3735+16384)>>15;
 }
 return {gray,bgr};
}
