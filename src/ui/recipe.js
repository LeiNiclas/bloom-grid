/* How to get a flower: every cross from the base colours up to the chosen one. */
import { el } from '../core/dom.js';
import { owned } from '../core/state.js';
import { breedingPath } from '../core/breeding-path.js';
import { BY_ID, SHOP_SPECIES, UNCONFIRMED } from '../data/flowers.js';
import { gem } from './icons.js';

const part = id => el('span', { className: 'part' + (owned.has(id) ? ' have' : '') }, gem(id, 'small'), BY_ID.get(id).color);
const sign = text => el('i', { textContent: text });
const source = f => SHOP_SPECIES.has(f.species) ? 'seeds from the seed shop' : 'found on Starsea Islets';

export function recipeNodes(id) {
  const f = BY_ID.get(id);
  if (!f.parents.length) return [el('p', { className: 'recipe', textContent: 'Base colour: ' + source(f) })];
  const { steps, base } = breedingPath(id, () => false);
  const used = steps.at(-1);
  const others = f.parents.filter(([a, b]) => !(a === used.a && b === used.b));
  return [el('div', { className: 'chain' },
    el('h3', { textContent: `How to breed it (${steps.length} ${steps.length === 1 ? 'cross' : 'crosses'})` }),
    el('p', { className: 'chain-base' }, `Start with (${source(f)}):`),
    el('div', { className: 'cross-line' }, ...base.map(part)),
    el('ol', {}, ...steps.map(s => el('li', { className: owned.has(s.child) ? 'done' : '' },
      el('div', { className: 'cross-line' }, part(s.a), sign('+'), part(s.b), sign('='), part(s.child))))),
    ...others.map(([a, b]) => el('div', { className: 'cross-line other' }, 'or', part(a), sign('+'), part(b))),
    UNCONFIRMED.has(id) ? el('p', { className: 'chain-base', textContent: 'Unconfirmed pair from community guides.' }) : '')];
}
