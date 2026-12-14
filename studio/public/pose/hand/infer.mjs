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
  return keep(rows,.7,6);
}

// Bilinear half-pixel sampling implements the detector input resize in the original
// two-stage model and keeps output box coordinates in camera frame pixels.
function resize(rgba,width,height,w,h){
  const size=w*h,chw=new Float32Array(size*3);
  for(let j=0;j<h;j++){
    const v=Math.min(height-1,Math.max(0,(j+.5)*height/h-.5)),y=Math.floor(v),ty=v-y;
    for(let i=0;i<w;i++){
      const u=Math.min(width-1,Math.max(0,(i+.5)*width/w-.5)),x=Math.floor(u),tx=u-x;
      const a=4*(y*width+x),b=x+1<width?a+4:a,c=y+1<height?a+width*4:a,d=c+b-a;
      for(let k=0;k<3;k++){
        const top=rgba[a+k]*(1-tx)+rgba[b+k]*tx,bottom=rgba[c+k]*(1-tx)+rgba[d+k]*tx;
        chw[(2-k)*size+j*w+i]=top*(1-ty)+bottom*ty;
      }
    }
  }
  return chw;
}
export async function createHand(ort,asset,options={executionProviders:['wasm']}){
  const sessions=[];
  async function dispose(){await Promise.all(sessions.splice(0).map(s=>s.release()));}
  const anchors=JSON.parse(new TextDecoder().decode(await asset('priors.json')));
  try{
    for(const name of ['detect','classify']){
      const session=await ort.InferenceSession.create(await asset(name+'.onnx'),options);
      sessions.push(session);
    }
  }catch(e){await dispose();throw e;}
  const [detect,classify]=sessions;
  async function infer(rgba,width,height,minimumConfidence=.05){
    if(!sessions.length||width<=0||height<=0||!Number.isInteger(width)||!Number.isInteger(height)||rgba.length!==width*height*4)
      throw Error('Expected a non-empty RGBA image.');
    const factor=Math.min(224/Math.min(width,height),448/Math.max(width,height));
    const w=Math.max(1,Math.round(width*factor)),h=Math.max(1,Math.round(height*factor));
    const chw=resize(rgba,width,height,w,h);
    const feat=await detect.run({'detector_input':new ort.Tensor('float32',chw,[1,3,h,w])});
    const regions=proposals(anchors,feat['482'],feat['483'],width,height);
    if(!regions.length)return [];
    const pred=await classify.run({'466':feat['466'],rois:new ort.Tensor('float32',Float32Array.from(regions.flatMap(r=>r.box)),[regions.length,4]),batch:new ort.Tensor('int64',new BigInt64Array(regions.length),[regions.length])});
    const scores=pred['class_prob.1'].data,deltas=pred['513'].data;
    const found=keep(regions.map((r,i)=>({confidence:scores[i*2],box:box(r.box,deltas,4*i,width,height,10)}))
      .filter(r=>r.confidence>.05&&r.confidence>=minimumConfidence),.5,6);
    return found.map(r=>{
      const bounds=r.box.map((v,i)=>v*(i%2?height/h:width/w));
      return {confidence:r.confidence,box:bounds,center:[(bounds[0]+bounds[2])*.5,(bounds[1]+bounds[3])*.5]};
    });
  }
  return {infer,dispose};
}
function expanded([l,t,r,b]){
  const dx=(r-l)*.25,dy=(b-t)*.25;
  return [l-dx,t-dy,r+dx,b+dy];
}
// Match archived simulator slots. These are temporal identities, not handedness.
export function createHandSlots(){
  const slots=[null,null];
  function reset(){slots.fill(null);}
  function update(detections,width,height){
    const good=detections.filter(r=>r.confidence>=.8&&r.box[2]>r.box[0]&&r.box[3]>r.box[1]).map(r=>r.box.map((x,i)=>x/(i%2?height:width)));
    const pairs=[],matched=new Set(),used=new Set();
    slots.forEach((s,i)=>{if(s)good.forEach((r,j)=>pairs.push([overlap(expanded(s.box),expanded(r)),i,j]));});
    pairs.sort(([a,i,j],[b,k,l])=>b-a||k-i||l-j);
    for(const [iou,i,j] of pairs){
      if(!(iou>=.15)||matched.has(i)||used.has(j))continue;
      slots[i]={box:good[j],missed:0};matched.add(i);used.add(j);
    }
    slots.forEach((s,i)=>{if(s&&!matched.has(i)&&++s.missed>2)slots[i]=null;});
    good.forEach((box,j)=>{const i=slots.indexOf(null);if(!used.has(j)&&i>=0)slots[i]={box,missed:0};});
    return slots.flatMap(s=>s?[Math.round((s.box[0]+s.box[2])*2048),Math.round((s.box[1]+s.box[3])*2048)]:[-1,-1]);
  }
  return {update,reset};
}
