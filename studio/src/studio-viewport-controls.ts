import type {Mode, StudioManipulator} from './studio-manipulator';

const modeShortcuts = new Map<string, Mode>([['r', 'translate'], ['t', 'rotate'], ['y', 'scale']]);

export function installViewportControls(toolbar: HTMLElement, manipulator: StudioManipulator | undefined) {
  const modes = Array.from(toolbar.querySelectorAll<HTMLButtonElement>('[data-transform-mode]'));
  const spaceButton = toolbar.querySelector<HTMLButtonElement>('#transform-space')!;
  const pivotButton = toolbar.querySelector<HTMLButtonElement>('#transform-pivot')!;
  let mode: Mode = 'translate';
  let local = true;
  let pivot = true;
  let attached = false;

  function updateSpace() {
    // Three.js always measures scale along an object's local axes.
    const useLocal = local || mode === 'scale';
    spaceButton.textContent = useLocal ? 'Local' : 'Global';
    spaceButton.setAttribute('aria-pressed', String(useLocal));
    spaceButton.disabled = !attached || mode === 'scale';
    spaceButton.title = useLocal ? "Use the object's local coordinate system" : 'Use the global coordinate system';
  }

  function setMode(next: Mode) {
    mode = next;
    manipulator?.setMode(mode);
    for (const button of modes) {
      button.setAttribute('aria-pressed', String(button.dataset.transformMode === mode));
    }
    updateSpace();
  }

  for (const button of modes) {
    button.onclick = () => setMode(button.dataset.transformMode as Mode);
  }
  spaceButton.onclick = () => {
    local = !local;
    manipulator?.setLocal(local);
    updateSpace();
  };
  pivotButton.onclick = () => {
    pivot = !pivot;
    manipulator?.setCenter(!pivot);
    pivotButton.setAttribute('aria-pressed', String(pivot));
    pivotButton.textContent = pivot ? 'Pivot' : 'Center';
    pivotButton.title = pivot
      ? "Use each object's pivot position as a reference point when manipulating them as a selection"
      : 'Use the center position of the selection as a reference point when manipulating objects';
  };
  manipulator?.gizmo.addEventListener('object-changed', event => {
    attached = Boolean(event.value);
    updateSpace();
  });
  updateSpace();
  window.addEventListener('keydown', event => {
    const next = modeShortcuts.get(event.key.toLowerCase());
    if (!next || event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    const target = event.target;
    if (target instanceof Element && target.closest('input, textarea, select, [contenteditable]:not([contenteditable=false]), [role=textbox], [role=menu], #patch-editor, dialog')) return;
    if (!toolbar.getClientRects().length || toolbar.closest('[inert]') || document.querySelector('dialog[open], .spark-menu [aria-expanded=true]') || manipulator?.gizmo.dragging) return;
    event.preventDefault();
    setMode(next);
  });
}
