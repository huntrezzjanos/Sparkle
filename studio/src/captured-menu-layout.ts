import {productName,version} from '../package.json';
import historicLinks from './learn-archive-locations.json';

const item=(label:string,attr:string,key='')=>
  '<button type="button" '+attr+'>'+label+(key?'<kbd>'+key+'</kbd>':'')+'</button>';
const action=(name:string,label:string,key='')=>item(label,'data-menu-action="'+name+'"',key);
const command=(name:string,label:string,key='')=>item(label,'data-command="'+name+'"',key);
const link=(name:string,url:string)=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+name+'</a>';
const group=(label:string,items:string,attr='')=>'<details '+attr+'><summary>'+label+'</summary>'+items+'</details>';
const menu=(label:string,items:string)=>'<div class="menu"><button type="button">'+label+'</button><div class="menu-pop">'+items+'</div></div>';
const insert=(name:string)=>item(name,'data-insert="'+name+'"');
const asset=(name:string,branch='')=>item(name,'data-asset-link="'+(branch?branch+'|':'')+name+'" disabled');
const rule='<hr>';
export const viewDirections=["Bird's Eye",'Left','Right','Front','Back','Top','Bottom'];
const projection=(orthographic:boolean)=>action('camera-'+(orthographic?'orthographic':'perspective'),(orthographic?'Orthographic':'Perspective')+' Projection');
const moves=[['forward','W'],['backward','S'],['left','A'],['right','D'],['up','C'],['down','X']] as const;

export const capturedMenuBar=[
  menu('File',[
    group('New',command('new','Blank Project','Ctrl+N')),action('templates','Templates','Ctrl+Shift+W'),rule,
    command('open','Open…','Ctrl+O'),group('Open Recent','<span class="menu-empty">No Recent Projects</span>','data-recent-menu'),item('Open Project Folder…','id="open-folder"'),
    item('Recover Project from .arexport…','id="recover-project"'),action('close','Close','Ctrl+F4'),rule,
    command('save','Save…','Ctrl+S'),command('save-as','Save As…'),action('package','Package…'),command('save-workspace','Save Sparkle Workspace Copy…'),
    item('Export Spark','data-command="export-native" hidden'),item('Export Effect (.arexport)','id="compile-effect" hidden'),item('Export Effect with Original .arexport…','id="export-effect" hidden'),
    rule,action('preferences','Preferences'),group('Open Sample',item('Gaze','data-sample="gaze"')+item('Tinsel Polycarbonate','data-sample="tinsel"')),command('player','Open in Player'),action('about','About'),
  ].join('')),
  menu('Edit',[
    item('Undo','data-command="undo" disabled','Ctrl+Z'),item('Redo','data-command="redo" disabled','Ctrl+Y'),rule,
    item('Cut','data-menu-action="cut" disabled','Ctrl+X'),item('Copy','data-menu-action="copy" disabled','Ctrl+C'),item('Paste','data-menu-action="paste" disabled','Ctrl+V'),rule,
    item('Duplicate','id="duplicate-object" disabled','Ctrl+D'),item('Delete','id="delete-object" disabled','Del'),rule,action('search','Search…','Ctrl+F'),
  ].join('')),
  menu('View',[
    item('Show Patch Editor','data-toggle-panel="patch-editor"','Ctrl+Alt+P'),
    action('console','Show Console','Ctrl+Alt+I'),action('assets','Show Asset Summary','Ctrl+Alt+A'),action('fps','Show FPS Meter'),rule,
    item('Show Patch Editor Grid','data-patch-pref="grid" aria-pressed="true"'),item('Snap to Patch Editor Grid','data-patch-pref="snap" aria-pressed="true"'),rule,
    item('Show Dynamic Objects','data-view-option="dynamic" disabled title="Shows scene objects created by scripts during simulation"'),command('frame-selected','Focus on Selected Objects','F'),
    group('Camera',projection(true)+projection(false)+rule+viewDirections.map(d=>action('direction-'+d,d)).join('')),rule,
    command('device-rotate','Rotate Simulator','Ctrl+Left'),item('Pin Simulator','data-view-option="pin" aria-pressed="false"'),rule,
    ...moves.map(([d,k])=>action('move-'+d,'Move '+d[0].toUpperCase()+d.slice(1),k)),rule,
    action('edit-3d','Edit 3D Objects'),action('edit-2d','Edit 2D Objects'),rule,
    item('Show Ruler','data-view-option="ruler" aria-pressed="true"'),action('grid','Show Grid'),action('large-font','Large Font'),rule,command('frame-all','Frame all'),command('frame-faces','Face view'),
  ].join('')),
  menu('Add',[
    group('Import',command('import-asset','From Computer…','Ctrl+I')+asset('Texture Animation…','Import')+asset('Color LUT…','Import')),
    asset('Search AR Library'),
    group('Scene Understanding',['Face Tracker','Plane Tracker','Target Tracker','Hand Tracker'].map(insert).join('')),
    group('3D Object',insert('Plane')+insert('Null Object')+item('3D Object','id="insert-3d-model"')+['Face Mesh','3D Text','Vector Object'].map(insert).join('')+item('Cube','data-add-cube hidden')),
    group('2D Object',['Canvas','Rectangle','2D Stack','2D Text'].map(insert).join('')),
    group('Light',['Ambient Light','Directional Light','Environment Light','Point Light','Spot Light'].map(insert).join('')),
    group('Effect',['Speaker','Particle System'].map(insert).join('')),rule,
    asset('Animation Sequence'),asset('Block','Block'),item('Material','id="new-material-menu"'),
    group('Playback Controller',asset('Audio Playback Controller','Playback Controller')+asset('Animation Playback Controller','Playback Controller')),
    group('Script',asset('Reference','Script')+asset('JavaScript','Script')+asset('TypeScript','Script')+asset('Search AR Library','Script')),
    asset('Shader Code Asset'),asset('Environment Texture'),
  ].join('')),
  menu('Project',[command('project-settings','Properties','Ctrl+Shift+,'),action('missing','Show Missing Assets'),command('player','Preview in Sparkle Player…','Ctrl+Shift+P'),
    item('Open current effect in Viewer ↗','id="view-current-export" hidden'),'<a id="standalone-viewer" href="/infilteriteration_viewer/" target="_blank" rel="noopener">Open export in Viewer ↗</a>'].join('')),
  menu('Window',[action('zoom','Zoom'),action('current-window','Untitled'),rule,
    ...[['scene-panel','Scene'],['assets-panel','Assets'],['device-simulator','Simulator'],['inspector-panel','Inspector'],['patch-editor','Patch Editor']].map(([id,label])=>item(label,'data-toggle-panel="'+id+'"')),
  ].join('')),
  menu('Help',[action('tips','Creator Tips'),
    group('Walkthroughs',action('tour-video-calling','Video Calling Features')+action('tour-multipeer','Multipeer and Participant Capabilities')),
    rule,link('Documentation',historicLinks['https://spark.meta.com/learn/']),action('tutorials','Tutorials'),
    link('Creator Community','https://www.facebook.com/groups/SparkARcommunity/'),rule,action('tour-welcome','Interface Tour'),rule,
    item('Compatibility report','data-toggle-panel="compat-report"'),'<a href="/infilteriterations">View collection ↗</a>'].join('')),
  '<span class="spark-menu-note">'+productName+' '+version+'</span>',
].join('');

