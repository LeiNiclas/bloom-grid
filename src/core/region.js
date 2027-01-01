/* Connected areas for the Fill tool and the cells of a selection. No DOM access. */
import { GROUNDS } from './ground.js';

/*
 * The keys of all cells reachable from `start` over edges (not corners) that hold the same thing:
 * nothing, the same ground, or the same flower.
 */
export function regionAt(a, start) {
  const content = new Map();
  for (const [kind, { list }] of Object.entries(GROUNDS)) for (const key of a[list]) content.set(key, kind);
  for (const [key, id] of Object.entries(a.cells)) content.set(key, id);
  const first = start.x + ',' + start.y, what = content.get(first), seen = new Set([first]), queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const { x, y } = queue[i];
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      const key = nx + ',' + ny;
      if (nx < 0 || ny < 0 || nx >= a.w || ny >= a.h || seen.has(key) || content.get(key) !== what) continue;
      seen.add(key);
      queue.push({ x: nx, y: ny });
    }
  }
  return seen;
}
/*
 * A selection is a box { x, y, w, h }. Unless it is a plain rectangle, `mask` holds the keys of
 * the cells that belong to it, counted from the top left corner of the box.
 */
export const inArea = (c, r) => Boolean(r) && c.x >= r.x && c.y >= r.y && c.x < r.x + r.w && c.y < r.y + r.h
  && (!r.mask || r.mask.has((c.x - r.x) + ',' + (c.y - r.y)));
export function areaCells(r) {
  const cells = [];
  for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (inArea({ x, y }, r)) cells.push({ x, y });
  return cells;
}
export const cellOf = key => { const [x, y] = key.split(',').map(Number); return { x, y }; };
/* The smallest rectangle around a set of keys. */
export function boundsOf(keys) {
  const cells = [...keys].map(cellOf);
  const x = Math.min(...cells.map(c => c.x)), y = Math.min(...cells.map(c => c.y));
  return { x, y, w: Math.max(...cells.map(c => c.x)) - x + 1, h: Math.max(...cells.map(c => c.y)) - y + 1 };
}
