/*
 * Grid renderer.
 *
 * The board is cut into tiles of TILE x TILE cells, each with its own small canvas. Only tiles
 * near the visible part exist, so scrolling is native and costs nothing, and a change redraws
 * only the tiles whose content differs from what they already show. Flowers are pre-rendered
 * once as sprites and copied from there.
 */
import { $ } from '../core/dom.js';
import { arr, owned, state } from '../core/state.js';
import { coarse, ui } from '../core/ui.js';
import { BY_ID, RARITIES } from '../data/flowers.js';
import { footprint } from '../core/shapes.js';
import { fillValue, isStroke, keepsFlower, material, shapeAt } from '../features/editing.js';
import { colorOf } from '../colour/colour.js';
import { theme } from '../colour/theme.js';
import { breedingPairs, drawFlowerCell, drawGroundCell } from './draw.js';
import { contentAt, renderPlantBar } from '../features/planting.js';
import { inArea, regionAt } from '../core/region.js';
import { GROUNDS, groundAt, groundCells } from '../core/ground.js';
import { t } from '../core/i18n.js';

export const AXIS = 18;
const TILE = 8;
/* Sprite sizes in device pixels. The next larger one is scaled down to the cell. */
const SPRITE_SIZES = [24, 32, 48, 64, 96, 128, 192];

export const board = $('grid');
const stage = $('stage');
export const cellKey = c => c.x + ',' + c.y;
export const rectOf = (p, q) => ({ x: Math.min(p.x, q.x), y: Math.min(p.y, q.y), w: Math.abs(p.x - q.x) + 1, h: Math.abs(p.y - q.y) + 1 });
export const inRect = (c, r) => r && c.x >= r.x && c.y >= r.y && c.x < r.x + r.w && c.y < r.y + r.h;

/* ---------------- Sprites ---------------- */
const sprites = new Map();
function sprite(id, size) {
  const f = BY_ID.get(id), key = `${id}|${owned.has(id)}|${colorOf(f)}|${size}|${theme.key}`;
  let canvas = sprites.get(key);
  if (!canvas) {
    if (sprites.size > 900) sprites.clear();
    canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    drawFlowerCell(canvas.getContext('2d'), f, 0, 0, size);
    sprites.set(key, canvas);
  }
  return canvas;
}

/* ---------------- Blooming ---------------- */
/*
 * Freshly planted flowers grow into their cell. Their age counts the frames that were shown, not the
 * time since planting: a busy moment (a large grid, the panels catching up) then holds the bloom
 * instead of skipping over it.
 */
const blooms = new Map();
const BLOOM_MS = 170;
/* The most one frame moves a bloom on: two frames at 60 Hz. */
const STEP_MS = 34;
const still = window.matchMedia('(prefers-reduced-motion: reduce)');
export function bloom(key) { if (!still.matches) blooms.set(key, { age: 0, shown: null }); }
function advanceBlooms(now) {
  for (const b of blooms.values()) {
    if (b.shown !== null) b.age += Math.min(now - b.shown, STEP_MS);
    b.shown = now;
  }
}
/* Size of the flower in a cell, slightly past full before it settles. */
function grown(key) {
  const b = blooms.get(key);
  if (!b) return 1;
  const t = b.age / BLOOM_MS;
  if (t >= 1) { blooms.delete(key); return 1; }
  const u = t - 1;
  return .3 + .7 * (1 + 2.7 * u * u * u + 1.7 * u * u);
}

/* ---------------- What has to be shown ---------------- */
function buildScene() {
  const a = arr(), s = ui.cell, dpr = Math.min(window.devicePixelRatio || 1, 3);
  const size = SPRITE_SIZES.find(n => n >= s * dpr * .95) || SPRITE_SIZES[SPRITE_SIZES.length - 1];
  const grounds = Object.entries(GROUNDS).map(([kind, { list }]) => [kind, new Set(a[list])]);
  const scene = {
    a, s, dpr, size, grounds, highlight: ui.highlight, planting: ui.tool === 'plant',
    /* Anything that changes how a flower looks without changing the cells. */
    skin: [...owned].join() + JSON.stringify(state.colors) + theme.key,
    outlines: [], ghost: new Map()
  };
  const outline = (r, color, dash) => scene.outlines.push({ x: r.x, y: r.y, w: r.w, h: r.h, mask: r.mask, color, dash });
  const single = (c, color, dash) => outline({ x: c.x, y: c.y, w: 1, h: 1 }, color, dash);

  if ($('showPairs').checked) for (const p of breedingPairs(a)) outline(rectOf(p, { x: p.nx, y: p.ny }), theme.pair);
  if (ui.area) outline(ui.area, theme.accentText, [6, 4]);
  const drag = ui.drag;
  if (drag && drag.kind === 'move' && ui.hover) {
    const dx = ui.hover.x - drag.from.x, dy = ui.hover.y - drag.from.y;
    for (const [key, id] of drag.items) {
      const [x, y] = key.split(',').map(Number);
      scene.ghost.set((x + dx) + ',' + (y + dy), { id, alpha: .65 });
    }
  }
  if (ui.lifted) for (const [key] of ui.lifted.items) {
    const [x, y] = key.split(',').map(Number);
    single({ x, y }, theme.select, [4, 3]);
  }
  if (ui.pasting && ui.hover) {
    const at = ui.hover, block = ui.stamp;
    for (const [kind, { list }] of Object.entries(GROUNDS)) for (const key of block[list]) {
      const [x, y] = key.split(',').map(Number);
      scene.ghost.set((at.x + x) + ',' + (at.y + y), { id: kind, alpha: .75 });
    }
    for (const [key, id] of Object.entries(block.cells)) {
      const [x, y] = key.split(',').map(Number);
      scene.ghost.set((at.x + x) + ',' + (at.y + y), { id, alpha: .75 });
    }
    outline({ x: at.x, y: at.y, w: Math.min(block.w, a.w - at.x), h: Math.min(block.h, a.h - at.y), mask: block.mask }, theme.select, [6, 4]);
  }
  if (ui.inspect) single(ui.inspect, theme.select);
  /* The brush outline shows what a click will cover. */
  const brush = drag && isStroke(drag.kind) ? drag.kind : ui.tool;
  if (ui.hover && !ui.pasting && ui.tool !== 'fill') {
    const cells = ui.size[brush] > 1 ? footprint(ui.hover, ui.size[brush], a) : [ui.hover];
    outline(rectOf(cells[0], cells[cells.length - 1]), theme.text);
  }
  /* Fill shows the area it would change; a marked gradient area stays outlined. */
  scene.region = ui.region;
  if (ui.tool === 'fill' && ui.hover && !ui.pasting && (!drag || drag.kind === 'fill')) {
    scene.region = regionAt(a, ui.hover);
    const what = fillValue();
    if (!ui.fillGradient && what !== 'erase') for (const key of scene.region) scene.ghost.set(key, { id: what, alpha: .75 });
  }
  if (drag && drag.kind === 'shape') {
    const { r, cells } = shapeAt(drag);
    for (const c of cells) if (!keepsFlower(a, c, material())) scene.ghost.set(c.x + ',' + c.y, { id: material(), alpha: .75 });
    outline(r, theme.select, [4, 3]);
  }
  if (ui.cursor && ui.keys && document.activeElement === board) single(ui.cursor, theme.select, [3, 2]);
  return scene;
}

/* ---------------- Tiles ---------------- */
const tiles = new Map();

const outlinesIn = (scene, x0, y0, x1, y1) => scene.outlines.filter(r => r.x < x1 && r.y < y1 && r.x + r.w > x0 && r.y + r.h > y0);

/* Which of the eight neighbours match: ground shapes depend on them. */
const around = (has, x, y) => [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]
  .map(([dx, dy]) => +has((x + dx) + ',' + (y + dy))).join('');

/* A short description of everything a tile shows. Unchanged description, unchanged picture. */
function signature(scene, x0, y0, x1, y1) {
  const { a, grounds, ghost, planting } = scene;
  let text = `${scene.s}|${scene.dpr}|${scene.highlight}|${planting}|${scene.skin}|${x1},${y1}|`;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const key = x + ',' + y;
    text += a.cells[key] || '';
    if (blooms.has(key)) text += 'b' + grown(key).toFixed(2);
    for (const [kind, set] of grounds) if (set.has(key)) text += kind + around(k => set.has(k), x, y);
    if (planting && a.planted[key]) text += a.planted[key] === contentAt(a, key) ? '*' : '';
    if (scene.region?.has(key)) text += 'r' + around(k => scene.region.has(k), x, y);
    const g = ghost.size && ghost.get(key);
    if (g) text += '~' + g.id + g.alpha;
    if (g && Object.hasOwn(GROUNDS, g.id)) text += around(k => ghost.get(k)?.id === g.id, x, y);
    text += ';';
  }
  for (const r of outlinesIn(scene, x0, y0, x1, y1)) {
    text += `[${r.x},${r.y},${r.w},${r.h},${r.color},${r.dash}]`;
    /* The neighbouring cells count too: they decide where the edge of a shape runs. */
    if (r.mask) for (let y = y0 - 1; y <= y1; y++) for (let x = x0 - 1; x <= x1; x++) text += +inArea({ x, y }, r);
  }
  return text;
}

function drawTile(tile, scene, x0, y0, x1, y1) {
  const { a, s, grounds, planting, ghost } = scene, g = tile.ctx;
  const width = (x1 - x0) * s + 1, height = (y1 - y0) * s + 1;
  const pw = Math.round(width * scene.dpr), ph = Math.round(height * scene.dpr);
  if (tile.el.width !== pw || tile.el.height !== ph) {
    tile.el.width = pw; tile.el.height = ph;
    tile.el.style.width = width + 'px'; tile.el.style.height = height + 'px';
  }
  g.setTransform(scene.dpr, 0, 0, scene.dpr, -x0 * s * scene.dpr, -y0 * s * scene.dpr);
  g.globalAlpha = 1;
  g.fillStyle = theme.cell;
  g.fillRect(x0 * s, y0 * s, width, height);
  g.fillStyle = theme.gridline;
  for (let x = x0; x <= x1; x++) g.fillRect(x * s, y0 * s, 1, height);
  for (let y = y0; y <= y1; y++) g.fillRect(x0 * s, y * s, width, 1);

  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const key = x + ',' + y, id = a.cells[key];
    for (const [kind, set] of grounds) if (set.has(key)) drawGroundCell(g, kind, set, x, y, x * s, y * s, s);
    if (id) {
      g.globalAlpha = scene.highlight && id !== scene.highlight ? .18 : 1;
      const size = s * grown(key), pad = (s - size) / 2;
      g.drawImage(sprite(id, scene.size), x * s + pad, y * s + pad, size, size);
      g.globalAlpha = 1;
    }
    /* Planted cells step back and get a tick, so what is still missing stands out. */
    if (planting && a.planted[key] && a.planted[key] === contentAt(a, key)) drawTick(g, x * s, y * s, s);
  }

  const ghosted = new Map(Object.keys(GROUNDS).map(kind => [kind, new Set([...ghost].filter(([, item]) => item.id === kind).map(([key]) => key))]));
  if (ghost.size) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const item = ghost.get(x + ',' + y);
    if (!item) continue;
    g.globalAlpha = item.alpha;
    if (ghosted.has(item.id)) drawGroundCell(g, item.id, ghosted.get(item.id), x, y, x * s, y * s, s);
    else g.drawImage(sprite(item.id, scene.size), x * s, y * s, s, s);
    g.globalAlpha = 1;
  }

  if (scene.region) {
    g.fillStyle = theme.accent;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      if (!scene.region.has(x + ',' + y)) continue;
      /* One bar for every side that borders a cell outside the area. */
      const px = x * s, py = y * s, out = (dx, dy) => !scene.region.has((x + dx) + ',' + (y + dy));
      if (out(0, -1)) g.fillRect(px, py, s, 2);
      if (out(0, 1)) g.fillRect(px, py + s - 2, s, 2);
      if (out(-1, 0)) g.fillRect(px, py, 2, s);
      if (out(1, 0)) g.fillRect(px + s - 2, py, 2, s);
    }
  }

  for (const r of outlinesIn(scene, x0, y0, x1, y1)) {
    g.strokeStyle = r.color; g.lineWidth = 2;
    g.setLineDash(r.dash || []);
    if (!r.mask) { g.strokeRect(r.x * s + 1, r.y * s + 1, r.w * s - 2, r.h * s - 2); continue; }
    g.beginPath();
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      if (!inArea({ x, y }, r)) continue;
      /* One line for every side that borders a cell outside the shape. */
      const side = (dx, dy, px, py, qx, qy) => {
        if (inArea({ x: x + dx, y: y + dy }, r)) return;
        g.moveTo(x * s + px, y * s + py); g.lineTo(x * s + qx, y * s + qy);
      };
      side(0, -1, 0, 1, s, 1); side(0, 1, 0, s - 1, s, s - 1);
      side(-1, 0, 1, 0, 1, s); side(1, 0, s - 1, 0, s - 1, s);
    }
    g.stroke();
  }
  g.setLineDash([]);
}

function drawTick(g, px, py, s) {
  g.fillStyle = theme.veil;
  g.fillRect(px + 1, py + 1, s - 1, s - 1);
  g.beginPath();
  g.moveTo(px + s * .24, py + s * .53); g.lineTo(px + s * .43, py + s * .72); g.lineTo(px + s * .77, py + s * .31);
  g.strokeStyle = theme.accent;
  g.lineWidth = Math.max(2, s * .11);
  g.lineCap = g.lineJoin = 'round';
  g.stroke();
}

/* Tiles that intersect the visible part of the board, plus a margin for smooth scrolling. */
function visibleRange(a, s) {
  const view = stage.getBoundingClientRect(), box = board.getBoundingClientRect();
  const margin = TILE * s / 2;
  const left = view.left - box.left - AXIS - margin, top = view.top - box.top - AXIS - margin;
  const right = left + (view.width || window.innerWidth) + 2 * margin, bottom = top + (view.height || window.innerHeight) + 2 * margin;
  const clamp = (v, max) => Math.max(0, Math.min(max, v));
  const span = TILE * s, lastX = Math.ceil(a.w / TILE) - 1, lastY = Math.ceil(a.h / TILE) - 1;
  return {
    x0: clamp(Math.floor(left / span), lastX), x1: clamp(Math.floor(right / span), lastX),
    y0: clamp(Math.floor(top / span), lastY), y1: clamp(Math.floor(bottom / span), lastY)
  };
}

function updateTiles(scene) {
  const { a, s } = scene, range = visibleRange(a, s), wanted = new Set();
  for (let ty = range.y0; ty <= range.y1; ty++) for (let tx = range.x0; tx <= range.x1; tx++) {
    const id = tx + ':' + ty;
    wanted.add(id);
    let tile = tiles.get(id);
    if (!tile) {
      const el = document.createElement('canvas');
      el.className = 'tile';
      tile = { el, ctx: el.getContext('2d'), sig: '' };
      tiles.set(id, tile);
      board.append(el);
    }
    const x0 = tx * TILE, y0 = ty * TILE, x1 = Math.min(a.w, x0 + TILE), y1 = Math.min(a.h, y0 + TILE);
    const sig = signature(scene, x0, y0, x1, y1);
    if (tile.sig === sig) continue;
    tile.el.style.left = AXIS + x0 * s + 'px';
    tile.el.style.top = AXIS + y0 * s + 'px';
    drawTile(tile, scene, x0, y0, x1, y1);
    tile.sig = sig;
  }
  for (const [id, tile] of tiles) if (!wanted.has(id)) { tile.el.width = 0; tile.el.remove(); tiles.delete(id); }
}

/* ---------------- Coordinates along the top and left edge ---------------- */
const axisX = document.createElement('canvas'), axisY = document.createElement('canvas');
axisX.className = 'axis axis-x';
axisY.className = 'axis axis-y';
/* Covers the point where the two axes meet, in both scroll directions. */
const corner = document.createElement('div');
corner.className = 'axis axis-corner';
board.append(axisX, corner, axisY);
let axisSig = '';

function updateAxes({ a, s, dpr }) {
  const sig = [a.w, a.h, s, dpr, theme.key].join();
  if (sig === axisSig) return;
  axisSig = sig;
  const draw = (canvas, width, height, count, place) => {
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px'; canvas.style.height = height + 'px';
    const g = canvas.getContext('2d');
    g.scale(dpr, dpr);
    g.fillStyle = theme.bg;
    g.fillRect(0, 0, width, height);
    g.fillStyle = theme.muted;
    g.font = '10px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const every = s < 18 ? 5 : 1;
    for (let i = 0; i < count; i += every) g.fillText(i + 1, ...place(AXIS + i * s + s / 2));
  };
  draw(axisX, AXIS + a.w * s + 1, AXIS, a.w, p => [p, AXIS / 2]);
  draw(axisY, AXIS, AXIS + a.h * s + 1, a.h, p => [AXIS / 2, p]);
  /* The left axis is pulled up so that it starts at the top, next to the top axis. */
  corner.style.marginTop = axisY.style.marginTop = -AXIS + 'px';
}

/* ---------------- Public ---------------- */
export function renderGrid() {
  /* Blooms outside the visible tiles are never drawn, so they expire here. */
  for (const key of [...blooms.keys()]) grown(key);
  const scene = buildScene(), { a, s } = scene;
  board.style.width = a.w * s + AXIS + 1 + 'px';
  board.style.height = a.h * s + AXIS + 1 + 'px';
  updateAxes(scene);
  updateTiles(scene);
  if (blooms.size) scheduleRender();
  renderAreaBar();
  renderEmptyHint(a);
  $('pasteBar').hidden = !ui.pasting;
  if (ui.pasting) $('pasteBar').firstElementChild.textContent = ui.stamp.label ? t('paste.barPair', { label: ui.stamp.label }) : t('paste.bar', { w: ui.stamp.w, h: ui.stamp.h });
  renderPlantBar();
}

let frame = 0;
export function scheduleRender() { if (!frame) frame = requestAnimationFrame(now => { frame = 0; advanceBlooms(now); renderGrid(); }); }

export function initRenderer() {
  stage.addEventListener('scroll', scheduleRender, { passive: true });
  new ResizeObserver(scheduleRender).observe(stage);
}

/* Tells someone with an empty bed how to start. */
function renderEmptyHint(a) {
  const show = !Object.keys(a.cells).length && !groundCells(a).length && !ui.drag && !ui.pasting;
  $('emptyHint').hidden = !show;
  if (show) $('emptyHint').textContent = t(coarse.matches ? 'empty.tap' : 'empty.click');
}

export function renderAreaBar() {
  const r = ui.area, show = Boolean(r) && !ui.drag && !ui.inspect && !ui.pasting && ui.tool !== 'plant' && ui.tool !== 'ground';
  $('areaBar').hidden = !show;
  if (show) $('areaBar').firstElementChild.textContent = `${r.w}x${r.h}`;
}
/* Small label above the finger or pointer, so the covered cell can still be read. */
export function showCallout(c, x, y) {
  const box = $('callout');
  if (!c) return void (box.hidden = true);
  const a = arr(), id = a.cells[cellKey(c)], chip = box.firstElementChild;
  chip.hidden = !id;
  if (id) chip.style.backgroundColor = colorOf(BY_ID.get(id));
  const what = id ? BY_ID.get(id).name + (owned.has(id) ? '' : t('common.unownedMark')) : GROUNDS[groundAt(a, cellKey(c))]?.label || t('cell.emptyShort');
  const done = ui.tool === 'plant' && a.planted[cellKey(c)] && a.planted[cellKey(c)] === contentAt(a, cellKey(c));
  box.lastElementChild.textContent = `${what}  ${c.x + 1},${c.y + 1}${done ? '  ' + t('cell.planted') : ''}`;
  if (id) box.lastElementChild.textContent += `  ${RARITIES[BY_ID.get(id).rarity]}`;
  if (ui.drag && ui.drag.kind === 'shape') {
    const { r } = shapeAt(ui.drag);
    chip.hidden = true;
    box.lastElementChild.textContent = `${r.w} x ${r.h}`;
  }
  box.hidden = false;
  const w = box.offsetWidth, h = box.offsetHeight;
  box.style.left = Math.min(window.innerWidth - w - 6, Math.max(6, x - w / 2)) + 'px';
  box.style.top = (y - h - 56 > 6 ? y - h - 56 : y + 56) + 'px';
}
