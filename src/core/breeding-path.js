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
