import { colorOf } from '../colour/colour.js';
import { renderToolOptions } from './tool-options.js';
import { drawGlyph } from '../grid/draw.js';
import { owned, save, state } from '../core/state.js';
import { $, el } from '../core/dom.js';
import { BY_ID, FLOWERS, RARITIES, RARITY_KEYS, speciesName } from '../data/flowers.js';
import { gem, rarityTag } from './icons.js';
import { recipeNodes } from './recipe.js';
import { coarse, ui } from '../core/ui.js';
import { fillBlendSelects, renderOrganiser } from './organiser.js';
import { closeInspect } from '../features/inspect.js';
import { closeSheet } from './layout.js';
import { renderAll, setTool } from './toolbar.js';
import { sortFlowers } from '../core/sort.js';
import { prefs, savePrefs } from './shell.js';
import { GROUNDS } from '../core/ground.js';
import { t } from '../core/i18n.js';

export const glyphCache = new Map();
export function glyphURL(f) {
  const key = f.id + colorOf(f);
  if (!glyphCache.has(key)) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    drawGlyph(c.getContext('2d'), f, 32, 32, 28, false);
    glyphCache.set(key, c.toDataURL());
  }
  return glyphCache.get(key);
}
export const breedable = f => !owned.has(f.id) && f.parents.some(([a, b]) => owned.has(a) && owned.has(b));
export function shownFlowers() {
  const q = $('search').value.trim().toLowerCase(), mode = $('filterOwned').value;
  const species = $('filterSpecies').value;
  return FLOWERS.filter(f => (!q || f.name.toLowerCase().includes(q) || f.english.toLowerCase().includes(q)) && (!species || f.species === species) &&
    (mode === 'all' || (mode === 'owned' && owned.has(f.id)) || (mode === 'unowned' && !owned.has(f.id)) || (mode === 'breedable' && breedable(f))));
}
const justOwned = new Set();
function toggleGroup(by, group) {
  const list = $('list'), closed = prefs.collapsed[by];
  prefs.collapsed[by] = closed.includes(group) ? closed.filter(g => g !== group) : [...closed, group];
  savePrefs(); renderList();
  const button = [...list.querySelectorAll('.fold')].find(b => b.dataset.group === group);
  if (!button) return;
  /* A heading stuck to the top may belong further up: scroll back to it, so the view does not jump. */
  const head = button.parentElement;
  head.style.position = 'static';
  const above = list.getBoundingClientRect().top - head.getBoundingClientRect().top;
  head.style.position = '';
  if (above > 0) list.scrollTop -= above;
  button.focus({ preventScroll: true });
}
export function renderList() {
  const list = $('list'), top = list.scrollTop, nodes = [];
  const by = prefs.atlasSort;
  /* Sorted by name the list has no headings. */
  const groupOf = by === 'species' ? f => f.species : by === 'rarity' ? f => RARITY_KEYS[f.rarity] : () => null;
  /* A search or filter shows every match, whatever is folded. */
  const filtering = Boolean($('search').value.trim() || $('filterSpecies').value) || $('filterOwned').value !== 'all';
  let group = null, folded = false;
  for (const f of sortFlowers(shownFlowers(), by)) {
    if (groupOf(f) !== group) {
      group = groupOf(f);
      const all = FLOWERS.filter(x => groupOf(x) === groupOf(f)), have = all.filter(x => owned.has(x.id)).length;
      folded = !filtering && Boolean(prefs.collapsed[by]?.includes(group));
      const name = group;
      const arrow = el('i', { className: 'arrow' });
      arrow.setAttribute('aria-hidden', 'true');
      const fold = el('button', { className: 'fold', disabled: filtering }, arrow, el('b', { textContent: by === 'species' ? speciesName(name) : RARITIES[RARITY_KEYS.indexOf(name)] }));
      fold.dataset.group = name;
      fold.setAttribute('aria-expanded', !folded);
      fold.onclick = () => toggleGroup(by, name);
      const toggle = el('button', { textContent: t('atlas.tick'), title: t('atlas.tickGroup') });
      toggle.onclick = () => {
        const every = all.every(x => ui.picked.has(x.id));
        all.forEach(x => every ? ui.picked.delete(x.id) : ui.picked.add(x.id));
        $('orgSource').value = 'picked';
        renderList(); renderOrganiser();
      };
      nodes.push(el('div', { className: 'species' }, fold, el('span', { textContent: `${have}/${all.length}` }), toggle));
    }
    if (folded) continue;
    const tick = el('input', { type: 'checkbox', checked: ui.picked.has(f.id), title: t('atlas.include') });
    tick.setAttribute('aria-label', t('atlas.tickName', { name: f.name }));
    tick.onclick = e => e.stopPropagation();
    tick.onchange = () => {
      tick.checked ? ui.picked.add(f.id) : ui.picked.delete(f.id);
      $('orgSource').value = 'picked';
      renderOrganiser();
    };
    const has = owned.has(f.id);
    const own = el('button', { className: 'own ' + (has ? 'yes' : 'no') + (justOwned.has(f.id) ? ' just' : ''), textContent: has ? t('common.owned') : t('common.unowned') });
    own.setAttribute('aria-pressed', has);
    own.onclick = e => { e.stopPropagation(); setOwned([f.id], !has); };
    const row = el('div', { className: 'flower' + (ui.brush === f.id ? ' brush' : ''), draggable: !coarse.matches },
      tick,
      gem(f.id),
      el('div', { className: 'name' }, by === 'species' ? f.color : f.name,el('small', {}, rarityTag(f.id), state.colors[f.id] ? t('atlas.customColour') : '')),
      own);
    row.dataset.id = f.id;
    row.title = `${f.name} ${colorOf(f)}`;
    row.onclick = () => { closeInspect(); pickFlower(f.id); closeSheet(); };
    row.ondragstart = e => { e.dataTransfer.setData('text/plain', f.id); e.dataTransfer.effectAllowed = 'copy'; };
    nodes.push(row);
  }
  if (!nodes.length) nodes.push(el('p', { className: 'hint pad', textContent: t('atlas.noMatch') }));
  list.replaceChildren(...nodes);
  list.scrollTop = top;
  $('filterToggle').classList.toggle('active', Boolean($('filterSpecies').value) || $('filterOwned').value !== 'all');
  justOwned.clear();
  $('ownedCount').textContent = t('atlas.ownedCount', { owned: owned.size, total: FLOWERS.length });
}
/* Tick boxes for the gradient only show while they are being used. */
export function setPicking(on) {
  document.body.classList.toggle('picking', on);
  $('pickToggle').classList.toggle('on', on);
}
export function setOwned(ids, value) {
  if (value && ids.length === 1) justOwned.add(ids[0]);
  ids.forEach(id => value ? owned.add(id) : owned.delete(id));
  save(); fillBlendSelects(); renderAll();
}
export function select(id) { ui.selected = id; renderDetail(); }
export function pickFlower(id) {
  ui.brush = id;
  /* Fill stays selected and switches to the picked flower. */
  if (ui.tool === 'fill') { ui.fillWith = ui.material = 'flower'; renderToolOptions(); renderGrid(); }
  else setTool('paint');
  select(id);
  for (const row of $('list').querySelectorAll('.flower')) row.classList.toggle('brush', row.dataset.id === id);
  renderBrushChip();
}
export function renderBrushChip() {
  const f = BY_ID.get(ui.brush), chip = $('brushChip');
  /* The chip shows what a Shape or Fill would place. */
  const material = ui.tool === 'fill' ? ui.fillWith : ui.material;
  const ground = material === 'erase' ? { label: t('common.erase') } : GROUNDS[material];
  chip.querySelector('img').hidden = Boolean(ground);
  if (ground) {
    chip.querySelector('.gem').className = 'gem ground-swatch ' + material;
    chip.title = chip.querySelector('.label').textContent = ground.label;
    chip.setAttribute('aria-label', material === 'erase' ? t('chip.erasing') : t('chip.placing', { what: t('cell.' + material) }));
    return;
  }
  chip.querySelector('img').src = glyphURL(f);
  chip.querySelector('.gem').className = 'gem q' + f.rarity + (owned.has(f.id) ? '' : ' unowned');
  chip.title = `${f.name} - ${RARITIES[f.rarity]}${owned.has(f.id) ? '' : t('common.unownedMark')}`;
  chip.setAttribute('aria-label', t('chip.current', { name: chip.title }));
  chip.querySelector('.label').textContent = f.name;
}
let chainOpen = false;
export function renderDetail() {
  const f = BY_ID.get(ui.selected), has = owned.has(f.id);
  const own = el('button', { textContent: has ? t('common.owned') : t('common.unowned'), className: 'own ' + (has ? 'yes' : 'no'), title: has ? t('detail.unmark') : t('common.markAsOwned') });
  own.setAttribute('aria-pressed', has);
  own.onclick = () => setOwned([f.id], !has);
  const color = el('input', { type: 'color', value: colorOf(f).toLowerCase(), title: t('detail.adjustColour', { color: colorOf(f) }) });
  color.setAttribute('aria-label', t('detail.colourOf', { name: f.name }));
  color.onchange = () => { state.colors[f.id] = color.value.toUpperCase(); save(); renderAll(); };
  const reset = el('button', { textContent: t('detail.resetColour'), className: 'quiet reset-colour', hidden: !state.colors[f.id] });
  reset.onclick = () => { delete state.colors[f.id]; save(); renderAll(); };
  /* The breeding chain is long, so here it stays folded until asked for. */
  const recipe = recipeNodes(f.id).map(node => {
    if (!node.classList.contains('chain')) return node;
    const [title, ...rest] = node.childNodes;
    const box = el('details', { className: 'chain', open: chainOpen }, el('summary', { textContent: title.textContent }), ...rest);
    box.ontoggle = () => { chainOpen = box.open; };
    return box;
  });
  $('detail').replaceChildren(
    el('div', { className: 'detail-head' }, gem(f.id, 'big'), el('div', {}, el('b', { textContent: f.name }), el('div', { className: 'hint' }, rarityTag(f.id))), color, own),
    reset, ...recipe);
  $('shotTarget').textContent = t('detail.target', { name: f.name });
}
