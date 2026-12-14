// Detectron2 mobile operators omitted by ONNX. Keep foreground at index zero.
// All boxes are continuous XYXY in input pixels. One image per call.
function box([x,y,r,b],d,i,width,height,k=1){
  const w=r-x,h=b-y;
  const cx=x+w*(.5+d[i]/k),cy=y+h*(.5+d[i+1]/k);
  const a=w*.5*Math.exp(Math.min(4.135166557,d[i+2]/(k===1?1:5)));
  const c=h*.5*Math.exp(Math.min(4.135166557,d[i+3]/(k===1?1:5)));
  return [Math.max(0,cx-a),Math.max(0,cy-c),Math.min(width,cx+a),Math.min(height,cy+c)];
}
function overlap([x,y,r,b],[a,c,j,k]){
  const inter=Math.max(0,Math.min(r,j)-Math.max(x,a))*Math.max(0,Math.min(b,k)-Math.max(y,c));
  return inter/((r-x)*(b-y)+(j-a)*(k-c)-inter);
}
function keep(rows,threshold,limit){
  const out=[];
  for(const row of rows.sort((a,b)=>b.confidence-a.confidence)){
    if(out.some(other=>overlap(row.box,other.box)>threshold))continue;
    out.push(row);
    if(out.length===limit)break;
  }
  return out;
}
function proposals(anchors,scores,offsets,width,height){
  const [,,h,w]=scores.dims,m=h*w,rows=[];
  const ids=Array.from(scores.data.keys()).sort((a,b)=>scores.data[b]-scores.data[a]).slice(0,300);
  for(const i of ids){
    const a=Math.floor(i/m),q=i%m,x=(q%w)*16,y=Math.floor(q/w)*16;
    const [l,t,r,b]=anchors[a],d=[0,1,2,3].map(j=>offsets.data[(4*a+j)*m+q]);
    const region=box([x+l,y+t,x+r,y+b],d,0,width,height);
    if(region[2]>=region[0]&&region[3]>=region[1]&&region[0]+region[2]<width*2&&region[1]+region[3]<height*2)
      rows.push({box:region,confidence:scores.data[i]});
  }
  return keep(rows,.7,5);
}
function keypoints(heat,i,rect){
  const [,K,h,w]=heat.dims,points=[],v=heat.data;
  for(let k=0;k<K;k++){
    const offset=(i*K+k)*h*w;
    let id=0;
    for(let j=1;j<w*h;j++)if(v[offset+j]>v[offset+id])id=j;
    const x=id%w,y=Math.floor(id/w),peak=v[offset+id];
    const reflect=(n,len)=>n<0?-n:n>=len?2*(len-1)-n:n;
    const f=(a,b)=>v[offset+reflect(y+b,h)*w+reflect(x+a,w)];
    const xx=f(1,0)+f(-1,0)-2*peak,yy=f(0,1)+f(0,-1)-2*peak;
    const xy=.25*(f(1,1)+f(-1,-1)-f(-1,1)-f(1,-1));
    const gx=.5*(f(1,0)-f(-1,0)),gy=.5*(f(0,1)-f(0,-1));
    const det=xx*yy-xy*xy,inv=Math.abs(det)<1e-4?0:1/det;
    let dx=(gy*xy-gx*yy)*inv,dy=(gx*xy-gy*xx)*inv;
    const norm=Math.max(Math.abs(dx),Math.abs(dy),1.5)/1.5;
    dx/=norm;dy/=norm;
    const score=peak+dx*gx+dy*gy+.5*(dx*dx*xx+dy*dy*yy+2*dx*dy*xy);
    let denom=0;
    for(let j=0;j<w*h;j++)denom+=Math.exp(v[offset+j]-peak);
    points.push([rect[0]+(x+.5+dx)*Math.max(1,rect[2]-rect[0])/w,rect[1]+(y+.5+dy)*Math.max(1,rect[3]-rect[1])/h,score,1/denom]);
  }
  return points;
}
export async function createBody(ort,asset,options={executionProviders:['wasm']}){
  const sessions=[];
  async function dispose(){await Promise.all(sessions.splice(0).map(s=>s.release()));}
  const anchors=JSON.parse(new TextDecoder().decode(await asset('priors.json')));
  try{
    for(const name of ['detect','classify','pose']){
      const session=await ort.InferenceSession.create(await asset(name+'.onnx'),options);
      sessions.push(session);
    }
  }catch(e){await dispose();throw e;}
  const [detect,classify,pose]=sessions;
  async function infer(rgba,width,height,minimumConfidence=.05){
    if(!sessions.length||width%16||height%16||width<=0||height<=0||rgba.length!==width*height*4)throw Error('Expected RGBA image with dimensions divisible by 16.');
    const size=width*height,chw=new Float32Array(size*3);
    for(let i=0;i<size;i++){chw[i]=rgba[i*4+2];chw[i+size]=rgba[i*4+1];chw[i+2*size]=rgba[i*4];}
    const feat=await detect.run({'data.1':new ort.Tensor('float32',chw,[1,3,height,width])});
    const regions=proposals(anchors,feat['304'],feat['305'],width,height);
    if(!regions.length)return [];
    function feeds(rows){
      return {'292':feat['292'],rois:new ort.Tensor('float32',Float32Array.from(rows.flatMap(r=>r.box)),[rows.length,4]),batch:new ort.Tensor('int64',new BigInt64Array(rows.length),[rows.length])};
    }
    const pred=await classify.run(feeds(regions));
    const scores=pred['class_prob.1'].data,deltas=pred['331'].data;
    const people=keep(regions.map((r,i)=>({confidence:scores[i*2],box:box(r.box,deltas,4*i,width,height,10)})).filter(r=>r.confidence>Math.max(.05,minimumConfidence)),.5,100);
    if(!people.length)return [];
    const heat=(await pose.run(feeds(people)))['368'];
    return people.map((p,i)=>({...p,points:keypoints(heat,i,p.box)}));
  }
  return {infer,dispose};
}
