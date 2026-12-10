export function installLibraryControls(library: HTMLElement, onTypeChange: () => void) {
  const get = <T extends HTMLElement>(id: string) => library.querySelector<T>('#' + id)!;
  const searches = {
    scene: {button: get<HTMLButtonElement>('scene-find'), field: get<HTMLInputElement>('scene-search')},
    layers: {button: get<HTMLButtonElement>('layers-find'), field: get<HTMLInputElement>('layers-search')},
    assets: {button: get<HTMLButtonElement>('assets-find'), field: get<HTMLInputElement>('search')},
  };
  type Search = keyof typeof searches;

  function setSearch(kind: Search, open: boolean) {
    const {button, field} = searches[kind];
    button.setAttribute('aria-expanded', String(open));
    field.hidden = !open;
    if (open) {
      field.value = '';
      field.focus();
    } else {
      button.focus();
    }
    field.dispatchEvent(new Event('input'));
  }
  for (const kind of Object.keys(searches) as Search[]) {
    const {button, field} = searches[kind];
    button.onclick = () => setSearch(kind, Boolean(field.hidden));
    field.onkeydown = event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      setSearch(kind, false);
    };
  }

  const sceneMenu = get<HTMLDetailsElement>('scene-filters');
  const assetMenu = get<HTMLDetailsElement>('assets-filters');
  const addAssetMenu = get<HTMLDetailsElement>('add-asset-menu');
  const add = get<HTMLButtonElement>('add');
  const addPopup = get('add-objects');
  const addLayer = get<HTMLButtonElement>('add-layer');
  const menus = [sceneMenu, assetMenu, addAssetMenu];
  function closeAdd() {
    addPopup.hidden = true;
    add.setAttribute('aria-expanded', 'false');
  }
  for (const menu of menus) {
    menu.addEventListener('toggle', () => {
      if (!menu.open) return;
      for (const other of menus) if (other !== menu) other.open = false;
      closeAdd();
    });
    menu.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !menu.open) return;
      event.preventDefault();
      menu.open = false;
      menu.querySelector('summary')!.focus();
    });
  }
  library.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !addPopup.hidden) {
      event.preventDefault();
      closeAdd();
      add.focus();
    }
  });
  document.addEventListener('pointerdown', event => {
    if (!(event.target instanceof Node)) return;
    for (const menu of menus) if (menu.open && !menu.contains(event.target)) menu.open = false;
    if (!addPopup.hidden && !addPopup.contains(event.target) && !add.contains(event.target)) closeAdd();
  });

  function setLayers(active: boolean) {
    searches.scene.button.hidden = active;
    searches.layers.button.hidden = !active;
    searches.scene.field.hidden = active || searches.scene.button.getAttribute('aria-expanded') !== 'true';
    searches.layers.field.hidden = !active || searches.layers.button.getAttribute('aria-expanded') !== 'true';
    sceneMenu.hidden = active;
    sceneMenu.open = false;
    add.hidden = active;
    addLayer.hidden = !active;
    closeAdd();
  }

  const typeGroup = get('scene-types');
  let activeType = '';
  let lastTypes = '';
  function updateTypes(types: string[]) {
    const available = [...new Set(types)].sort();
    const signature = JSON.stringify(available);
    if (signature === lastTypes) return;
    lastTypes = signature;
    if (!available.includes(activeType)) activeType = '';
    sceneMenu.classList.toggle('has-filter', !!activeType);
    const buttons = ['', ...available].map(model => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.sceneType = model;
      const label = model.replace(/_model$/, '').replaceAll('_', ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
      button.textContent = label ? label[0].toUpperCase() + label.slice(1) : 'All objects';
      button.setAttribute('aria-pressed', String(model === activeType));
      return button;
    });
    typeGroup.replaceChildren(...buttons);
  }
  typeGroup.onclick = event => {
    const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-scene-type]') : null;
    if (!button) return;
    activeType = button.dataset.sceneType ?? '';
    sceneMenu.classList.toggle('has-filter', !!activeType);
    typeGroup.querySelectorAll<HTMLButtonElement>('button').forEach(item =>
      item.setAttribute('aria-pressed', String(item.dataset.sceneType === activeType)));
    sceneMenu.open = false;
    sceneMenu.querySelector('summary')!.focus();
    onTypeChange();
  };

  const divider = get('library-divider');
  const assets = get('assets-panel');
  function limits() {
    const height = Math.max(0, library.clientHeight - divider.offsetHeight);
    const minimum = Math.min(200, height / 2);
    return {minimum, maximum: height - minimum};
  }
  function describeSize() {
    if (!divider.offsetHeight) return;
    const {minimum, maximum} = limits();
    divider.setAttribute('aria-valuemin', String(Math.round(minimum)));
    divider.setAttribute('aria-valuemax', String(Math.round(maximum)));
    divider.setAttribute('aria-valuenow', String(assets.offsetHeight));
    divider.setAttribute('aria-valuetext', assets.offsetHeight + ' pixels');
  }
  function resizeAssets(size: number) {
    const {minimum, maximum} = limits();
    const bounded = Math.min(maximum, Math.max(minimum, size));
    library.style.setProperty('--assets-height', Math.round(bounded) + 'px');
  }
  let drag: {y: number; height: number; pointer: number} | undefined;
  divider.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    divider.focus();
    divider.setPointerCapture(event.pointerId);
    drag = {y:event.clientY, height:assets.offsetHeight, pointer:event.pointerId};
  };
  divider.onpointermove = event => {
    if (drag?.pointer === event.pointerId) resizeAssets(drag.height + drag.y - event.clientY);
  };
  divider.onlostpointercapture = () => { drag = undefined; };
  divider.onkeydown = event => {
    const step = event.shiftKey ? 32 : 8;
    if (event.key === 'ArrowUp') resizeAssets(assets.offsetHeight + step);
    else if (event.key === 'ArrowDown') resizeAssets(assets.offsetHeight - step);
    else if (event.key === 'Home') resizeAssets(limits().minimum);
    else if (event.key === 'End') resizeAssets(limits().maximum);
    else return;
    event.preventDefault();
  };
  new ResizeObserver(describeSize).observe(assets);
  return {
    setLayers,
    updateTypes,
    get type() { return activeType; },
    reset() {
      activeType = '';
      lastTypes = '';
      for (const {button,field} of Object.values(searches)) {
        button.setAttribute('aria-expanded','false');
        field.value = '';
        field.hidden = true;
      }
      for (const menu of menus) menu.open = false;
      closeAdd();
    },
    focusSceneSearch() {
      if (searches.scene.field.hidden) setSearch('scene', true);
      else searches.scene.field.focus();
    },
  };
}
