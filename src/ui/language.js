/* The language choice in the garden menu. The texts are fixed once built, so a change reloads. */
import { $, el } from '../core/dom.js';
import { flushSave, saveTimer } from '../core/state.js';
import { LANG_KEY, LANGUAGES, lang } from '../core/i18n.js';

export function initLanguage() {
  const box = $('langSelect');
  box.replaceChildren(...Object.entries(LANGUAGES).map(([value, textContent]) => el('option', { value, textContent })));
  box.value = lang;
  box.onchange = () => {
    if (saveTimer) flushSave();
    try { localStorage.setItem(LANG_KEY, box.value); } catch (_) { /* without storage the choice cannot survive a reload */ }
    location.reload();
  };
}
