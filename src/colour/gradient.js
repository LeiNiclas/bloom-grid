import { labOf, spectrumAt, spectrumHue, spectrumMisfit } from './colour.js';

/* Pick `m` of `count` candidates, keeping their order, with minimal total cost(candidate, slot). */
export function chooseInOrder(count, m, cost) {
  if (m <= 0) return [];
  const table = [], from = [];
  for (let j = 0; j < m; j++) {
    table.push(new Array(count).fill(Infinity));
    from.push(new Array(count).fill(-1));
    let best = j ? Infinity : 0, bestAt = -1;
    for (let i = 0; i < count; i++) {
      if (j && i && table[j - 1][i - 1] < best) { best = table[j - 1][i - 1]; bestAt = i - 1; }
      if (best < Infinity) { table[j][i] = best + cost(i, j); from[j][i] = bestAt; }
    }
  }
  let at = 0;
  for (let i = 1; i < count; i++) if (table[m - 1][i] < table[m - 1][at]) at = i;
  const picks = [];
  for (let j = m - 1; j >= 0; j--) { picks.push(at); at = from[j][at]; }
  return picks.reverse();
}
export const labDistance = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
/* Shorten a sorted list to k colours. First and last stay; the rest are evenly spread. */
export function compressIds(ids, k, mode) {
  if (ids.length <= k) return ids;
  if (k <= 1) return ids.slice(0, k);
  const labs = ids.map(labOf);
  if (mode === 'spectrum') return compressSpectrum(ids, labs, k);
  /* Position of every colour along the sort order. */
  let pos;
  if (mode === 'light') pos = labs.map(l => -l[0]);
  else {
    pos = [0];
    for (let i = 1; i < labs.length; i++) pos.push(pos[i - 1] + labDistance(labs[i - 1], labs[i]));
  }
  const first = pos[0], span = (pos[pos.length - 1] - first) || 1;
  const picks = chooseInOrder(ids.length - 2, k - 2, (i, j) => Math.abs((pos[i + 1] - first) / span - (j + 1) / (k - 1)));
  return [ids[0], ...picks.map(i => ids[i + 1]), ids[ids.length - 1]];
}
export const spread = (ids, k) => Array.from({ length: k }, (_, j) => ids[Math.round(j * (ids.length - 1) / (k - 1))]);
/* Evenly spaced target colours on the ideal curve, each matched with the closest flower.
   The two ends are the best fitting flowers near the first and last available hue. */
export function compressSpectrum(ids, labs, k) {
  const hues = labs.map(spectrumHue), lo = hues[0], hi = hues[hues.length - 1];
  const end = near => {
    let best = -1;
    hues.forEach((h, i) => { if (Math.abs(h - near) <= 20 && (best < 0 || spectrumMisfit(labs[i]) < spectrumMisfit(labs[best]))) best = i; });
    return best;
  };
  const a = end(lo), b = end(hi);
  if (b - a + 1 < k) return spread(ids, k);
  /* Arc length along the curve, so that the steps look equally large. */
  const from = hues[a], to = hues[b], path = Array.from({ length: 201 }, (_, i) => spectrumAt(from + (to - from) * i / 200));
  const length = [0];
  for (let i = 1; i < path.length; i++) length.push(length[i - 1] + labDistance(path[i - 1], path[i]));
  const target = j => {
    const want = length[200] * (j + 1) / (k - 1);
    return path[length.findIndex(v => v >= want - 1e-9)];
  };
  const picks = chooseInOrder(b - a - 1, k - 2, (i, j) => {
    const lab = labs[a + 1 + i], want = target(j);
    return labDistance(lab, want) + .5 * Math.max(0, Math.hypot(want[1], want[2]) - Math.hypot(lab[1], lab[2]));
  });
  return [ids[a], ...picks.map(i => ids[a + 1 + i]), ids[b]];
}
/* Colours between two flowers, following hue, chroma and lightness (OKLCH, short way round). */
/* One leg of a blend: the flowers near the line and the smoothest chain through them. */
export function blendLeg(startId, endId, pool, skip) {
  const A = labOf(startId), B = labOf(endId);
  const lch = l => ({ L: l[0], C: Math.hypot(l[1], l[2]), h: Math.atan2(l[2], l[1]) });
  const p = lch(A), q = lch(B);
  if (p.C < .03) p.h = q.h;
  if (q.C < .03) q.h = p.h;
  const turn = ((q.h - p.h + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
  const at = t => {
    const C = p.C + (q.C - p.C) * t, h = p.h + turn * t;
    return [p.L + (q.L - p.L) * t, C * Math.cos(h), C * Math.sin(h)];
  };
  const samples = Array.from({ length: 101 }, (_, i) => at(i / 100));
  let length = 0;
  for (let i = 1; i < samples.length; i++) length += labDistance(samples[i - 1], samples[i]);
  const reach = Math.min(.13, Math.max(.075, length * .22));
  const wide = Math.min(.14, Math.max(.075, length * .25));
  const chroma = lab => Math.hypot(lab[1], lab[2]);
  const near = [];
  for (const id of pool) {
    if (id === startId || id === endId || skip.has(id)) continue;
    const lab = labOf(id);
    let best = 0;
    for (let i = 1; i < samples.length; i++) if (labDistance(lab, samples[i]) < labDistance(lab, samples[best])) best = i;
    const want = samples[best];
    const away = labDistance(lab, want);
    if (best === 0 || best === 100 || away > wide) continue;
    /* A greyish flower in the middle of a colourful blend looks like a hole. Such flowers
       and those further from the line are only added when more variety is asked for. */
    const muted = chroma(want) >= .07 && chroma(lab) < .5 * chroma(want);
    /* Lightness errors are what the eye notices first, so they weigh more. */
    near.push({ id, lab, t: best / 100, muted, core: !muted && away <= reach, off: Math.hypot((lab[0] - want[0]) * 1.5, lab[1] - want[1], lab[2] - want[2]) });
  }
  near.sort((x, y) => x.t - y.t);
  const chain = smoothChain([{ lab: A, id: startId, off: 0 }, ...near.filter(n => n.core), { lab: B, id: endId, off: 0 }]);
  return { chain, near };
}
export const innerCount = legs => legs.reduce((sum, leg) => sum + leg.chain.length - 2, 0);
/* Blend from start to end, optionally through further stops. `variety` runs from 0 (smoothest)
   to 1 (as many nearby flowers as the area can show). The returned array carries `most`,
   the number of colours available at variety 1. */
export function blendIds(startId, endId, k, pool, variety = 0, vias = []) {
  const points = [startId, ...vias, endId].filter((id, i, all) => id !== all[i - 1]);
  if (k <= 1 || points.length === 1) return Object.assign([startId], { most: 1 });
  if (k < points.length) return Object.assign(spread(points, k), { most: k });
  const taken = new Set(points);
  const legs = points.slice(1).map((end, i) => {
    const leg = blendLeg(points[i], end, pool, taken);
    leg.chain.forEach(n => taken.add(n.id));
    return leg;
  });
  const base = innerCount(legs);
  const room = Math.min(k - points.length, new Set(legs.flatMap(leg => leg.near.map(n => n.id))).size);
  if (room > base) addFlowers(legs, base + Math.round((room - base) * variety));
  if (innerCount(legs) > k - points.length) trimLegs(legs, k - points.length);
  const ids = [points[0], ...legs.flatMap(leg => leg.chain.slice(1).map(n => n.id))];
  return Object.assign(ids, { most: Math.max(ids.length, room + points.length) });
}
/* Too long for the area: keep the stops, give each leg room according to its length and
   take evenly sized steps within it. */
export function trimLegs(legs, free) {
  const info = legs.map(leg => {
    const along = [0];
    for (let i = 1; i < leg.chain.length; i++) along.push(along[i - 1] + labDistance(leg.chain[i - 1].lab, leg.chain[i].lab));
    return { along, total: along[along.length - 1] || 1, have: leg.chain.length - 2, take: 0 };
  });
  for (let n = 0; n < free; n++) {
    let best = null;
    for (const x of info) if (x.take < x.have && (!best || x.total / (x.take + 1) > best.total / (best.take + 1))) best = x;
    if (!best) break;
    best.take++;
  }
  legs.forEach((leg, n) => {
    const { along, total, have, take } = info[n];
    const picks = chooseInOrder(have, take, (i, j) => Math.abs(along[i + 1] / total - (j + 1) / (take + 1)));
    leg.chain = [leg.chain[0], ...picks.map(i => leg.chain[i + 1]), leg.chain[leg.chain.length - 1]];
  });
}
/* Insert further flowers one at a time, always the one that disturbs the blend the least.
   A higher count therefore only ever adds flowers to the smaller selection. */
export function addFlowers(legs, count) {
  const used = new Set(legs.flatMap(leg => leg.chain.map(n => n.id)));
  while (innerCount(legs) < count) {
    let best = null;
    for (const leg of legs) for (const f of leg.near) {
      if (used.has(f.id)) continue;
      const chain = leg.chain;
      for (let i = 1; i < chain.length; i++) {
        const cost = labDistance(chain[i - 1].lab, f.lab) + labDistance(f.lab, chain[i].lab) - labDistance(chain[i - 1].lab, chain[i].lab)
          + .5 * f.off + (f.muted ? .1 : 0);
        if (!best || cost < best.cost) best = { cost, f, i, chain };
      }
    }
    if (!best) return;
    best.chain.splice(best.i, 0, best.f);
    used.add(best.f.id);
  }
}
/* The smoothest way from the first to the last node without going backwards. Step lengths are
   raised to a power above 1, so a flower is only used if it really lies between its
   neighbours; one that causes a zigzag costs more than it saves and is skipped. */
export function smoothChain(nodes) {
  const cost = [0], from = [-1];
  for (let j = 1; j < nodes.length; j++) {
    cost[j] = Infinity;
    for (let i = 0; i < j; i++) {
      const c = cost[i] + labDistance(nodes[i].lab, nodes[j].lab) ** 2 + .25 * nodes[j].off ** 2;
      if (c < cost[j]) { cost[j] = c; from[j] = i; }
    }
  }
  const chain = [];
  for (let at = nodes.length - 1; at >= 0; at = from[at]) chain.push(nodes[at]);
  return chain.reverse();
}
