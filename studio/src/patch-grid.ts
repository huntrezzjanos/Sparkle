export const patchGridStep=20;
export function patchGridPosition(x:number,y:number):[number,number]{
  const step=document.getElementById('patch-editor')?.dataset.snap==='true'?patchGridStep:1;
  return [Math.round(x/step)*step,Math.round(y/step)*step];
}
