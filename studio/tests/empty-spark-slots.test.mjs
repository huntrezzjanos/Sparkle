import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {emptySparkSlots}=await server.ssrLoadModule('/src/fallback-surface.ts');
function hint(model,id,parent,fields={},document='main.json'){
  return {model,id,parent,document,properties_json:JSON.stringify(fields)};
}
test('a disabled project surface remains distinct from a missing, assigned or malformed slot',()=>{
  const nodes=[hint('mesh','mesh0'),hint('surfaces','rows','mesh0'),
    hint('surface','slot0','rows',{isMaterialIdentifierEnabled:false}),
    hint('surface','slot1','rows',{materialIdentifier:'mat',isMaterialIdentifierEnabled:false}),
    hint('surface','slot2','rows',{isMaterialIdentifierEnabled:true}),hint('surface','slot3','rows')];
  const empty=emptySparkSlots({nodes,preview:{}});
  assert.equal(empty('mesh0',0,4),true);
  assert.equal(empty('mesh0',0,1),false);
  assert.equal(empty('raw-glb',0,1),false);
  for(const i of [1,2,3])assert.equal(empty('mesh0',i,4),false);
});
test('compiled FBFX surfaces are direct children, with omitted material on the empty slot',()=>{
  const nodes=[hint('mesh','mesh1'),hint('surface','slot0','mesh1'),
    hint('surface','slot1','mesh1',{materialIdentifier:'active'}),hint('surface','slot2','mesh1',{},'block.json')];
  const empty=emptySparkSlots({nodes,preview:{compiled_document:'main.json'}});
  assert.equal(empty('mesh1',0,2),true);
  assert.equal(empty('mesh1',1,2),false);
});
