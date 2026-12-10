import type {TextureFrame} from './captured-file-imports';

interface FrameSource {image:ImageBitmap;width:number;height:number;duration?:number}
interface GifDecoder {
  tracks:{ready:Promise<void>;selectedTrack:{frameCount:number}};
  decode(options:{frameIndex:number}):Promise<{image:VideoFrame}>;
  close():void;
}
async function decodeFrames(file:File):Promise<FrameSource[]>{
  if(!/\.(gif|png|jpe?g)$/i.test(file.name))throw Error('Choose GIF, PNG or JPEG images.');
  if(!/\.gif$/i.test(file.name)){
    const image=await createImageBitmap(file);
    return [{image,width:image.width,height:image.height}];
  }
  const Decoder=(globalThis as unknown as {ImageDecoder?:new(options:{data:ArrayBuffer;type:string})=>GifDecoder}).ImageDecoder;
  if(!Decoder)throw Error('This browser needs PNG or JPEG frames for animation. Animated GIF import requires ImageDecoder.');
  const reader=new Decoder({data:await file.arrayBuffer(),type:'image/gif'}),frames:FrameSource[]=[];
  try{
    await reader.tracks.ready;
    for(let i=0;i<reader.tracks.selectedTrack.frameCount;i++){
      const {image}=await reader.decode({frameIndex:i});
      try{
        const bitmap=await createImageBitmap(image);
        frames.push({image:bitmap,width:bitmap.width,height:bitmap.height,duration:(image.duration||0)/1000});
      }finally{image.close();}
    }
    return frames;
  }catch(error){frames.forEach(f=>f.image.close());throw error;}finally{reader.close();}
}
function draw(ctx:CanvasRenderingContext2D,frame:FrameSource,factor:number){
  const w=Math.max(1,Math.round(frame.width*factor)),h=Math.max(1,Math.round(frame.height*factor));
  if(ctx.canvas.width!==w)ctx.canvas.width=w;
  if(ctx.canvas.height!==h)ctx.canvas.height=h;
  ctx.clearRect(0,0,w,h);ctx.drawImage(frame.image,0,0,w,h);
}
export function openTextureAnimation(save:(name:string,frames:TextureFrame[],rate:number,plane:boolean)=>Promise<void>){
  const dialog=document.createElement('dialog');dialog.className='captured-animation';dialog.setAttribute('aria-label','Import Texture Animation');
  dialog.innerHTML='<header>Import Texture Animation<button type="button" aria-label="Close">×</button></header><main><section class="animation-preview"><strong>Preview</strong><div><canvas hidden></canvas><label>Add Textures<small>Choose .gif, .png or .jpg files</small><button type="button" data-choose>Choose Files</button></label></div><button type="button" data-play hidden>Pause</button></section><aside><strong>Optimization</strong><label><input type="checkbox" data-resize> Texture Reduction</label><select aria-label="Texture reduction" hidden><option value=".75">75%</option><option value=".5">50%</option><option value=".25">25%</option></select><label><input type="checkbox" data-thin> Frame Reduction</label><select aria-label="Frame reduction" hidden><option value="2">Every second frame</option><option value="3">Every third frame</option><option value="4">Every fourth frame</option></select><section><strong>Total File Size</strong><p data-size></p></section><strong>Import Options</strong><label><input type="checkbox" data-plane checked> Add to Plane</label></aside></main><footer><span role="status"></span><button type="button" data-cancel>Cancel</button><button type="button" data-import disabled>Import</button></footer>';
  document.body.append(dialog);dialog.showModal();
  const find=<T extends HTMLElement>(s:string)=>dialog.querySelector<T>(s)!;
  const choose=find<HTMLButtonElement>('[data-choose]'),play=find<HTMLButtonElement>('[data-play]'),commit=find<HTMLButtonElement>('[data-import]'),status=find('[role=status]');
  const resize=find<HTMLInputElement>('[data-resize]'),thin=find<HTMLInputElement>('[data-thin]'),sizes=find<HTMLSelectElement>('select[aria-label="Texture reduction"]'),steps=find<HTMLSelectElement>('select[aria-label="Frame reduction"]');
  const file=document.createElement('input');file.type='file';file.accept='.gif,.png,.jpg,.jpeg';file.multiple=true;file.hidden=true;
  dialog.append(file);
  const canvas=find<HTMLCanvasElement>('canvas'),ctx=canvas.getContext('2d')!;
  let frames:FrameSource[]=[],name='animation',bytes=0,frame=0,timer=0,playing=true,closed=false,choosing=0,rate=24;
  const factor=()=>resize.checked?Number(sizes.value):1;
  const stride=()=>thin.checked?Number(steps.value):1;
  const active=()=>frames.filter((_,i)=>i%stride()===0);
  function update(){
    clearInterval(timer);
    sizes.hidden=!resize.checked;steps.hidden=!thin.checked;
    const list=active();
    if(!list.length)return;
    frame=Math.min(frame,list.length-1);
    const redraw=()=>draw(ctx,list[frame],factor());
    redraw();
    find('[data-size]').textContent=bytes.toLocaleString()+' bytes · '+canvas.width+' × '+canvas.height+' px · '+list.length+' frames';
    play.hidden=list.length<2;play.textContent=playing?'Pause':'Play';
    if(playing&&list.length>1)timer=window.setInterval(()=>{frame=(frame+1)%list.length;redraw();},Math.max(1,1000*stride()/rate));
  }
  function release(){closed=true;choosing++;clearInterval(timer);frames.forEach(f=>f.image.close());dialog.remove();}
  dialog.addEventListener('close',release,{once:true});
  dialog.querySelectorAll<HTMLButtonElement>('[aria-label=Close],[data-cancel]').forEach(b=>b.onclick=()=>dialog.close());
  choose.onclick=()=>file.click();
  file.onchange=async()=>{
    const batch=++choosing,files=Array.from(file.files??[]).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
    if(!files.length)return;
    const next:FrameSource[]=[];choose.disabled=true;commit.disabled=true;status.textContent='Loading frames…';
    try{
      for(const f of files){
        next.push(...await decodeFrames(f));
        if(closed||batch!==choosing){next.forEach(f=>f.image.close());return;}
      }
      if(!next.length)throw Error('No frames were decoded.');
      frames.forEach(f=>f.image.close());frames=next;bytes=files.reduce((sum,f)=>sum+f.size,0);name=files[0].name.replace(/\.[^.]+$/,'');
      const durations=next.flatMap(f=>f.duration&&f.duration>0?[f.duration]:[]);
      rate=durations.length?Math.max(1,Math.round(1000*durations.length/durations.reduce((a,b)=>a+b,0))):24;
      frame=0;canvas.hidden=false;choose.textContent='Choose Files';choose.parentElement!.classList.add('with-frames');commit.disabled=false;status.textContent='';update();
    }catch(error){next.forEach(f=>f.image.close());status.textContent=error instanceof Error?error.message:String(error);commit.disabled=!frames.length;}
    finally{choose.disabled=false;file.value='';}
  };
  for(const el of [resize,thin,sizes,steps])el.onchange=update;
  play.onclick=()=>{playing=!playing;update();};
  commit.onclick=async()=>{
    commit.disabled=true;choose.disabled=true;playing=false;update();status.textContent='Importing frames…';
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})!;
    try{
      const data:TextureFrame[]=[];
      for(const f of active()){
        draw(ctx,f,factor());
        const values=ctx.getImageData(0,0,canvas.width,canvas.height).data;
        const hist=new Map<number,number>();let alpha=false;
        for(let i=0;i<values.length;i+=4){
          const color=values[i]+256*values[i+1]+65536*values[i+2]+16777216*values[i+3];
          hist.set(color,(hist.get(color)??0)+1);alpha||=values[i+3]<255;
        }
        const pixels=values.length/4;
        let entropy=0;for(const count of hist.values()){const q=count/pixels;entropy-=q*Math.log2(q);}
        const blob=await new Promise<Blob>((ok,bad)=>canvas.toBlob(b=>b?ok(b):bad(Error('Could not encode this frame.')),'image/png'));
        if(closed)return;
        data.push({width:canvas.width,height:canvas.height,colors:hist.size,alpha,entropy,png:new Uint8Array(await blob.arrayBuffer())});
      }
      await save(name,data,rate/stride(),find<HTMLInputElement>('[data-plane]').checked);dialog.close();
    }catch(error){status.textContent=error instanceof Error?error.message:String(error);commit.disabled=false;choose.disabled=false;}
  };
}
