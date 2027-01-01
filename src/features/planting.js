import { arr, save } from '../core/state.js';
import { cellKey, renderGrid } from '../grid/renderer.js';
import { ui } from '../core/ui.js';
import { $ } from '../core/dom.js';
import { renderTally } from '../ui/organiser.js';
import { renderPlantPanel } from '../ui/plant-panel.js';
import { GROUNDS, groundAt, groundCells } from '../core/ground.js';
import { t } from '../core/i18n.js';

export const contentAt = (a, key) => a.cells[key] || groundAt(a, key);
/* A mark belongs to what was planted there, so changing the plan never carries it over. */
export const isPlanted = (a, key) => Boolean(a.planted[key]) && a.planted[key] === contentAt(a, key);
export function markPlanted(c, value) {
  const a = arr(), key = cellKey(c), what = contentAt(a, key);
  if (!what) return;
  if (value) a.planted[key] = what; else delete a.planted[key];
}
export function progress() {
  const a = arr();
  let done = 0;
  for (const [key, id] of Object.entries(a.cells)) if (a.planted[key] === id) done++;
  for (const [kind, { list }] of Object.entries(GROUNDS)) for (const key of a[list]) if (a.planted[key] === kind) done++;
  return { done, total: Object.keys(a.cells).length + groundCells(a).length };
}
export function renderPlantBar() {
  const show = ui.tool === 'plant' && !ui.pasting && !ui.inspect;
  $('plantBar').hidden = !show;
  renderPlantPanel(show);
  if (!show) return;
  const { done, total } = progress();
  $('plantBar').firstElementChild.textContent = total ? (done === total ? t('plant.all', { n: total }) : t('plant.progress', { done, total })) : t('plant.nothing');
}
export function planted() { save(); renderGrid(); renderTally(); }
