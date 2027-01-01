/*
 * The desktop frame around the grid: dropdown menus, the two collapsible sidebars and the tabs of
 * the right one. Phones use bottom sheets instead (see layout.js); this only hands the few shared
 * nodes back and forth.
 */
import { $ } from '../core/dom.js';
import { phone } from '../core/ui.js';
import { renderOrganiser, renderTally } from './organiser.js';
import { openSheet } from './layout.js';
import { renderList } from './collection.js';
import { SORTS } from '../core/sort.js';
import { PRESETS } from '../colour/theme.js';

const PREFS_KEY = 'bloomGrid.ui';
export const prefs = { left: true, right: true, panel: 'gradient', atlasSort: 'species', tallySort: 'species', collapsed: { species: [], rarity: [] }, tourSeen: false, backup: { firstRun: 0, exported: 0 }, theme: 'dark', custom: { bg: '#101214', accent: '#8fd18a' } };

export function savePrefs() {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (_) { /* a convenience only */ }
}

function apply() {
  document.body.classList.toggle('hide-left', !prefs.left);
  document.body.classList.toggle('hide-right', !prefs.right);
  for (const b of document.querySelectorAll('.side-toggle')) {
    b.classList.toggle('on', prefs[b.dataset.side]);
    b.setAttribute('aria-pressed', prefs[b.dataset.side]);
  }
  for (const b of document.querySelectorAll('[data-panel]')) b.classList.toggle('on', b.dataset.panel === prefs.panel);
}

export function setSide(side, open) {
  if (phone.matches) return;
  prefs[side] = open;
  /* On a narrow window there is only room for one sidebar. */
  if (open && window.innerWidth < 950) prefs[side === 'left' ? 'right' : 'left'] = false;
  apply(); savePrefs();
}
/* What is on screen decides, so the button always does the visible opposite. */
export const toggleSide = side => setSide(side, document.body.classList.contains('hide-' + side));

export function showPanel(name) {
  if (phone.matches) return;
  prefs.panel = name;
  setSide('right', true);
  $('right').classList.toggle('show-gradient', name === 'gradient');
  $('right').classList.toggle('show-breeding', name === 'breeding');
  $('right').classList.toggle('show-info', name === 'info');
  $('right').scrollTop = 0;
  if (name === 'gradient') renderOrganiser();
}

export function closeDropdowns() {
  for (const d of document.querySelectorAll('.dropdown.open')) {
    d.classList.remove('open');
    d.querySelector('.drop-btn').setAttribute('aria-expanded', 'false');
  }
}

export function closeTools() {
  $('tools').classList.remove('open');
  $('toolBtn').setAttribute('aria-expanded', 'false');
}

/* Move the nodes that live in different places on desktop and phone. */
export function arrangeShell(isPhone) {
  closeDropdowns();
  closeTools();
  if (isPhone) {
    $('stageCol').append($('toolbar'));
    $('menuExtra').append($('zoomGroup'));
  } else {
    $('float').append($('toolbar'));
    document.querySelector('header .side-toggle[data-side=right]').before($('zoomGroup'));
    $('right').classList.toggle('show-gradient', prefs.panel === 'gradient');
    $('right').classList.toggle('show-breeding', prefs.panel === 'breeding');
    $('right').classList.toggle('show-info', prefs.panel === 'info');
  }
}

export function initShell() {
  let stored = null;
  try { stored = JSON.parse(localStorage.getItem(PREFS_KEY)); } catch (_) { /* start with the defaults */ }
  if (stored && typeof stored === 'object') {
    for (const key of ['left', 'right']) if (typeof stored[key] === 'boolean') prefs[key] = stored[key];
    if (stored.panel === 'info' || stored.panel === 'breeding') prefs.panel = stored.panel;
    prefs.tourSeen = stored.tourSeen === true;
    const stamp = v => Number.isFinite(v) && v > 0 ? v : 0;
    if (stored.backup && typeof stored.backup === 'object') prefs.backup = { firstRun: stamp(stored.backup.firstRun), exported: stamp(stored.backup.exported) };
    const isColor = v => /^#[0-9a-f]{6}$/i.test(v);
    if (stored.custom && isColor(stored.custom.bg) && isColor(stored.custom.accent)) prefs.custom = { bg: stored.custom.bg, accent: stored.custom.accent };
    if (stored.theme === 'custom' || Object.hasOwn(PRESETS, stored.theme)) prefs.theme = stored.theme;
    for (const key of ['atlasSort', 'tallySort']) if (SORTS.includes(stored[key])) prefs[key] = stored[key];
    for (const key of ['species', 'rarity']) {
      const list = stored.collapsed?.[key];
      if (Array.isArray(list)) prefs.collapsed[key] = list.filter(v => typeof v === 'string');
    }
  } else if (window.innerWidth < 950) prefs.right = false;
  apply();
  $('filterToggle').onclick = () => {
    $('filterPanel').hidden = !$('filterPanel').hidden;
    $('filterToggle').setAttribute('aria-expanded', !$('filterPanel').hidden);
  };
  for (const [key, render] of [['atlasSort', renderList], ['tallySort', renderTally]]) {
    $(key).value = prefs[key];
    $(key).onchange = () => {
      prefs[key] = $(key).value;
      savePrefs(); render();
      if (key === 'atlasSort') $('list').scrollTop = 0;
    };
  }
  /* A window that becomes narrow keeps one sidebar; the stored choice stays as it was. */
  const narrow = window.matchMedia('(max-width: 949px)');
  const fitSidebars = () => {
    if (narrow.matches && prefs.left && prefs.right) {
      document.body.classList.add('hide-right');
      for (const b of document.querySelectorAll('.side-toggle[data-side=right]')) { b.classList.remove('on'); b.setAttribute('aria-pressed', false); }
    } else apply();
  };
  narrow.addEventListener('change', fitSidebars);
  fitSidebars();

  for (const b of document.querySelectorAll('.side-toggle')) b.onclick = () => toggleSide(b.dataset.side);
  for (const b of document.querySelectorAll('[data-panel]')) b.onclick = () => phone.matches ? openSheet(b.dataset.panel) : showPanel(b.dataset.panel);
  for (const d of document.querySelectorAll('.dropdown')) {
    d.querySelector('.drop-btn').onclick = () => {
      const open = !d.classList.contains('open');
      closeDropdowns();
      d.classList.toggle('open', open);
      d.querySelector('.drop-btn').setAttribute('aria-expanded', open);
    };
    /* Picking an entry closes the menu. */
    d.querySelector('.drop-panel').addEventListener('click', e => { if (e.target.closest('button')) closeDropdowns(); });
  }
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.dropdown')) closeDropdowns(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeDropdowns(); closeTools(); } });
  $('toolBtn').onclick = () => $('toolBtn').setAttribute('aria-expanded', $('tools').classList.toggle('open'));
  /* A tap outside the open tool menu only closes it: it must not paint. */
  document.addEventListener('pointerdown', e => {
    if (!$('tools').classList.contains('open') || e.target.closest('#toolPick')) return;
    closeTools();
    if (e.target.closest('#grid')) { e.stopPropagation(); e.preventDefault(); }
  }, true);
}
