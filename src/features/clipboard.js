import { arr } from '../core/state.js';
import { edit, step } from '../core/history.js';
import { cellKey, renderGrid } from '../grid/renderer.js';
import { eraseAt, setContent } from './editing.js';
import { toast } from '../ui/dialogs.js';
import { ui } from '../core/ui.js';
import { $ } from '../core/dom.js';
import { closeInspect } from './inspect.js';
import { closeSheet } from '../ui/layout.js';
import { renderOrganiser } from '../ui/organiser.js';
import { toolHint } from '../ui/toolbar.js';
import { GROUNDS, groundAt, groundCells } from '../core/ground.js';

export function copyRect(r) {
  const a = arr(), cells = {}, paths = [], water = [];
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    const from = (r.x + x) + ',' + (r.y + y);
    if (a.cells[from]) cells[x + ',' + y] = a.cells[from];
    else {
      const kind = groundAt(a, from);
      if (kind) (kind === 'water' ? water : paths).push(x + ',' + y);
    }
  }
  return { w: r.w, h: r.h, cells, paths, water };
}
/* 'h' mirrors left and right, 'v' top and bottom, 'r' turns clockwise. */
export function turned(block, how) {
  const { w, h } = block;
  const move = key => {
    const [x, y] = key.split(',').map(Number);
    return (how === 'h' ? [w - 1 - x, y] : how === 'v' ? [x, h - 1 - y] : [h - 1 - y, x]).join(',');
  };
  return {
    w: how === 'r' ? h : w, h: how === 'r' ? w : h,
    cells: Object.fromEntries(Object.entries(block.cells).map(([key, id]) => [move(key), id])),
    paths: block.paths.map(move), water: block.water.map(move)
  };
}
/* The block replaces everything in its rectangle; parts outside the grid are dropped. */
export function stampBlock(block, at) {
  const ground = new Map(Object.entries(GROUNDS).flatMap(([kind, { list }]) => block[list].map(key => [key, kind])));
  let replaced = 0, clipped = 0;
  const changed = edit(a => {
    for (let y = 0; y < block.h; y++) for (let x = 0; x < block.w; x++) {
      const key = x + ',' + y, id = block.cells[key], c = { x: at.x + x, y: at.y + y };
      if (c.x >= a.w || c.y >= a.h) { if (id || ground.has(key)) clipped++; continue; }
      const before = a.cells[cellKey(c)];
      eraseAt(a, c);
      if (id || ground.has(key)) setContent(a, c, id || ground.get(key));
      if (before && before !== id) replaced++;
    }
  });
  if (changed) toast('Pasted' + (replaced ? `, ${replaced} flower(s) replaced` : '') + (clipped ? `, ${clipped} cell(s) outside the grid skipped` : '') + '.',
    'Undo', () => step('undo', 'redo'));
}
export function copyArea() {
  if (!ui.area) return toast('Select an area first (Area tool).');
  const block = copyRect(ui.area);
  if (!Object.keys(block.cells).length && !groundCells(block).length) return toast('The selected area is empty.');
  ui.clip = block;
  $('pasteBtn').hidden = false;
  toast('Copied. Tap the top left cell to paste.');
  startPaste();
}
export function startPaste(block = ui.clip) {
  if (!block) return toast('Nothing copied yet.');
  closeInspect(); closeSheet();
  ui.stamp = block;
  ui.pasting = true;
  ui.area = ui.lifted = ui.hover = null;
  renderGrid(); renderOrganiser();
  $('status').textContent = 'Paste: click the top left cell. Right-click or Esc ends.';
}
export function endPaste() {
  if (!ui.pasting) return;
  ui.pasting = false;
  ui.hover = null;
  $('status').textContent = toolHint();
  renderGrid();
}
export function mirrorArea(down) {
  const r = ui.area, a = arr();
  const at = down ? { x: r.x, y: r.y + r.h } : { x: r.x + r.w, y: r.y };
  if (down ? at.y + r.h > a.h : at.x + r.w > a.w)
    return toast(`Not enough room ${down ? 'below' : 'to the right'}. Enlarge the grid, or use Copy and Flip.`);
  const block = turned(copyRect(r), down ? 'v' : 'h');
  /* Select both halves, so the other direction can be mirrored next. */
  ui.area = down ? { ...r, h: r.h * 2 } : { ...r, w: r.w * 2 };
  stampBlock(block, at);
  renderGrid();
}
