import { arr, owned } from '../core/state.js';
import { cellKey, renderGrid } from '../grid/renderer.js';
import { ui } from '../core/ui.js';
import { $, el } from '../core/dom.js';
import { pickFlower, select, setOwned } from '../ui/collection.js';
import { gem, rarityTag } from '../ui/icons.js';
import { recipeNodes } from '../ui/recipe.js';
import { BY_ID } from '../data/flowers.js';
import { icon } from '../ui/svg.js';
import { edit } from '../core/history.js';
import { eraseAt, setContent } from './editing.js';
import { breedingPairs, childrenOf } from '../grid/draw.js';
import { isPlanted } from './planting.js';
import { GROUNDS, groundAt } from '../core/ground.js';

export function inspect(c) {
  const id = c && arr().cells[cellKey(c)];
  ui.inspect = c;
  ui.highlight = id && $('highlightSame') && $('highlightSame').checked ? id : null;
  if (id) select(id);
  renderInspect();
  renderGrid();
}
export function closeInspect() {
  if (!ui.inspect && !ui.highlight) return;
  ui.inspect = ui.highlight = null;
  renderInspect(); renderGrid();
}
export function renderInspect() {
  const card = $('inspectCard'), c = ui.inspect, a = arr();
  if (!c || c.x >= a.w || c.y >= a.h) { card.hidden = true; return; }
  const key = cellKey(c), id = a.cells[key], f = id && BY_ID.get(id);
  const keep = $('highlightSame') ? $('highlightSame').checked : false;
  const close = el('button', { className: 'icon-btn close', title: 'Close' }, icon('close'));
  close.setAttribute('aria-label', 'Close');
  close.onclick = closeInspect;
  const where = `Column ${c.x + 1}, row ${c.y + 1}`;
  const nodes = [];
  if (!f) {
    nodes.push(el('div', { className: 'row' }, el('b', { className: 'wide', textContent: GROUNDS[groundAt(a, key)]?.label || 'Empty cell' }), close),
      el('p', { className: 'hint', textContent: where }));
    const place = el('button', { textContent: 'Place ' + BY_ID.get(ui.brush).name });
    place.onclick = () => { edit(b => setContent(b, c, ui.brush)); inspect(c); };
    nodes.push(el('div', { className: 'row' }, place));
  } else {
    const has = owned.has(id);
    const same = Object.values(a.cells).filter(v => v === id).length;
    nodes.push(el('div', { className: 'detail-head' },
      gem(id, 'big'),
      el('div', { className: 'wide' }, el('b', { textContent: f.name }),
        el('div', { className: 'hint' }, rarityTag(id), ` ${has ? 'owned' : 'not owned'}`)),
      close));
    nodes.push(el('p', { className: 'recipe', textContent: `${where} - ${same} on this grid` }));
    const kids = new Set();
    for (const p of breedingPairs(a)) {
      if ((p.x === c.x && p.y === c.y) || (p.nx === c.x && p.ny === c.y)) childrenOf(p.a, p.b).forEach(k => kids.add(BY_ID.get(k).name));
    }
    if (kids.size) nodes.push(el('p', { className: 'recipe', textContent: 'Neighbours can breed: ' + [...kids].join(', ') }));
    const use = el('button', { textContent: 'Paint with this' });
    use.onclick = () => { closeInspect(); pickFlower(id); };
    const own = el('button', { textContent: has ? 'Mark unowned' : 'Mark owned' });
    own.onclick = () => setOwned([id], !has);
    const remove = el('button', { textContent: 'Remove', className: 'danger' });
    remove.onclick = () => { edit(b => eraseAt(b, c)); inspect(c); };
    nodes.push(el('div', { className: 'card-actions' }, use, own, remove));
    const tick = el('input', { type: 'checkbox', id: 'highlightSame', checked: keep });
    tick.onchange = () => { ui.highlight = tick.checked ? id : null; renderGrid(); };
    nodes.push(el('label', { className: 'check' }, tick, 'Highlight all of this flower'));
    nodes.push(...recipeNodes(id));
  }
  card.replaceChildren(...nodes);
  card.hidden = false;
}
export function describeCell(c) {
  const a = arr(), id = a.cells[cellKey(c)];
  let text = `Column ${c.x + 1}, row ${c.y + 1}`;
  if (id) text += `: ${BY_ID.get(id).name} (${owned.has(id) ? 'owned' : 'not owned'})`;
  else if (groundAt(a, cellKey(c))) text += ': ' + groundAt(a, cellKey(c));
  if (ui.tool === 'plant' && isPlanted(a, cellKey(c))) text += ' - planted';
  if (id && $('showPairs').checked) {
    const kids = new Set();
    for (const p of breedingPairs(a)) {
      if ((p.x === c.x && p.y === c.y) || (p.nx === c.x && p.ny === c.y)) childrenOf(p.a, p.b).forEach(k => kids.add(BY_ID.get(k).name));
    }
    if (kids.size) text += ' - can breed ' + [...kids].join(', ');
  }
  return text;
}
