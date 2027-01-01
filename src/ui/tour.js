/*
 * A short guided tour. It is a modal dialog with a see-through background, so nothing behind it can
 * be used while it runs. It only points at controls and never changes any data.
 */
import { $ } from '../core/dom.js';
import { phone } from '../core/ui.js';
import { closeSheet } from './layout.js';
import { closeDropdowns, closeTools, prefs, savePrefs } from './shell.js';

/* `at`: the first of these that is on screen gets highlighted. `text`: one string, or [desktop, phone]. */
export const TOUR_STEPS = [
  {
    /* Nothing to point at yet: the card stands in the middle. */
    title: 'Welcome to your blooming garden!', at: [],
    text: 'Track your flowers, look up breeding pairs and plan your garden with the Bloom Grid tool.'
  },
  {
    title: 'Pick a flower', at: ['#list', '#brushChip'],
    text: ['Click a flower in the atlas, then click or drag on the grid to plant it.',
      'Tap here to open the flower list. Pick one, then tap the grid to plant it.']
  },
  {
    title: 'Mark what you own', at: ['#list .own', '#brushChip'],
    text: ['Use the round button next to a flower once you own it. Breeding and gradients use this.',
      'In the flower list, the round button next to a flower marks it as owned. Breeding and gradients use this.']
  },
  {
    title: 'Tools', at: ['#tools', '#toolBtn'],
    text: ['Paint, move, erase, draw shapes, fill areas, lay paths and water, select areas and track planting. Hover a tool to see what it does.',
      'Choose a tool here. Long-press a flower on the grid to see details, and use two fingers to move and zoom.']
  },
  {
    title: 'Undo and zoom', at: ['#undo'],
    text: ['Undo and redo sit in the toolbar. Zoom and "Fit grid" are in the top bar.',
      'Undo any change here. Pinch with two fingers to zoom.']
  },
  {
    title: 'Gradient, breeding, grid info', at: ['#right .side-head', '.side-toggle[data-side=right]', '#panelBtn'],
    text: 'Build colour gradients, see what you can breed and count the flowers on this grid.'
  },
  {
    title: 'Garden menu', at: ['#mainMenu .drop-btn', '#menuBtn'],
    text: 'New gardens, grid size, import and export. You can start this tour again here.'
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
  $('tourCount').textContent = `${i + 1} of ${TOUR_STEPS.length}`;
  $('tourTitle').textContent = step.title;
  $('tourText').textContent = Array.isArray(step.text) ? step.text[phone.matches ? 1 : 0] : step.text;
  $('tourBack').disabled = i === 0;
  $('tourNext').textContent = last ? 'Done' : 'Next';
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
