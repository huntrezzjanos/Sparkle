import './studio-menus.css';

export function installStudioMenus(nav: HTMLElement) {
  const menus = Array.from(nav.querySelectorAll<HTMLElement>(':scope > .menu'));
  const trigger = (menu: HTMLElement) => menu.querySelector<HTMLButtonElement>(':scope > button')!;
  const panel = (menu: HTMLElement) => menu.querySelector<HTMLElement>(':scope > .menu-pop')!;
  let active: HTMLElement | undefined;
  let hoverTimer: number | undefined;

  function cancelSubmenuHover() {
    window.clearTimeout(hoverTimer);
    hoverTimer = undefined;
  }

  function close(restoreFocus = false) {
    cancelSubmenuHover();
    if (!active) return;
    const button = trigger(active);
    for (const group of active.querySelectorAll<HTMLDetailsElement>('details[open]')) group.open = false;
    button.setAttribute('aria-expanded', 'false');
    active = undefined;
    if (restoreFocus) button.focus({preventScroll:true});
  }

  function open(menu: HTMLElement) {
    if (active === menu) return;
    close();
    active = menu;
    trigger(menu).setAttribute('aria-expanded', 'true');
  }

  // A summary belongs to the containing menu. Its children belong to the submenu.
  function level(item: HTMLElement, popup: HTMLElement): HTMLElement {
    const parent = item.tagName === 'SUMMARY' ? item.parentElement?.parentElement : item.parentElement;
    return parent?.closest<HTMLDetailsElement>('details') ?? popup;
  }

  function entries(container: HTMLElement, popup: HTMLElement) {
    return Array.from(container.querySelectorAll<HTMLElement>('button:enabled, a[href], summary')).filter(item =>
      level(item, popup) === container && !item.closest('[hidden]') && item.getClientRects().length > 0);
  }

  function showGroup(group: HTMLDetailsElement, focusFirst: boolean) {
    if (!active) return;
    const popup = panel(active);
    for (const other of popup.querySelectorAll<HTMLDetailsElement>('details[open]')) {
      if (other !== group && !other.contains(group)) other.open = false;
    }
    group.open = true;
    const flyout = group.querySelector<HTMLElement>(':scope > .studio-submenu')!;
    flyout.classList.remove('opens-left');
    flyout.style.top='';
    const bounds=flyout.getBoundingClientRect();
    if(bounds.bottom>window.innerHeight){
      flyout.style.top=Math.max(4-group.getBoundingClientRect().top,window.innerHeight-bounds.bottom-6)+'px';
    }
    if (flyout.getBoundingClientRect().right > document.documentElement.clientWidth &&
        group.getBoundingClientRect().left >= flyout.offsetWidth) flyout.classList.add('opens-left');
    if (focusFirst) entries(group, popup)[0]?.focus();
  }

  for (const [index, menu] of menus.entries()) {
    const button = trigger(menu);
    const popup = panel(menu);
    popup.id = 'studio-menu-' + index;
    button.setAttribute('aria-controls', popup.id);
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse' || !active || active === menu) return;
      open(menu);
      button.focus({preventScroll:true});
    });
    button.addEventListener('click', () => {
      if (active === menu) close(); else open(menu);
    });
    popup.addEventListener('click', event => {
      // The action can disable itself synchronously, as the final Undo and Redo do.
      if (event.target instanceof Element && event.target.closest('button,a[href]')) {
        close(menu.contains(document.activeElement));
      }
    });
    popup.addEventListener('pointerover', event => {
      if (event.pointerType !== 'mouse' || !(event.target instanceof Element)) return;
      const hovered = event.target.closest('button, a[href], summary');
      if (!hovered) return;
      for (const group of popup.querySelectorAll<HTMLDetailsElement>('details[open]')) {
        if (!group.contains(hovered)) group.open = false;
      }
    });
    for (const group of popup.querySelectorAll<HTMLDetailsElement>('details')) {
      const summary = group.querySelector<HTMLElement>(':scope > summary')!;
      const flyout = document.createElement('div');
      flyout.className = 'studio-submenu';
      while (summary.nextSibling) flyout.append(summary.nextSibling);
      group.append(flyout);
      summary.addEventListener('click', event => {
        event.preventDefault();
        cancelSubmenuHover();
        showGroup(group, event.detail === 0);
      });
      summary.addEventListener('pointerenter', event => {
        if (event.pointerType !== 'mouse' || active !== menu || group.open) return;
        cancelSubmenuHover();
        // Qt Quick Controls 2 waits 225 ms before a hovered submenu opens.
        hoverTimer = window.setTimeout(() => showGroup(group, false), 225);
      });
      summary.addEventListener('pointerleave', cancelSubmenuHover);
    }
    menu.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const item = event.target;
      if (!(item instanceof HTMLElement)) return;
      const container = level(item, popup);
      const subgroup = item.tagName === 'SUMMARY' ? item.parentElement as HTMLDetailsElement : null;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        const forward = (event.key === 'ArrowRight') !== (getComputedStyle(nav).direction === 'rtl');
        if (forward && subgroup) {
          showGroup(subgroup, true);
        } else if (!forward && container instanceof HTMLDetailsElement) {
          container.open = false;
          container.querySelector<HTMLElement>(':scope > summary')?.focus();
        } else {
          const next = menus[(index + (forward ? 1 : -1) + menus.length) % menus.length];
          if (active) open(next);
          trigger(next).focus({preventScroll:true});
        }
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        const down = event.key === 'ArrowDown';
        if (down) open(menu);
        const options = entries(container, popup);
        const position = options.indexOf(item);
        if (!down && position <= 0) close(true);
        else options[position + (down ? 1 : -1)]?.focus();
      } else if (event.key === 'Escape' && active === menu) {
        if (container instanceof HTMLDetailsElement) {
          container.open = false;
          container.querySelector<HTMLElement>(':scope > summary')?.focus();
        } else close(true);
      } else {
        return;
      }
      cancelSubmenuHover();
      event.preventDefault();
      event.stopPropagation();
    });
  }
  nav.addEventListener('focusout', event => {
    if (event.relatedTarget instanceof Node && !nav.contains(event.relatedTarget)) close();
  });
  document.addEventListener('pointerdown', event => {
    if (active && event.target instanceof Node && !nav.contains(event.target)) close();
  }, true);
  window.addEventListener('blur', () => close());
}
