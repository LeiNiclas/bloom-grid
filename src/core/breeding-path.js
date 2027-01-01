/*
 * What it takes to get a flower: the crosses to make, in order, and the base colours to buy or
 * find first. Owned flowers need neither. No DOM access.
 */
import { BY_ID } from '../data/flowers.js';

export function breedingPath(id, isOwned) {
  const f = BY_ID.get(id);
  if (!f.parents.length) return { steps: [], base: isOwned(id) ? [] : [id] };
  let best = null;
  for (const [a, b] of f.parents) {
    const steps = [], base = new Set();
    for (const parent of new Set([a, b])) {
      if (isOwned(parent)) continue;
      const need = breedingPath(parent, isOwned);
      need.base.forEach(x => base.add(x));
      for (const s of need.steps) if (!steps.some(t => t.child === s.child)) steps.push(s);
    }
    steps.push({ a, b, child: id });
    if (!best || steps.length + base.size < best.steps.length + best.base.length) best = { steps, base: [...base] };
  }
  return best;
}

/* The path for several flowers at once: one list of crosses (a cross needed twice appears once)
   and one list of base colours, parents before children. Owned flowers are skipped. No DOM access. */
export function gridPath(ids, isOwned) {
  const base = new Set(), seen = new Set(), steps = [];
  for (const id of ids) {
    if (isOwned(id)) continue;
    const path = breedingPath(id, isOwned);
    path.base.forEach(x => base.add(x));
    for (const s of path.steps) if (!seen.has(s.child)) { seen.add(s.child); steps.push(s); }
  }
  return { steps: parentsFirst(steps, isOwned), base: [...base] };
}

/* Orders steps so that each cross comes after the crosses that make its parents. A parent is
   ready when it is owned, already made, or not made by any cross (then it is a base colour). */
function parentsFirst(steps, isOwned) {
  const children = new Set(steps.map(s => s.child)), made = new Set(), out = [];
  const left = [...steps], ready = p => isOwned(p) || made.has(p) || !children.has(p);
  while (left.length) {
    const i = left.findIndex(s => ready(s.a) && ready(s.b));
    /* Not reachable with the current data; take the next step anyway rather than loop forever. */
    const [s] = left.splice(Math.max(i, 0), 1);
    out.push(s);
    made.add(s.child);
  }
  return out;
}
