/* Connected areas for the Fill tool. No DOM access. */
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
export const cellOf = key => { const [x, y] = key.split(',').map(Number); return { x, y }; };
/* The smallest rectangle around a set of keys. */
export function boundsOf(keys) {
  const cells = [...keys].map(cellOf);
  const x = Math.min(...cells.map(c => c.x)), y = Math.min(...cells.map(c => c.y));
  return { x, y, w: Math.max(...cells.map(c => c.x)) - x + 1, h: Math.max(...cells.map(c => c.y)) - y + 1 };
}
