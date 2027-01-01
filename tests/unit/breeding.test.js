import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BREEDING, BY_ID } from '../../src/data/flowers.js';
import { breedingPath } from '../../src/core/breeding-path.js';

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

test('every bred flower can be reached from base colours', () => {
  for (const [, , child] of BREEDING) {
    for (const id of breedingPath(child, () => false).base) assert.equal(BY_ID.get(id).parents.length, 0);
  }
});
