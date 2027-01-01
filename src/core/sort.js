/* The orders the flower atlas and the "This grid" list can be shown in. */
import { FLOWERS } from '../data/flowers.js';

import { lang } from './i18n.js';

export const SORTS = ['species', 'name', 'rarity'];

const position = new Map(FLOWERS.map((f, i) => [f.id, i]));
const bySpecies = (a, b) => position.get(a.id) - position.get(b.id);
const COMPARE = {
  species: bySpecies,
  name: (a, b) => a.name.localeCompare(b.name, lang),
  rarity: (a, b) => a.rarity - b.rarity || bySpecies(a, b)
};

/* Returns a new array; an unknown order means by species. */
export const sortFlowers = (flowers, by) => [...flowers].sort(COMPARE[by] || bySpecies);
