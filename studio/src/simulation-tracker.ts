import {createMirrorTracker,type TrackingProgress} from './mirror-tracker';

type Tracker=ReturnType<typeof createMirrorTracker>;
type Callback=(progress:TrackingProgress)=>void;

// The simulator owns one selected input. Reuse the decoded models only for
// recordings and stills. A live camera keeps its own short-lived worker.
export function createRecordingTrackers(create=createMirrorTracker,idleMs=45_000) {
  type Session={
    tracker:Tracker;
    ready:Promise<void>;
    owner?:symbol;
    onProgress?:Callback;
    timer?:ReturnType<typeof setTimeout>;
    pending?:Promise<void>;
  };
  let current:Session|undefined;
  function discard(s:Session){
    if(current!==s)return;
    current=undefined;
    clearTimeout(s.timer);
    s.onProgress=undefined;s.owner=undefined;
    s.tracker.close();
  }
  function acquire(onProgress:Callback):Tracker {
    if(!current){
      const tracker=create(progress=>{if(current?.tracker===tracker)current.onProgress?.(progress);});
      const session:Session={tracker,ready:Promise.resolve()};
      current=session;
      session.ready=tracker.start();
      session.ready.catch(()=>discard(session));
    }
    const session=current;
    clearTimeout(session.timer);
    const id=Symbol();
    session.owner=id;
    session.onProgress=onProgress;
    let first=true;
    return {
      start:()=>session.ready,
      async frame(width,height,pixels,index,eyes,reset){
        // A source can change while a slow fit for its predecessor is in
        // flight. Let it finish before submitting the first fresh frame.
        if(session.pending)await session.pending;
        if(session.owner!==id)throw Error('Recording closed.');
        const work=session.tracker.frame(width,height,pixels,index,eyes,first||reset);
        first=false;
        session.pending=work.then(()=>{},()=>discard(session));
        try{return await work;}
        finally{if(session.owner===id)session.pending=undefined;}
      },
      close(){
        if(session.owner!==id)return;
        session.onProgress=undefined;
        session.owner=undefined;
        session.timer=setTimeout(()=>discard(session),idleMs);
      }
    };
  }
  return {acquire,dispose(){if(current)discard(current);}};
}

export const recordingTrackers=createRecordingTrackers();
