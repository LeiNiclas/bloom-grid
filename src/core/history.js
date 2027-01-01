import { arr, save, state } from './state.js';
import { renderGrid } from '../grid/renderer.js';
import { renderOrganiser, renderTally } from '../ui/organiser.js';
import { renderAll, renderButtons } from '../ui/toolbar.js';
import { ui } from './ui.js';

export const undoStacks = new Map();
export const hist = () => {
  if (!undoStacks.has(state.current)) undoStacks.set(state.current, { undo: [], redo: [] });
  return undoStacks.get(state.current);
};
export const snapshot = a => JSON.stringify({ w: a.w, h: a.h, cells: a.cells, paths: a.paths });
export let pending = null;
export function begin() { pending = snapshot(arr()); }
export function commit() {
  if (pending === null) return false;
  const changed = pending !== snapshot(arr());
  if (changed) {
    const h = hist();
    h.undo.push(pending);
    if (h.undo.length > 200) h.undo.shift();
    h.redo.length = 0;
    save();
  }
  pending = null;
  renderGrid(); renderTally(); renderOrganiser(); renderButtons();
  return changed;
}
export function cancelEdit() {
  if (pending !== null) Object.assign(arr(), JSON.parse(pending));
  pending = null;
}
export function edit(fn) { begin(); fn(arr()); return commit(); }
export function step(from, to) {
  const h = hist();
  if (!h[from].length) return;
  h[to].push(snapshot(arr()));
  Object.assign(arr(), JSON.parse(h[from].pop()));
  ui.area = null; ui.pathStart = null;
  save(); renderAll();
}
