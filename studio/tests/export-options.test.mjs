import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {exportProblem}=await server.ssrLoadModule('/src/export-options.ts');
const {assetGroups}=await server.ssrLoadModule('/src/studio-assets.ts');
test('texture metadata stays searchable without cluttering the imported image list',()=>{
 const texture=(model,id,props={})=>({category:'texture',model,document:'main.json',id,identifier:id,properties_json:JSON.stringify(props)});
 const rows=[texture('texture','picture'),texture('data_texture_metadata_model','metadata'),texture('texture','specular'),texture('environment_texture_model','lighting',{specularEnvironmentTextureIdentifier:'specular'})];
 const groups=new Map(assetGroups(rows,{nodes:rows}));
 assert.deepEqual(groups.get('Textures').map(n=>n.id),['picture','lighting']);
 assert.deepEqual(groups.get('Source records').map(n=>n.id),['metadata','specular']);
});
test('standalone export explains the supported recovery route and keeps backend details',()=>{
 const raw='The source compiler supports the 171 and 178 profiles and asset-free v181 camera and light scenes. This project is 127.';
 const result=exportProblem(Error(raw),[127]);
 assert.match(result.message,/v127/);
 assert.doesNotMatch(result.message,/171/);
 assert.equal(result.detail,raw);
 assert.match(exportProblem(Error('Unverified v181 script record script_bridging_variables_model.'),[171]).message,/v171 project.*script/);
 assert.match(exportProblem('Source compilation of the populated patch_graphs_model section is not implemented.',[171]).message,/patch graph/);
 assert.equal(exportProblem('The project changed during export. Try again.',[171]),undefined);
 assert.equal(exportProblem('Missing project asset.',[171]),undefined);
});
