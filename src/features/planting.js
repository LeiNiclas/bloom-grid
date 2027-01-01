import { arr, save } from '../core/state.js';
import { cellKey, renderGrid } from '../grid/renderer.js';
import { ui } from '../core/ui.js';
import { $ } from '../core/dom.js';
import { renderTally } from '../ui/organiser.js';
import { renderPlantPanel } from '../ui/plant-panel.js';

export const contentAt = (a, key) => a.cells[key] || (a.paths.includes(key) ? 'path' : null);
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
  for (const key of a.paths) if (a.planted[key] === 'path') done++;
  return { done, total: Object.keys(a.cells).length + a.paths.length };
}
export function renderPlantBar() {
  const show = ui.tool === 'plant' && !ui.pasting && !ui.inspect;
  $('plantBar').hidden = !show;
  renderPlantPanel(show);
  if (!show) return;
  const { done, total } = progress();
  $('plantBar').firstElementChild.textContent = total ? (done === total ? `All ${total} planted` : `Planted ${done} of ${total}`) : 'Nothing to plant yet';
}
export function planted() { save(); renderGrid(); renderTally(); }
