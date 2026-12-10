import catalog from './artwork/templates/catalog.json';
import './studio-templates.css';

export type StudioTemplate = (typeof catalog)[number];
const templateFiles=new WeakMap<File,string>();
export const templateIdForFile=(file:File)=>templateFiles.get(file);
const assets = import.meta.glob<string>('./artwork/templates/*.{arprojpkg,gif,webp}', {
  eager: true, query: '?url', import: 'default',
});

function asset(template: StudioTemplate, extension: string): string {
  return assets[`./artwork/templates/${template.id}.${extension}`];
}

export async function openTemplate(template: StudioTemplate) {
  const response = await fetch(asset(template, 'arprojpkg'));
  if (!response.ok) throw Error('The template could not be loaded. Try again.');
  const bytes = await response.arrayBuffer();
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const hex = Array.from(digest, n => n.toString(16).padStart(2,'0')).join('');
  if (hex !== template.sha256) throw Error('The template file was unavailable. Reload Sparkle and try again.');
  const file=new File([bytes],template.filename);
  templateFiles.set(file,template.id);
  return {file,name:template.title};
}

export function showTemplateGallery(host: HTMLElement, use: (template: StudioTemplate) => void) {
  const gallery = document.createElement('section');
  gallery.className = 'template-gallery';
  gallery.setAttribute('aria-labelledby', 'template-catalog-heading');
  gallery.innerHTML = '<h2 id="template-catalog-heading">Create With Template</h2>' +
    '<div class="template-cards"></div><p class="template-no-results" role="status" hidden></p>' +
    '<div class="template-search"><input type="search" placeholder="Search all templates" aria-label="Search all templates"></div>' +
    '<dialog class="template-details" aria-labelledby="template-details-title">' +
    '<button type="button" class="template-details-close" aria-label="Close">×</button><img alt="">' +
    '<div><h2 id="template-details-title"></h2><p></p></div>' +
    '<button type="button" class="template-details-create">Create With Template</button></dialog>';
  const dialog = gallery.querySelector<HTMLDialogElement>('dialog')!;
  const dialogImage = dialog.querySelector('img')!;
  const close = dialog.querySelector<HTMLButtonElement>('.template-details-close')!;
  const open = dialog.querySelector<HTMLButtonElement>('.template-details-create')!;
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  close.onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => dialogImage.removeAttribute('src'));
  const grid = gallery.querySelector<HTMLElement>('.template-cards')!;
  const rows = catalog.map(template => {
    const card = document.createElement('article');
    card.className = 'template-card';
    card.innerHTML = '<img loading="lazy" decoding="async" alt=""><div class="template-caption"><strong></strong><span></span></div>' +
      '<button type="button" class="template-use">Use Template</button>' +
      '<button type="button" class="template-info">See Details</button>';
    const img = card.querySelector('img')!;
    const poster = asset(template, 'webp');
    const animation = asset(template, 'gif');
    img.src = poster;
    const button = card.querySelector<HTMLButtonElement>('.template-use')!;
    button.setAttribute('aria-label', 'Use Template: ' + template.title);
    button.onclick = () => use(template);
    card.querySelector('strong')!.textContent = template.title;
    card.querySelector('.template-caption span')!.textContent = template.description;
    const info = card.querySelector<HTMLButtonElement>('.template-info')!;
    info.setAttribute('aria-label', 'See Details: ' + template.title);
    info.onclick = () => {
      dialog.querySelector('h2')!.textContent = template.title;
      dialog.querySelector('p')!.textContent = template.description;
      dialogImage.src = media.matches ? poster : animation;
      open.onclick = () => { dialog.close(); use(template); };
      dialog.showModal();
    };
    const animate = () => {
      if (!media.matches && !card.hidden) img.src = animation;
    };
    const still = () => {
      if (!card.matches(':hover, :focus-within')) img.src = poster;
    };
    card.addEventListener('mouseenter', animate);
    card.addEventListener('mouseleave', still);
    card.addEventListener('focusin', animate);
    card.addEventListener('focusout', event => {
      if (!card.contains(event.relatedTarget as Node | null) && !card.matches(':hover')) img.src = poster;
    });
    grid.append(card);
    return {card, text:(template.title + ' ' + template.description).toLowerCase()};
  });
  const search = gallery.querySelector<HTMLInputElement>('input')!;
  const empty = gallery.querySelector<HTMLElement>('.template-no-results')!;
  search.oninput = () => {
    const query = search.value.trim().toLowerCase();
    for (const row of rows) row.card.hidden = !row.text.includes(query);
    empty.hidden = rows.some(row => !row.card.hidden);
    empty.textContent = empty.hidden ? '' : 'No search results for "' + search.value + '"';
  };
  host.append(gallery);
}
