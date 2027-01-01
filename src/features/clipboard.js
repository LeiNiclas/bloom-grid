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
import { t } from '../core/i18n.js';

export function copyRect(r) {
  const a = arr(), cells = {}, paths = [], water = [];
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    if (r.mask && !r.mask.has(x + ',' + y)) continue;
    const from = (r.x + x) + ',' + (r.y + y);
    if (a.cells[from]) cells[x + ',' + y] = a.cells[from];
    else {
      const kind = groundAt(a, from);
      if (kind) (kind === 'water' ? water : paths).push(x + ',' + y);
    }
  }
  return { w: r.w, h: r.h, mask: r.mask, cells, paths, water };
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
    mask: block.mask && new Set([...block.mask].map(move)),
    paths: block.paths.map(move), water: block.water.map(move)
  };
}
/* The block replaces everything in its rectangle, or in its mask if it has one; parts outside the grid are dropped. */
export function stampBlock(block, at) {
  const ground = new Map(Object.entries(GROUNDS).flatMap(([kind, { list }]) => block[list].map(key => [key, kind])));
  let replaced = 0, clipped = 0;
  const changed = edit(a => {
    for (let y = 0; y < block.h; y++) for (let x = 0; x < block.w; x++) {
      if (block.mask && !block.mask.has(x + ',' + y)) continue;
      const key = x + ',' + y, id = block.cells[key], c = { x: at.x + x, y: at.y + y };
      if (c.x >= a.w || c.y >= a.h) { if (id || ground.has(key)) clipped++; continue; }
      const before = a.cells[cellKey(c)];
      eraseAt(a, c);
      if (id || ground.has(key)) setContent(a, c, id || ground.get(key));
      if (before && before !== id) replaced++;
    }
  });
  if (changed) toast(t('paste.done') + (replaced ? t('paste.replaced', { n: replaced }) : '') + (clipped ? t('paste.clipped', { n: clipped }) : '') + '.',
    t('common.undo'), () => step('undo', 'redo'));
}
export function copyArea() {
  if (!ui.area) return toast(t('paste.selectFirst'));
  const block = copyRect(ui.area);
  if (!Object.keys(block.cells).length && !groundCells(block).length) return toast(t('paste.emptyArea'));
  ui.clip = block;
  $('pasteBtn').hidden = false;
  toast(t('paste.copied'));
  startPaste();
}
export function startPaste(block = ui.clip) {
  if (!block) return toast(t('paste.nothing'));
  closeInspect(); closeSheet();
  ui.stamp = block;
  ui.pasting = true;
  ui.area = ui.lifted = ui.hover = null;
  renderGrid(); renderOrganiser();
  $('status').textContent = t('paste.status');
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
    return toast(t(down ? 'paste.noRoomBelow' : 'paste.noRoomRight'));
  const block = turned(copyRect(r), down ? 'v' : 'h');
  /* Select both halves, so the other direction can be mirrored next. */
  ui.area = down ? { ...r, h: r.h * 2 } : { ...r, w: r.w * 2 };
  if (r.mask) ui.area.mask = new Set([...r.mask, ...[...block.mask].map(key => {
    const [x, y] = key.split(',').map(Number);
    return (down ? [x, y + r.h] : [x + r.w, y]).join(',');
  })]);
  stampBlock(block, at);
  renderGrid();
}
