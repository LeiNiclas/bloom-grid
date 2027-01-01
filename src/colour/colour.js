import { BY_ID } from '../data/flowers.js';
import { labDistance } from './gradient.js';

/* The user's own colour samples. The app plugs them in; this module stays free of the DOM. */
let overrides = () => ({});
export function setColorSource(source) { overrides = source; }
export const colorOf = f => overrides()[f.id] || f.hex;
export const rgbOf = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
export const alpha = (hex, a) => `rgba(${rgbOf(hex).join(',')},${a})`;
/* OKLab gives perceptually even gradients. */
export function oklab(hex) {
  const [r, g, b] = rgbOf(hex).map(v => { v /= 255; return v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; });
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
  const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
  const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s,
          1.9779984951 * l - 2.428592205 * m + .4505937099 * s,
          .0259040371 * l + .7827717662 * m - .808675766 * s];
}
/* What the eye sees from a distance. Sunflowers have a large dark centre that pulls the
   overall impression well away from the petal colour. */
export function labOf(id) {
  const f = BY_ID.get(id), lab = oklab(colorOf(f));
  if (overrides()[id] || f.species !== 'Sunflower') return lab;
  const centre = oklab(f.accent);
  return lab.map((v, i) => v * .65 + centre[i] * .35);
}
/* Ideal rainbow in OKLCH as [hue, lightness, chroma]. Lightness rises and falls smoothly
   (yellow light, blue darker), which is what the eye reads as an even spectrum. */
export const SPECTRUM = [[345, .65, .18], [385, .61, .20], [415, .72, .17], [450, .82, .16], [480, .80, .17],
  [505, .73, .15], [550, .72, .12], [600, .66, .13], [630, .57, .17], [660, .63, .17], [705, .65, .18]];
export const hueOf = lab => (Math.atan2(lab[2], lab[1]) * 180 / Math.PI + 360) % 360;
export const spectrumHue = lab => { const h = hueOf(lab); return h < 345 ? h + 360 : h; };
export function spectrumAt(h) {
  let i = 1;
  while (i < SPECTRUM.length - 1 && SPECTRUM[i][0] < h) i++;
  const [h0, L0, C0] = SPECTRUM[i - 1], [h1, L1, C1] = SPECTRUM[i];
  const t = Math.max(0, Math.min(1, (h - h0) / (h1 - h0))), C = C0 + (C1 - C0) * t, rad = h * Math.PI / 180;
  return [L0 + (L1 - L0) * t, C * Math.cos(rad), C * Math.sin(rad)];
}
/* How far a colour is from the ideal curve: too light, too dark or too greyish. */
export function spectrumMisfit(lab) {
  const target = spectrumAt(spectrumHue(lab));
  const dC = Math.hypot(lab[1], lab[2]) - Math.hypot(target[1], target[2]);
  /* Muted colours (khaki, olive, sage) look like holes in a rainbow, however well their hue fits. */
  if (Math.hypot(lab[1], lab[2]) < .62 * Math.hypot(target[1], target[2])) return 1;
  return Math.hypot((lab[0] - target[0]) * 1.3, dC * (dC < 0 ? 1.2 : .4));
}
export const MAX_MISFIT = .125;
export function sortColors(ids, mode) {
  if (mode === 'spectrum') {
    const items = ids.map(id => ({ id, lab: labOf(id) })).filter(i => spectrumMisfit(i.lab) <= MAX_MISFIT);
    return items.sort((a, b) => spectrumHue(a.lab) - spectrumHue(b.lab)).map(i => i.id);
  }
  const items = ids.map(id => {
    const lab = labOf(id);
    return { id, lab, L: lab[0], C: Math.hypot(lab[1], lab[2]), h: (Math.atan2(lab[2], lab[1]) * 180 / Math.PI + 360) % 360 };
  });
  if (mode === 'light') return items.sort((a, b) => b.L - a.L).map(i => i.id);
  /* Hue order starts at pink-red; near-neutral colours go last, light to dark. */
  const rank = i => (i.h - 345 + 360) % 360;
  const chromatic = items.filter(i => i.C >= .045).sort((a, b) => rank(a) - rank(b) || b.L - a.L);
  const neutral = items.filter(i => i.C < .045).sort((a, b) => b.L - a.L);
  const byHue = chromatic.concat(neutral);
  if (mode === 'rainbow' || byHue.length < 3) return byHue.map(i => i.id);
  /* Smoothest: shortest open path through OKLab (greedy start, then 2-opt). */
  const d = (a, b) => labDistance(a.lab, b.lab) ** 2;
  const rest = byHue.slice(1), path = [byHue[0]];
  while (rest.length) {
    const last = path[path.length - 1];
    let best = 0;
    for (let i = 1; i < rest.length; i++) if (d(last, rest[i]) < d(last, rest[best])) best = i;
    path.push(rest.splice(best, 1)[0]);
  }
  for (let improved = true, rounds = 0; improved && rounds < 60; rounds++) {
    improved = false;
    for (let i = 0; i < path.length - 1; i++) for (let j = i + 1; j < path.length; j++) {
      const before = (i ? d(path[i - 1], path[i]) : 0) + (j + 1 < path.length ? d(path[j], path[j + 1]) : 0);
      const after = (i ? d(path[i - 1], path[j]) : 0) + (j + 1 < path.length ? d(path[i], path[j + 1]) : 0);
      if (after < before - 1e-9) {
        path.splice(i, j - i + 1, ...path.slice(i, j + 1).reverse());
        improved = true;
      }
    }
  }
  return path.map(i => i.id);
}
