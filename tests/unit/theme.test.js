import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS, contrast, customTokens } from '../../src/colour/theme.js';

test('every preset has the same tokens and readable text', () => {
  const names = Object.keys(PRESETS.dark.tokens).sort();
  for (const { label, tokens } of Object.values(PRESETS)) {
    assert.deepEqual(Object.keys(tokens).sort(), names, label);
    assert.ok(contrast(tokens.text, tokens.bg) >= 7, label);
    assert.ok(contrast(tokens.onAccent, tokens.accent) >= 4.5, label);
    for (const surface of [tokens.panel, tokens.raised]) assert.ok(contrast(tokens.accentText, surface) >= 4.5, label);
    assert.ok(contrast(tokens.muted, tokens.bg) >= 4.5, label);
  }
});

test('a theme from any background stays readable', () => {
  for (const bg of ['#000000', '#ffffff', '#808080', '#ff0000', '#00ff00', '#0000ff', '#c8a2c8', '#556b2f']) {
    const t = customTokens(bg, '#8fd18a');
    for (const surface of [t.bg, t.panel, t.raised]) assert.ok(contrast(t.text, surface) >= 4.5, `${bg}: ${surface}`);
    for (const surface of [t.panel, t.raised]) assert.ok(contrast(t.accentText, surface) >= 4.5, `${bg}: ${surface}`);
  }
});
