import { test } from 'node:test';
import assert from 'node:assert/strict';
import { footprint, shapeCells } from '../../src/core/shapes.js';
import { FLOWERS } from '../../src/data/flowers.js';

const draw = (w, h, options) => {
  const rows = Array.from({ length: h }, () => Array(w).fill('.'));
  for (const [x, y] of shapeCells(w, h, options)) rows[y][x] = '#';
  return rows.map(r => r.join(''));
};

test('rectangle outline with a chosen border', () => {
  assert.deepEqual(draw(6, 5, { kind: 'rect', filled: false, width: 1 }), ['######', '#....#', '#....#', '#....#', '######']);
  assert.deepEqual(draw(6, 5, { kind: 'rect', filled: false, width: 2 }), ['######', '######', '##..##', '######', '######']);
});

test('triangles point the chosen way', () => {
  assert.deepEqual(draw(5, 3, { kind: 'triangle', dir: 'up' }), ['..#..', '.###.', '#####']);
  assert.deepEqual(draw(5, 3, { kind: 'triangle', dir: 'down' }), ['#####', '.###.', '..#..']);
  assert.deepEqual(draw(3, 5, { kind: 'triangle', dir: 'left' }), ['..#', '.##', '###', '.##', '..#']);
});

test('ellipse stays inside its box, leaves the corners and is symmetric', () => {
  const rows = draw(9, 7, { kind: 'ellipse' });
  assert.equal(rows[0][0], '.');
  assert.equal(rows[3], '#########');
  assert.deepEqual(rows, [...rows].reverse());
  for (const row of rows) assert.equal(row, [...row].reverse().join(''));
});

test('a brush of three is centred and clipped at the edge', () => {
  assert.equal(footprint({ x: 4, y: 4 }, 3, { w: 10, h: 10 }).length, 9);
  assert.equal(footprint({ x: 0, y: 0 }, 3, { w: 10, h: 10 }).length, 4);
  assert.equal(footprint({ x: 9, y: 9 }, 2, { w: 10, h: 10 }).length, 1);
});

test('rarity tiers have the expected sizes', () => {
  const counts = [0, 0, 0, 0];
  for (const f of FLOWERS) counts[f.rarity]++;
  assert.deepEqual(counts, [42, 28, 16, 7]);
});

test('an even brush reaches towards the half of the cell the pointer is in', () => {
  const grid = { w: 10, h: 10 }, first = (left, up) => footprint({ x: 4, y: 4, left, up }, 2, grid)[0];
  assert.deepEqual(first(false, false), { x: 4, y: 4 });
  assert.deepEqual(first(true, true), { x: 3, y: 3 });
  assert.deepEqual(first(true, false), { x: 3, y: 4 });
  assert.deepEqual(footprint({ x: 4, y: 4, left: true, up: true }, 3, grid)[0], { x: 3, y: 3 });
});
