// Body Select indices should survive confidence reordering while people
// remain in view. The matching convention follows the recorded body clips.
const overlap=(a,b)=>{
  const [x,y,r,t]=a,[u,v,w,k]=b;
  const intersection=Math.max(0,Math.min(r,w)-Math.max(x,u))*Math.max(0,Math.min(t,k)-Math.max(y,v));
  return intersection/Math.max(.000001,(r-x)*(t-y)+(w-u)*(k-v)-intersection);
};
function expand([x,y,r,t]){
  const dx=(r-x)*.25,dy=(t-y)*.25;
  return [x-dx,y-dy,r+dx,t+dy];
}
export function bodySequence(){
  let previous=[],time=0,size='';
  return function sample(detections,width,height,seconds,reset){
    const key=width+'x'+height;
    if(reset||key!==size||seconds<time||seconds-time>1)previous=[];
    time=seconds;size=key;
    const candidates=detections.filter(d=>d.confidence>=.8&&d.points?.length===21&&
      d.box?.length===4&&d.box.every(Number.isFinite)&&d.box[2]>d.box[0]&&d.box[3]>d.box[1]);
    const boxes=candidates.map(d=>expand(d.box));
    const pairs=previous.flatMap((box,i)=>boxes.map((b,j)=>[overlap(box,b),i,j]));
    const used=new Set(),assigned=new Map();
    for(const [value,i,j] of pairs.sort((a,b)=>b[0]-a[0])){
      if(value<=.2||used.has(j)||assigned.has(i))continue;
      assigned.set(i,j);used.add(j);
    }
    const order=previous.map((_,i)=>assigned.get(i)).filter(i=>i!==undefined);
    for(let j=0;j<boxes.length;j++)if(!used.has(j))order.push(j);
    previous=order.map(i=>boxes[i]);
    const result=[];
    for(const i of order){
      // The 21-point v181 schema stores the two arms and two legs at 9..20.
      for(const [x,y] of candidates[i].points.slice(9,21)){
        if(!Number.isFinite(x)||!Number.isFinite(y))result.push(NaN,NaN);
        else result.push(Math.round(x/width*4096),Math.round(y/height*4096));
      }
    }
    return result;
  };
}
