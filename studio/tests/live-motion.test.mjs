import assert from 'node:assert/strict';
import {test,after} from 'node:test';
import {createServer} from 'vite';
import {bodySequence} from '../src/body-association.mjs';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {cropBodyPoints,bodyFocalLength,bodyPoint,swapBodySides}=await server.ssrLoadModule('/src/body-ports.ts');

function person(x,confidence){
  return {confidence,box:[x-12,10,x+12,200],points:Array.from({length:21},(_,i)=>[x,i*10,1,.3])};
}
test('body selection follows the matching subject until a loss, rewind or source change',()=>{
  const read=bodySequence(),left=person(64,.95),right=person(192,.85);
  const r=read([left,right],256,256,0,true);
  assert.equal(r.length,48);assert.deepEqual(r.slice(0,6),[1024,1440,1024,1600,1024,1760]);
  assert.deepEqual(read([right,left],256,256,.05,false),r);
  assert.equal(read([right,left],256,256,.06,true)[0],3072);
  assert.equal(read([left,right],256,256,.04,false)[0],1024);
  assert.deepEqual(read([person(40,.3)],256,256,.07,false),[]);
  assert.equal(read([right,left],256,256,.08,false)[0],3072);
});
test('camera crop, patch coordinates and uncalibrated focal plane agree for square, portrait and landscape input',()=>{
  for(const [w,h,X,Y] of [[480,360,390,844],[360,480,844,390],[352,352,390,844],[1920,1080,768,1024],[180,480,390,844]]){
    const input=Array.from({length:24},(_,i)=>i%2?2260:1930);
    const row=cropBodyPoints(input,w,h,X,Y);
    const [x,y]=bodyPoint(row,0,'bodyLeftLeg2D',102,X,Y);
    const scale=Math.max(X/w,Y/h);
    const focal=bodyFocalLength(w,h,X,Y);
    assert(Math.abs((1930/4096-.5)*w*scale-(x-X/2))<1e-8);
    assert(Math.abs((2260/4096-.5)*h*scale-(y-Y/2))<1e-8);
    assert(Math.abs(focal*scale-Math.max(X,Y))<1e-8);
    if(w===h)assert.deepEqual(row,input);
  }
});
test('a visible dancer has priority over a cropped bystander, while indexed patches can still access both',()=>{
  const sample=bodySequence()([person(10,.97),person(130,.94)],256,256,0,true);
  const row=cropBodyPoints(sample,256,256,390,844);
  assert.equal(row.length,48);
  assert.equal(row[0],sample[24]);assert.equal(row[24],sample[0]);
  const digits=Array.from({length:48},(_,i)=>i);
  const swapped=swapBodySides(digits);
  assert.deepEqual([swapped[0],swapped[6],swapped[12],swapped[18],swapped[24]],[6,0,18,12,30]);
  assert.deepEqual(swapBodySides(swapped),digits);
  assert.deepEqual(cropBodyPoints([1,2],480,360,390,844),[]);
});
test('a stale hand inference cannot keep an old input alive or supply another clip',async()=>{
  const {createLiveBody}=await server.ssrLoadModule('/src/live-body.ts');
  const old={Worker:globalThis.Worker,document:globalThis.document,window:globalThis.window,location:globalThis.location};
  const instances=[];
  try{
    globalThis.Worker=class {
      constructor(){instances.push(this);}
      postMessage(request){this.request=request;}
      terminate(){this.stopped=true;}
    };
    globalThis.document={createElement:()=>({getContext:()=>({drawImage(){},getImageData(){return {data:new Uint8ClampedArray(4)};}})})};
    globalThis.window=globalThis;globalThis.location={origin:'http://localhost'};
    const first=createLiveBody('hands'),frame={width:480,height:360};
    const pending=first.detect(frame,0);
    assert.equal(instances[0].request.kind,'hands');
    await assert.rejects(first.detect(frame,1),/progress/);
    first.close();assert(instances[0].stopped);await assert.rejects(pending,/closed/);
    instances[0].onmessage({data:{id:1,points:[123,456,-1,-1]}});
    const next=createLiveBody(),result=next.detect(frame,1,true);
    assert.equal(instances[1].request.kind,'body');
    assert.equal(instances[1].request.reset,true);
    instances[1].onmessage({data:{id:1,points:[]}});
    assert.deepEqual(await result,[]);next.close();
  }finally{
    for(const [name,original] of Object.entries(old))if(original===undefined)delete globalThis[name];else globalThis[name]=original;
  }
});
