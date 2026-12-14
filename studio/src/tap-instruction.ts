import type {Project} from './core';
import {instructionLabel} from './compiled-instructions';
import {legacyInstructionComponents} from './legacy-screen-program';

type Row = Record<string, unknown>;
const record = (v: unknown): v is Row => !!v && typeof v === 'object' && !Array.isArray(v);
const rows = (v: unknown): Row[] => Array.isArray(v) ? v.filter(record) : [];
const text = (v: unknown) => typeof v === 'string' ? v : '';
type Socket = {id: string; port: string};
type Graph = {
  nodes: Map<string, Row>;
  kind: (node: Row) => string;
  input: (node: Row, pin: string) => Socket | undefined;
  value: (node: Row, pin: string, type: 'bool'|'string') => unknown;
  compiled: boolean;
};
function index(nodes: Row[]) {
  const byId = new Map<string, Row>();
  for (const node of nodes) {
    const id = text(node.identifier);
    if (!id || byId.has(id)) throw Error('Ambiguous patch identifier');
    byId.set(id,node);
  }
  return byId;
}
function compiledGraph(root: Row): Graph | undefined {
  const tables = rows(root.children).filter(n=>n.modelName==='components');
  if (tables.length!==1) return;
  const nodes = index(rows(tables[0].children));
  const input = (node: Row,pin: string) => {
    const inputs = rows(node.inputs).filter(n=>n.name===pin);
    if (inputs.length>1) throw Error('Ambiguous input');
    const conn=inputs[0]?.connection;
    if (record(conn)) return {id:text(conn.componentIdentifier),port:text(conn.portName)};
  };
  return {nodes,input,compiled:true,kind:n=>text(n.type),value:(node,pin,type)=>{
    const conn=input(node,pin);
    if (!conn || conn.port!=='signal') return;
    const source=nodes.get(conn.id);
    if (source?.type!==(type==='bool'?'builtin.constantBoolSignal':'builtin.constantStringSignal')) return;
    const value=JSON.parse(text(source.parameters)).value;
    if (type==='string') return value;
    if (value===true || value==='true') return true;
    if (value===false || value==='false') return false;
  }};
}
function authoredGraph(table: Row): Graph | undefined {
  // An embedded block has its own lifetime and document. Only evaluate the
  // main graph until the mounted block's event lifetime is known.
  const graphs=rows(table.graphs);
  if (graphs.length!==1 || !Array.isArray(graphs[0].subpatches)) return;
  const members=new Set(graphs[0].subpatches);
  const nodes=index(rows(table.patches).filter(n=>members.has(n.identifier)));
  const inputs=new Map<string,Socket>();
  for (const wire of rows(table.connections)) {
    const key=JSON.stringify([wire.toPatch,wire.toPort]);
    if (inputs.has(key)) return;
    inputs.set(key,{id:text(wire.fromPatch),port:text(wire.fromPort)});
  }
  const input=(node:Row,pin:string)=>inputs.get(JSON.stringify([node.identifier,pin]));
  return {nodes,input,compiled:false,kind:n=>text(n.templateId),value:(node,pin,type)=>{
    if (input(node,pin)) return;
    const records=rows(node.values).filter(n=>n.port===pin);
    if (records.length===0 && node.templateId==='builtin.tapGesture' && pin==='1') return true;
    const value=records[0]?.value;
    if (records.length===1 && record(value) && value.t===type) return value.v;
  }};
}
function rootGraph(project: Project): Graph | undefined {
  const rootPath=project.preview.compiled_document ?? project.package?.root_document ?? project.nodes.find(n=>n.model==='document'&&!n.pointer)?.document;
  if (!rootPath) return;
  const needle='"builtin.conditionalInstructionComponent"';
  const legacy='"builtin.instruction"';
  if (project.preview.compiled_document) {
    const source=project.source_documents[rootPath]?.original_json;
    if (!source?.includes(needle)&&!source?.includes(legacy)) return;
  } else {
    if(project.nodes.some(n=>n.model==='patch_model'&&n.properties_json.includes(legacy))){
      const graphs=project.nodes.filter(n=>n.model==='patch_graph_model'&&n.document===rootPath);
      if(graphs.length===1)return compiledGraph({children:[{modelName:'components',children:legacyInstructionComponents(project,graphs[0])}]});
    }
    if (!project.nodes.some(n=>n.model==='template_patch_model' && n.properties_json.includes(needle))) return;
  }
  const get=(file:string)=>{
    const doc=project.source_documents[file];
    if (!doc) return;
    const result = JSON.parse(doc.original_json) as Row;
    for (const edit of project.edits) if (edit.document===file && !edit.pointer) Object.assign(result,JSON.parse(edit.properties_json));
    return result;
  };
  const root=get(rootPath);
  if (!root) return;
  if (project.preview.compiled_document) return compiledGraph(root);
  let table=root.visual_programming;
  if (record(table) && typeof table.sectionFileLocation==='string') {
    const relative=table.sectionFileLocation.replaceAll('\\','/');
    table=get(rootPath.slice(0,rootPath.lastIndexOf('/')+1)+relative)?.visual_programming;
  }
  if (record(table)) return authoredGraph(table);
}

type Action = 'flip'|'on'|'off'|'none';
type TimeGate={seconds:number;inclusive:boolean};
function timeGate(graph:Graph,edge:Socket|undefined):TimeGate|undefined {
  const comparison=edge?.port==='result'&&graph.nodes.get(edge.id);
  if(!comparison||!['builtin.binaryScalarLtOperator','builtin.binaryScalarLeOperator'].includes(graph.kind(comparison)))return;
  const clock=graph.input(comparison,'left'),limit=graph.input(comparison,'right');
  const constant=limit&&graph.nodes.get(limit.id);
  if(clock?.port!=='time'||graph.nodes.get(clock.id)?.type!=='builtin.runtime'||limit?.port!=='signal'||constant?.type!=='builtin.constantScalarSignal')return;
  const seconds=JSON.parse(text(constant.parameters)).value;
  if(typeof seconds==='number'&&Number.isFinite(seconds)&&seconds>=0)
    return {seconds,inclusive:graph.kind(comparison)==='builtin.binaryScalarLeOperator'};
}
export class TapInstruction {
  private on=false;
  private seconds=0;
  private constructor(readonly label:string,private invert:boolean,private action:Action,private deadline?:TimeGate) {}
  get visible(){
    const gate=this.deadline;
    return (!gate||this.seconds<gate.seconds||(gate.inclusive&&this.seconds===gate.seconds))&&(this.invert?!this.on:this.on);
  }
  reset(){this.on=false;this.seconds=0;}
  sample(seconds:number){if(Number.isFinite(seconds))this.seconds=Math.max(0,seconds);}
  tap(){
    if(this.action==='flip') this.on=!this.on;
    if(this.action==='on') this.on=true;
    if(this.action==='off') this.on=false;
    return this.action!=='none';
  }
  static from(project:Project):TapInstruction|undefined {
    try {
      const g=rootGraph(project);
      if(!g) return;
      const compiled=g.compiled, sinks=[...g.nodes.values()].filter(n=>['builtin.conditionalInstructionComponent','builtin.instruction'].includes(g.kind(n)));
      if(sinks.length!==1) return;
      const sink=sinks[0],legacy=g.kind(sink)==='builtin.instruction';
      const label=instructionLabel(g.value(sink,legacy?'token':compiled?'option':'2','string'));
      if(!label) return;
      const enabledPin=legacy?'enabled':compiled?'show':'1';
      const fixed=g.value(sink,enabledPin,'bool');
      if(typeof fixed==='boolean')return new TapInstruction(label,fixed,'none');
      let socket=g.input(sink,enabledPin), invert=false,deadline:TimeGate|undefined;
      const direct=legacy&&timeGate(g,socket);
      if(direct)return new TapInstruction(label,true,'none',direct);
      const and=legacy&&socket?.port==='result'&&g.nodes.get(socket.id);
      if(and&&g.kind(and)==='builtin.binaryBoolAndOperator'){
        // Legacy Instruction can gate the tap state with Runtime <= duration.
        const left=g.input(and,'left'),right=g.input(and,'right');
        const leftGate=timeGate(g,left),rightGate=timeGate(g,right);
        if(!!leftGate===!!rightGate)return;
        deadline=leftGate??rightGate;
        socket=leftGate?right:left;
      }
      const seen=new Set<string>();
      while(socket){
        if(seen.has(socket.id)) return;
        seen.add(socket.id);
        const n=g.nodes.get(socket.id);
        if(!n) return;
        if(g.kind(n)==='builtin.negation' && socket.port===(compiled?'notSignal':'100')){
          invert=!invert; socket=g.input(n,compiled?'signal':'1'); continue;
        }
        if(g.kind(n)!=='builtin.toggle' || socket.port!==(compiled?'state':'100')) return;
        const pins=compiled?['trigger','turnon','turnoff']:['1','2','3'];
        const actions:Action[]=['flip','on','off'];
        let action:Action='none';
        for(const [i,pin] of pins.entries()){
          const pulse=g.input(n,pin);
          if(!pulse && !compiled) continue;
          const source=pulse && g.nodes.get(pulse.id);
          if(!pulse || !source) return;
          if(compiled && g.kind(source)==='builtin.triggerStub' && pulse.port==='signal') continue;
          if(g.kind(source)!=='builtin.tapGesture' || pulse.port!==(compiled?'event':'100')) return;
          const enabled=g.value(source,compiled?'enabled':'1','bool');
          if(typeof enabled!=='boolean') return;
          if(!enabled) continue;
          if(action!=='none') return; // Simultaneous distinct pulses need original ordering.
          action=actions[i];
        }
        return new TapInstruction(label,invert,action,deadline);
      }
    } catch { /* Unsupported or incomplete documents have no proven instruction. */ }
  }
}
