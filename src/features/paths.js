import { $ } from '../core/dom.js';
import { cellKey, renderGrid } from '../grid/renderer.js';
import { ui } from '../core/ui.js';
import { arr } from '../core/state.js';
import { toast } from '../ui/dialogs.js';
import { edit } from '../core/history.js';
import { Heap } from '../core/heap.js';

/* Route with horizontal and vertical steps only. */
export function findPath(a, from, to) {
  if (!$('pathAvoid').checked) {
    const out = [];
    let x = from.x, y = from.y;
    out.push({ x, y });
    while (x !== to.x) { x += Math.sign(to.x - x); out.push({ x, y }); }
    while (y !== to.y) { y += Math.sign(to.y - y); out.push({ x, y }); }
    return out;
  }
  if (a.cells[cellKey(from)] || a.cells[cellKey(to)]) return null;
  /* Dijkstra over (cell, direction): shortest first, fewest turns as tie-breaker. */
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const TURN = .001, best = new Map(), queue = new Heap(node => node.cost);
  queue.push({ x: from.x, y: from.y, dir: -1, cost: 0, prev: null });
  while (queue.size) {
    const node = queue.pop();
    if (node.x === to.x && node.y === to.y) {
      const out = [];
      for (let n = node; n; n = n.prev) out.push({ x: n.x, y: n.y });
      return out.reverse();
    }
    DIRS.forEach(([dx, dy], dir) => {
      const x = node.x + dx, y = node.y + dy;
      if (x < 0 || y < 0 || x >= a.w || y >= a.h || a.cells[x + ',' + y]) return;
      const cost = node.cost + 1 + (node.dir >= 0 && node.dir !== dir ? TURN : 0);
      const key = x + ',' + y + ',' + dir;
      if (best.has(key) && best.get(key) <= cost) return;
      best.set(key, cost);
      queue.push({ x, y, dir, cost, prev: node });
    });
  }
  return null;
}
export function pathClick(c, keepGoing) {
  if (!ui.pathStart) {
    if ($('pathAvoid').checked && arr().cells[cellKey(c)]) return toast('That cell holds a flower. Pick a free cell or turn off routing.');
    ui.pathStart = c;
    return renderGrid();
  }
  const route = findPath(arr(), ui.pathStart, c);
  if (!route) return toast('No free route between these cells.');
  let removed = 0;
  edit(a => {
    const set = new Set(a.paths);
    for (const p of route) {
      const key = cellKey(p);
      if (a.cells[key]) { delete a.cells[key]; removed++; }
      set.add(key);
    }
    a.paths = [...set];
  });
  ui.pathStart = keepGoing ? c : null;
  renderGrid();
  if (removed) toast(`Path removed ${removed} flower(s). Undo restores them.`);
}
