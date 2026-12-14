import type {Project} from './core';
import type {Object3D} from 'three';
import {landmarkRoutes,type Component} from './compiled-landmarks';

// The device archive alone drives the effect. No editor patches, object
// names, or motion data from the machine that authored it are needed.
export function compiledBodyPositions(project:Project,groups:ReadonlyMap<string,Object3D>){
  const doc=project.preview.compiled_document;
  if(!doc)return;
  const raw=project.source_documents[doc]?.original_json;
  if(!raw?.includes('builtin.bodyFinder'))return;
  const root=JSON.parse(raw);
  if(!Array.isArray(root?.children))return;
  const parts=root.children.filter((g:Component)=>g?.modelName==='components');
  if(parts.length!==1)return;
  const display={width:0,height:0};
  const targets=new Map<string,string|null>();
  for(const n of project.nodes)if(n.document===doc&&n.identifier&&groups.has(n.id)){
    targets.set(n.identifier,targets.has(n.identifier)?null:n.id);
  }
  const apply:((points:readonly number[])=>void)[]=[],restore:(()=>void)[]=[];
  for(const {id,field,signal} of landmarkRoutes(parts[0].children,display)){
    if(field!=='Position')continue;
    const key=targets.get(id),group=key&&groups.get(key);
    if(!group)continue;
    const base=group.matrix.clone(),visible=group.visible;
    const reset=()=>{group.visible=visible;group.matrix.copy(base);group.matrixWorldNeedsUpdate=true;};
    restore.push(reset);
    apply.push(points=>{
      const [x,y,z]=signal.sample(points);
      if(![x,y,z].every(n=>Number.isFinite(Math.fround(n)))){
        reset();group.visible=false;return;
      }
      group.visible=visible;
      group.matrix.setPosition(x,y,z);
      group.matrixWorldNeedsUpdate=true;
    });
  }
  if(!apply.length)return;
  return {
    count:apply.length,
    seek(points:readonly number[],width:number,height:number){
      display.width=width;display.height=height;
      const ok=points.length%24===0&&[width,height].every(n=>Number.isFinite(n)&&n>0);
      for(const fn of apply)fn(ok?points:[]);
    },
    reset(){for(const fn of restore)fn();}
  };
}
