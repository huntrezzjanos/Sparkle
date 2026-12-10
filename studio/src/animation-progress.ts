export function mirroredProgress(elapsedSeconds:number,durationSeconds:number,looped:boolean,mirrored:boolean):number{
  if(!(durationSeconds>0))throw new Error('timeDriver duration must be positive');
  if(!looped){
    const linear=Math.min(1,Math.max(0,elapsedSeconds/durationSeconds));
    return mirrored&&elapsedSeconds>durationSeconds?0:linear;
  }
  if(!mirrored){
    const cycle=elapsedSeconds/durationSeconds;
    return cycle-Math.floor(cycle);
  }
  const period=durationSeconds*2;
  const phase=((elapsedSeconds%period)+period)%period;
  const unit=phase/durationSeconds;
  return unit<=1?unit:2-unit;
}
