/*
 * Anonymous visit count (GoatCounter: no cookies). Only the hosted website reports; the single
 * HTML file, the dev server and forks send nothing.
 */
export function countVisit() {
  if (location.hostname !== 'leiniclas.github.io') return;
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://gc.zgo.at/count.js';
  script.dataset.goatcounter = 'https://leiniclas.goatcounter.com/count';
  document.head.append(script);
}
