/*
 * A short guided tour. It is a modal dialog with a see-through background, so nothing behind it can
 * be used while it runs. It only points at controls and never changes any data.
 */
import { $ } from '../core/dom.js';
import { phone } from '../core/ui.js';
import { closeSheet } from './layout.js';
import { closeDropdowns, closeTools, prefs, savePrefs } from './shell.js';
import { t } from '../core/i18n.js';

/* `at`: the first of these that is on screen gets highlighted. `text`: one string, or [desktop, phone]. */
export const TOUR_STEPS = [
  {
    /* Nothing to point at yet: the card stands in the middle. */
    title: t('tour.welcomeTitle'), at: [],
    text: t('tour.welcome')
  },
  {
    title: t('tour.pickTitle'), at: ['#list', '#brushChip'],
    text: [t('tour.pick'), t('tour.pickPhone')]
  },
  {
    title: t('tour.ownTitle'), at: ['#list .own', '#brushChip'],
    text: [t('tour.own'), t('tour.ownPhone')]
  },
  {
    title: t('tour.toolsTitle'), at: ['#tools', '#toolBtn'],
    text: [t('tour.tools'), t('tour.toolsPhone')]
  },
  {
    title: t('tour.undoTitle'), at: ['#undo'],
    text: [t('tour.undo'), t('tour.undoPhone')]
  },
  {
    title: t('tour.panelTitle'), at: ['#right .side-head', '.side-toggle[data-side=right]', '#panelBtn'],
    text: t('tour.panel')
  },
  {
    title: t('tour.menuTitle'), at: ['#mainMenu .drop-btn', '#menuBtn'],
    text: t('tour.menu')
  }
];

let index = 0;

const onScreen = node => {
  if (!node || !node.checkVisibility({ visibilityProperty: true })) return false;
  const r = node.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < window.innerWidth && r.top < window.innerHeight;
};
const targetOf = step => step.at.map(sel => document.querySelector(sel)).find(onScreen);
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

/* The card goes below, above, right or left of the highlight, wherever it fits. */
function place() {
  const spot = $('tourSpot'), card = $('tourCard'), target = targetOf(TOUR_STEPS[index]);
  const W = window.innerWidth, H = window.innerHeight, gap = 12;
  /* Without a target the spot shrinks to nothing, and its shadow still dims the whole window. */
  spot.classList.toggle('none', !target);
  if (!target) Object.assign(spot.style, { left: '50%', top: '50%', width: '0px', height: '0px' });
  const w = card.offsetWidth, h = card.offsetHeight;
  let x = (W - w) / 2, y = (H - h) / 2;
  if (target) {
    const r = target.getBoundingClientRect(), pad = 4;
    const left = Math.max(2, r.left - pad), top = Math.max(2, r.top - pad);
    const right = Math.min(W - 2, r.right + pad), bottom = Math.min(H - 2, r.bottom + pad);
    Object.assign(spot.style, { left: left + 'px', top: top + 'px', width: right - left + 'px', height: bottom - top + 'px' });
    const centred = r.left + r.width / 2 - w / 2;
    /* Next to a tall highlight such as the atlas, so the controls around it stay visible. */
    if (r.height > H / 2 && right + gap + w <= W) { x = right + gap; y = top; }
    else if (bottom + gap + h <= H) { x = centred; y = bottom + gap; }
    else if (top - gap - h >= 0) { x = centred; y = top - gap - h; }
    else if (right + gap + w <= W) { x = right + gap; y = top; }
    else if (left - gap - w >= 0) { x = left - gap - w; y = top; }
    else y = H - h - gap;
  }
  card.style.left = clamp(x, gap, W - w - gap) + 'px';
  card.style.top = clamp(y, gap, H - h - gap) + 'px';
}

function show(i) {
  index = i;
  const step = TOUR_STEPS[i], last = i === TOUR_STEPS.length - 1;
  $('tourCount').textContent = t('tour.count', { n: i + 1, total: TOUR_STEPS.length });
  $('tourTitle').textContent = step.title;
  $('tourText').textContent = Array.isArray(step.text) ? step.text[phone.matches ? 1 : 0] : step.text;
  $('tourBack').disabled = i === 0;
  $('tourNext').textContent = last ? t('common.done') : t('common.next');
  $('tourSkip').hidden = last;
  place();
  $('tourNext').focus();
}

export function startTour() {
  closeSheet(); closeDropdowns(); closeTools();
  if (!$('tour').open) $('tour').showModal();
  show(0);
}

export function initTour() {
  const box = $('tour');
  $('tourNext').onclick = () => index === TOUR_STEPS.length - 1 ? box.close() : show(index + 1);
  $('tourBack').onclick = () => show(index - 1);
  $('tourSkip').onclick = () => box.close();
  /* Done, Skip and Escape all end up here. */
  box.addEventListener('close', () => { prefs.tourSeen = true; savePrefs(); });
  $('tourBtn').onclick = startTour;
  window.addEventListener('resize', () => { if (box.open) show(index); });
}
