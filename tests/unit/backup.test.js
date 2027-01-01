import test from 'node:test';
import assert from 'node:assert/strict';
import { backupDue, hasContent } from '../../src/core/backup.js';

const DAY = 864e5;
const NOW = Date.UTC(2027, 0, 1);
const empty = { arrangements: [{ cells: {}, paths: [], water: [] }] };
const withFlower = { arrangements: [{ cells: { '0,0': 'x' }, paths: [], water: [] }] };
const withPath = { arrangements: [{ cells: {}, paths: ['1,1'], water: [] }] };

test('an empty set of gardens never asks for a backup', () => {
  assert.equal(hasContent(empty), false);
  assert.equal(backupDue(empty, { firstRun: NOW - 100 * DAY, exported: 0 }, NOW), false);
});

test('flowers, paths or water count as content', () => {
  assert.equal(hasContent(withFlower), true);
  assert.equal(hasContent(withPath), true);
});

test('without an export, the count starts at the first run', () => {
  assert.equal(backupDue(withFlower, { firstRun: NOW - 13 * DAY, exported: 0 }, NOW), false);
  assert.equal(backupDue(withFlower, { firstRun: NOW - 14 * DAY, exported: 0 }, NOW), true);
});

test('after an export, the count starts at that export', () => {
  assert.equal(backupDue(withFlower, { firstRun: NOW - 100 * DAY, exported: NOW - 13 * DAY }, NOW), false);
  assert.equal(backupDue(withFlower, { firstRun: NOW - 100 * DAY, exported: NOW - 15 * DAY }, NOW), true);
});

test('no timestamp at all is not due', () => {
  assert.equal(backupDue(withFlower, { firstRun: 0, exported: 0 }, NOW), false);
});
