/*
 * Writes src/localization/flowers/<language>.json from the game texts in petit-helper. Run by hand
 * with `node tools/flower-names.mjs`, after adding flowers or a language. The names are game data
 * and belong to HoYoverse / COGNOSPHERE; petit-helper's MIT licence covers its code only.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { FLOWERS, SPECIES } from '../src/data/flowers.js';

const LANGUAGES = ['de'];
/* Species the game has no item of that exact name for. */
const SPECIES_BY_HAND = { de: { Stock: 'Veilchen' } };
const SOURCE = 'https://raw.githubusercontent.com/loneywork/petit-helper/HEAD/data/game/i18n/';

const load = async lang => {
  const response = await fetch(`${SOURCE}${lang}.json`);
  if (!response.ok) throw new Error(`${lang}.json: HTTP ${response.status}`);
  return response.json();
};
const english = await load('en');
const out = new URL('../src/localization/flowers/', import.meta.url);
mkdirSync(out, { recursive: true });

for (const lang of LANGUAGES) {
  const texts = await load(lang);
  /* The game's ids are found through the English name. */
  const find = name => Object.keys(english.n).filter(id => english.n[id] === name).map(id => texts.n[id]).find(Boolean);
  const need = (value, what) => { if (!value) throw new Error(`${lang}: no name for ${what}`); return value; };
  const data = {
    species: Object.fromEntries(SPECIES.map(s => [s, need(find(s) || SPECIES_BY_HAND[lang]?.[s], s)])),
    rarities: [0, 1, 2, 3].map(i => need(texts.rank[i], `rarity ${i}`)),
    flowers: Object.fromEntries(FLOWERS.map(f => [f.id, need(find(f.name), f.name)]))
  };
  writeFileSync(new URL(`${lang}.json`, out), JSON.stringify(data, null, 2) + '\n');
  console.log(`${lang}: ${Object.keys(data.flowers).length} flowers`);
}
