import atlas from './artwork/simulator/atlas.json';
import './studio-simulator.css';

type Art = keyof typeof atlas.items;
type Zone = 'ig-stories' | 'ig-reels' | 'fb-stories' | 'fb-reels' | 'ig-tray';
type Guide = 'stories' | 'reels' | 'tray';
const zones: readonly [Zone, string, Guide][] = [
  ['ig-stories', 'Instagram Stories', 'stories'], ['ig-reels', 'Instagram Reels', 'reels'],
  ['fb-stories', 'Facebook Stories', 'stories'], ['fb-reels', 'Facebook Reels', 'reels'],
  ['ig-tray', 'Instagram Camera Effect Tray', 'tray'],
];

export const deviceSimulatorMarkup = '<aside id="device-simulator" aria-label="Device simulator">' +
  '<span id="device-resize" role="separator" aria-label="Resize simulator" aria-orientation="vertical" tabindex="0"></span>' +
  '<div class="device-title"><span>User (Sharing)</span><button type="button" id="device-expand" title="Expand or restore simulator" aria-label="Expand or restore simulator">⤢</button></div>' +
  '<div class="device-screen"><div id="device-view"></div><div class="simulator-guides" aria-hidden="true"></div><span id="plane-hint" role="status" hidden>Tap to place</span><div id="device-picker" role="group" aria-label="Sticker choices" hidden></div></div>' +
  '<div class="device-bar"><button type="button" data-command="rail-video" data-simulator-icon="video" title="Show video library" aria-label="Show video library"></button>' +
  '<button type="button" id="device-play" data-simulator-icon="play" aria-label="Play" disabled>Loading recording…</button>' +
  '<button type="button" id="device-rotate" data-simulator-icon="rotateLeft" title="Switch to Horizontal" aria-label="Switch to Horizontal"></button>' +
  '<details id="device-options"><summary data-simulator-icon="menu" aria-label="Simulator options" title="Simulator options"></summary>' +
  '<div class="device-options-pop"><small id="device-source"></small><button type="button" id="device-touch" aria-pressed="false">Simulate Touch</button>' +
  '<button type="button" id="device-side" aria-pressed="false" title="Simulate the back camera on recorded footage" hidden>Back Camera</button>' +
  '<button type="button" id="device-target" aria-pressed="false" title="Send target found or lost to the patch graph on recorded footage" hidden>Simulate Target</button>' +
  '<details class="simulator-safe-menu"><summary>Safe Zones</summary><fieldset aria-label="Safe Zones">' +
  zones.map(([id, name])=>'<label><input type="checkbox" value="'+id+'"> '+name+'</label>').join('') +
  '<div class="guide-actions"><button type="button" data-zone-action="all">Select All</button><button type="button" data-zone-action="none">Deselect All</button></div>' +
  '</fieldset></details></div></details></div></aside>';

// The guides use percentages of the simulated device surface. The source UI artwork
// uses logical-pixel dimensions around its edges, even when the simulator resizes.
const masks: Record<Guide, readonly (readonly [number, number, number, number])[]> = {
  stories: [[0, 0, 100, 14], [0, 80, 100, 20]],
  reels: [[0, 0, 100, 14], [0, 14, 6, 51], [0, 65, 79, 35], [94, 14, 6, 46], [79, 60, 21, 40]],
  tray: [[21, 0, 79, 14], [0, 0, 21, 100], [21, 80, 79, 20]],
};
type Illustration = readonly [Art, string, string, string, string];
const illustrations: Record<Guide, readonly Illustration[]> = {
  stories: [
    ['progress_bar','6px','4px','calc(100% - 12px)','2px'], ['brand_name','6px','9px','120px','16px'],
    ['controls','calc(100% - 36px)','9px','30px','12px'], ['shop_now_sticker','calc(50% - 41px)','calc(100% - 44px)','82px','22px'],
  ],
  reels: [
    ['time_panel','0','0','38px','22px'], ['status_panel','calc(100% - 41px)','0','41px','22px'], ['reels','8px','25px','40px','16px'],
    ['camera','calc(100% - 25px)','22px','22px','22px'], ['metadata','8px','calc(100% - 83px)','calc(100% - 50px)','72px'],
    ['tower_ufi','calc(100% - 40px)','calc(100% - 109px)','40px','108px'],
  ],
  tray: [
    ['exit','6px','7px','22px','22px'], ['flash_off','calc(50% - 11px)','7px','22px','22px'],
    ['settings','calc(100% - 28px)','7px','22px','22px'], ['tool_menu','7px','calc(100% - 167px)','22px','122px'],
    ['shutter_one','8px','calc(100% - 38px)','19px','19px'], ['shutter_two','calc(25% - 3.25px)','calc(100% - 40px)','24px','24px'],
    ['shutter_three','calc(50% - 19px)','calc(100% - 47px)','38px','38px'],
    ['shutter_four','calc(75% - 20.75px)','calc(100% - 40px)','24px','24px'], ['shutter_five','calc(100% - 27px)','calc(100% - 38px)','19px','19px'],
  ],
};

function setArt(element: HTMLElement, name: Art) {
  const [x, y, width, height] = atlas.items[name];
  element.style.setProperty('--sprite-size', (100 * atlas.width / width)+'% '+(100 * atlas.height / height)+'%');
  element.style.setProperty('--sprite-position', (100 * x / (atlas.width-width))+'% '+(100 * y / (atlas.height-height))+'%');
  const hover=atlas.items[(name+'Hover') as Art];
  if (hover) element.style.setProperty('--sprite-hover', (100 * hover[0] / (atlas.width-width))+'% '+(100 * hover[1] / (atlas.height-height))+'%');
  else element.style.removeProperty('--sprite-hover');
}

function drawGuides(target: HTMLElement, selected: ReadonlySet<string>) {
  const content = document.createDocumentFragment();
  for (const [zone, , guide] of zones) {
    if (!selected.has(zone)) continue;
    const layer = document.createElement('div');
    layer.className = 'simulator-guide '+guide;
    layer.dataset.zone = zone;
    for (const [x,y,w,h] of masks[guide]) {
      const mask = document.createElement('i');
      Object.assign(mask.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});
      layer.append(mask);
    }
    if (selected.size === 1) {
      for (const [art,left,top,width,height] of illustrations[guide]) {
        const item = document.createElement('span');
        item.dataset.guideArt = art;
        Object.assign(item.style,{left,top,width,height});
        setArt(item,art);layer.append(item);
      }
    }
    content.append(layer);
  }
  target.replaceChildren(content);
}

export function installSimulatorFrame(simulator: HTMLElement) {
  const overlay = simulator.querySelector<HTMLElement>('.simulator-guides')!;
  const options = simulator.querySelector<HTMLDetailsElement>('#device-options')!;
  const menu = options.querySelector<HTMLDetailsElement>('.simulator-safe-menu')!;
  const checks = Array.from(menu.querySelectorAll<HTMLInputElement>('input[type=checkbox]'));
  const rotation = simulator.querySelector<HTMLButtonElement>('#device-rotate')!;
  const play = simulator.querySelector<HTMLButtonElement>('#device-play')!;
  for (const element of simulator.querySelectorAll<HTMLElement>('[data-simulator-icon]')) {
    setArt(element,element.dataset.simulatorIcon as Art);
  }
  function updateGuides() {
    drawGuides(overlay,new Set(checks.filter(check=>check.checked).map(check=>check.value)));
  }
  menu.addEventListener('change',updateGuides);
  for (const button of menu.querySelectorAll<HTMLButtonElement>('[data-zone-action]')) {
    button.onclick=()=>{
      for (const check of checks) check.checked=button.dataset.zoneAction==='all';
      updateGuides();
    };
  }
  rotation.onclick=()=>{
    const landscape=simulator.classList.toggle('landscape');
    const title=landscape?'Switch to Vertical':'Switch to Horizontal';
    rotation.title=title;rotation.setAttribute('aria-label',title);
    setArt(rotation,landscape?'rotateRight':'rotateLeft');
  };
  options.addEventListener('keydown',event=>{
    if (event.key!=='Escape') return;
    event.preventDefault();event.stopPropagation();
    const active=menu.open&&menu.contains(document.activeElement)?menu:options;
    active.open=false;active.querySelector('summary')?.focus();
  });
  document.addEventListener('pointerdown', event=>{
    if(options.open && event.target instanceof Node && !options.contains(event.target)) options.open=false;
  });
  return {
    setPlayback(playing:boolean, label:string) {
      const name=playing?'pause':'play';
      if(play.dataset.simulatorIcon!==name){play.dataset.simulatorIcon=name;setArt(play,name);}
      if (play.title!==label){play.title=label;play.setAttribute('aria-label',label);}
    },
  };
}
