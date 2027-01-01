/*
 * The language of the app. Texts live in src/localization, one file per language, under a key;
 * what a language lacks is shown in English. The language is fixed while the page is open:
 * changing it reloads. Without a page, as in the unit tests, it is English.
 */
import en from '../localization/en.json' with { type: 'json' };
import de from '../localization/de.json' with { type: 'json' };
import flowersDe from '../localization/flowers/de.json' with { type: 'json' };

const TEXTS = { en, de };
/* Game names by language; English ones are in data/flowers.js. */
const GAME = { de: flowersDe };
export const LANGUAGES = { en: 'English', de: 'Deutsch' };
export const LANG_KEY = 'bloomGrid.lang';

function detect() {
  if (typeof document === 'undefined') return 'en';
  try {
    const stored = localStorage.getItem(LANG_KEY);
    if (Object.hasOwn(LANGUAGES, stored)) return stored;
  } catch (_) { /* fall back to the browser's language */ }
  const first = (navigator.language || '').slice(0, 2).toLowerCase();
  return Object.hasOwn(LANGUAGES, first) ? first : 'en';
}
export const lang = detect();
export const gameNames = GAME[lang] || null;
const plural = new Intl.PluralRules(lang);

/* `{name}` is replaced by vars.name. A text may be { one, other }, chosen by vars.n. */
export function t(key, vars = {}) {
  let text = TEXTS[lang][key] ?? en[key] ?? key;
  if (typeof text === 'object') text = text[plural.select(vars.n)] ?? text.other;
  return text.replace(/\{(\w+)\}/g, (all, name) => name in vars ? vars[name] : all);
}

/* The markup holds the English text; elements name their key in a data-i18n attribute. */
const ATTRIBUTES = [['data-i18n-title', 'title'], ['data-i18n-label', 'aria-label'], ['data-i18n-placeholder', 'placeholder']];
export function translateDocument() {
  document.documentElement.lang = lang;
  for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = t(node.dataset.i18n);
  /* For sentences with keys or links inside; the markup comes from our own files only. */
  for (const node of document.querySelectorAll('[data-i18n-html]')) node.innerHTML = t(node.dataset.i18nHtml);
  for (const [marker, attribute] of ATTRIBUTES) {
    for (const node of document.querySelectorAll(`[${marker}]`)) node.setAttribute(attribute, t(node.getAttribute(marker)));
  }
}
