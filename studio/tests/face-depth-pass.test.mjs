import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {faceNeedsDepthPass}=await server.ssrLoadModule('/src/face-depth-pass.ts');
const face={model:'facehigh',id:'custom',parent:'tracker',face:{}};
const source={kind:'phong',blend_mode:'add',color:[0,0,0,1],emissive:[0,0,0,1],depth_write:true,depth_test:true};
const child={id:'prop',parent:'custom',model:'3_d_object_instance_model'};
const sibling={...child,parent:'tracker',model:'master3_d_object_model'};
const translucent={...source,kind:'pbr',blend_mode:'associativeAlpha',opacity:.02};
test('a black additive face with a child prop writes depth before opaque geometry',()=>{
 const admit=m=>faceNeedsDepthPass(face,{...source,...m},[face,child]);
 assert(admit({}));
 assert(admit({specular_color:[0,0,0,1]}));
 for(const edit of [{specular_color:[1,0,0,1]},{color:[1,0,0]},{emissive:[1,1,1]},{vertex_color_enabled:true},
    {depth_test:false},{depth_write:false},{alpha_test:.5},{diffuse_texture_id:'paint'},{texture_bindings:{mask:'x'}},{image_textures:{normal:'x'}}])assert.equal(admit(edit),false);
 assert(!faceNeedsDepthPass(face,source,[face,sibling]));
 assert(!faceNeedsDepthPass(face,source,[face]));
});
test('a blended face precedes an imported sibling only when the tracker draws it first',()=>{
 assert(faceNeedsDepthPass(face,translucent,[face,sibling]));
 assert(faceNeedsDepthPass(face,{...translucent,blend_mode:'associative_alpha'},[face,{...sibling,model:'3_d_object_instance_model'}]));
 assert(!faceNeedsDepthPass(face,translucent,[sibling,face]));
 assert(!faceNeedsDepthPass(face,{...translucent,opacity:1},[face,sibling]));
 assert(!faceNeedsDepthPass(face,{...translucent,depth_write:false},[face,sibling]));
 assert(!faceNeedsDepthPass(face,translucent,[face,child]));
});
