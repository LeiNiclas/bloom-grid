import { phone, ui } from '../core/ui.js';
import { closeInspect } from '../features/inspect.js';
import { renderGrid, showCallout } from '../grid/renderer.js';
import { $ } from '../core/dom.js';
import { renderOrganiser } from './organiser.js';
import { setTool, zoomToFit } from './toolbar.js';
import { renderList, setPicking } from './collection.js';
import { copyArea, endPaste, startPaste } from '../features/clipboard.js';
import { step } from '../core/history.js';
import { renderBreeding } from './breeding.js';
import { arrangeShell, closeDropdowns, closeTools, setSide, toggleSide } from './shell.js';

let lastPanel = 'gradient';
export function openSheet(name) {
  if (name === 'panel') name = lastPanel;
  if (['gradient', 'breeding', 'info'].includes(name)) {
    lastPanel = name;
    for (const tab of document.querySelectorAll('[data-panel]')) tab.classList.toggle('on', tab.dataset.panel === name);
  }
  ui.sheet = name;
  closeInspect(); showCallout(null); closeDropdowns(); closeTools();
  $('menu').classList.toggle('open', name === 'menu');
  $('left').classList.toggle('open', name === 'flowers');
  const right = $('right');
  right.classList.toggle('open', name === 'gradient' || name === 'breeding' || name === 'info');
  right.classList.toggle('show-breeding', name === 'breeding');
  right.classList.toggle('show-gradient', name === 'gradient');
  right.classList.toggle('show-info', name === 'info');
  right.scrollTop = 0;
  if (name === 'gradient') renderOrganiser();
  if (name === 'breeding') renderBreeding();
}
export function closeSheet() {
  if (!ui.sheet) return;
  ui.sheet = null;
  for (const node of document.querySelectorAll('.sheet')) node.classList.remove('open');
}
export function arrangeControls() {
  if (!phone.matches) closeSheet();
  arrangeShell(phone.matches);
  zoomToFit(false);
}

export function initLayout() {
  for (const b of document.querySelectorAll('[data-sheet]')) b.onclick = () => phone.matches ? openSheet(b.dataset.sheet) : setSide('left', true);
  $('pickFlowers').onclick = () => { setPicking(true); phone.matches ? openSheet('flowers') : setSide('left', true); };
  $('pickToggle').onclick = () => setPicking(!document.body.classList.contains('picking'));
  $('pickDone').onclick = () => setPicking(false);
  for (const b of document.querySelectorAll('.sheet-close')) b.onclick = closeSheet;
  /* A tap on the dimmed area outside an open sheet closes it without doing anything else. */
  document.addEventListener('click', e => {
    if (!ui.sheet || !phone.matches || !e.isTrusted || $('ask').open || $('shotDialog').open) return;
    const sheet = document.querySelector('.sheet.open');
    const path = e.composedPath();
    if (!sheet || path.includes(sheet) || path.some(n => n.dataset && (n.dataset.sheet || n.id === 'toast'))) return;
    /* Nodes removed by a re-render are no longer in the document: they were inside the sheet. */
    if (!document.contains(e.target)) return;
    e.stopPropagation(); e.preventDefault();
    closeSheet();
  }, true);
  phone.addEventListener('change', arrangeControls);
  $('exportPng').addEventListener('click', closeSheet);
  $('exportAll').addEventListener('click', closeSheet);
  $('exportOne').addEventListener('click', closeSheet);
  $('importFile').addEventListener('change', () => { closeSheet(); });
  $('shotBtn').addEventListener('click', closeSheet);
  $('orgReverse').onclick = () => { ui.reverse = !ui.reverse; renderOrganiser(); };
  $('clearPicked').onclick = () => { ui.picked.clear(); renderList(); renderOrganiser(); };
  document.addEventListener('keydown', e => {
    if (e.target.matches('input:not([type=checkbox]), select, textarea') || $('shotDialog').open || $('ask').open || $('tour').open || $('look').open || $('resources').open || $('shortcuts').open) return;
    const key = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (key === 'c' && ui.area && !String(window.getSelection())) { e.preventDefault(); copyArea(); }
      else if (key === 'v' && ui.clip) { e.preventDefault(); startPaste(); }
      else if (key === 'z') { e.preventDefault(); e.shiftKey ? step('redo', 'undo') : step('undo', 'redo'); }
      else if (key === 'y') { e.preventDefault(); step('redo', 'undo'); }
      return;
    }
    if (e.altKey) return;
    const tools = { i: 'inspect', b: 'paint', v: 'move', e: 'erase', p: 'ground', m: 'area', g: 'plant', s: 'shape', f: 'fill' };
    if (tools[key]) setTool(tools[key]);
    else if (key === '[') toggleSide('left');
    else if (key === ']') toggleSide('right');
    else if (e.key === 'Escape') { ui.area = ui.region = ui.lifted = null; endPaste(); closeInspect(); closeSheet(); closeDropdowns(); closeTools(); renderGrid(); renderOrganiser(); }
  });
}
