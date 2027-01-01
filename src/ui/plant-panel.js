/* In planting mode: a floating list of what still has to go into the ground. */
import { $, el } from '../core/dom.js';
import { arr } from '../core/state.js';
import { phone, ui } from '../core/ui.js';
import { BY_ID, FLOWERS } from '../data/flowers.js';
import { renderGrid } from '../grid/renderer.js';
import { gem } from './icons.js';
import { GROUNDS } from '../core/ground.js';
import { t } from '../core/i18n.js';

let shown = '';

export function renderPlantPanel(show) {
  const panel = $('plantPanel'), open = ui.plantOpen ?? !phone.matches;
  panel.hidden = !show;
  $('gridWrap').classList.toggle('beside-list', show && open);
  if (!show) return;
  const a = arr(), left = new Map();
  const count = id => left.set(id, (left.get(id) || 0) + 1);
  for (const [key, id] of Object.entries(a.cells)) if (a.planted[key] !== id) count(id);
  for (const [kind, { list }] of Object.entries(GROUNDS)) for (const key of a[list]) if (a.planted[key] !== kind) count(kind);
  /* Rebuilding on every pointer move would be wasted work. */
  const sig = JSON.stringify([open, ui.highlight, [...left]]);
  if (sig === shown) return;
  shown = sig;

  const flowers = FLOWERS.filter(f => left.has(f.id));
  const total = [...left.values()].reduce((sum, n) => sum + n, 0);
  $('plantToggle').textContent = total ? t('plant.left', { n: total }) : t('plant.nothingLeft');
  $('plantToggle').setAttribute('aria-expanded', open);
  panel.classList.toggle('open', open);
  const rows = flowers.map(f => {
    const row = el('button', { className: 'left-row' + (ui.highlight === f.id ? ' on-grid' : ''), title: t('plant.show') },
      gem(f.id, 'small'), el('span', { textContent: f.name }), el('b', { textContent: left.get(f.id) }));
    row.onclick = () => { ui.highlight = ui.highlight === f.id ? null : f.id; renderGrid(); };
    return row;
  });
  for (const [kind, { label }] of Object.entries(GROUNDS)) if (left.has(kind)) rows.push(el('div', { className: 'left-row' },
    el('span', { className: 'ground-swatch ' + kind }), el('span', { textContent: label }), el('b', { textContent: left.get(kind) })));
  $('plantRows').replaceChildren(...rows);
  $('plantRows').hidden = !open || !rows.length;
}

export function initPlantPanel() {
  $('plantToggle').onclick = () => { ui.plantOpen = !(ui.plantOpen ?? !phone.matches); renderGrid(); };
}
export const leftToPlant = () => [...$('plantRows').children].map(row => row.textContent);
