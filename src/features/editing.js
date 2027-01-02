import { AXIS, bloom, board, cellKey, rectOf, renderGrid, scheduleRender } from '../grid/renderer.js';
import { arr } from '../core/state.js';
import { footprint, shapeCells } from '../core/shapes.js';
import { phone, ui } from '../core/ui.js';
import { isPlanted, markPlanted, planted } from './planting.js';
import { select } from '../ui/collection.js';
import { begin, cancelEdit, commit, edit, step } from '../core/history.js';
import { toast } from '../ui/dialogs.js';
import { renderOrganiser } from '../ui/organiser.js';
import { openSheet } from '../ui/layout.js';
import { GROUNDS } from '../core/ground.js';
import { areaCells, cellOf, inArea, regionAt } from '../core/region.js';
import { showPanel } from '../ui/shell.js';
import { t } from '../core/i18n.js';

const drop = (list, key) => { const i = list.indexOf(key); if (i >= 0) list.splice(i, 1); };
/* Put a flower (by id), 'path' or 'water' into a cell, replacing whatever is there. */
export function setContent(a, c, what) {
  const key = cellKey(c);
  for (const [kind, { list }] of Object.entries(GROUNDS)) if (kind !== what) drop(a[list], key);
  if (!Object.hasOwn(GROUNDS, what)) return void (a.cells[key] = what);
  delete a.cells[key];
  if (!a[GROUNDS[what].list].includes(key)) a[GROUNDS[what].list].push(key);
}
/* Unless overwriting is on, path and water leave flowers alone. */
export const keepsFlower = (a, c, what) => !ui.overwrite && Object.hasOwn(GROUNDS, what) && Boolean(a.cells[cellKey(c)]);
/* Like setContent, for the tools that lay things. Moving and pasting replace whole blocks instead. */
export function place(a, c, what) {
  if (!keepsFlower(a, c, what)) setContent(a, c, what);
}
export function eraseAt(a, c) {
  const key = cellKey(c);
  delete a.cells[key];
  for (const { list } of Object.values(GROUNDS)) drop(a[list], key);
}
/* What Shape and Fill place: the last choice of flower or ground. */
export const material = () => ui.material === 'flower' ? ui.brush : ui.material;
export const fillValue = () => ui.fillWith === 'flower' ? ui.brush : ui.fillWith;
/* Fill the connected area around a cell, or mark it for the gradient panel. */
export function fillAt(c) {
  const keys = regionAt(arr(), c);
  ui.area = null;
  ui.region = ui.fillGradient ? keys : null;
  if (ui.fillGradient) {
    if (phone.matches) openSheet('gradient');
    else showPanel('gradient');
  } else {
    const what = fillValue();
    const changed = edit(a => keys.forEach(key => what === 'erase' ? eraseAt(a, cellOf(key)) : setContent(a, cellOf(key), what)));
    if (changed && phone.matches && keys.size > 1) toast(t(what === 'erase' ? 'edit.erased' : 'edit.filled', { n: keys.size }), t('common.undo'), () => step('undo', 'redo'));
  }
  renderOrganiser(); renderGrid();
}
/* Drags that change cells as they go. */
export const isStroke = kind => kind === 'paint' || kind === 'erase' || kind === 'ground';
/* One touch of the brush, ground tool or eraser, as large as chosen for that tool. */
export function dab(c, tool, a = arr()) {
  for (const p of footprint(c, ui.size[tool], a)) {
    if (tool === 'erase') { eraseAt(a, p); continue; }
    const what = tool === 'ground' ? ui.ground : ui.brush;
    if (tool === 'paint' && a.cells[cellKey(p)] !== what) bloom(cellKey(p));
    place(a, p, what);
  }
}
/* The box a drag spans, as wide as it is high if asked for. */
function dragBox(d, square) {
  const a = arr();
  let { x, y } = d.to;
  if (square || d.shift) {
    const sx = x < d.from.x ? -1 : 1, sy = y < d.from.y ? -1 : 1;
    const side = Math.min(Math.max(Math.abs(x - d.from.x), Math.abs(y - d.from.y)),
      sx < 0 ? d.from.x : a.w - 1 - d.from.x, sy < 0 ? d.from.y : a.h - 1 - d.from.y);
    x = d.from.x + sx * side; y = d.from.y + sy * side;
  }
  return rectOf(d.from, { x, y });
}
/* The box a shape drag spans and the cells it fills. */
export function shapeAt(d) {
  const r = dragBox(d, ui.shape.square);
  return { r, cells: shapeCells(r.w, r.h, ui.shape).map(([i, j]) => ({ x: r.x + i, y: r.y + j })) };
}
/* The selection an Area drag spans. */
function areaAt(d) {
  const r = dragBox(d, ui.select.square);
  if (ui.select.kind !== 'rect') r.mask = new Set(shapeCells(r.w, r.h, ui.select).map(String));
  return r;
}
/* All cells on a line, so fast drags leave no gaps. */
export function line(p, q) {
  const n = Math.max(Math.abs(q.x - p.x), Math.abs(q.y - p.y)), out = [];
  /* The first cell of a longer line keeps the side it was entered on, the others take the new one. */
  for (let i = 0; i <= n; i++) out.push({ ...(n && !i ? p : q), x: Math.round(p.x + (q.x - p.x) * (i / (n || 1))), y: Math.round(p.y + (q.y - p.y) * (i / (n || 1))) });
  return out;
}
export function cellAt(e) {
  const box = board.getBoundingClientRect(), a = arr();
  const px = (e.clientX - box.left - AXIS) / ui.cell, py = (e.clientY - box.top - AXIS) / ui.cell;
  const x = Math.floor(px), y = Math.floor(py);
  return x >= 0 && y >= 0 && x < a.w && y < a.h ? { x, y, left: px - x < .5, up: py - y < .5 } : null;
}
/* What the pointer is over. With an even brush, each quarter of a cell covers a block of its own. */
export function spotOf(c) {
  if (!c) return null;
  const tool = ui.drag && isStroke(ui.drag.kind) ? ui.drag.kind : ui.tool;
  return ui.size[tool] % 2 === 0 ? `${cellKey(c)},${c.left},${c.up}` : cellKey(c);
}
export const itemsFor = c => {
  const a = arr(), block = inArea(c, ui.area);
  const ground = Object.entries(GROUNDS).flatMap(([kind, { list }]) => a[list].map(key => [key, kind]));
  const items = [...Object.entries(a.cells), ...ground].filter(([k]) => {
    const [x, y] = k.split(',').map(Number);
    return block ? inArea({ x, y }, ui.area) : x === c.x && y === c.y;
  });
  return { block, items };
};
/* Show the picked up flower in the details; path and water have none. */
const selectFlowerOf = (c, items) => {
  const id = arr().cells[cellKey(c)] || items.map(([, what]) => what).find(what => !Object.hasOwn(GROUNDS, what));
  if (id) select(id);
};
/* Start the current tool on a cell. */
export function beginStroke(c, { erase = false, rect = false } = {}) {
  const a = arr(), tool = ui.tool === 'plant' ? 'plant' : erase ? 'erase' : ui.tool;
  if (tool === 'plant') {
    /* The first cell decides whether this stroke marks or unmarks. */
    ui.drag = { kind: 'plant', last: c, before: { ...a.planted }, value: erase ? false : !isPlanted(a, cellKey(c)) };
    markPlanted(c, ui.drag.value);
  } else if (tool === 'area') {
    ui.drag = { kind: 'area', from: c, to: c, shift: rect };
    ui.area = areaAt(ui.drag);
  }
  else if ((tool === 'paint' || tool === 'ground') && rect) { ui.area = rectOf(c, c); ui.drag = { kind: 'rect', from: c }; }
  else if (tool === 'move') {
    const { block, items } = itemsFor(c);
    if (items.length) {
      selectFlowerOf(c, items);
      ui.drag = { kind: 'move', from: c, items, block };
    }
  } else if (isStroke(tool)) {
    begin();
    ui.drag = { kind: tool, last: c };
    dab(c, tool);
  } else if (tool === 'shape') ui.drag = { kind: 'shape', from: c, to: c, shift: rect };
  else if (tool === 'fill') ui.drag = { kind: 'fill', at: c };
  scheduleRender();
}
export function extendStroke(c) {
  const d = ui.drag;
  if (!d || !c) return;
  if (d.kind === 'area') { d.to = c; ui.area = areaAt(d); }
  if (d.kind === 'rect') ui.area = rectOf(d.from, c);
  if (d.kind === 'plant') {
    for (const p of line(d.last, c)) markPlanted(p, d.value);
    d.last = c;
  }
  if (d.kind === 'shape') d.to = c;
  if (d.kind === 'fill') d.at = c;
  if (isStroke(d.kind)) {
    for (const p of line(d.last, c)) dab(p, d.kind);
    d.last = c;
  }
}
/* Throw away the stroke, e.g. when a second finger turns it into a zoom gesture. */
export function abortStroke() {
  const d = ui.drag;
  ui.drag = null;
  if (!d) return;
  if (isStroke(d.kind)) {
    cancelEdit();
  }
  if (d.kind === 'area' || d.kind === 'rect') ui.area = null;
  if (d.kind === 'plant') arr().planted = d.before;
}
/* Move the given cells by (dx, dy). */
export function moveItems(items, block, dx, dy) {
  const a = arr();
  const targets = items.map(([k, id]) => { const [x, y] = k.split(',').map(Number); return { from: k, x: x + dx, y: y + dy, id }; });
  if (targets.some(t => t.x < 0 || t.y < 0 || t.x >= a.w || t.y >= a.h)) return toast(t('edit.outside'));
  if (!dx && !dy) return;
  edit(() => {
    /* A single flower dropped on another one swaps places with it. */
    const swapped = !block && a.cells[cellKey(targets[0])];
    for (const [k] of items) { const [x, y] = k.split(',').map(Number); eraseAt(a, { x, y }); }
    for (const t of targets) setContent(a, t, t.id);
    if (swapped) a.cells[targets[0].from] = swapped;
  });
  if (block && ui.area) ui.area = { ...ui.area, x: ui.area.x + dx, y: ui.area.y + dy };
}
export function endDrag(cancelled) {
  const d = ui.drag;
  if (!d) return;
  if (cancelled && (isStroke(d.kind) || d.kind === 'plant')) { abortStroke(); return renderGrid(); }
  ui.drag = null;
  if (isStroke(d.kind)) return void commit();
  if (d.kind === 'plant') return planted();
  /* Released outside the grid: nothing happens. */
  if (d.kind === 'fill') return void (!cancelled && ui.hover ? fillAt(d.at) : renderGrid());
  if (d.kind === 'shape' && !cancelled) {
    const cells = shapeAt(d).cells;
    edit(a => cells.forEach(c => place(a, c, material())));
  }
  if (d.kind === 'rect') {
    const r = ui.area;
    ui.area = null;
    if (!cancelled) edit(a => areaCells(r).forEach(c => place(a, c, material())));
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
  selectFlowerOf(c, items);
  toast(t('edit.pickedUp'));
  renderGrid();
}
