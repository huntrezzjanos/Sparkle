import {sparkleLogoUrl} from './branding';

const favicon=document.querySelector<HTMLLinkElement>('link[rel="icon"]')??document.createElement('link');
favicon.rel='icon';
favicon.type='image/jpeg';
favicon.href=sparkleLogoUrl;
if(!favicon.isConnected)document.head.append(favicon);

const parameters = new URLSearchParams(location.search);
if (parameters.get('mode') === 'player') {
  await import('./player');
} else if (parameters.get('sample') === 'gaze' || window.revivalDesktop) {
  // Preserve direct sample links and native-shell file launches.
  await import('./main');
} else {
  const {openWelcome} = await import('./welcome-entry');
  openWelcome();
}
export {};
