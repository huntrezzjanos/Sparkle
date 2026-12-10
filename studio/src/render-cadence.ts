/** Limit automatic draws without changing simulation clocks or manual capture.
 * Keep deadlines aligned across fractional display intervals; never catch up
 * with a burst of draws after a background-tab pause.
 */
export function renderCadence(maxFps?:number):(now:number)=>boolean {
 if(maxFps===undefined)return ()=>true;
 if(!Number.isFinite(maxFps)||maxFps<=0)throw new Error('Render cadence must be positive and finite.');
 const interval=1000/maxFps;let next:number|undefined,last=-Infinity;
 return now=>{
  if(!Number.isFinite(now))return false;
  if(now<last)next=undefined;last=now;
  if(next===undefined){next=now+interval;return true;}
  if(now+0.1<next)return false;
  next+=Math.max(1,Math.floor((now+0.1-next)/interval)+1)*interval;
  return true;
 };
}
