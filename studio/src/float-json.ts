/** JSON numeric transport that retains -0, which JSON.stringify changes to +0.
 * Native float inputs use the sign bit, including sqrt(-0). No text substitution
 * is performed, so names containing JSON-looking content remain ordinary strings.
 */
export function stringifyFloatInputs(value:unknown):string {
 const parents=new Set<object>();
 const encode=(v:unknown):string=>{
  if(typeof v==='number'){
   if(!Number.isFinite(v))throw new Error('Float inputs must be finite.');
   return Object.is(v,-0)?'-0.0':JSON.stringify(v);
  }
  if(v===null||typeof v==='string'||typeof v==='boolean')return JSON.stringify(v);
  if(typeof v!=='object')throw new Error('Expected JSON input values.');
  if(parents.has(v))throw new Error('Cyclic input is not supported.');
  parents.add(v);
  try{
   if(Array.isArray(v))return '['+v.map(encode).join(',')+']';
   if(Object.getPrototypeOf(v)!==Object.prototype&&Object.getPrototypeOf(v)!==null)throw new Error('Expected plain JSON input.');
   return '{'+Object.entries(v).filter(([,x])=>x!==undefined).map(([k,x])=>JSON.stringify(k)+':'+encode(x)).join(',')+'}';
  }finally{parents.delete(v);}
 };
 return encode(value);
}
