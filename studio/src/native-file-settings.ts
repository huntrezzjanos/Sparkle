import type {Project,SceneNode} from './core';
import type {originalExportSettings} from './export-playback';

type Settings=Record<string,unknown>;
type Archive=Awaited<ReturnType<typeof originalExportSettings>>;
const archives=new WeakMap<File,Promise<Archive>>();
const isRecord=(v:unknown):v is Settings=>!!v&&typeof v==='object'&&!Array.isArray(v);

const asFields=(value:unknown):Settings=>isRecord(value)?value:{value};

export function getArchive(file:File){
  const cached=archives.get(file);if(cached)return cached;
  const pending=import('./export-playback').then(module=>module.originalExportSettings(file));
  archives.set(file,pending);void pending.catch(()=>archives.delete(file));return pending;
}

function selectField(caption:string){
  const label=document.createElement('label');label.className='prop-line';
  const name=document.createElement('span');name.textContent=caption;
  const select=document.createElement('select');select.setAttribute('aria-label',caption);
  label.append(name,select);return {label,select};
}

function option(select:HTMLSelectElement|HTMLOptGroupElement,value:string,text:string){
  const item=document.createElement('option');item.value=value;item.textContent=text;select.append(item);
}

function displayName(node:SceneNode){
  const title=node.name||node.model;
  return node.pointer?title+' · '+node.document+' #'+node.pointer:node.document;
}

function* matchingFields(record:Settings,term:string):Generator<[string,unknown]>{
  function* walk(name:string,value:unknown):Generator<[string,unknown]>{
    if(!term||name.toLowerCase().includes(term)){yield [name,value];return;}
    if(value!==null&&typeof value==='object'){
      for(const [key,child] of Object.entries(value))yield* walk(name+(Array.isArray(value)?'['+key+']':'.'+key),child);
    }else if(String(value).toLowerCase().includes(term))yield [name,value];
  }
  for(const [name,value] of Object.entries(record))yield* walk(name,value);
}

/** Values come from the held project or the opened export's declared profile.
 * Show native keys, including false, zero, null and unknown version fields. */
export function showFileSettings(host:HTMLElement,project:Project|undefined,file?:File){
  const section=document.createElement('section');section.className='native-file-settings';host.append(section);
  const {label,select}=selectField('Settings source');
  const find=document.createElement('input');find.type='search';find.placeholder='Find a setting';find.setAttribute('aria-label','Find a setting');
  const location=document.createElement('p'),table=document.createElement('dl');
  location.className='prop-native-location';location.setAttribute('role','status');
  section.append(label,find,location,table);
  const choices=new Map<string,{name:string;read:()=>Settings|Promise<Settings>}>();
  function group(title:string){
    const g=document.createElement('optgroup');g.label=title;select.append(g);return g;
  }
  function add(g:HTMLOptGroupElement,name:string,read:()=>Settings|Promise<Settings>){
    const key=String(choices.size);choices.set(key,{name,read});option(g,key,name);
  }
  if(file){
    const exports=group('Original export');
    add(exports,'export.json',async()=>(await getArchive(file)).metadata);
    void getArchive(file).then(archive=>{
      for(const [kind,path] of archive.profiles){
        let cache:Promise<Settings>|undefined;
        const read=()=>cache??=(archive.profile(path).catch(error=>{cache=undefined;throw error;}));
        const prefix=kind+' · '+path+' / ';
        let indexed=false;
        const list=async()=>{
          const records=await read();
          if(!indexed){
            indexed=true;
            for(const name of Object.keys(records)){
              if(name==='manifest.json'||name==='main.json')continue;
              add(exports,prefix+name,()=>asFields(records[name]));
            }
          }
          return records;
        };
        for(const name of ['manifest.json','main.json']){
          add(exports,prefix+name,async()=>{
            const records=await list(),value=records[name];
            if(!isRecord(value))throw Error('No '+name+' in '+path);
            return value;
          });
        }
        add(exports,kind+' · '+path+' / All settings documents',list);
      }
    },()=>{ /* The selected export entry reports this error in the panel. */ });
  }
  if(project){
    const documents=group('Project settings'),objects=group('Scene objects and assets');
    const settingModels=new Set(['document','manifest','exportConfig','capabilities','runtimeConfiguration']);
    const byPriority=(n:SceneNode)=>n.document===project.package?.root_document&&!n.pointer?0:settingModels.has(n.model)?1:2;
    const nodes=project.nodes.slice().sort((a,b)=>byPriority(a)-byPriority(b));
    const roots=new Set(nodes.filter(n=>!n.pointer).map(n=>n.document));
    for(const [name,doc] of Object.entries(project.source_documents)){
      if(!roots.has(name))add(documents,name,()=>{const v=JSON.parse(doc.original_json);return isRecord(v)?v:{value:v};});
    }
    for(const node of nodes){
      const read=()=>JSON.parse(node.properties_json) as Settings;
      add(byPriority(node)<2?documents:objects,displayName(node),read);
    }
  }
  let values:Settings={},revision=0;
  function draw(){
    table.replaceChildren();const term=find.value.trim().toLowerCase();
    for(const [name,value] of matchingFields(values,term)){
      const composite=value!==null&&typeof value==='object';
      const dt=document.createElement('dt');dt.textContent=name;const dd=document.createElement('dd');
      if(composite){
        const details=document.createElement('details'),summary=document.createElement('summary');
        summary.textContent=Array.isArray(value)?value.length+' items':Object.keys(value).length+' fields';
        details.append(summary);details.ontoggle=()=>{
          if(!details.open||details.childElementCount>1)return;
          const pre=document.createElement('pre');pre.textContent=JSON.stringify(value,null,2);details.append(pre);
        };dd.append(details);
      }else dd.textContent=value===''?'""':String(value);
      table.append(dt,dd);
    }
    if(!table.childElementCount&&term)location.textContent='No matching setting';
    else location.textContent=choices.get(select.value)?.name??'';
  }
  async function show(){
    const selected=choices.get(select.value),current=++revision;
    values={};table.replaceChildren();if(!selected)return;
    location.textContent='Reading '+selected.name+'…';
    try{
      const result=await selected.read();if(current!==revision)return;
      values=result;draw();
    }catch(error){if(current===revision)location.textContent=error instanceof Error?error.message:String(error);}
  }
  select.onchange=()=>{find.value='';void show();};find.oninput=draw;void show();
}
