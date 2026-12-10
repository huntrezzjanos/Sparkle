/** Prefer preserved materials, environments, and projected PreviewLights.
 * Six Faced projects ambient 0.438 + directional 0.6 but has no env materials and
 * is flagged early; without sourceLights it incorrectly stayed on studio
 * (hemisphere 2.0 + key 2.5) and hid the authored lights. */
export function mirrorLighting(recoveredMaterials:number,environmentMaterials:number,early:boolean,sourceLights=0):'recovered'|'source'|'studio'{
 return recoveredMaterials>0?'recovered':environmentMaterials>0||sourceLights>0||!early?'source':'studio';
}
