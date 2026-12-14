import type {CompatibilityCore,Project,SceneNode} from './core';
import {mainSourceScene} from './source-scene';
import {applyAssetPackage} from './native-asset-package';
import {inspectorSection,check,choice,scalar} from './source-inspector-fields';
import type {AuthoredChange} from './spark-authoring';

type SequenceChange={source:string}|{frameRate:number}|{loop:boolean}|{randomizeStartFrame:boolean};

/** A frame group is a source asset, independent of the playback controls.
 * Only link to an ordered set of frames in this project's own texture list. */
export function sequenceSettings(project:Project,node:SceneNode){
  if(node.model!=='sequenceTexture'||!node.identifier||!project.nodes.includes(node))return;
  const owner=mainSourceScene(project)?.owner;
  if(!owner||owner.document!==node.document||!project.nodes.some(n=>n.id===node.parent&&n.model==='textures'&&n.parent===owner.id))return;
  const ids=new Map<string,SceneNode|null>();
  for(const n of project.nodes)if(n.identifier)ids.set(n.identifier,ids.has(n.identifier)?null:n);
  if(ids.get(node.identifier)!==node)return;
  const groups=new Map<string,string>();
  for(const n of project.nodes){
    if(n.parent!==node.parent||n.document!==node.document||n.model!=='textureGroup'||!n.identifier||ids.get(n.identifier)!==n)continue;
    const list=JSON.parse(n.properties_json).sequenceFramesTextureIdentifiers;
    if(!Array.isArray(list)||!list.length||!list.every(id=>{
      const frame=ids.get(id);
      return frame?.model==='texture'&&frame.document===node.document&&frame.parent===n.id;
    }))continue;
    groups.set(n.identifier,n.name);
  }
  const props=JSON.parse(node.properties_json);
  const source=props.isSourceTextureIdentifierEnabled===false?'':props.sourceTextureIdentifier??'';
  return {source,groups,frameRate:props.frameRate,loop:props.loop,randomizeStartFrame:props.randomizeStartFrame};
}

export function editSequence(core:CompatibilityCore,project:Project,node:SceneNode,change:SequenceChange){
  const settings=sequenceSettings(project,node);
  if(!settings)throw Error('Select an editable Animation Sequence in this project.');
  let fields:object;
  if('source' in change){
    if(change.source!==''&&!settings.groups.has(change.source))throw Error('Select an available frame group.');
    // Spark retains the previous selection when a texture slot is disabled.
    fields=change.source?{isSourceTextureIdentifierEnabled:true,sourceTextureIdentifier:change.source}:{isSourceTextureIdentifierEnabled:false};
  }else if('frameRate' in change){
    if(!Number.isFinite(change.frameRate)||change.frameRate<=0)throw Error('Frames per second must be positive.');
    fields={frameRate:change.frameRate};
  }else if('loop' in change&&typeof change.loop==='boolean')fields={loop:change.loop};
  else if('randomizeStartFrame' in change&&typeof change.randomizeStartFrame==='boolean')fields={randomizeStartFrame:change.randomizeStartFrame};
  else throw Error('Invalid Animation Sequence setting.');
  return applyAssetPackage(core,project,[{document:node.document,pointer:node.pointer,properties_json:JSON.stringify(fields)}],{},node.identifier!);
}

export function renderSequenceInspector(host:HTMLElement,core:CompatibilityCore,project:Project,node:SceneNode,apply:(change:()=>AuthoredChange)=>void){
  const settings=sequenceSettings(project,node);
  if(!settings)return;
  const section=inspectorSection(host,'Animation Sequence');
  const edit=(change:SequenceChange)=>apply(()=>editSequence(core,project,node,change));
  choice(section,'Texture',settings.source,[['','None'],...settings.groups],source=>edit({source}));
  scalar(section,'Frames Per Second',settings.frameRate,frameRate=>edit({frameRate}),{min:0});
  check(section,'Loop',settings.loop,loop=>edit({loop}));
  check(section,'Randomize Start Frame',settings.randomizeStartFrame,randomizeStartFrame=>edit({randomizeStartFrame}));
}
