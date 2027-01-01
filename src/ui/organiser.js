import { gem, rarityTag } from './icons.js';
import { $, el } from '../core/dom.js';
import { arr, owned } from '../core/state.js';
import { phone, ui } from '../core/ui.js';
import { BY_ID, FLOWERS, SPECIES, RARITIES, speciesName } from '../data/flowers.js';
import { renderGrid } from '../grid/renderer.js';
import { blendIds, compressIds, spread } from '../colour/gradient.js';
import { colorOf, sortColors } from '../colour/colour.js';
import { theme } from '../colour/theme.js';
import { toast } from './dialogs.js';
import { isPlanted, progress } from '../features/planting.js';
import { closeSheet } from './layout.js';
import { glyphURL } from './collection.js';
import { renderGridNeeds } from './breeding.js';
import { eraseAt } from '../features/editing.js';
import { edit, step } from '../core/history.js';
import { sortFlowers } from '../core/sort.js';
import { prefs } from './shell.js';
import { groundAt, groundCells } from '../core/ground.js';
import { boundsOf, cellOf, inArea } from '../core/region.js';
import { t } from '../core/i18n.js';

export const sourceIds = () => {
  const src = $('orgSource').value, a = arr();
  let ids;
  if (src === 'picked') ids = [...ui.picked];
  else if (src === 'all') ids = FLOWERS.map(f => f.id);
  else ids = [...new Set(Object.entries(a.cells).filter(([k]) => {
    if (src === 'grid') return true;
    const [x, y] = k.split(',').map(Number);
    return ui.region ? ui.region.has(k) : inArea({ x, y }, ui.area);
  }).map(e => e[1]))];
  /* "All flowers" has its own box in plain sight, ticked at first; the other sources use the one under More options. */
  return $(src === 'all' ? 'orgOwnedAll' : 'orgOwned').checked ? ids.filter(id => owned.has(id)) : ids;
};
export const organiserArea = () => ui.region ? boundsOf(ui.region) : ui.area || { x: 0, y: 0, w: arr().w, h: arr().h };
/*
 * Free cells of the area (path and water stay), grouped into gradient steps in placement order.
 * `only` is a filled area of any shape: exactly those cells, whatever they hold.
 */
export function gradientSteps(a, r, pattern, only) {
  const ground = new Set(groundCells(a)), cells = [];
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    const key = (r.x + x) + ',' + (r.y + y);
    if (only ? only.has(key) : !ground.has(key) && (!r.mask || r.mask.has(x + ',' + y))) cells.push({ x, y });
  }
  if (pattern === 'snake') {
    cells.sort((p, q) => p.y - q.y || (p.y % 2 ? q.x - p.x : p.x - q.x));
    return cells.map(c => [c]);
  }
  const value = c => pattern === 'columns' ? c.x : pattern === 'rows' ? c.y : pattern === 'diagonal' ? c.x + c.y
    : Math.round(Math.max(Math.abs(c.x - (r.w - 1) / 2), Math.abs(c.y - (r.h - 1) / 2)) * 2);
  const groups = new Map();
  for (const c of cells) {
    if (!groups.has(value(c))) groups.set(value(c), []);
    groups.get(value(c)).push(c);
  }
  return [...groups.keys()].sort((p, q) => p - q).map(k => groups.get(k));
}
/* Everything the panel shows and "Place gradient" writes. */
export function gradientPlan() {
  const a = arr(), r = organiserArea(), steps = gradientSteps(a, r, $('orgPattern').value, ui.region);
  const k = steps.length, compress = $('orgOverflow').value === 'compress', fill = $('orgFill').checked;
  let ids, total, most = 0, note = '';
  if ($('orgMode').value === 'blend') {
    const pool = ($('orgOwned').checked ? [...owned] : FLOWERS.map(f => f.id)).filter(id => !ui.excluded.has(id));
    const vias = viaSelects().map(x => x.value);
    ids = blendIds($('blendStart').value, $('blendEnd').value, k, pool, $('blendVariety').value / 100, vias);
    total = ids.length;
    most = ids.most || ids.length;
    const stops = new Set([$('blendStart').value, ...vias, $('blendEnd').value]).size;
    if (vias.length && k < vias.length + 2) note = t('gradient.tooSmall');
    else if (stops > 1 && k > ids.length && new Set(ids).size === stops)
      note = most > ids.length ? t('gradient.noBlend') : t('gradient.noneBetween');
    if (ui.reverse) ids.reverse();
  } else {
    const source = sourceIds().filter(id => !ui.excluded.has(id)), mode = $('orgSort').value, sorted = sortColors(source, mode);
    total = sorted.length;
    if (!compress) ids = (ui.reverse ? [...sorted].reverse() : sorted).slice(0, k);
    else {
      /* A shortened rainbow is always built from the flowers that fit the ideal curve. */
      const clean = mode === 'rainbow' && sorted.length > k ? sortColors(source, 'spectrum') : null;
      ids = !clean ? compressIds(sorted, k, mode) : clean.length >= k ? compressIds(clean, k, 'spectrum') : k > 1 ? spread(sorted, k) : sorted.slice(0, k);
      if (ui.reverse) ids = [...ids].reverse();
    }
    const skipped = source.length - total;
    if (skipped) note = total ? t('gradient.skipped', { n: skipped }) : t('gradient.noneFits');
  }
  const n = ids.length, cells = {};
  if (n) steps.forEach((group, g) => {
    if (!fill && g >= n) return;
    const id = ids[fill ? Math.floor(g * n / k) : g];
    for (const c of group) cells[(r.x + c.x) + ',' + (r.y + c.y)] = id;
  });
  if (total > 1 && k === 1) note = t('gradient.oneStep');
  return { ids, total, most, cells, r, k, note };
}
export function fillSelect(box, fallback) {
  const only = $('orgOwned').checked, before = box.value || fallback, groups = [];
  for (const species of SPECIES) {
    const list = FLOWERS.filter(f => f.species === species && (!only || owned.has(f.id)));
    if (list.length) groups.push(el('optgroup', { label: speciesName(species) }, ...list.map(f => el('option', { value: f.id, textContent: `${f.name} - ${RARITIES[f.rarity]}` }))));
  }
  box.replaceChildren(...groups);
  if ([...box.options].some(o => o.value === before)) box.value = before;
}
export const viaSelects = () => [...document.querySelectorAll('#blendOptions select.via')];
export function fillBlendSelects() {
  fillSelect($('blendStart'), 'red-amaryllis');
  fillSelect($('blendEnd'), 'blue-agapanthus');
  for (const box of viaSelects()) fillSelect(box, box.value);
}
export const MAX_STOPS = 3;
export function addStop() {
  const vias = viaSelects();
  if (vias.length >= MAX_STOPS) return;
  /* Start with the flower halfway along the last leg, so adding a stop changes little. */
  const from = vias.length ? vias[vias.length - 1].value : $('blendStart').value;
  const middle = blendIds(from, $('blendEnd').value, 3, FLOWERS.map(f => f.id));
  const chip = el('span', { className: 'chip' }), box = el('select', { className: 'wide via' });
  const remove = el('button', { textContent: t('gradient.remove') });
  box.setAttribute('aria-label', t('gradient.stopLabel'));
  const row = el('div', { className: 'row via-row' }, el('label', { className: 'end-label' }, t('gradient.via'), chip), box, remove);
  $('endRow').before(row);
  fillSelect(box, middle.length > 2 ? middle[1] : 'yellow-daisy');
  box.onchange = renderOrganiser;
  remove.onclick = () => { row.remove(); renderOrganiser(); };
  renderOrganiser();
}
export function exclude(id) {
  ui.excluded.add(id);
  renderOrganiser();
  toast(t('gradient.leftOut', { name: BY_ID.get(id).name }), t('common.undo'), () => { ui.excluded.delete(id); renderOrganiser(); });
}
export function flowerChip(id, label, onTap) {
  const f = BY_ID.get(id);
  const chip = el('button', { className: `chip q${f.rarity}` + (owned.has(id) ? '' : ' no'), title: `${f.name} - ${RARITIES[f.rarity]} ${colorOf(f)}${owned.has(id) ? '' : t('common.unownedMark')}${label}` });
  chip.style.backgroundColor = colorOf(f);
  chip.setAttribute('aria-label', chip.title);
  chip.onclick = onTap;
  return chip;
}
export function drawMiniPreview(plan) {
  const mini = $('miniPreview'), r = plan.r, a = arr();
  const s = Math.max(2, Math.min(18, Math.floor(260 / r.w), Math.floor(150 / r.h)));
  mini.width = r.w * s; mini.height = r.h * s;
  const g = mini.getContext('2d');
  g.fillStyle = theme.cell;
  g.fillRect(0, 0, mini.width, mini.height);
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    const key = (r.x + x) + ',' + (r.y + y), id = plan.cells[key];
    if (r.mask && !r.mask.has(x + ',' + y)) continue;
    const kind = !id && groundAt(a, key);
    if (!id && !kind) continue;
    g.fillStyle = id ? colorOf(BY_ID.get(id)) : theme[kind];
    g.fillRect(x * s, y * s, s - (s > 4 ? 1 : 0), s - (s > 4 ? 1 : 0));
  }
}
export function renderOrganiser() {
  const blend = $('orgMode').value === 'blend';
  $('sortOptions').hidden = blend;
  $('blendOptions').hidden = !blend;
  $('orgOverflow').parentElement.hidden = blend;
  const source = $('orgSource').value;
  $('pickRow').hidden = !['all', 'picked'].includes(source);
  $('ownedAllRow').hidden = source !== 'all';
  $('ownedRow').hidden = !blend && source === 'all';
  $('clearPicked').hidden = !ui.picked.size;
  $('orgWhole').hidden = !ui.area && !ui.region;
  const paint = (chip, id) => {
    const f = BY_ID.get(id);
    chip.className = 'chip' + (f ? ' q' + f.rarity : '');
    chip.style.backgroundColor = f ? colorOf(f) : 'transparent';
  };
  paint($('startChip'), $('blendStart').value);
  paint($('endChip'), $('blendEnd').value);
  for (const box of viaSelects()) paint(box.parentElement.querySelector('.chip'), box.value);
  $('blendAddStop').disabled = viaSelects().length >= MAX_STOPS;
  const plan = gradientPlan(), used = [...new Set(Object.values(plan.cells))].length;
  if (blend) $('varietyCount').textContent = plan.most > used || $('blendVariety').value > 0 ? t('gradient.upTo', { used, most: plan.most }) : t('gradient.flowers', { n: used });
  const fixed = new Set(blend ? [$('blendStart').value, $('blendEnd').value, ...viaSelects().map(x => x.value)] : []);
  $('preview').replaceChildren(...plan.ids.map(id => flowerChip(id, '', () =>
    fixed.has(id) ? toast(t('gradient.fixed', { name: BY_ID.get(id).name })) : exclude(id))));
  $('previewHint').hidden = !plan.ids.length;
  $('leftOut').hidden = !ui.excluded.size;
  $('leftOut').lastElementChild.replaceChildren(...[...ui.excluded].map(id =>
    flowerChip(id, t('gradient.bringBack'), () => { ui.excluded.delete(id); renderOrganiser(); })));
  if (!plan.ids.length) $('preview').append(el('span', { className: 'hint', textContent: t('gradient.noSource') }));
  drawMiniPreview(plan);
  $('miniPreview').hidden = $('orgTarget').hidden = !plan.ids.length;
  $('orgApply').disabled = !used;
  const r = plan.r;
  const parts = [ui.region ? t('gradient.filled', { n: ui.region.size }) : `${ui.area ? t('gradient.selection') : t('gradient.wholeGrid')} ${r.w}x${r.h}`,
    blend ? t('gradient.colours', { n: used }) : t('gradient.coloursOf', { used, total: plan.total })];
  if (used > 1) parts.push(t('gradient.range', { from: BY_ID.get(plan.ids[0]).name, to: BY_ID.get(plan.ids[used - 1]).name }));
  $('orgTarget').textContent = parts.join(' - ') + (plan.note ? '. ' + plan.note : '');
}
export function renderTally() {
  const counts = new Map();
  for (const id of Object.values(arr().cells)) counts.set(id, (counts.get(id) || 0) + 1);
  renderGridNeeds([...counts.keys()]);
  $('tallySort').parentElement.hidden = !counts.size;
  if (!counts.size) return $('tally').replaceChildren(el('p', { className: 'hint', textContent: t('tally.empty') }));
  const ids = sortFlowers([...counts.keys()].map(id => BY_ID.get(id)), prefs.tallySort).map(f => f.id);
  const total = [...counts.values()].reduce((s, v) => s + v, 0);
  const missing = ids.filter(id => !owned.has(id)).length;
  const a = arr(), done = new Map();
  for (const [key, id] of Object.entries(a.cells)) if (isPlanted(a, key)) done.set(id, (done.get(id) || 0) + 1);
  const planting = ui.tool === 'plant' || progress().done > 0;
  const amount = id => planting ? t('tally.planted', { done: done.get(id) || 0, total: counts.get(id) }) : 'x' + counts.get(id);
  const show = id => () => {
    ui.highlight = ui.highlight === id ? null : id;
    closeSheet(); renderGrid();
    if (ui.highlight) toast(t('tally.showing', { name: BY_ID.get(id).name }), t('tally.showAll'), () => { ui.highlight = null; renderGrid(); });
  };
  $('tally').replaceChildren(
    el('p', { className: 'hint', textContent: t('tally.summary', { total, kinds: ids.length, missing }) }),
    el('table', {}, ...ids.map(id => el('tr', { className: owned.has(id) ? '' : 'missing', onclick: show(id), style: 'cursor:pointer' },
      el('td', {}, gem(id, 'small')),
      el('td', {}, BY_ID.get(id).name + (owned.has(id) ? '' : t('common.unownedMark')), ' ', rarityTag(id)),
      el('td', { textContent: amount(id) })))));
}

export function initOrganiser() {
  $('orgApply').onclick = () => {
    const plan = gradientPlan();
    if (!Object.keys(plan.cells).length) return;
    let replaced = 0;
    edit(a => {
      /* The target area is replaced as a whole; path and water stay where they are. */
      /* A filled area may be path or water, which the gradient replaces. */
      for (const key of ui.region || Object.keys(a.cells)) {
        if (ui.region) { if (a.cells[key]) replaced++; eraseAt(a, cellOf(key)); }
        else if (inArea(cellOf(key), plan.r)) { delete a.cells[key]; replaced++; }
      }
      Object.assign(a.cells, plan.cells);
    });
    closeSheet();
    if (replaced || phone.matches) toast(replaced ? t('gradient.placedReplaced', { n: replaced }) : t('gradient.placed'), t('common.undo'), () => step('undo', 'redo'));
  };
}
