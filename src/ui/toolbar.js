import { $, el } from '../core/dom.js';
import { MAX_SIDE, arr, newArrangement, owned, save, state, uid } from '../core/state.js';
import { edit, hist, step, undoStacks } from '../core/history.js';
import { phone, ui } from '../core/ui.js';
import { closeInspect, renderInspect } from '../features/inspect.js';
import { AXIS, renderGrid, showCallout } from '../grid/renderer.js';
import { addStop, fillBlendSelects, renderOrganiser, renderTally, viaSelects } from './organiser.js';
import { renderBrushChip, renderDetail, renderList, setOwned, shownFlowers } from './collection.js';
import { closeSheet, openSheet } from './layout.js';
import { renderBreeding } from './breeding.js';
import { closeTools, showPanel } from './shell.js';
import { icon } from './svg.js';
import { renderToolOptions } from './tool-options.js';
import { ask, toast } from './dialogs.js';
import { SPECIES, speciesName } from '../data/flowers.js';
import { eraseAt, material, place } from '../features/editing.js';
import { copyArea, endPaste, mirrorArea, startPaste, turned } from '../features/clipboard.js';
import { planted } from '../features/planting.js';
import { GROUNDS, groundCells } from '../core/ground.js';
import { t } from '../core/i18n.js';

export function renderArrangements() {
  $('arrSelect').replaceChildren(...state.arrangements.map(a => el('option', { value: a.id, textContent: a.name })));
  $('arrSelect').value = state.current;
  $('gridW').value = arr().w;
  $('gridH').value = arr().h;
}
export function renderButtons() {
  $('undo').disabled = !hist().undo.length;
  $('redo').disabled = !hist().redo.length;
}
export const HINTS = {
  inspect: t('hint.inspect'),
  shape: t('hint.shape'),
  paint: t('hint.paint'),
  move: t('hint.move'),
  erase: t('hint.erase'),
  ground: t('hint.ground'),
  fill: t('hint.fill'),
  area: t('hint.area'),
  plant: t('hint.plant')
};
/* The status line only describes the cell under the pointer; the hints live in the dock tooltips. */
export const toolHint = () => '';
export function setTool(tool) {
  if (ui.tool !== tool) { closeInspect(); ui.lifted = null; showCallout(null); }
  ui.pasting = false;
  ui.tool = tool;
  if (tool !== 'fill') ui.region = null;
  /* Shape and Fill follow what was chosen last: the flower brush or the ground. */
  if (tool === 'paint') ui.material = ui.fillWith = 'flower';
  if (tool === 'ground') ui.material = ui.fillWith = ui.ground;
  for (const b of $('tools').children) {
    b.classList.toggle('on', b.dataset.tool === tool);
    b.setAttribute('aria-pressed', b.dataset.tool === tool);
  }
  renderToolOptions();
  renderToolButton();
  renderBrushChip();
  $('status').textContent = toolHint();
  renderGrid(); renderTally();
}
/* Phones show only the current tool; the others are in its menu. */
function renderToolButton() {
  const name = $('tools').querySelector(`[data-tool=${ui.tool}] .lbl`).textContent;
  $('toolBtn').replaceChildren(icon(ui.tool), el('span', { className: 'lbl', textContent: name }), icon('caret'));
  $('toolBtn').setAttribute('aria-label', t('tool.label', { name }));
}
export function renderAll() {
  renderArrangements(); renderList(); renderDetail(); renderGrid(); renderOrganiser(); renderTally(); renderButtons();
  renderBreeding(); renderBrushChip(); renderInspect();
}
export function switchTo(id) {
  state.current = id;
  ui.area = ui.region = ui.cursor = ui.hover = ui.inspect = ui.highlight = ui.lifted = null;
  ui.pasting = false;
  save(); renderAll();
}
export function uniqueName(base) {
  const names = new Set(state.arrangements.map(a => a.name));
  let name = base, i = 2;
  while (names.has(name)) name = `${base} ${i++}`;
  return name;
}
export const zoom = size => { ui.cell = Math.min(72, Math.max(10, Math.round(size))); renderGrid(); };
export function zoomToFit(whole) {
  const stage = $('stage'), a = arr(), pad = getComputedStyle($('gridWrap'));
  const across = parseFloat(pad.paddingLeft) + parseFloat(pad.paddingRight);
  const down = parseFloat(pad.paddingTop) + parseFloat(pad.paddingBottom);
  const fit = Math.min(56, (stage.clientWidth - across - AXIS) / a.w, (stage.clientHeight - down - AXIS) / a.h) - .5;
  /* On a phone keep cells big enough to hit; "Fit" can still show the whole grid. */
  zoom(phone.matches && !whole ? Math.max(30, fit) : fit);
}
export const eachInArea = fn => edit(a => {
  const r = ui.area;
  for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) fn(a, { x, y });
});

export function initToolbar() {
  $('arrSelect').onchange = e => switchTo(e.target.value);
  $('arrNew').onclick = async () => {
    closeSheet();
    const name = await ask(t('garden.newPrompt'), uniqueName(t('garden.newName')));
    if (name === null) return;
    const a = newArrangement(name.trim().slice(0, 60) || uniqueName(t('garden.newName')), arr().w, arr().h);
    state.arrangements.push(a);
    switchTo(a.id);
    zoomToFit(false);
  };
  $('arrRename').onclick = async () => {
    closeSheet();
    const name = await ask(t('garden.renamePrompt'), arr().name);
    if (name === null || !name.trim()) return;
    arr().name = name.trim().slice(0, 60);
    save(); renderArrangements();
  };
  $('arrCopy').onclick = () => {
    const copy = JSON.parse(JSON.stringify(arr()));
    copy.id = uid();
    copy.name = uniqueName(t('garden.copyName', { name: arr().name })).slice(0, 60);
    state.arrangements.push(copy);
    switchTo(copy.id);
    closeSheet();
  };
  $('arrDelete').onclick = async () => {
    closeSheet();
    if (!await ask(t('garden.deleteConfirm', { name: arr().name }))) return;
    undoStacks.delete(state.current);
    state.arrangements = state.arrangements.filter(a => a.id !== state.current);
    if (!state.arrangements.length) state.arrangements.push(newArrangement(t('state.myGarden')));
    switchTo(state.arrangements[0].id);
  };
  $('resize').onclick = async () => {
    const w = Math.round(Number($('gridW').value)), h = Math.round(Number($('gridH').value));
    if (!(w >= 1 && h >= 1 && w <= MAX_SIDE && h <= MAX_SIDE)) return toast(t('grid.sizeLimits', { max: MAX_SIDE }));
    const inside = k => { const [x, y] = k.split(',').map(Number); return x < w && y < h; };
    const lost = Object.keys(arr().cells).filter(k => !inside(k)).length + groundCells(arr()).filter(k => !inside(k)).length;
    if (lost) closeSheet();
    if (lost && !await ask(t('grid.cellsLost', { n: lost }))) return renderArrangements();
    ui.area = ui.region = ui.cursor = null;
    edit(a => {
      a.w = w; a.h = h;
      for (const k of Object.keys(a.cells)) if (!inside(k)) delete a.cells[k];
      for (const { list } of Object.values(GROUNDS)) a[list] = a[list].filter(inside);
    });
    ui.inspect = ui.highlight = ui.lifted = null;
    renderInspect();
    closeSheet();
    zoomToFit(false);
  };
  $('arrSelect').addEventListener('change', () => zoomToFit(false));
  for (const b of $('tools').children) {
    const hint = HINTS[b.dataset.tool].replace(/^[^:]+: /, '');
    b.dataset.tip = `${b.querySelector('.lbl').textContent} (${b.dataset.key})\n${hint[0].toUpperCase()}${hint.slice(1)}`;
    b.onclick = e => { if (e.detail) b.blur(); closeTools(); setTool(b.dataset.tool); };
  }
  $('undo').onclick = () => step('undo', 'redo');
  $('redo').onclick = () => step('redo', 'undo');
  $('clear').onclick = () => { closeSheet(); if (edit(a => { a.cells = {}; a.paths = []; a.water = []; })) toast(t('grid.cleared'), t('common.undo'), () => step('undo', 'redo')); };
  $('clearGround').onclick = () => edit(a => { a[GROUNDS[ui.ground].list] = []; });
  $('zoomIn').onclick = () => zoom(ui.cell * 1.2);
  $('zoomOut').onclick = () => zoom(ui.cell / 1.2);
  $('zoomFit').onclick = () => { closeSheet(); zoomToFit(true); };
  $('showPairs').onchange = renderGrid;
  $('search').oninput = renderList;
  $('filterOwned').onchange = renderList;
  $('ownShown').onclick = () => setOwned(shownFlowers().map(f => f.id), true);
  $('unownShown').onclick = async () => {
    const ids = shownFlowers().map(f => f.id).filter(id => owned.has(id));
    if (ids.length > 5 && !await ask(t('atlas.confirmUnown', { n: ids.length }))) return;
    setOwned(ids, false);
  };
  for (const id of ['orgSource', 'orgOwnedAll', 'orgSort', 'orgMode', 'orgPattern', 'orgFill', 'orgOverflow', 'blendStart', 'blendEnd']) $(id).onchange = renderOrganiser;
  $('blendVariety').oninput = renderOrganiser;
  $('orgOwned').onchange = () => { fillBlendSelects(); renderOrganiser(); };
  $('blendAddStop').onclick = addStop;
  $('restoreAll').onclick = () => { ui.excluded.clear(); renderOrganiser(); };
  $('blendSwap').onclick = () => {
    /* The stops are passed in the opposite order as well. */
    const vias = viaSelects(), values = vias.map(x => x.value).reverse();
    vias.forEach((box, i) => { box.value = values[i]; });
    const a = $('blendStart').value;
    $('blendStart').value = $('blendEnd').value;
    $('blendEnd').value = a;
    renderOrganiser();
  };
  $('orgSelect').onclick = () => {
    ui.area = null;
    ui.returnToGradient = phone.matches;
    closeSheet(); setTool('area'); renderOrganiser();
    toast(t('gradient.dragToSelect'));
  };
  $('orgWhole').onclick = () => { ui.area = ui.region = null; renderGrid(); renderOrganiser(); };
  $('filterSpecies').append(...SPECIES.map(name => el('option', { value: name, textContent: speciesName(name) })));
  $('filterSpecies').onchange = () => { renderList(); $('list').scrollTop = 0; };
  $('areaGradient').onclick = () => {
    renderOrganiser();
    if (phone.matches) openSheet('gradient');
    else showPanel('gradient');
  };
  $('areaFill').onclick = () => eachInArea((a, c) => place(a, c, material()));
  $('areaErase').onclick = () => eachInArea(eraseAt);
  $('areaNone').onclick = () => { ui.area = null; renderGrid(); renderOrganiser(); };
  $('areaCopy').onclick = copyArea;
  $('pasteBtn').onclick = () => startPaste();
  $('areaMirrorRight').onclick = () => mirrorArea(false);
  $('areaMirrorDown').onclick = () => mirrorArea(true);
  for (const [id, how] of [['turnH', 'h'], ['turnV', 'v'], ['turnR', 'r']]) $(id).onclick = () => {
    const next = { ...turned(ui.stamp, how), label: ui.stamp.label };
    /* Turning the clipboard sticks; turning a breeding pair leaves the clipboard alone. */
    if (ui.stamp === ui.clip) ui.clip = next;
    ui.stamp = next;
    renderGrid();
  };
  $('pasteDone').onclick = endPaste;
  $('plantReset').onclick = () => {
    const a = arr(), before = a.planted;
    if (!Object.keys(before).length) return;
    a.planted = {};
    planted();
    toast(t('planting.cleared'), t('common.undo'), () => { a.planted = before; planted(); });
  };
}
