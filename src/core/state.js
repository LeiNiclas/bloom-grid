import { BY_ID } from '../data/flowers.js';
import { setColorSource } from '../colour/colour.js';
import { $ } from './dom.js';
import { undoStacks } from './history.js';
import { ui } from './ui.js';
import { GROUNDS } from './ground.js';
import { glyphCache } from '../ui/collection.js';
import { renderAll } from '../ui/toolbar.js';
import { t } from './i18n.js';

export const STORAGE_KEY = 'bloomGrid.v1';
export const MAX_SIDE = 64;
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const newArrangement = (name, w = 16, h = 12) => ({ id: uid(), name, w, h, cells: {}, paths: [], water: [], planted: {} });
export const defaultState = () => {
  const arr = newArrangement(t('state.myGarden'));
  return { version: 1, owned: [], colors: {}, arrangements: [arr], current: arr.id };
};
/* Accepts untrusted data (storage or import) and returns a clean state, or throws. */
export function sanitize(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.arrangements)) throw new Error(t('state.notAFile'));
  const clampSide = v => Math.min(MAX_SIDE, Math.max(1, Math.round(Number(v)) || 1));
  const validKey = (key, w, h) => {
    const m = /^(\d+),(\d+)$/.exec(key);
    return m !== null && +m[1] < w && +m[2] < h;
  };
  const seenIds = new Set();
  const arrangements = raw.arrangements.filter(a => a && typeof a === 'object').map((a, i) => {
    const w = clampSide(a.w), h = clampSide(a.h);
    let id = typeof a.id === 'string' && /^[a-z0-9]{1,40}$/i.test(a.id) ? a.id : uid();
    while (seenIds.has(id)) id = uid();
    seenIds.add(id);
    const cells = {};
    for (const [key, fid] of Object.entries(a.cells || {})) if (validKey(key, w, h) && BY_ID.has(fid)) cells[key] = fid;
    const keys = list => [...new Set(Array.isArray(list) ? list : [])].filter(k => typeof k === 'string' && validKey(k, w, h) && !cells[k]);
    const paths = keys(a.paths), water = keys(a.water).filter(k => !paths.includes(k));
    const planted = {};
    for (const [key, what] of Object.entries(a.planted || {})) if (validKey(key, w, h) && (Object.hasOwn(GROUNDS, what) || BY_ID.has(what))) planted[key] = what;
    return { id, name: String(a.name || t('state.arrangementN', { n: i + 1 })).slice(0, 60), w, h, cells, paths, water, planted };
  });
  if (!arrangements.length) throw new Error(t('state.noArrangements'));
  const colors = {};
  for (const [fid, hex] of Object.entries(raw.colors || {})) if (BY_ID.has(fid) && /^#[0-9a-f]{6}$/i.test(hex)) colors[fid] = hex.toUpperCase();
  return {
    version: 1,
    owned: [...new Set(Array.isArray(raw.owned) ? raw.owned : [])].filter(id => BY_ID.has(id)),
    colors,
    arrangements,
    current: arrangements.some(a => a.id === raw.current) ? raw.current : arrangements[0].id
  };
}
export let storageWorks = true;
export let loadProblem = '';
/* Nothing was saved yet: someone new to the app. */
export let firstVisit = false;
export function load() {
  let text = null;
  try { text = localStorage.getItem(STORAGE_KEY); } catch (e) { storageWorks = false; }
  firstVisit = storageWorks && !text;
  if (!text) return defaultState();
  try { return sanitize(JSON.parse(text)); }
  catch (e) {
    /* Keep the unreadable save so it is not silently overwritten. */
    try { localStorage.setItem(STORAGE_KEY + '.broken', text); } catch (_) { /* storage full */ }
    loadProblem = t('state.broken');
    return defaultState();
  }
}
export let state = load();
export let owned = new Set(state.owned);
export const arr = () => state.arrangements.find(a => a.id === state.current);
export let saveTimer = 0;
export function save() {
  state.owned = [...owned];
  $('saveState').textContent = t('save.saving');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 250);
}
export function flushSave() {
  clearTimeout(saveTimer);
  saveTimer = 0;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    $('saveState').textContent = t('save.saved');
    document.dispatchEvent(new Event('bloomgrid:saved'));
  } catch (e) {
    $('saveState').textContent = t('save.failed');
    $('saveState').style.color = 'var(--danger)';
  }
}

export function initState() {
  setColorSource(() => state.colors);
  window.addEventListener('pagehide', () => { if (saveTimer) flushSave(); });
  /* Another tab changed the data: reload it instead of overwriting it later. */
  window.addEventListener('storage', e => {
    if (e.key !== STORAGE_KEY || !e.newValue) return;
    try { state = sanitize(JSON.parse(e.newValue)); } catch (_) { return; }
    owned = new Set(state.owned);
    undoStacks.clear(); ui.area = null; glyphCache.clear();
    renderAll();
  });
}
