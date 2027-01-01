import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BY_ID, FLOWERS } from '../../src/data/flowers.js';
import { labOf, oklab, setColorSource, sortColors } from '../../src/colour/colour.js';
import { blendIds, compressIds } from '../../src/colour/gradient.js';

const ids = FLOWERS.map(f => f.id);

test('flower data is complete and well formed', () => {
  assert.equal(ids.length, 93);
  assert.equal(new Set(ids).size, ids.length);
  for (const f of FLOWERS) assert.match(f.hex, /^#[0-9A-F]{6}$/i, f.id);
});

test('OKLab puts black at 0 and white at 1', () => {
  assert.ok(oklab('#000000')[0] < 1e-6);
  assert.ok(Math.abs(oklab('#FFFFFF')[0] - 1) < 1e-3);
});

test('a sampled colour replaces the built-in one', () => {
  setColorSource(() => ({ 'white-lily': '#FF0000' }));
  assert.deepEqual(labOf('white-lily'), oklab('#FF0000'));
  setColorSource(() => ({}));
  assert.notDeepEqual(labOf('white-lily'), oklab('#FF0000'));
});

for (const mode of ['rainbow', 'smooth', 'light']) {
  test(`sort "${mode}" keeps every flower exactly once`, () => {
    const sorted = sortColors(ids, mode);
    assert.deepEqual([...sorted].sort(), [...ids].sort());
  });
}

test('the smooth rainbow only drops flowers, never invents or repeats them', () => {
  const sorted = sortColors(ids, 'spectrum');
  assert.ok(sorted.length > 0 && sorted.length <= ids.length);
  assert.equal(new Set(sorted).size, sorted.length);
  for (const id of sorted) assert.ok(BY_ID.has(id));
});

test('compressing a gradient keeps both ends', () => {
  const sorted = sortColors(ids, 'light');
  const short = compressIds(sorted, 7, 'light');
  assert.equal(short.length, 7);
  assert.equal(short[0], sorted[0]);
  assert.equal(short[6], sorted[sorted.length - 1]);
});

test('a blend starts and ends at the chosen flowers', () => {
  const result = blendIds('red-amaryllis', 'sky-blue-bellflower', 8, ids, 0, []);
  const list = Array.isArray(result) ? result : result.ids;
  assert.equal(list[0], 'red-amaryllis');
  assert.equal(list[list.length - 1], 'sky-blue-bellflower');
});
