import { $ } from '../core/dom.js';

/* In-page dialog: works in every mobile browser, unlike prompt() and confirm(). */
export function ask(text, value = null) {
  const box = $('ask'), input = $('askInput');
  $('askText').textContent = text;
  input.parentElement.hidden = value === null;
  input.value = value === null ? '' : value;
  box.returnValue = '';
  box.showModal();
  if (value !== null) input.select();
  return new Promise(resolve => box.addEventListener('close', () => {
    resolve(box.returnValue !== 'ok' ? null : value === null ? true : input.value);
  }, { once: true }));
}
export let toastTimer = 0;
export function toast(message, action, run) {
  const box = $('toast'), button = box.querySelector('button');
  box.querySelector('span').textContent = message;
  button.hidden = !action;
  button.textContent = action || '';
  button.onclick = () => { box.hidden = true; run(); };
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.hidden = true; }, action ? 6000 : 3200);
}

export function initDialogs() {
  /* Enter in the input must mean OK, not the first button (Cancel). */
  $('askInput').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('ask').close('ok'); } });
}
