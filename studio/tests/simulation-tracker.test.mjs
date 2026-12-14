import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {createRecordingTrackers}=await server.ssrLoadModule('/src/simulation-tracker.ts');
const frame=t=>t.frame(1,1,new Uint8Array(4),0,true,false);

test('reuse recording models and clear pose history at each source change',async()=>{
  const events=[],updates=[];
  let starts=0,stops=0;
  const pool=createRecordingTrackers(onProgress=>({
    start:async()=>{starts++;},
    frame:async(w,h,p,i,e,reset)=>{events.push(reset);onProgress({stage:'ready'});},
    close:()=>stops++
  }));
  const a=pool.acquire(()=>updates.push('a'));
  await a.start();await frame(a);await frame(a);a.close();
  const b=pool.acquire(()=>updates.push('b'));
  await b.start();a.close();await frame(b);
  await assert.rejects(frame(a),/Recording closed/);
  assert.deepEqual(updates,['a','a','b']);
  assert.deepEqual(events,[true,false,true]);
  assert.equal(starts,1);
  b.close();pool.dispose();
  assert.equal(stops,1);
});

test('a new source waits for outstanding inference and ignores obsolete updates',async()=>{
  let release,calls=0;
  const pool=createRecordingTrackers(()=>({
    start:async()=>{},close:()=>{},
    frame:async()=>{if(++calls===1)await new Promise(resolve=>{release=resolve;});}
  }));
  const a=pool.acquire(()=>{});await a.start();
  const first=frame(a);a.close();
  const b=pool.acquire(()=>{});await b.start();
  const second=frame(b);b.close();
  const c=pool.acquire(()=>{});await c.start();
  const last=frame(c);
  assert.equal(calls,1);
  release();await first;await assert.rejects(second,/Recording closed/);await last;
  assert.equal(calls,2);
  c.close();pool.dispose();
});

test('startup and frame failures invalidate the worker, idle expiry releases it',async()=>{
  let starts=0,stops=0;
  const pool=createRecordingTrackers(()=>({
    start:async()=>{if(++starts===1)throw Error('model');},
    frame:async()=>{if(starts===2)throw Error('fit');},
    close:()=>stops++
  }),1);
  const a=pool.acquire(()=>{});await assert.rejects(a.start(),/model/);
  const b=pool.acquire(()=>{});await b.start();await assert.rejects(frame(b),/fit/);
  const c=pool.acquire(()=>{});await c.start();await frame(c);c.close();
  await new Promise(r=>setTimeout(r,30));
  assert.equal(starts,3);assert.equal(stops,3);
  pool.dispose();assert.equal(stops,3);
});
