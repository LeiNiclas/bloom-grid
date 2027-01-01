import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BREEDING, BY_ID } from '../../src/data/flowers.js';
import { breedingPath, gridPath } from '../../src/core/breeding-path.js';

/* Checks that every cross only uses flowers that are owned, base colours or earlier crosses. */
function assertParentsFirst(steps, base, owned) {
  const made = new Set([...owned, ...base]);
  for (const s of steps) {
    assert.ok(made.has(s.a) && made.has(s.b), `${s.child} is bred before its parents exist`);
    made.add(s.child);
  }
}

test('every cross uses flowers of one species', () => {
  assert.equal(BREEDING.length, 52);
  for (const [a, b, child] of BREEDING) {
    const species = new Set([a, b, child].map(id => BY_ID.get(id).species));
    assert.equal(species.size, 1, child);
  }
});

test('the path to a rare colour lists parents before children', () => {
  const { steps, base } = breedingPath('starlace-bellflower', () => false);
  const made = new Set(base);
  for (const s of steps) {
    assert.ok(made.has(s.a) && made.has(s.b), `${s.child} is bred before its parents exist`);
    made.add(s.child);
  }
  assert.equal(steps.at(-1).child, 'starlace-bellflower');
});

test('owned flowers are not bred again', () => {
  const have = new Set(['rose-pink-bellflower']);
  assert.deepEqual(breedingPath('starlace-bellflower', id => have.has(id)),
    { steps: [{ a: 'rose-pink-bellflower', b: 'rose-pink-bellflower', child: 'starlace-bellflower' }], base: [] });
});

test('a cross needed by two missing flowers is listed once, parents first', () => {
  const none = () => false;
  const children = [...new Set(BREEDING.map(r => r[2]))];
  let shared = null;
  for (const x of children) for (const y of children) {
    if (shared || x === y) continue;
    const separate = breedingPath(x, none).steps.length + breedingPath(y, none).steps.length;
    if (gridPath([x, y], none).steps.length < separate) shared = [x, y];
  }
  assert.ok(shared, 'the catalogue has two flowers that share a cross');
  const { steps, base } = gridPath(shared, none);
  assert.equal(new Set(steps.map(s => s.child)).size, steps.length);
  assert.equal(new Set(base).size, base.length);
  assertParentsFirst(steps, base, []);
  /* Every cross of either separate path is still in the combined list. */
  const wanted = new Set(shared.flatMap(id => breedingPath(id, none).steps.map(s => s.child)));
  assert.deepEqual(new Set(steps.map(s => s.child)), wanted);
});

test('owned flowers in the grid need nothing, and a single flower equals its own path', () => {
  const have = new Set(['rose-pink-bellflower']);
  assert.deepEqual(gridPath(['rose-pink-bellflower'], id => have.has(id)), { steps: [], base: [] });
  assert.deepEqual(gridPath(['starlace-bellflower'], id => have.has(id)), breedingPath('starlace-bellflower', id => have.has(id)));
});

test('the whole catalogue combines into one valid list', () => {
  const none = () => false;
  const children = [...new Set(BREEDING.map(r => r[2]))];
  const { steps, base } = gridPath(children, none);
  assert.equal(new Set(steps.map(s => s.child)).size, steps.length);
  assert.equal(new Set(base).size, base.length);
  assertParentsFirst(steps, base, []);
  for (const id of children) assert.ok(steps.some(s => s.child === id) || base.includes(id), id);
});

test('every bred flower can be reached from base colours', () => {
  for (const [, , child] of BREEDING) {
    for (const id of breedingPath(child, () => false).base) assert.equal(BY_ID.get(id).parents.length, 0);
  }
});
