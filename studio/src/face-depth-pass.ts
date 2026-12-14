import type {PreviewMaterial,PreviewNode} from './core';

/** A depth-writing face can precede opaque imported geometry even when its
 * color is blended. Emit just its depth in the opaque queue and leave its
 * color in the original pass. Do not turn a hair mask, cutout, retouch
 * surface or an offscreen pass into a solid face. */
export function faceNeedsDepthPass(face:PreviewNode,source:PreviewMaterial,nodes:PreviewNode[]):boolean{
 if(!face.parent||!face.face||!source.depth_write||!source.depth_test||source.alpha_test>0||
    source.vertex_color_enabled||source.diffuse_texture_id||source.emissive_face_texture_id||
    Object.keys(source.image_textures??{}).length||Object.keys(source.texture_bindings??{}).length)return false;
 const black=source.kind==='phong'&&source.blend_mode==='add'&&
    [source.color,source.emissive,...(source.specular_color?[source.specular_color]:[])].every(c=>c&&c.length>=3&&c.slice(0,3).every(v=>v===0));
 const translucent=source.kind==='pbr'&&['associativeAlpha','associative_alpha'].includes(source.blend_mode)&&
    source.opacity>0&&source.opacity<1;
 if(!black&&!translucent)return false;
 const siblings=nodes.filter(n=>n.parent===face.parent);
 const index=siblings.findIndex(n=>n.id===face.id);
 if(index<0||translucent&&index!==0)return false;
 const model=(node:PreviewNode)=>node.model==='master3_d_object_model'||node.model==='3_d_object_instance_model';
 // A face used as a mask can itself parent an imported model. Paint faces
 // on the same tracker need to retain their own original compositing order.
 return black?nodes.some(n=>n.parent===face.id&&model(n)):siblings.slice(index+1).some(model);
}
