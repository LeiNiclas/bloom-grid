/*
 * The quiet backup reminder on the Garden menu buttons: a small dot and, in the menu, a line next to
 * "Export all gardens". Nothing pops up.
 */
import { $, el } from '../core/dom.js';
import { state } from '../core/state.js';
import { BACKUP_DAYS, backupDue } from '../core/backup.js';
import { prefs, savePrefs } from './shell.js';

const LABEL = 'Backup reminder';
let dots = [];

/* Both Garden menu buttons: the phone one in the header and the desktop one in the menu itself. */
const menuButtons = () => [$('menuBtn'), document.querySelector('#mainMenu .drop-btn')].filter(Boolean);

export function initBackup() {
  if (!prefs.backup.firstRun) { prefs.backup.firstRun = Date.now(); savePrefs(); }
  $('backupNote').textContent = `No backup for ${BACKUP_DAYS} days`;
  /* Added here, not in the HTML: the icon setup clears the children of data-icon buttons. */
  for (const b of menuButtons()) {
    const dot = el('span', { className: 'backup-dot', role: 'img', hidden: true });
    dot.setAttribute('aria-label', LABEL);
    b.append(dot);
    dots.push(dot);
  }
  document.addEventListener('bloomgrid:saved', refreshBackup);
  refreshBackup();
}

/* Called after a full export: the reminder starts counting again from now. */
export function markAllExported() {
  prefs.backup.exported = Date.now();
  savePrefs();
  refreshBackup();
}

function refreshBackup() {
  const due = backupDue(state, prefs.backup, Date.now());
  for (const dot of dots) dot.hidden = !due;
  for (const b of menuButtons()) b.setAttribute('aria-label', due ? `Garden menu, ${LABEL.toLowerCase()}` : 'Garden menu');
  $('backupNote').hidden = !due;
}
