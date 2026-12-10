import guides from './artwork/templates/guides.json';
import type {Project,SceneNode} from './core';
import './template-guide.css';

interface Step {
  highlighted_objects?:{object_id:string;highlighted_obj_popup_message:string}[];
  highlighted_obj_inspector?:string;highlighted_obj_inspector_popup_message?:string;
  is_simulator_highlighted?:boolean;simulator_popup_message?:string;
  trigger:{trigger_type:string;[key:string]:string|undefined};
}
const all:Record<string,{steps:Step[]}>=guides;
function target(project:Project,identifier:string|undefined){
  if(!identifier)return;
  const saved=identifier.replace(/^block_scene_object_model:/,'block_scene_model:');
  const refs=project.nodes.filter(n=>n.identifier===identifier||n.identifier===saved);
  const root=project.package?.root_document;
  return refs.length===1?refs[0]:refs.find(n=>n.document===root);
}
function branch(project:Project,node:SceneNode){
  return project.nodes.filter(n=>n.document===node.document&&(n.id===node.id||n.pointer.startsWith(node.pointer+'/children/')));
}
function signature(rows:SceneNode[]){
  return JSON.stringify(rows.map(n=>[n.identifier,n.properties_json]));
}
export function templateGuide(reveal:(node:SceneNode)=>void){
  const tip=document.createElement('div');
  tip.id='template-step';tip.setAttribute('role','status');tip.hidden=true;
  document.body.append(tip);
  let guide:Step[]|undefined,step=0,project:Project|undefined,anchor:HTMLElement|undefined,pending=0;
  function clearAnchor(){
    if(anchor){
      anchor.classList.remove('template-step-target');
      const ids=(anchor.getAttribute('aria-describedby')??'').split(' ').filter(id=>id&&id!==tip.id);
      if(ids.length)anchor.setAttribute('aria-describedby',ids.join(' '));else anchor.removeAttribute('aria-describedby');
    }
    anchor=undefined;tip.hidden=true;
  }
  function paint(){
    pending=0;
    const s=guide?.[step];if(!s||!project){clearAnchor();return;}
    const obj=s.highlighted_objects?.[0],node=target(project,obj?.object_id);
    const next=node?document.querySelector<HTMLElement>('[data-node-id="'+CSS.escape(node.id)+'"]'):
      s.highlighted_obj_inspector?document.getElementById('inspector-panel'):
      s.is_simulator_highlighted?document.getElementById('device-view'):null;
    if(!next||!next.getClientRects().length){clearAnchor();return;}
    if(anchor!==next){
      clearAnchor();anchor=next;anchor.classList.add('template-step-target');
      anchor.setAttribute('aria-describedby',[(anchor.getAttribute('aria-describedby')??'').trim(),tip.id].filter(Boolean).join(' '));
    }
    const message=obj?.highlighted_obj_popup_message??s.highlighted_obj_inspector_popup_message??s.simulator_popup_message??'';
    if(tip.textContent!==message)tip.textContent=message;
    tip.dataset.step=String(step+1);tip.hidden=!message;
    const rect=anchor.getBoundingClientRect(),box=tip.getBoundingClientRect();
    tip.style.left=Math.max(6,Math.min(innerWidth-box.width-6,rect.right+8+box.width<=innerWidth?rect.right+8:rect.left-box.width-8))+'px';
    tip.style.top=Math.max(6,Math.min(innerHeight-box.height-6,rect.top))+'px';
  }
  function schedule(){if(guide&&!pending)pending=requestAnimationFrame(paint);}
  const observer=new MutationObserver(schedule);
  const watch=()=>{for(const id of ['tree','asset-tree','inspector-panel']){const el=document.getElementById(id);if(el)observer.observe(el,{childList:true,subtree:true});}};
  function finish(){guide=undefined;project=undefined;observer.disconnect();cancelAnimationFrame(pending);pending=0;clearAnchor();}
  function show(){
    const s=guide?.[step];if(!s||!project){finish();return;}
    const obj=target(project,s.highlighted_objects?.[0]?.object_id);
    if(obj)reveal(obj);
    schedule();
  }
  function advance(){step++;show();}
  document.getElementById('device-view')?.parentElement?.addEventListener('click',()=>{
    if(guide?.[step]?.trigger.trigger_type==='click_simulator')advance();
  });
  window.addEventListener('resize',schedule);document.addEventListener('scroll',schedule,true);
  return {
    start(id:string,source:Project){finish();guide=all[id]?.steps;project=source;step=0;if(guide){watch();show();}},
    clear:finish,
    select(id:string){
      const t=guide?.[step]?.trigger;
      if(t?.trigger_type==='select'&&project&&target(project,t.trigger_select_target)?.id===id)advance();
    },
    change(previous:Project,next:Project){
      if(!guide)return;
      project=next;const t=guide[step].trigger,kind=t.trigger_type,key=t['trigger_'+kind+'_target'];
      const old=target(previous,key),current=target(next,key);
      if(!old||!current){schedule();return;}
      let pass=false;
      if(kind==='replace_texture'){
        const before=JSON.parse(old.properties_json),after=JSON.parse(current.properties_json);
        pass=before.assetDataHash!==after.assetDataHash||before.assetLocator!==after.assetLocator;
      }else if(kind==='update'){
        pass=signature(branch(previous,old))!==signature(branch(next,current));
      }else if(kind==='insert_3d_object'){
        const models=new Set(['3_d_object_instance_model','master3_d_object_model','mesh','model_instance_model']);
        const prior=new Set(branch(previous,old).filter(n=>models.has(n.model)).map(n=>n.identifier));
        pass=branch(next,current).some(n=>models.has(n.model)&&!prior.has(n.identifier));
      }
      if(pass)advance();else schedule();
    }
  };
}
