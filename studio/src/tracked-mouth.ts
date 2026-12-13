/** High-face map68 links inner lip centers 62/66 to vertices 3/2 and the
 * outer corners 48/54 to 1264/1284. The ratio estimates the continuous
 * signal. The original tracker's calibration is still unknown. */
export function trackedMouthOpenness(xyz:ArrayLike<number>):number{
  const distance=(a:number,b:number)=>Math.hypot(
    xyz[a*3]-xyz[b*3],xyz[a*3+1]-xyz[b*3+1],xyz[a*3+2]-xyz[b*3+2]);
  const width=distance(1264,1284);
  return width>1e-6?Math.min(1,distance(3,2)/width):NaN;
}
