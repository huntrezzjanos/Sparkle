import type {Project,PreviewNode} from './core';
import {sceneLayer} from './scene-layer';

/** A depth-writing face in a lower saved layer must precede visible geometry
 * in a higher layer. A separate material's offscreen processor has its own depth. */
export function earlierLayerFaces(project:Project):Set<string>{
  const rows:{id:string;document:string;order:number;face:boolean}[]=[];
  const compiled=project.preview.compiled_document;
  if(compiled){
    for(const object of project.compiled_scenes?.[compiled]?.objects??[]){
      if(!['mesh','facehigh','plane'].includes(object.model)||object.base.hidden||object.base.render_pass!=='mainScene')continue;
      const layer=sceneLayer(project,compiled,object.base.layer_identifier);
      if(layer&&!layer.hidden)rows.push({id:compiled+'#'+object.pointer,document:compiled,order:layer.order,face:object.model==='facehigh'});
    }
  }else{
    const sources=new Map(project.nodes.map(node=>[node.id,node]));
    for(const node of project.preview.nodes){
      if(!node.visible||!['mesh','facehigh','plane'].includes(node.model))continue;
      const source=sources.get(node.id);
      if(!source)continue;
      const fields=JSON.parse(source.properties_json);
      if(![2,'main_scene','mainScene'].includes(fields.renderPass))continue;
      const layer=sceneLayer(project,source.document,fields.layerIdentifier);
      if(layer&&!layer.hidden)rows.push({id:node.id,document:source.document,order:layer.order,face:!!node.face});
    }
  }
  const highest=new Map<string,number>();
  for(const row of rows)highest.set(row.document,Math.max(highest.get(row.document)??row.order,row.order));
  return new Set(rows.filter(row=>row.face&&row.order<highest.get(row.document)!).map(row=>row.id));
}

/** In both file formats the native tracker lists the screen face before its
 * imported models. The editable document calls each instance 3_d_object_instance_model. */
export function leadsImportedModels(node:PreviewNode,nodes:PreviewNode[]):boolean{
  const siblings=nodes.filter(other=>other.parent===node.parent);
  return !!node.parent&&siblings[0]?.id===node.id&&siblings.slice(1).some(other=>
    other.model==='master3_d_object_model'||other.model==='3_d_object_instance_model');
}
