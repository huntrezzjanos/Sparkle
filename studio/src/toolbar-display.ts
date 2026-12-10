export function installToolbarDisplay(rail: HTMLElement) {
  const menu = rail.querySelector<HTMLElement>('#rail-display-menu')!;
  const choices = [...menu.querySelectorAll<HTMLButtonElement>('button')];
  let invoker: HTMLElement | null = null;

  function open(x: number, y: number) {
    menu.showPopover();
    menu.style.left = Math.max(0, Math.min(x, window.innerWidth - menu.offsetWidth)) + 'px';
    menu.style.top = Math.max(0, Math.min(y, window.innerHeight - menu.offsetHeight)) + 'px';
    choices.find(choice => choice.getAttribute('aria-checked') === 'true')?.focus();
  }

  rail.addEventListener('contextmenu', event => {
    event.preventDefault();
    if (menu.contains(event.target as Node)) return;
    invoker = (event.target as HTMLElement).closest<HTMLElement>('button,summary') ?? rail.querySelector('summary');
    open(event.clientX, event.clientY);
  });
  rail.addEventListener('keydown', event => {
    if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
      event.preventDefault();
      invoker = event.target as HTMLElement;
      const rect = invoker.getBoundingClientRect();
      open(rect.left, rect.bottom);
    }
  });
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      menu.hidePopover();
      invoker?.focus();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      choices.find(choice => choice !== document.activeElement)?.focus();
    }
  });
  for (const choice of choices) {
    choice.onclick = () => {
      rail.closest('main')!.classList.toggle('toolbar-labels', choice.dataset.mode === 'labels');
      for (const option of choices) option.setAttribute('aria-checked', String(option === choice));
      menu.hidePopover();
      invoker?.focus();
    };
  }
}
