import catalog from './artwork/templates/catalog.json';
import type {StudioTemplate} from './studio-templates';
import historicalCopies from './learn-archive-locations.json';
import './studio-learn.css';

export const communityUrl = 'https://www.facebook.com/groups/SparkARcommunity/';
const learnRoot = 'https://sparkar.facebook.com/ar-studio/learn/';
const snapshots: Record<string,string> = historicalCopies;
const archived = (url: string) => snapshots[url.startsWith(learnRoot) ? url.slice(learnRoot.length) : url] || 'https://web.archive.org/web/*/' + url;
export const releaseNotesUrl = archived(learnRoot + 'changelog/');

const pictures = import.meta.glob<string>('./artwork/learn/*.webp', {eager: true, query: '?url', import: 'default'});
const artwork = (name: string) => pictures['./artwork/learn/' + name + '.webp'];

interface Resource {
  title: string;
  description: string;
  path: string;
  template: string;
}
interface Tutorial extends Resource {
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  minutes: number;
}

const tutorials: Tutorial[] = [
  {title:'Creating a Target AR Effect', description:'Make an animated robot appear when a real world target is detected.', level:'Beginner', minutes:30, path:'tutorials/target-ar/', template:'3danimatedposter'},
  {title:'Immersive Floating Particles', description:'Combine segmentation, particles and interactivity to create a world effect.', level:'Intermediate', minutes:60, path:'tutorials/immersive-particle-effect/', template:'background'},
  {title:'Patch Editor: Working With 3D Objects', description:'Add interactivity and logic to a 3D object using the Patch Editor.', level:'Beginner', minutes:20, path:'tutorials/patch-editor/', template:'objectreveal'},
  {title:'Face Mask With Animated 3D Objects', description:'Build a bunny mask with makeup, retouching and animated 3D objects.', level:'Intermediate', minutes:60, path:'tutorials/bunny-mask/', template:'facemask'},
  {title:'Interactive Holiday Photo', description:'Create a frame with dynamic text and add interactivity with the Patch Editor.', level:'Intermediate', minutes:30, path:'tutorials/2D-world-effect/', template:'2dstickers'},
  {title:'Creating a Particle World Effect', description:"Place particles in a fixed position in someone's environment.", level:'Beginner', minutes:10, path:'patch-editor/device-patches/device-motion/', template:'worldobject'},
  {title:'Creating an Effect With Scripting', description:'Build an interactive world effect with basic scripting.', level:'Advanced', minutes:60, path:'tutorials/scripting/', template:'worldobject'},
  {title:'Patch Editor: Adding Touch Gestures', description:'Make an effect respond to taps on a device screen using interaction patches.', level:'Beginner', minutes:20, path:'tutorials/adding-touch-gestures/', template:'objectreveal'},
  {title:'Replacing the Background', description:'Change someone’s environment with segmentation and the camera texture.', level:'Beginner', minutes:10, path:'tutorials/replacing-the-background/', template:'background'},
];

const articles: Resource[] = [
  {title:'Using Screen Interactions', description:'Move and resize objects with touches on the device screen.', path:'articles/patch-editor/move-and-resize-object/', template:'objectreveal'},
  {title:'Using the Face Reference Assets', description:'Use the reference face mesh and its UV layout to align a texture with the tracked face.', path:'articles/people-tracking/face-reference-assets/', template:'facemask'},
];

const banners = [
  {image:'carousel_1', category:'Tutorial', title:'Making a 3D Object Respond to Interactions', description:'Make a gold hand appear with plane tracking and screen interactions.', action:'Start Tutorial', path:'tutorials/thumbs-up-world-effect/', template:'objectreveal'},
  {image:'carousel_3', category:'Meta Spark Community', title:'Learn From Other Creators', description:'Share your work, ask questions and discover inspiring effects.', action:'Go to Facebook Group', path:communityUrl, template:''},
  {image:'carousel_2', category:"What’s New", title:'Animate a Poster With a Template', description:'Use the new target tracking template to bring a poster to life.', action:'Learn More', path:'articles/fundamentals/templates/', template:'3danimatedposter'},
  {image:'carousel_4', category:'Feature', title:'Make World Effects With Target Tracking', description:'Learn how to anchor effects to real-world surfaces.', action:'Read Blog Post', path:'https://sparkar.facebook.com/blog/expanding-world-ar-capabilities-on-instagram/', template:'3danimatedposter'},
];

function external(label: string, href: string) {
  const link = document.createElement('a');
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = label;
  return link;
}

export function mountStudioLearn(pane: HTMLElement, useTemplate: (template: StudioTemplate) => void) {
  pane.innerHTML = '<div class="learn-view"><section class="learn-carousel" aria-label="Featured learning resources">' +
    '<div class="learn-feature"><div class="learn-feature-copy"><small></small><h2></h2><p></p><div class="learn-feature-action"></div></div></div>' +
    '<button type="button" class="learn-prev" aria-label="Previous featured resource">‹</button>' +
    '<button type="button" class="learn-next" aria-label="Next featured resource">›</button><div class="learn-dots"></div></section>' +
    '<section class="learn-tutorials"><div class="learn-section-head"><h2>Tutorials</h2>' +
    '<select aria-label="Filter tutorials by level"><option>All levels</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></div>' +
    '<div class="learn-tutorial-grid"></div><div class="learn-more-row"><button type="button" class="learn-more">See All Tutorials</button></div></section>' +
    '<section class="learn-articles"><h2>Articles</h2><div class="learn-article-grid"></div></section>' +
    '<footer><p>Find more tutorials and articles on the Meta Spark website.</p></footer>' +
    '<dialog aria-labelledby="learn-detail-title" class="learn-detail"><button type="button" class="learn-close" aria-label="Close resource">×</button>' +
    '<img alt=""><h2 id="learn-detail-title"></h2><p></p><div class="learn-detail-actions"></div></dialog></div>';

  const view = pane.querySelector<HTMLElement>('.learn-view')!;
  const query = <T extends HTMLElement>(selector: string) => view.querySelector<T>(selector)!;
  const carousel = query<HTMLElement>('.learn-carousel');
  const feature = query<HTMLElement>('.learn-feature');
  const dots = query<HTMLElement>('.learn-dots');
  const grid = query<HTMLElement>('.learn-tutorial-grid');
  const more = query<HTMLButtonElement>('.learn-more');
  const filter = query<HTMLSelectElement>('select');
  const detail = query<HTMLDialogElement>('.learn-detail');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  let timer: number | undefined;
  let current = 0;
  let expanded = false;

  function button(label: string, action: () => void) {
    const node = document.createElement('button');
    node.type = 'button';
    node.textContent = label;
    node.onclick = action;
    return node;
  }

  function showResource(resource: Resource, image: string) {
    query<HTMLImageElement>('.learn-detail img').src = artwork(image);
    query<HTMLElement>('#learn-detail-title').textContent = resource.title;
    query<HTMLElement>('.learn-detail p').textContent = resource.description;
    const actions = query<HTMLElement>('.learn-detail-actions');
    const url = resource.path.startsWith('https://') ? resource.path : learnRoot + resource.path;
    actions.replaceChildren(external('Find original in archive', archived(url)));
    const template = catalog.find(item => item.id === resource.template);
    if (template) actions.append(button('Open ' + template.title + ' template', () => {
      detail.close();
      useTemplate(template);
    }));
    detail.showModal();
    resetTimer();
  }
  query<HTMLButtonElement>('.learn-close').onclick = () => detail.close();
  detail.addEventListener('close',resetTimer);
  const footerLink = external('Open Website', archived('https://spark.meta.com/learn/'));
  query<HTMLElement>('footer').append(footerLink);

  function renderBanner(index: number) {
    current = (index + banners.length) % banners.length;
    const item = banners[current];
    feature.style.backgroundImage = 'url("' + artwork(item.image) + '")';
    feature.querySelector('small')!.textContent = item.category;
    feature.querySelector('h2')!.textContent = item.title;
    feature.querySelector('p')!.textContent = item.description;
    query<HTMLElement>('.learn-feature-action').replaceChildren(item.path === communityUrl
      ? external(item.action, communityUrl) : button(item.action, () => showResource(item, item.image)));
    Array.from(dots.children).forEach((dot,i) => dot.setAttribute('aria-pressed',String(i === current)));
    resetTimer();
  }

  function resetTimer() {
    clearTimeout(timer);
    if (!motion.matches && !document.hidden && !detail.open &&
        !carousel.matches(':hover, :focus-within') && view.isConnected)
      timer = window.setTimeout(() => renderBanner(current + 1), 5000);
  }
  for (const [i,item] of banners.entries()) {
    const dot = button('', () => renderBanner(i));
    dot.setAttribute('aria-label', item.title);
    dots.append(dot);
  }
  for (const event of ['mouseenter','mouseleave','focusin','focusout'])
    carousel.addEventListener(event, () => queueMicrotask(() => { if (view.isConnected) resetTimer(); }));
  document.addEventListener('visibilitychange',resetTimer,{signal:events.signal});
  motion.addEventListener('change',resetTimer,{signal:events.signal});
  query<HTMLButtonElement>('.learn-prev').onclick = () => renderBanner(current - 1);
  query<HTMLButtonElement>('.learn-next').onclick = () => renderBanner(current + 1);
  renderBanner(0);

  function renderTutorials() {
    grid.replaceChildren();
    const available = tutorials.filter(t => filter.value === 'All levels' || t.level === filter.value);
    for (const item of expanded ? available : available.slice(0,6)) {
      const image = 'tutorial_' + (tutorials.indexOf(item) + 1);
      const card = button('', () => showResource(item,image));
      const img = new Image(); img.src = artwork(image); img.loading = 'lazy'; img.alt = '';
      const metadata = document.createElement('small');
      metadata.textContent = item.level + ' • ' + (item.minutes === 60 ? '1 hour' : item.minutes + ' minutes');
      const title = document.createElement('strong'); title.textContent = item.title;
      card.append(img,metadata,title);
      if (image === 'tutorial_6') card.classList.add('learn-video');
      card.title = item.description;
      grid.append(card);
    }
    more.parentElement!.hidden = available.length <= 6;
    more.setAttribute('aria-expanded', String(expanded));
    more.textContent = expanded ? 'See Fewer Tutorials' : 'See All Tutorials';
  }
  filter.onchange = () => { expanded = false; renderTutorials(); };
  more.onclick = () => { expanded = !expanded; renderTutorials(); };
  renderTutorials();

  const articleGrid = query<HTMLElement>('.learn-article-grid');
  for (const [i,item] of articles.entries()) {
    const image = 'article_' + (i+1);
    const card = button('', () => showResource(item,image));
    const img = new Image(); img.src = artwork(image); img.alt = ''; img.loading = 'lazy';
    const title = document.createElement('strong'); title.textContent = item.title;
    const action = document.createElement('span'); action.textContent = 'Read Article ›';
    card.append(img,title,action); articleGrid.append(card);
  }
  return () => { events.abort(); clearTimeout(timer); };
}

