/* Flower icons with the rarity frame, used everywhere a flower is shown outside the grid. */
import { el } from '../core/dom.js';
import { BY_ID, RARITIES } from '../data/flowers.js';
import { glyphURL } from './collection.js';

export function gem(id, size = '') {
  const f = BY_ID.get(id);
  return el('span', { className: `gem q${f.rarity} ${size}`, title: `${f.name} - ${RARITIES[f.rarity]}` }, el('img', { src: glyphURL(f), alt: '' }));
}
export function rarityTag(id) {
  const tier = BY_ID.get(id).rarity;
  return el('span', { className: `tag q${tier}`, textContent: RARITIES[tier] });
}
