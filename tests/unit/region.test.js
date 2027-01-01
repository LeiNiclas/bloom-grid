import test from 'node:test';
import assert from 'node:assert/strict';
import { boundsOf, regionAt } from '../../src/core/region.js';

const grid = (extra = {}) => ({ w: 4, h: 3, cells: {}, paths: [], water: [], ...extra });
const sorted = set => [...set].sort();

test('an empty grid is one area', () => {
  assert.equal(regionAt(grid(), { x: 2, y: 1 }).size, 12);
});

test('areas connect over edges, not over corners', () => {
  const a = grid({ paths: ['1,0', '0,1'] });
  assert.deepEqual(sorted(regionAt(a, { x: 0, y: 0 })), ['0,0']);
});

test('path, water and each flower are areas of their own', () => {
  const a = grid({ paths: ['0,0', '1,0'], water: ['2,0'], cells: { '3,0': 'white-lily', '3,1': 'white-lily', '3,2': 'yellow-lily' } });
  assert.deepEqual(sorted(regionAt(a, { x: 0, y: 0 })), ['0,0', '1,0']);
  assert.deepEqual(sorted(regionAt(a, { x: 2, y: 0 })), ['2,0']);
  assert.deepEqual(sorted(regionAt(a, { x: 3, y: 1 })), ['3,0', '3,1']);
});

test('the bounds enclose the area', () => {
  assert.deepEqual(boundsOf(['2,1', '3,1', '1,2']), { x: 1, y: 1, w: 3, h: 2 });
});
