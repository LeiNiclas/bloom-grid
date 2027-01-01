/* The breeding tab: which two flowers to plant side by side to get which new colour. */
import { $, el } from '../core/dom.js';
import { owned } from '../core/state.js';
import { phone, ui } from '../core/ui.js';
import { BREEDING, BY_ID, SHOP_SPECIES, SPECIES, UNCONFIRMED } from '../data/flowers.js';
import { breedingPath, gridPath } from '../core/breeding-path.js';
import { sortFlowers } from '../core/sort.js';
import { startPaste } from '../features/clipboard.js';
import { closeInspect } from '../features/inspect.js';
import { pickFlower, setOwned } from './collection.js';
import { gem, rarityTag } from './icons.js';
import { closeSheet } from './layout.js';

let filter = 'all';

const isOwned = id => owned.has(id);
const color = id => BY_ID.get(id).color;
const matches = ([a, b, child]) => filter === 'all' || (!isOwned(child) && (filter === 'missing' || (isOwned(a) && isOwned(b))));

/* Put both parents next to each other with the same placing mode that paste uses. */
function placePair(a, b) {
  startPaste({ w: 2, h: 1, cells: { '0,0': a, '1,0': b }, paths: [], water: [], label: `Place ${color(a)} + ${color(b)}` });
}

function flower(id) {
  const f = BY_ID.get(id);
  const button = el('button', { className: 'bloom ' + (isOwned(id) ? 'have' : 'lack'), title: f.name + (isOwned(id) ? '' : ' (unowned)') },
    gem(id), el('span', { textContent: f.color }), rarityTag(id));
  button.onclick = () => { closeInspect(); pickFlower(id); if (phone.matches) closeSheet(); };
  return button;
}

function status([a, b, child]) {
  if (isOwned(child)) return ['done', 'You have it'];
  const lacking = [...new Set([a, b])].filter(id => !isOwned(id));
  return lacking.length ? ['todo', 'Need first: ' + lacking.map(color).join(', ')] : ['ready', 'Ready: you have both parents'];
}

function pathView(child) {
  const { steps, base } = breedingPath(child, isOwned);
  /* A single cross is already what the card shows. */
  if (isOwned(child) || steps.length < 2) return null;
  const items = steps.map(s => el('li', { textContent: `${color(s.a)} + ${color(s.b)} = ${color(s.child)}` }));
  const get = base.length ? el('p', { textContent: 'Get first: ' + base.map(color).join(', ') }) : '';
  const box = el('details', { className: 'path', open: ui.openPaths.has(child) },
    el('summary', { textContent: `All ${steps.length} crosses from where you are` }), get, el('ol', {}, ...items));
  box.ontoggle = () => box.open ? ui.openPaths.add(child) : ui.openPaths.delete(child);
  return box;
}

function card(recipe) {
  const [a, b, child] = recipe, [kind, text] = status(recipe);
  const place = el('button', { textContent: 'Place pair', title: 'Put both parents side by side on the grid' });
  place.onclick = () => placePair(a, b);
  const have = el('button', { className: 'own ' + (isOwned(child) ? 'yes' : 'no'), textContent: isOwned(child) ? 'Owned' : 'Mark owned' });
  have.setAttribute('aria-pressed', isOwned(child));
  have.setAttribute('aria-label', 'Owned: ' + BY_ID.get(child).name);
  have.onclick = () => setOwned([child], !isOwned(child));
  have.title = isOwned(child) ? 'You have this colour' : 'Mark as owned';
  const node = el('div', { className: 'cross ' + kind },
    el('div', { className: 'formula' }, flower(a), el('i', { textContent: '+' }), flower(b), el('i', { textContent: '=' }), flower(child)),
    el('div', { className: 'cross-foot' }, el('div', { className: 'status', textContent: text + (UNCONFIRMED.has(child) ? ' - unconfirmed pair' : '') }), have, place),
    pathView(child) || '');
  node.dataset.child = child;
  return node;
}

export function renderBreeding() {
  const species = $('breedSpecies').value, nodes = [];
  for (const name of SPECIES) {
    if (species && species !== name) continue;
    const all = BREEDING.filter(r => BY_ID.get(r[2]).species === name), shown = all.filter(matches);
    if (!shown.length) continue;
    const children = [...new Set(all.map(r => r[2]))];
    nodes.push(el('div', { className: 'species' }, el('b', { textContent: name }),
      el('span', { textContent: `${children.filter(isOwned).length}/${children.length} bred` })));
    nodes.push(el('p', { className: 'hint base', textContent: 'Base colours: ' + (SHOP_SPECIES.has(name) ? 'seed shop' : 'Starsea Islets') }));
    nodes.push(...shown.map(card));
  }
  if (!nodes.length) nodes.push(el('p', { className: 'hint', textContent: filter === 'ready'
    ? 'Nothing is ready to breed. Mark the flowers you have as owned.' : 'You have every bred colour here.' }));
  $('breedList').replaceChildren(...nodes);
}

/* The "This grid" tab: the flowers on the grid that are not owned, and the crosses for all of them.
   `ids` are the flowers placed on the grid. Hidden when nothing is missing. */
export function renderGridNeeds(ids) {
  const box = $('gridNeeds');
  const missing = sortFlowers(ids.filter(id => !isOwned(id)).map(id => BY_ID.get(id)), 'species').map(f => f.id);
  if (!missing.length) {
    box.hidden = true;
    box.replaceChildren();
    return;
  }
  const name = id => BY_ID.get(id).name, { steps, base } = gridPath(missing, isOwned);
  const items = steps.map(s => el('li', { textContent: `${name(s.a)} + ${name(s.b)} = ${name(s.child)}` + (UNCONFIRMED.has(s.child) ? ' - unconfirmed pair' : '') }));
  box.hidden = false;
  box.replaceChildren(
    el('div', { className: 'species' }, el('b', { textContent: 'Missing for this grid' }), el('span', { textContent: `${missing.length} colour${missing.length > 1 ? 's' : ''}` })),
    base.length ? el('p', { className: 'hint base', textContent: 'Get first: ' + base.map(name).join(', ') }) : '',
    steps.length ? el('details', { className: 'path', open: true }, el('summary', { textContent: `${steps.length} cross${steps.length > 1 ? 'es' : ''} to get them, in this order` }), el('ol', {}, ...items)) : '');
}

export function initBreeding() {
  $('breedSpecies').append(...SPECIES.filter(name => BREEDING.some(r => BY_ID.get(r[2]).species === name))
    .map(name => el('option', { value: name, textContent: name })));
  $('breedSpecies').onchange = renderBreeding;
  for (const b of document.querySelectorAll('[data-breed]')) b.onclick = () => {
    filter = b.dataset.breed;
    for (const other of document.querySelectorAll('[data-breed]')) other.classList.toggle('on', other === b);
    renderBreeding();
  };
}
