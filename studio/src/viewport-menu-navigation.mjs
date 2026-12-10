// The top application menus already respond to arrow keys. Provide the same
// navigation for the three popup menus embedded in the viewport header.
export function installViewportMenuNavigation(heading) {
  const menus = Array.from(heading.querySelectorAll('details[name="viewport-menu"]'));
  const trigger = menu => menu.querySelector(':scope > summary');
  const items = menu => Array.from(menu.querySelectorAll('.viewport-options button:not(:disabled):not([hidden])'));
  function close(menu, restoreFocus) {
    menu.open = false;
    if (restoreFocus) trigger(menu).focus({preventScroll: true});
  }
  heading.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return;
    const menu = event.target.closest?.('details[name="viewport-menu"]');
    if (!menus.includes(menu)) return;
    if (event.key === 'Escape' && menu.open) {
      close(menu, true);
    } else {
      const next = event.key === 'ArrowDown', previous = event.key === 'ArrowUp';
      if (!(next || previous || menu.open && (event.key === 'Home' || event.key === 'End'))) return;
      const options = items(menu);
      if (!options.length) return;
      if (!menu.open) menu.open = true;
      const index = options.indexOf(document.activeElement);
      let target = 0;
      if (event.key === 'End') target = options.length - 1;
      else if (previous) target = index < 0 ? options.length - 1 : (index - 1 + options.length) % options.length;
      else if (next) target = (index + 1) % options.length;
      options[target].focus({preventScroll: true});
    }
    event.preventDefault();
    event.stopPropagation();
  });
  function closeOutside(event) {
    for (const menu of menus) if (menu.open && !menu.contains(event.target)) close(menu, false);
  }
  document.addEventListener('pointerdown', closeOutside, true);
  document.addEventListener('focusin', closeOutside);
}
