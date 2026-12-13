import {productName, version} from '../package.json';
import './studio-welcome.css';
import {showTemplateGallery, type StudioTemplate} from './studio-templates';
import {mountStudioLearn, communityUrl, releaseNotesUrl} from './studio-learn';
import facebookIcon from './artwork/welcome/facebook.png';
import instagramIcon from './artwork/welcome/instagram.png';

export interface RecentStudioProject {
  id: string;
  name: string;
  opened: number;
  parentPath?: string;
}

interface WelcomeOptions {
  create(): void;
  open(): void;
  openFolder?: () => void;
  recoverProject?: () => void;
  recent: RecentStudioProject[];
  openRecent(id: string): void;
  useTemplate(template: StudioTemplate): void;
}

type WelcomePage = 'create' | 'learn' | 'recent';

const pageTitles: Record<WelcomePage, string> = {
  create: 'Create New',
  learn: 'Learn',
  recent: 'Recent Projects',
};

const createMarkup = '<div class="studio-welcome-choices">' +
  '<button type="button" class="studio-welcome-blank" data-welcome-action="create" aria-keyshortcuts="Control+N Meta+N" ' +
    'aria-labelledby="welcome-blank-name" aria-describedby="welcome-blank-description">' +
    '<span class="studio-welcome-blank-image" aria-hidden="true"></span>' +
    '<span class="studio-welcome-blank-name" id="welcome-blank-name">Blank Project</span>' +
    '<span class="studio-welcome-blank-description" id="welcome-blank-description">' +
      'Start with a blank project to bring your vision to life.' +
    '</span>' +
  '</button>' +
  '<button type="button" class="studio-welcome-blank studio-welcome-sharing" data-welcome-action="sharing" aria-labelledby="welcome-sharing-name" aria-describedby="welcome-sharing-description">' +
    '<span class="studio-welcome-blank-image" aria-hidden="true"></span>' +
    '<span class="studio-welcome-blank-name" id="welcome-sharing-name">Sharing Effect' +
    '<span class="welcome-platforms"><img src="'+facebookIcon+'" alt="Facebook"><img src="'+instagramIcon+'" alt="Instagram"></span></span>' +
    '<span class="studio-welcome-blank-description" id="welcome-sharing-description">Create an effect for the Facebook and Instagram cameras.</span>' +
  '</button></div>';

const recentDate = new Intl.DateTimeFormat(undefined, {dateStyle: 'medium', timeStyle: 'short'});

import {sparkleLogoUrl} from './branding';

export function showStudioWelcome(host: HTMLElement, options: WelcomeOptions) {
  const previousFocus = document.activeElement;
  const shell = document.createElement('div');
  shell.className = 'studio-welcome';
  shell.innerHTML = [
    `<div class="studio-welcome-window" role="region" aria-label="${productName} welcome">`,
      '<nav class="studio-welcome-sidebar" aria-label="Welcome">',
        `<div class="studio-welcome-brand"><img src="${sparkleLogoUrl}" alt=""><div class="studio-welcome-brand-copy"><strong>${productName}</strong><span></span></div></div>`,
        '<div class="studio-welcome-links">',
          ...(['create','learn','recent'] as const).map(page =>
            '<button type="button" data-welcome-page="' + page + '">' +
              '<span class="studio-welcome-icon icon-' + page + '" aria-hidden="true"></span>' +
              '<span>' + pageTitles[page] + '</span></button>'),
          '<div class="studio-welcome-rule" aria-hidden="true"></div>',
          '<div class="studio-welcome-open"><button type="button" data-welcome-action="open" aria-keyshortcuts="Control+O Meta+O">' +
            '<span class="studio-welcome-icon icon-open" aria-hidden="true"></span><span>Open</span></button>',
          options.openFolder || options.recoverProject ? '<button type="button" class="welcome-open-options" aria-expanded="false" aria-controls="welcome-open-choices" aria-label="More opening options" title="More opening options">▾</button>' : '',
          '</div>',
          '<div id="welcome-open-choices" hidden>',
          options.openFolder ? '<button type="button" id="welcome-folder-option" data-welcome-action="folder">Open Project Folder…</button>' : '',
          options.recoverProject ? '<button type="button" data-welcome-action="recover">Recover from .arexport…</button>' : '',
          '</div>',
        '</div>',
        '<div class="welcome-resources"><a href="'+releaseNotesUrl+'" target="_blank" rel="noopener noreferrer">What\'s New</a>' +
          '<a href="'+communityUrl+'" target="_blank" rel="noopener noreferrer">Creator Community</a></div>',
      '</nav>',
      '<section class="studio-welcome-content" aria-labelledby="studio-welcome-heading">',
        '<div class="welcome-page-header"><h1 id="studio-welcome-heading" tabindex="-1"></h1>' +
          '<button class="learn-create" type="button" data-welcome-page="create">＋ Create New Project</button></div>',
        '<div class="studio-welcome-page"></div>',
        '<div class="studio-welcome-message" role="alert" hidden></div>',
      '</section>',
    '</div>'
  ].join('');
  host.append(shell);

  const events = new AbortController();
  const title = shell.querySelector<HTMLHeadingElement>('h1')!;
  const pane = shell.querySelector<HTMLElement>('.studio-welcome-page')!;
  const message = shell.querySelector<HTMLElement>('.studio-welcome-message')!;
  const navButtons = Array.from(shell.querySelectorAll<HTMLButtonElement>('.studio-welcome-links [data-welcome-page]'));
  shell.querySelector<HTMLElement>('.studio-welcome-brand span')!.textContent = 'v' + version;
  let current: WelcomePage = 'create';
  let recent = options.recent;
  let busy = false;
  let cleanupLearn: (() => void) | undefined;

  function paintRecent() {
    const selectedId = document.activeElement instanceof HTMLButtonElement
      ? document.activeElement.dataset.recentId : undefined;
    if (!recent.length) {
      pane.innerHTML = '<div class="studio-welcome-empty"><h2>You Have No Recent Projects</h2>' +
        '<p>Start a new project from scratch or use one of our templates.</p>' +
        '<button type="button" data-welcome-page="create">Create New Project</button></div>';
      return;
    }
    const list = document.createElement('div');
    list.className = 'studio-welcome-recent';
    list.innerHTML = '<div class="studio-welcome-column-labels"><span>Name</span><span>Last Opened</span></div>';
    let restoreFocus: HTMLButtonElement | undefined;
    for (const file of [...recent].sort((a,b) => b.opened - a.opened)) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'studio-welcome-recent-row';
      row.dataset.recentId = file.id;
      row.disabled = busy;
      const name = document.createElement('span');
      name.textContent = file.name;
      name.title = file.name;
      const modified = document.createElement('time');
      const date = new Date(file.opened);
      if (Number.isFinite(date.getTime())) {
        modified.dateTime = date.toISOString();
        modified.textContent = recentDate.format(date);
      }
      const details = document.createElement('span');
      details.className = 'recent-project-details';
      details.append(name);
      if (file.parentPath) {
        const parent = document.createElement('span');
        parent.className = 'recent-project-parent';
        parent.textContent = parent.title = file.parentPath;
        details.append(parent);
      }
      row.append(details, modified);
      list.append(row);
      if (file.id === selectedId) restoreFocus = row;
    }
    pane.replaceChildren(list);
    restoreFocus?.focus({preventScroll: true});
  }

  function showPage(page: WelcomePage) {
    cleanupLearn?.();
    cleanupLearn = undefined;
    current = page;
    shell.dataset.page = page;
    title.textContent = pageTitles[page];
    for (const button of navButtons) {
      if (button.dataset.welcomePage === page) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
    pane.scrollTop = 0;
    if (page === 'recent') paintRecent();
    else if (page === 'create') {
      pane.innerHTML = createMarkup;
      showTemplateGallery(pane, options.useTemplate);
    } else cleanupLearn = mountStudioLearn(pane, options.useTemplate);
  }

  function setBusy(value: boolean) {
    busy = value;
    shell.setAttribute('aria-busy', String(busy));
    shell.querySelectorAll<HTMLButtonElement>('button').forEach(button => { button.disabled = busy; });
  }

  function setError(value: string) {
    message.textContent = value;
    message.hidden = !value;
  }

  shell.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button') : null;
    if (!button || busy) return;
    const toggle=shell.querySelector<HTMLButtonElement>('.welcome-open-options');
    const choices=shell.querySelector<HTMLElement>('#welcome-open-choices')!;
    if(toggle){
      const expand=button===toggle&&choices.hidden;
      choices.hidden=!expand;
      toggle.setAttribute('aria-expanded',String(expand));
      if(button===toggle){if(expand)choices.querySelector('button')?.focus();return;}
    }
    const page = button.dataset.welcomePage as WelcomePage | undefined;
    if (page) {
      const wasInPane = pane.contains(button);
      setError('');
      showPage(page);
      if (wasInPane) navButtons.find(item => item.dataset.welcomePage === page)?.focus();
    } else if (button.dataset.recentId !== undefined) options.openRecent(button.dataset.recentId);
    else if (button.dataset.welcomeAction === 'create' || button.dataset.welcomeAction === 'sharing') options.create();
    else if (button.dataset.welcomeAction === 'open') options.open();
    else if (button.dataset.welcomeAction === 'folder') options.openFolder?.();
    else if (button.dataset.welcomeAction === 'recover') options.recoverProject?.();
  }, {signal: events.signal});

  shell.addEventListener('keydown',event=>{
    const choices=shell.querySelector<HTMLElement>('#welcome-open-choices')!;
    if(event.key!=='Escape'||choices.hidden)return;
    choices.hidden=true;
    const toggle=shell.querySelector<HTMLButtonElement>('.welcome-open-options')!;
    toggle.setAttribute('aria-expanded','false');toggle.focus();
  },{signal:events.signal});

  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.repeat || event.isComposing ||
        !(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key !== 'n' && key !== 'o') return;
    event.preventDefault();
    if (busy || document.querySelector('dialog[open]')) return;
    if (key === 'n') options.create();
    else options.open();
  }, {signal: events.signal});

  showPage('create');
  shell.tabIndex = -1;
  shell.focus({preventScroll: true});

  return {
    setBusy,
    setError,
    setRecent(rows: RecentStudioProject[]) {
      recent = rows;
      if (current === 'recent' && shell.isConnected) paintRecent();
    },
    destroy() {
      const returnFocus = shell.contains(document.activeElement);
      events.abort();
      cleanupLearn?.();
      shell.remove();
      if (returnFocus && previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({preventScroll: true});
      }
    },
  };
}
