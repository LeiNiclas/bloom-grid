/* The "Appearance" dialog and putting the chosen theme on the page. */
import { PRESETS, theme, useTheme } from '../colour/theme.js';
import { $, el } from '../core/dom.js';
import { glyphCache } from './collection.js';
import { closeSheet } from './layout.js';
import { prefs, savePrefs } from './shell.js';
import { renderAll } from './toolbar.js';

function paint() {
  useTheme(prefs.theme, prefs.custom);
  const root = document.documentElement;
  for (const [name, value] of Object.entries(theme)) {
    if (name !== 'scheme' && name !== 'key') root.style.setProperty('--' + name.replace(/[A-Z]/g, c => '-' + c.toLowerCase()), value);
  }
  root.dataset.scheme = theme.scheme;
  document.querySelector('meta[name=theme-color]').content = theme.panel;
  glyphCache.clear();
}

function renderChoices() {
  for (const b of $('presets').children) b.setAttribute('aria-pressed', b.dataset.theme === prefs.theme);
  $('themeBg').value = prefs.custom.bg;
  $('themeAccent').value = prefs.custom.accent;
}

export function setTheme(id) {
  prefs.theme = id;
  paint(); savePrefs(); renderChoices(); renderAll();
}

export function initAppearance() {
  $('presets').replaceChildren(...Object.entries(PRESETS).map(([id, preset]) => {
    const swatch = el('span', { className: 'swatch' }, el('i'));
    swatch.style.background = preset.tokens.bg;
    swatch.firstChild.style.background = preset.tokens.accent;
    const button = el('button', {}, swatch, preset.label);
    button.dataset.theme = id;
    button.onclick = () => setTheme(id);
    return button;
  }));
  /* Picking a colour of one's own switches to the custom theme, starting from what is on screen. */
  for (const id of ['themeBg', 'themeAccent']) $(id).oninput = () => {
    prefs.custom = { bg: $('themeBg').value, accent: $('themeAccent').value };
    setTheme('custom');
  };
  $('lookBtn').onclick = () => {
    closeSheet();
    if (prefs.theme !== 'custom') prefs.custom = { bg: theme.bg, accent: theme.accent };
    renderChoices();
    $('look').showModal();
  };
  $('presets').addEventListener('click', () => {
    if (prefs.theme !== 'custom') { prefs.custom = { bg: theme.bg, accent: theme.accent }; renderChoices(); }
  });
  paint(); renderChoices();
}
