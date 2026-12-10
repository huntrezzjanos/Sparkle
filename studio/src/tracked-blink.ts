import {eyeTrackingIndices} from './native-eye-tracking.mjs';

const eyelids={left:[156,160],right:[698,702]} as const;
const distance=(points:ArrayLike<number>,a:number,b:number)=>Math.hypot(
  points[a*3]-points[b*3],points[a*3+1]-points[b*3+1],points[a*3+2]-points[b*3+2]);

/** Blink is a pulse. Estimate closure from the tracked high-face contour
 * with separate thresholds for closure and reopening. */
export class TrackedBlink {
  private phase:'unknown'|'open'|'closed'='unknown';
  count=0;

  update(points:ArrayLike<number>){
    const ratio=(side:'left'|'right')=>{
      const [outside,inside]=eyeTrackingIndices[side];
      const [upper,lower]=eyelids[side];
      const width=distance(points,outside,inside);
      return width>1e-6?distance(points,upper,lower)/width:NaN;
    };
    const left=ratio('left'),right=ratio('right');
    if(!Number.isFinite(left)||!Number.isFinite(right)){this.faceLost();return;}
    if(Math.min(left,right)>.20){
      if(this.phase==='closed')this.count++;
      this.phase='open';
    }else if(this.phase==='open'&&Math.max(left,right)<.13){
      this.phase='closed';
    }
  }
  faceLost(){this.phase='unknown';}
  reset(){this.faceLost();this.count=0;}
}
