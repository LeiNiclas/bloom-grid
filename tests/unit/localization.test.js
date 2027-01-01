import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8').replace(/\r\n/g, '\n');
const en = JSON.parse(read('src/localization/en.json'));
const decode = s => s.replaceAll('&amp;', '&').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"');

test('the English markup says the same as en.json', () => {
  const html = read('index.html');
  for (const [, tag, key, inner] of html.matchAll(/<(\w+)\b[^<>]*\sdata-i18n="([^"]+)"[^<>]*>(.*?)<\/\1>/gs)) {
    assert.equal(decode(inner.trim()), en[key], `${tag} ${key}`);
  }
  for (const [, tag, key, inner] of html.matchAll(/<(\w+)\b[^<>]*\sdata-i18n-html="([^"]+)"[^<>]*>(.*?)<\/\1>/gs)) {
    assert.equal(inner, en[key], `${tag} ${key}`);
  }
  for (const [tag] of html.matchAll(/<\w+\b[^<>]*data-i18n-(title|label|placeholder)[^<>]*>/g)) {
    for (const [marker, attribute] of [['title', 'title'], ['label', 'aria-label'], ['placeholder', 'placeholder']]) {
      const key = tag.match(new RegExp(`data-i18n-${marker}="([^"]+)"`))?.[1];
      if (key) assert.equal(decode(tag.match(new RegExp(`\\s${attribute}="([^"]*)"`))[1]), en[key], key);
    }
  }
});

test('every key used in the code or the markup has an English text', () => {
  const files = readdirSync(new URL('src', root), { recursive: true }).filter(f => f.endsWith('.js'));
  const used = [...read('index.html').matchAll(/data-i18n(?:-\w+)?="([^"]+)"/g)].map(m => m[1]);
  for (const f of files) used.push(...[...read('src/' + f.replaceAll('\\', '/')).matchAll(/\bt\('([\w.]+)'[,)]/g)].map(m => m[1]));
  assert.deepEqual(used.filter(key => !(key in en)), []);
});

const { FLOWERS, SPECIES, RARITY_KEYS } = await import('../../src/data/flowers.js');

test('the game names cover every flower, species and rarity', () => {
  for (const file of readdirSync(new URL('src/localization/flowers', root))) {
    const names = JSON.parse(read('src/localization/flowers/' + file));
    assert.deepEqual(Object.keys(names.flowers).sort(), FLOWERS.map(f => f.id).sort(), file);
    assert.deepEqual(Object.keys(names.species).sort(), [...SPECIES].sort(), file);
    assert.equal(names.rarities.length, RARITY_KEYS.length, file);
  }
});

test('every language has every text, with the same placeholders', () => {
  const marks = v => [...new Set((typeof v === 'string' ? v : v.other).match(/\{\w+\}|<\w+|href="[^"]+"/g) || [])].sort();
  for (const file of readdirSync(new URL('src/localization', root)).filter(f => f.endsWith('.json') && f !== 'en.json')) {
    const other = JSON.parse(read('src/localization/' + file));
    assert.deepEqual(Object.keys(other).sort(), Object.keys(en).sort(), file);
    for (const key of Object.keys(en)) assert.deepEqual(marks(other[key]), marks(en[key]), `${file} ${key}`);
  }
});
