import { $ } from '../core/dom.js';
import { toast } from '../ui/dialogs.js';
import { save, state } from '../core/state.js';
import { ui } from '../core/ui.js';
import { renderAll } from '../ui/toolbar.js';
import { BY_ID } from '../data/flowers.js';
import { t } from '../core/i18n.js';

export const shot = $('shotCanvas'), shotCtx = shot.getContext('2d', { willReadFrequently: true });
export let sample = null;

export function initSampler() {
  $('shotBtn').onclick = () => $('shotDialog').showModal();
  $('shotClose').onclick = () => $('shotDialog').close();
  $('shotFile').onchange = e => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.width, img.height));
      shot.width = img.width * k; shot.height = img.height * k;
      shotCtx.drawImage(img, 0, 0, shot.width, shot.height);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => { URL.revokeObjectURL(url); toast(t('shot.unreadable')); };
    img.src = url;
  };
  shot.onclick = e => {
    const box = shot.getBoundingClientRect();
    const x = Math.round((e.clientX - box.left) * shot.width / box.width), y = Math.round((e.clientY - box.top) * shot.height / box.height);
    const data = shotCtx.getImageData(Math.max(0, x - 3), Math.max(0, y - 3), 7, 7).data;
    /* Median per channel ignores outlines and single bright pixels. */
    const median = ch => { const v = []; for (let i = ch; i < data.length; i += 4) v.push(data[i]); v.sort((p, q) => p - q); return v[v.length >> 1]; };
    sample = '#' + [0, 1, 2].map(ch => median(ch).toString(16).padStart(2, '0')).join('').toUpperCase();
    $('shotSwatch').style.background = sample;
    $('shotHex').textContent = sample;
    $('shotApply').disabled = false;
  };
  $('shotApply').onclick = () => {
    state.colors[ui.selected] = sample;
    save(); renderAll();
    toast(t('shot.applied', { name: BY_ID.get(ui.selected).name, color: sample }));
    $('shotDialog').close();
  };
}
