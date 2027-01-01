/* The breeding tab: which two flowers to plant side by side to get which new colour. */
import { $, el } from '../core/dom.js';
import { owned } from '../core/state.js';
import { phone, ui } from '../core/ui.js';
import { BREEDING, BY_ID, SHOP_SPECIES, SPECIES, UNCONFIRMED, speciesName } from '../data/flowers.js';
import { breedingPath, gridPath } from '../core/breeding-path.js';
import { sortFlowers } from '../core/sort.js';
import { startPaste } from '../features/clipboard.js';
import { closeInspect } from '../features/inspect.js';
import { pickFlower, setOwned } from './collection.js';
import { gem, rarityTag } from './icons.js';
import { closeSheet } from './layout.js';
import { t } from '../core/i18n.js';

let filter = 'all';

const isOwned = id => owned.has(id);
const color = id => BY_ID.get(id).color;
const matches = ([a, b, child]) => filter === 'all' || (!isOwned(child) && (filter === 'missing' || (isOwned(a) && isOwned(b))));

/* Put both parents next to each other with the same placing mode that paste uses. */
function placePair(a, b) {
  startPaste({ w: 2, h: 1, cells: { '0,0': a, '1,0': b }, paths: [], water: [], label: t('breed.placePair', { a: color(a), b: color(b) }) });
}

function flower(id) {
  const f = BY_ID.get(id);
  const button = el('button', { className: 'bloom ' + (isOwned(id) ? 'have' : 'lack'), title: f.name + (isOwned(id) ? '' : t('common.unownedMark')) },
    gem(id), el('span', { textContent: f.color }), rarityTag(id));
  button.onclick = () => { closeInspect(); pickFlower(id); if (phone.matches) closeSheet(); };
  return button;
}

function status([a, b, child]) {
  if (isOwned(child)) return ['done', t('breed.haveIt')];
  const lacking = [...new Set([a, b])].filter(id => !isOwned(id));
  return lacking.length ? ['todo', t('breed.needFirst', { list: lacking.map(color).join(', ') })] : ['ready', t('breed.ready')];
}

function pathView(child) {
  const { steps, base } = breedingPath(child, isOwned);
  /* A single cross is already what the card shows. */
  if (isOwned(child) || steps.length < 2) return null;
  const items = steps.map(s => el('li', { textContent: t('breed.cross', { a: color(s.a), b: color(s.b), child: color(s.child) }) }));
  const get = base.length ? el('p', { textContent: t('breed.getFirst', { list: base.map(color).join(', ') }) }) : '';
  const box = el('details', { className: 'path', open: ui.openPaths.has(child) },
    el('summary', { textContent: t('breed.allCrosses', { n: steps.length }) }), get, el('ol', {}, ...items));
  box.ontoggle = () => box.open ? ui.openPaths.add(child) : ui.openPaths.delete(child);
  return box;
}

function card(recipe) {
  const [a, b, child] = recipe, [kind, text] = status(recipe);
  const place = el('button', { textContent: t('breed.place'), title: t('breed.placeTitle') });
  place.onclick = () => placePair(a, b);
  const have = el('button', { className: 'own ' + (isOwned(child) ? 'yes' : 'no'), textContent: isOwned(child) ? t('common.owned') : t('common.markOwned') });
  have.setAttribute('aria-pressed', isOwned(child));
  have.setAttribute('aria-label', t('breed.ownedName', { name: BY_ID.get(child).name }));
  have.onclick = () => setOwned([child], !isOwned(child));
  have.title = isOwned(child) ? t('breed.youHaveColour') : t('common.markAsOwned');
  const node = el('div', { className: 'cross ' + kind },
    el('div', { className: 'formula' }, flower(a), el('i', { textContent: '+' }), flower(b), el('i', { textContent: '=' }), flower(child)),
    el('div', { className: 'cross-foot' }, el('div', { className: 'status', textContent: text + (UNCONFIRMED.has(child) ? t('breed.unconfirmed') : '') }), have, place),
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
    nodes.push(el('div', { className: 'species' }, el('b', { textContent: speciesName(name) }),
      el('span', { textContent: t('breed.bred', { have: children.filter(isOwned).length, total: children.length }) })));
    nodes.push(el('p', { className: 'hint base', textContent: t('breed.baseColours', { source: SHOP_SPECIES.has(name) ? t('breed.seedShop') : t('breed.islets') }) }));
    nodes.push(...shown.map(card));
  }
  if (!nodes.length) nodes.push(el('p', { className: 'hint', textContent: filter === 'ready'
    ? t('breed.nothingReady') : t('breed.everyColour') }));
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
  const items = steps.map(s => el('li', { textContent: t('breed.cross', { a: name(s.a), b: name(s.b), child: name(s.child) }) + (UNCONFIRMED.has(s.child) ? t('breed.unconfirmed') : '') }));
  box.hidden = false;
  box.replaceChildren(
    el('div', { className: 'species' }, el('b', { textContent: t('breed.missing') }), el('span', { textContent: t('breed.colourCount', { n: missing.length }) })),
    base.length ? el('p', { className: 'hint base', textContent: t('breed.getFirst', { list: base.map(name).join(', ') }) }) : '',
    steps.length ? el('details', { className: 'path', open: true }, el('summary', { textContent: t('breed.crossesInOrder', { n: steps.length }) }), el('ol', {}, ...items)) : '');
}

export function initBreeding() {
  $('breedSpecies').append(...SPECIES.filter(name => BREEDING.some(r => BY_ID.get(r[2]).species === name))
    .map(name => el('option', { value: name, textContent: speciesName(name) })));
  $('breedSpecies').onchange = renderBreeding;
  for (const b of document.querySelectorAll('[data-breed]')) b.onclick = () => {
    filter = b.dataset.breed;
    for (const other of document.querySelectorAll('[data-breed]')) other.classList.toggle('on', other === b);
    renderBreeding();
  };
}
