// Recovered PbrEnvironment words4096..4120:
// (intermediateRGBA * vertexRGBA).valueOr(intermediateRGBA).
// The caller must establish absence; zero/black/transparent is a present value.
// Native mesh update 14103b0e0 sets descriptor+0xf from stream 10 presence.
// PBR synchronizer sets options+4 from authored vertexColorEnabled (source+0x598).
// 141e62cb0 requires both. See evidence/native-vertex-color-gate.json.
export function sparkPbrVertexColorEnabled(authoredEnabled, hasColorStream) {
  if(typeof authoredEnabled!=='boolean'||typeof hasColorStream!=='boolean')
    throw new Error('Vertex color eligibility requires explicit booleans');
  return authoredEnabled && hasColorStream;
}
export function sparkMaterialVertexColor(intermediate, vertexColor) {
  const rgba=value=>{
    if (!Array.isArray(value) || value.length!==4 || !value.every(Number.isFinite)) {
      throw new Error('Expected four finite color components');
    }
    const rounded=value.map(Math.fround);
    if(!rounded.every(Number.isFinite))throw new Error('Color exceeds float32 range');
    return rounded;
  };
  const base=rgba(intermediate);
  if(vertexColor===null)return base;
  const color=rgba(vertexColor);
  return base.map((component,index)=>Math.fround(component*color[index]));
}
