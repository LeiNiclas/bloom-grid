/* The "Keyboard shortcuts" dialog, opened from the garden menu. Hidden on touch-only devices. */
import { $ } from '../core/dom.js';
import { coarse } from '../core/ui.js';
import { closeSheet } from './layout.js';

export function initShortcuts() {
  const button = $('shortcutsBtn');
  /* Touch-only devices have no keyboard, so the entry is not shown there. */
  const sync = () => { button.hidden = coarse.matches; };
  sync();
  coarse.addEventListener('change', sync);
  button.onclick = () => {
    closeSheet();
    $('shortcuts').showModal();
  };
}
