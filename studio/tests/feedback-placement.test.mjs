import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {unzipSync,strFromU8} from 'fflate';
import {createServer} from 'vite';
import {Vector3} from 'three';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {feedbackPlacement}=await server.ssrLoadModule('/src/element-feedback.ts');
const ref=process.env.SPARKLE_HAND_REFERENCE;
async function placement(edit){
 const root=JSON.parse(strFromU8(unzipSync(await readFile(ref))['main.json']));
 const visit=n=>n.modelName==='handtracker'?n:n.children?.map(visit).find(Boolean);
 const hand=visit(root);
 edit(hand,hand.children[0],root);
 return feedbackPlacement(JSON.stringify(root));
}
test('nested lettering keeps signed scale, orientation and parent visibility after re-export',{skip:!ref},async()=>{
 const at=async edit=>new Vector3(3,6,1).applyMatrix3((await placement(edit)).matrix).toArray().map(n=>Math.round(n*1e6)/1e6);
 assert.deepEqual(await at(()=>{}),[2,4,1]);
 assert.deepEqual(await at((h,p)=>{h.transform.scaleX=2;p.transform.scaleY=-1;}),[1,-6,1]);
 assert.deepEqual(await at((h,p)=>{h.transform.rotationZ=Math.PI/2;p.transform.scaleX=1;}),[-6,2,1]);
 assert.equal((await placement(h=>h.hidden=true)).matrix,undefined);
 assert.equal((await placement((h,p)=>p.transform.scaleX=0)).matrix,undefined);
});
test('unimplemented axes, unrelated scene changes and malformed scales cannot match the known block',{skip:!ref},async()=>{
 for(const edit of [(h,p)=>p.transform.rotationY=1,(h,p,r)=>r.version=31,h=>h.transform.scaleX='2',(h,p)=>p.materialIdentifier='other']){
  assert.equal(await placement(edit),undefined);
 }
 assert.equal(await feedbackPlacement('{}'),undefined);
});
