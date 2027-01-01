import { AXIS, board, cellKey, renderGrid, scheduleRender, showCallout } from '../grid/renderer.js';
import { abortStroke, beginStroke, cellAt, dab, endDrag, eraseAt, extendStroke, setFlower, tapMove } from './editing.js';
import { ui } from '../core/ui.js';
import { $ } from '../core/dom.js';
import { endPaste, stampBlock } from './clipboard.js';
import { pathClick } from './paths.js';
import { closeInspect, describeCell, inspect } from './inspect.js';
import { arr } from '../core/state.js';
import { pickFlower } from '../ui/collection.js';
import { toolHint } from '../ui/toolbar.js';
import { isPlanted, markPlanted, planted } from './planting.js';
import { edit } from '../core/history.js';
import { BY_ID } from '../data/flowers.js';

export const pointers = new Map();
export let touch = null;
      /* single finger that is currently down */
export let gesture = null;
    /* two-finger pan and pinch */
export let blocked = false;
   /* after a gesture, ignore input until all fingers are up */

export const pinch = () => {
  const [p, q] = [...pointers.values()];
  return { dist: Math.hypot(p.x - q.x, p.y - q.y), x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
};
export function endTouch() {
  if (touch) clearTimeout(touch.timer);
  touch = null;
  showCallout(null);
}
export function startGesture() {
  endTouch();
  abortStroke();
  ui.hover = null;
  const g = pinch(), box = board.getBoundingClientRect();
  gesture = { dist: g.dist || 1, cell: ui.cell, gx: (g.x - box.left - AXIS) / ui.cell, gy: (g.y - box.top - AXIS) / ui.cell };
  blocked = true;
  renderGrid();
}
export function moveGesture() {
  const g = pinch(), stage = $('stage');
  ui.cell = Math.min(72, Math.max(10, gesture.cell * g.dist / gesture.dist));
  renderGrid();
  /* Keep the grid point under the fingers where the fingers are. */
  const box = board.getBoundingClientRect();
  stage.scrollLeft += box.left + AXIS + gesture.gx * ui.cell - g.x;
  stage.scrollTop += box.top + AXIS + gesture.gy * ui.cell - g.y;
}
export function release(e, cancelled) {
  if (e.pointerType === 'mouse') {
    ui.hover = cellAt(e);
    return endDrag(cancelled);
  }
  if (!pointers.delete(e.pointerId)) return;
  if (gesture || blocked) {
    if (pointers.size < 2) gesture = null;
    if (!pointers.size) blocked = false;
    return;
  }
  if (!touch || touch.id !== e.pointerId) return;
  const t = touch, c = cellAt(e);
  endTouch();
  ui.hover = c;
  if (t.long) { ui.hover = null; return renderGrid(); }
  if (t.paste) {
    ui.hover = null;
    if (!cancelled && c && ui.pasting) stampBlock(ui.stamp, c);
    return renderGrid();
  }
  if (cancelled) { endDrag(true); }
  else if (ui.tool === 'path') { if (c) pathClick(c, false); }
  else if (ui.tool !== 'inspect') {
    if (!t.started) {
      closeInspect();
      if (ui.tool === 'move') tapMove(t.cell);
      else { beginStroke(t.cell); endDrag(false); }
    } else endDrag(false);
  }
  ui.hover = null;
  renderGrid();
}

export function initInput() {
  board.addEventListener('contextmenu', e => e.preventDefault());
  board.addEventListener('pointerdown', e => {
    ui.keys = false;
    const isTouch = e.pointerType !== 'mouse';
    if (isTouch) {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { board.setPointerCapture(e.pointerId); } catch (_) { /* synthetic events */ }
      if (pointers.size === 2) return startGesture();
      if (pointers.size > 2 || blocked) return;
    }
    const c = cellAt(e);
    if (!c || e.button === 1 || ui.drag) return;
    e.preventDefault();
    board.focus({ preventScroll: true });
    ui.cursor = c; ui.hover = c;
  
    if (ui.pasting) {
      if (isTouch) {
        /* The ghost follows the finger and is placed when the finger lifts. */
        touch = { id: e.pointerId, x: e.clientX, y: e.clientY, cell: c, paste: true };
        showCallout(c, e.clientX, e.clientY);
        return renderGrid();
      }
      return e.button === 0 ? stampBlock(ui.stamp, c) : endPaste();
    }
  
    if (isTouch) {
      /* Nothing is changed yet: it may still become a tap, a stroke, a long press or a gesture. */
      touch = { id: e.pointerId, x: e.clientX, y: e.clientY, cell: c, started: false, long: false };
      if (ui.tool === 'inspect') { inspect(c); showCallout(c, e.clientX, e.clientY); }
      else {
        touch.timer = setTimeout(() => {
          const key = cellKey(touch.cell);
          if (!arr().cells[key]) return;
          touch.long = true;
          if (navigator.vibrate) navigator.vibrate(15);
          inspect(touch.cell);
        }, 450);
        if (['paint', 'erase', 'plant', 'shape'].includes(ui.tool)) showCallout(c, e.clientX, e.clientY);
      }
      return renderGrid();
    }
  
    const a = arr();
    if (e.altKey && a.cells[cellKey(c)]) return pickFlower(a.cells[cellKey(c)]);
    if (e.button !== 2 && ui.tool === 'inspect') return inspect(c);
    if (e.button !== 2 && ui.tool === 'path') return pathClick(c, e.shiftKey);
    closeInspect();
    try { board.setPointerCapture(e.pointerId); } catch (_) { /* synthetic events */ }
    beginStroke(c, { erase: e.button === 2, rect: e.shiftKey });
  });
  board.addEventListener('pointermove', e => {
    const isTouch = e.pointerType !== 'mouse';
    if (isTouch) {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (gesture) { if (pointers.size >= 2) moveGesture(); return; }
      if (!touch || touch.id !== e.pointerId || touch.long) return;
    }
    const c = cellAt(e);
    const moved = (c && cellKey(c)) !== (ui.hover && cellKey(ui.hover));
    ui.hover = c;
  
    if (isTouch && touch.paste) {
      showCallout(c, e.clientX, e.clientY);
      if (moved) scheduleRender();
      return;
    }
  
    if (isTouch) {
      if (!touch.started && Math.hypot(e.clientX - touch.x, e.clientY - touch.y) > 9) {
        touch.started = true;
        clearTimeout(touch.timer);
        if (ui.tool !== 'inspect' && ui.tool !== 'path') { closeInspect(); ui.lifted = null; beginStroke(touch.cell); }
      }
      if (touch.started || ui.tool === 'inspect') {
        extendStroke(c);
        if (ui.tool === 'inspect' && c && moved) inspect(c);
        if (ui.tool !== 'area') showCallout(c, e.clientX, e.clientY);
      }
      if (moved) scheduleRender();
      return;
    }
  
    if (ui.tool === 'inspect') showCallout(c, e.clientX, e.clientY);
    if (!c) { $('status').textContent = toolHint(); if (moved) scheduleRender(); return; }
    if (!moved) return;
    if (ui.drag?.kind === 'shape') ui.drag.shift = e.shiftKey;
    extendStroke(c);
    $('status').textContent = describeCell(c);
    scheduleRender();
  });
  board.addEventListener('pointerup', e => release(e, false));
  board.addEventListener('pointercancel', e => release(e, true));
  board.addEventListener('pointerleave', e => {
    if (e.pointerType !== 'mouse' || ui.drag) return;
    ui.hover = null; showCallout(null); renderGrid(); $('status').textContent = toolHint();
  });
  board.addEventListener('keydown', e => {
    ui.keys = true;
    const a = arr(), c = ui.cursor || { x: 0, y: 0 };
    const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (moves[e.key]) {
      ui.cursor = { x: Math.min(a.w - 1, Math.max(0, c.x + moves[e.key][0])), y: Math.min(a.h - 1, Math.max(0, c.y + moves[e.key][1])) };
      ui.hover = ui.tool === 'path' || ui.pasting ? ui.cursor : null;
      $('status').textContent = describeCell(ui.cursor);
    } else if (e.key === 'Enter' || e.key === ' ') {
      ui.cursor = c;
      if (ui.pasting) stampBlock(ui.stamp, c);
      else if (ui.tool === 'plant') { markPlanted(c, !isPlanted(arr(), cellKey(c))); planted(); }
      else if (ui.tool === 'inspect') inspect(c);
      else if (ui.tool === 'paint' || ui.tool === 'erase') edit(b => dab(c, ui.tool, b));
      else if (ui.tool === 'path') pathClick(c, e.shiftKey);
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && ui.tool !== 'plant') {
      edit(b => {
        if (!ui.area) return eraseAt(b, c);
        for (let y = ui.area.y; y < ui.area.y + ui.area.h; y++) for (let x = ui.area.x; x < ui.area.x + ui.area.w; x++) eraseAt(b, { x, y });
      });
    } else return;
    e.preventDefault();
    renderGrid();
  });
  /* Drag from the collection onto the grid. */
  board.addEventListener('dragover', e => { e.preventDefault(); ui.hover = cellAt(e); renderGrid(); });
  board.addEventListener('drop', e => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain'), c = cellAt(e);
    if (c && BY_ID.has(id)) edit(a => setFlower(a, c, id));
  });
}
