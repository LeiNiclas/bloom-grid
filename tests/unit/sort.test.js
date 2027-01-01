import test from 'node:test';
import assert from 'node:assert/strict';
import { SORTS, sortFlowers } from '../../src/core/sort.js';
import { FLOWERS } from '../../src/data/flowers.js';

const ids = list => list.map(f => f.id);
const shuffled = [...FLOWERS].reverse();

test('every order keeps all flowers and leaves the input alone', () => {
  const before = ids(shuffled);
  for (const by of SORTS) assert.deepEqual(ids(sortFlowers(shuffled, by)).sort(), ids(FLOWERS).sort());
  assert.deepEqual(ids(shuffled), before);
});

test('by species is the order of the data', () => {
  assert.deepEqual(ids(sortFlowers(shuffled, 'species')), ids(FLOWERS));
});

test('by name is alphabetical', () => {
  const names = sortFlowers(shuffled, 'name').map(f => f.name);
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, 'en')));
});

test('by rarity goes from common to stellar, by species within a tier', () => {
  const list = sortFlowers(shuffled, 'rarity');
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1], b = list[i];
    assert.ok(a.rarity < b.rarity || (a.rarity === b.rarity && FLOWERS.indexOf(a) < FLOWERS.indexOf(b)));
  }
});
