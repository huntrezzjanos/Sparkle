import {after,test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {resolveScreenRectangleLayout,resolveCompiledRectangle}=await server.ssrLoadModule('/src/screen-rectangle-layout.ts');
const {legacyRectangle,earlyScreenVersions}=await server.ssrLoadModule('/src/legacy-rectangle.ts');
const {includeLayoutNodes,earlyScreenParent}=await server.ssrLoadModule('/src/native-layout-tree.ts');
const {unreferencedMedia}=await server.ssrLoadModule('/src/project-media.ts');

const dim=(value,unitBase=10)=>({value,unit:{unitBase,multiplier:1}});
const canvas={modelName:'composition_model',spaceMode:0,sizingMode:0,width:375,height:667};
const base={
  width:dim(375),height:dim(667),usesFlexibleWidth:true,usesFlexibleHeight:true,positionX:dim(0),positionY:dim(0),
  horizontalAlignment:1,verticalAlignment:1,fillMode:0,scaleX:1,scaleY:1,rotation:0,isMaterialIdentifierEnabled:true,materialIdentifier:'m'
};
test('old dimen records and paired value/unit fields preserve authored size, offsets, rotation and scale',()=>{
  for(const v of earlyScreenVersions)for(const change of [
    {},{usesFlexibleWidth:false,width:dim(84),scaleX:.75,scaleY:.82,rotation:.14,positionX:dim(-12),positionY:dim(6)},
    {width:dim(72,20),height:dim(85,20),positionX:dim(17,20),positionY:dim(-2,20)},
    {usesFlexibleHeight:false,height:dim(300),transform:{sx:1.5,sy:1.7,rz:.4},scaleX:2,scaleY:.2}
  ]){
    const data={...base,...change};
    const {pose,fields}=legacyRectangle(data,v);
    assert.deepEqual(resolveCompiledRectangle(canvas,fields),resolveScreenRectangleLayout(canvas,data));
    assert.equal(pose.sx,data.scaleX*(change.transform?.sx??1));
    assert.equal(pose.sy,data.scaleY*(change.transform?.sy??1));
    assert.equal(pose.rz,data.rotation+(change.transform?.rz??0));
    if(v<73)assert.equal(fields.width.modelName,'dimen');
    else assert.equal(typeof fields.width,'number');
  }
  for(const changed of [{pinnedLeft:true},{width:dim(8,5)},{rotation:Infinity},{scaleY:NaN},{transform:{sx:.2,sy:.6},rotation:.7}]){
    assert.throws(()=>legacyRectangle({...base,...changed},66));
  }
});
test('a layout-only rectangle appears below its canvas even without a 3D record',()=>{
  const root={document:'main.json',id:'scene',model:'scene'};
  const parent={id:'canvas',parent:'scene',model:'composition_model',document:'main.json',properties_json:JSON.stringify(canvas)};
  const child={id:'a',name:'rectangle0',parent:'canvas',model:'rectangle_model',document:'main.json',properties_json:JSON.stringify(base)};
  const unrelated={...child,id:'x',parent:'outside'};
  const p={versions:[66],nodes:[root,parent,child,unrelated],preview:{}};
  assert.equal(earlyScreenParent(p,child),parent);
  assert.deepEqual(includeLayoutNodes(p,[root,parent]),[root,parent,child]);
  assert.deepEqual(includeLayoutNodes(p,[root,parent,child]),[root,parent,child]);
  assert.deepEqual(includeLayoutNodes({...p,preview:{compiled_document:'main.json'}},[root,parent]),[root,parent]);
});
test('preview files are excluded from sharing only at root with a valid signature and no project reference',()=>{
  const png=Uint8Array.of(137,80,78,71,13,10,26,10,0,0,0,13);
  const mov=Uint8Array.of(0,0,0,28,102,116,121,112,109,112,52,50);
  const files={'Clip.MOV':mov,'icon.png':png,'textures/other.png':png,'use.JPG':png,'used.png':png,
    'script.js':mov,'escaped name.png':png,'..\\weird.mov':mov};
  const skip=unreferencedMedia(Object.keys(files),files,{locator:'used.PNG',other:'escaped%20name.png'});
  assert.deepEqual([...skip],['Clip.MOV','icon.png']);
  const edits={...files,'textures/old image.png':png,'textures/aliased.png':png,'textures/nested/extra.png':png,'textures/clip.mp4':mov};
  const edited=unreferencedMedia(Object.keys(edits),edits,{sources:['aliased.png','used.png','escaped name.png','old%20image.png']},true);
  assert.deepEqual([...edited],['Clip.MOV','icon.png','textures/other.png']);
});
