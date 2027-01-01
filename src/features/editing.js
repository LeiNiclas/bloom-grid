import { AXIS, bloom, board, cellKey, inRect, rectOf, renderGrid, scheduleRender } from '../grid/renderer.js';
import { arr } from '../core/state.js';
import { footprint, shapeCells } from '../core/shapes.js';
import { ui } from '../core/ui.js';
import { isPlanted, markPlanted, planted } from './planting.js';
import { select } from '../ui/collection.js';
import { begin, cancelEdit, commit, edit } from '../core/history.js';
import { toast } from '../ui/dialogs.js';
import { renderOrganiser } from '../ui/organiser.js';
import { openSheet } from '../ui/layout.js';

export function setFlower(a, c, id) {
  const key = cellKey(c);
  a.cells[key] = id;
  const i = a.paths.indexOf(key);
  if (i >= 0) a.paths.splice(i, 1);
}
export function eraseAt(a, c) {
  const key = cellKey(c);
  delete a.cells[key];
  const i = a.paths.indexOf(key);
  if (i >= 0) a.paths.splice(i, 1);
}
/* One touch of the brush or eraser, as large as chosen for that tool. */
export function dab(c, tool, a = arr()) {
  for (const p of footprint(c, ui.size[tool], a)) {
    if (tool !== 'paint') { eraseAt(a, p); continue; }
    if (a.cells[cellKey(p)] !== ui.brush) bloom(cellKey(p));
    setFlower(a, p, ui.brush);
  }
}
/* The box a shape drag spans and the cells it fills. */
export function shapeAt(d) {
  const a = arr();
  let { x, y } = d.to;
  if (ui.shape.square || d.shift) {
    const sx = x < d.from.x ? -1 : 1, sy = y < d.from.y ? -1 : 1;
    const side = Math.min(Math.max(Math.abs(x - d.from.x), Math.abs(y - d.from.y)),
      sx < 0 ? d.from.x : a.w - 1 - d.from.x, sy < 0 ? d.from.y : a.h - 1 - d.from.y);
    x = d.from.x + sx * side; y = d.from.y + sy * side;
  }
  const r = rectOf(d.from, { x, y });
  return { r, cells: shapeCells(r.w, r.h, ui.shape).map(([i, j]) => ({ x: r.x + i, y: r.y + j })) };
}
/* All cells on a line, so fast drags leave no gaps. */
export function line(p, q) {
  const n = Math.max(Math.abs(q.x - p.x), Math.abs(q.y - p.y)), out = [];
  for (let i = 0; i <= n; i++) out.push({ x: Math.round(p.x + (q.x - p.x) * (i / (n || 1))), y: Math.round(p.y + (q.y - p.y) * (i / (n || 1))) });
  return out;
}
export function cellAt(e) {
  const box = board.getBoundingClientRect(), a = arr();
  const x = Math.floor((e.clientX - box.left - AXIS) / ui.cell), y = Math.floor((e.clientY - box.top - AXIS) / ui.cell);
  return x >= 0 && y >= 0 && x < a.w && y < a.h ? { x, y } : null;
}
export const itemsFor = c => {
  const a = arr(), block = Boolean(ui.area) && inRect(c, ui.area);
  const items = Object.entries(a.cells).filter(([k]) => {
    const [x, y] = k.split(',').map(Number);
    return block ? inRect({ x, y }, ui.area) : x === c.x && y === c.y;
  });
  return { block, items };
};
/* Start the current tool on a cell. */
export function beginStroke(c, { erase = false, rect = false } = {}) {
  const a = arr(), tool = ui.tool === 'plant' ? 'plant' : erase ? 'erase' : ui.tool;
  if (tool === 'plant') {
    /* The first cell decides whether this stroke marks or unmarks. */
    ui.drag = { kind: 'plant', last: c, before: { ...a.planted }, value: erase ? false : !isPlanted(a, cellKey(c)) };
    markPlanted(c, ui.drag.value);
  } else if (tool === 'area') { ui.area = rectOf(c, c); ui.drag = { kind: 'area', from: c }; }
  else if (tool === 'paint' && rect) { ui.area = rectOf(c, c); ui.drag = { kind: 'rect', from: c }; }
  else if (tool === 'move') {
    const { block, items } = itemsFor(c);
    if (items.length) {
      select(a.cells[cellKey(c)] || items[0][1]);
      ui.drag = { kind: 'move', from: c, items, block };
    }
  } else if (tool === 'paint' || tool === 'erase') {
    begin();
    ui.drag = { kind: tool, last: c };
    dab(c, tool);
  } else if (tool === 'shape') ui.drag = { kind: 'shape', from: c, to: c, shift: rect };
  scheduleRender();
}
export function extendStroke(c) {
  const d = ui.drag;
  if (!d || !c) return;
  if (d.kind === 'area' || d.kind === 'rect') ui.area = rectOf(d.from, c);
  if (d.kind === 'plant') {
    for (const p of line(d.last, c)) markPlanted(p, d.value);
    d.last = c;
  }
  if (d.kind === 'shape') d.to = c;
  if (d.kind === 'paint' || d.kind === 'erase') {
    for (const p of line(d.last, c)) dab(p, d.kind);
    d.last = c;
  }
}
/* Throw away the stroke, e.g. when a second finger turns it into a zoom gesture. */
export function abortStroke() {
  const d = ui.drag;
  ui.drag = null;
  if (!d) return;
  if (d.kind === 'paint' || d.kind === 'erase') {
    cancelEdit();
  }
  if (d.kind === 'area' || d.kind === 'rect') ui.area = null;
  if (d.kind === 'plant') arr().planted = d.before;
}
/* Move the given cells by (dx, dy). */
export function moveItems(items, block, dx, dy) {
  const a = arr();
  const targets = items.map(([k, id]) => { const [x, y] = k.split(',').map(Number); return { from: k, x: x + dx, y: y + dy, id }; });
  if (targets.some(t => t.x < 0 || t.y < 0 || t.x >= a.w || t.y >= a.h)) return toast('Cannot move outside the grid.');
  if (!dx && !dy) return;
  edit(() => {
    /* A single flower dropped on another one swaps places with it. */
    const swapped = !block && a.cells[cellKey(targets[0])];
    for (const [k] of items) delete a.cells[k];
    for (const t of targets) setFlower(a, t, t.id);
    if (swapped) a.cells[targets[0].from] = swapped;
  });
  if (block && ui.area) ui.area = { ...ui.area, x: ui.area.x + dx, y: ui.area.y + dy };
}
export function endDrag(cancelled) {
  const d = ui.drag;
  if (!d) return;
  if (cancelled && (d.kind === 'paint' || d.kind === 'erase' || d.kind === 'plant')) { abortStroke(); return renderGrid(); }
  ui.drag = null;
  if (d.kind === 'paint' || d.kind === 'erase') return void commit();
  if (d.kind === 'plant') return planted();
  if (d.kind === 'shape' && !cancelled) {
    const cells = shapeAt(d).cells;
    edit(a => cells.forEach(c => setFlower(a, c, ui.brush)));
  }
  if (d.kind === 'rect') {
    const r = ui.area;
    ui.area = null;
    if (!cancelled) edit(a => { for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) setFlower(a, { x, y }, ui.brush); });
  }
  if (d.kind === 'move' && !cancelled && ui.hover) moveItems(d.items, d.block, ui.hover.x - d.from.x, ui.hover.y - d.from.y);
  renderOrganiser(); renderGrid();
  if (d.kind === 'area' && !cancelled && ui.returnToGradient) { ui.returnToGradient = false; openSheet('gradient'); }
}
/* Tap-to-move for touch: first tap picks up, second tap puts down. */
export function tapMove(c) {
  if (ui.lifted) {
    const { from, items, block } = ui.lifted;
    ui.lifted = null;
    moveItems(items, block, c.x - from.x, c.y - from.y);
    return renderGrid();
  }
  const { block, items } = itemsFor(c);
  if (!items.length) return;
  ui.lifted = { from: c, items, block };
  select(arr().cells[cellKey(c)] || items[0][1]);
  toast('Picked up. Tap the destination.');
  renderGrid();
}
