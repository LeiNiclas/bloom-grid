import { GROUNDS } from '../core/ground.js';
import { alpha, colorOf, oklab } from '../colour/colour.js';
import { theme } from '../colour/theme.js';
import { owned } from '../core/state.js';
import { BREEDING, BY_ID, PAIR_KEYS } from '../data/flowers.js';

export const TAU = Math.PI * 2;
export function petals(ctx, n, len, wid, pointed, rot = 0) {
  for (let i = 0; i < n; i++) {
    ctx.save();
    ctx.rotate(rot + i * TAU / n);
    ctx.beginPath();
    if (pointed) {
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(wid, -len * .55, 0, -len);
      ctx.quadraticCurveTo(-wid, -len * .55, 0, 0);
    } else {
      ctx.ellipse(0, -len * .55, wid * .5, len * .45, 0, 0, TAU);
    }
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}
export function disc(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke(); }
export function poly(ctx, pts) { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); ctx.stroke(); }
/* Shapes are drawn in a unit space with radius 1. `a` switches to the accent colour. */
export const SHAPES = {
  'Lily': (c, a) => { petals(c, 6, 1, .46, true); a(); disc(c, 0, 0, .2); },
  'King Protea': (c, a) => { petals(c, 14, 1, .3, true); a(); disc(c, 0, 0, .46); },
  'Bellflower': (c, a) => {
    c.beginPath(); c.moveTo(-.9, .55); c.bezierCurveTo(-.45, .3, -.75, -.9, 0, -.9); c.bezierCurveTo(.75, -.9, .45, .3, .9, .55);
    c.quadraticCurveTo(.45, .35, .3, .65); c.quadraticCurveTo(0, .4, -.3, .65); c.quadraticCurveTo(-.45, .35, -.9, .55); c.fill(); c.stroke();
    a(); disc(c, 0, .72, .17);
  },
  'Amaryllis': (c, a) => { petals(c, 3, 1, .9, true); petals(c, 3, .82, .62, true, Math.PI / 3); a(); disc(c, 0, 0, .18); },
  'Sunflower': (c, a) => { petals(c, 16, 1, .24, true); a(); disc(c, 0, 0, .5); },
  'Daisy': (c, a) => { petals(c, 9, 1, .42, false); a(); disc(c, 0, 0, .3); },
  'Mooncycle Rose': (c, a) => {
    disc(c, 0, 0, .92); a();
    c.lineWidth = .13; c.strokeStyle = c.fillStyle;
    for (const [r, s] of [[.64, .4], [.42, 3.4], [.2, 1.6]]) { c.beginPath(); c.arc(0, 0, r, s, s + 4.3); c.stroke(); }
  },
  'Dwarf Dahlia': (c, a) => { petals(c, 12, 1, .34, true); petals(c, 8, .66, .34, true, .26); a(); disc(c, 0, 0, .18); },
  'Stock': (c, a) => {
    const spots = [[0, -.66, .3], [-.3, -.22, .34], [.32, -.14, .34], [-.2, .34, .37], [.3, .45, .34]];
    for (const [x, y, r] of spots) disc(c, x, y, r);
    a(); for (const [x, y] of spots) disc(c, x, y, .09);
  },
  'Canna': (c, a) => { petals(c, 3, 1, 1.1, false); a(); petals(c, 1, .7, .3, true, Math.PI); },
  'Moss Rose': (c, a) => { petals(c, 5, 1, .98, false); a(); disc(c, 0, 0, .3); },
  'Agapanthus': (c, a) => {
    const spots = [[0, 0], [0, -.65], [.62, -.24], [.4, .52], [-.4, .52], [-.62, -.24]];
    for (const [x, y] of spots) { c.save(); c.translate(x, y); petals(c, 5, .4, .24, true); c.restore(); }
    a(); for (const [x, y] of spots) disc(c, x, y, .08);
  },
  'Winter Adonis': (c, a) => { petals(c, 8, 1, .66, false); a(); disc(c, 0, 0, .34); },
  'Petunia': (c, a) => {
    const pts = [];
    for (let i = 0; i < 5; i++) { const t = i * TAU / 5 - Math.PI / 2; pts.push([Math.cos(t), Math.sin(t)]); }
    c.beginPath(); c.moveTo(...pts[0]);
    for (let i = 0; i < 5; i++) { const t = (i + .5) * TAU / 5 - Math.PI / 2; c.quadraticCurveTo(Math.cos(t) * 1.12, Math.sin(t) * 1.12, ...pts[(i + 1) % 5]); }
    c.fill(); c.stroke();
    a(); poly(c, pts.map(([x, y]) => [x * .3, y * .3]));
  }
};
export function drawGlyph(ctx, f, cx, cy, r, hollow) {
  const hex = colorOf(f);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(r, r);
  ctx.lineJoin = 'round';
  ctx.lineWidth = hollow ? 1.5 / r : .9 / r;
  const faint = theme.scheme === 'light' ? .68 : .42;
  ctx.fillStyle = hollow ? alpha(hex, faint) : hex;
  /* On a dark theme a light rim keeps very dark flowers visible; on a light one a dark rim does the same for pale ones. */
  const dim = theme.scheme === 'dark' && oklab(hex)[0] < .45;
  ctx.strokeStyle = dim ? `rgba(255,255,255,${hollow ? .75 : .6})` : theme.scheme === 'light' ? 'rgba(0,0,0,.5)' : hollow ? hex : 'rgba(0,0,0,.45)';
  SHAPES[f.species](ctx, () => { ctx.fillStyle = hollow ? alpha(f.accent, faint) : f.accent; });
  ctx.restore();
}
/* Owned: solid, tinted tile. Unowned: faint dashed frame and see-through symbol. */
export function drawFlowerCell(ctx, f, x, y, s) {
  const has = owned.has(f.id), hex = colorOf(f), inset = Math.max(1, s * .04), box = s - inset * 2;
  ctx.save();
  if (has) {
    ctx.fillStyle = alpha(hex, .3);
    ctx.fillRect(x + inset, y + inset, box, box);
    ctx.strokeStyle = alpha(hex, .9);
    ctx.lineWidth = Math.max(1, s * .045);
    ctx.strokeRect(x + inset + ctx.lineWidth / 2, y + inset + ctx.lineWidth / 2, box - ctx.lineWidth, box - ctx.lineWidth);
    drawGlyph(ctx, f, x + s / 2, y + s / 2, s * .36, false);
  } else {
    drawGlyph(ctx, f, x + s / 2, y + s / 2, s * .3, true);
    ctx.strokeStyle = theme.frame;
    ctx.lineWidth = Math.max(1, s * .035);
    ctx.setLineDash([Math.max(3, s * .12), Math.max(2, s * .1)]);
    ctx.strokeRect(x + inset + 1, y + inset + 1, box - 2, box - 2);
  }
  ctx.restore();
}
/*
 * One cell of path or water. It reaches out to neighbours of the same kind, and fills a corner when
 * the whole 2x2 around that corner is the same kind, so blocks have no hole in the middle.
 */
export function drawGroundCell(ctx, kind, set, cx, cy, x, y, s) {
  const m = s * .2, has = (dx, dy) => set.has((cx + dx) + ',' + (cy + dy));
  /* Start and length of the near edge, the middle and the far edge. */
  const span = from => [[from, m + 1], [from + m, s - 2 * m], [from + s - m - 1, m + 1]];
  const xs = span(x), ys = span(y);
  ctx.fillStyle = theme[kind];
  ctx.beginPath();
  for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
    if ((dx && !has(dx, 0)) || (dy && !has(0, dy)) || (dx && dy && !has(dx, dy))) continue;
    const [left, width] = xs[dx + 1], [top, height] = ys[dy + 1];
    ctx.rect(left, top, width, height);
  }
  /* One fill for all parts, so a see-through preview has no darker seams. */
  ctx.fill();
}
/* Board shared by the screen canvas and the PNG export. */
export function drawBoard(ctx, a, ox, oy, s, highlight = null) {
  ctx.fillStyle = theme.cell;
  ctx.fillRect(ox, oy, a.w * s, a.h * s);
  ctx.strokeStyle = theme.gridline;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= a.w; x++) { ctx.moveTo(ox + x * s + .5, oy); ctx.lineTo(ox + x * s + .5, oy + a.h * s); }
  for (let y = 0; y <= a.h; y++) { ctx.moveTo(ox, oy + y * s + .5); ctx.lineTo(ox + a.w * s, oy + y * s + .5); }
  ctx.stroke();
  for (const [kind, { list }] of Object.entries(GROUNDS)) {
    const set = new Set(a[list]);
    for (const key of set) {
      const [x, y] = key.split(',').map(Number);
      drawGroundCell(ctx, kind, set, x, y, ox + x * s, oy + y * s, s);
    }
  }
  for (const [key, id] of Object.entries(a.cells)) {
    const [x, y] = key.split(',').map(Number);
    ctx.globalAlpha = highlight && id !== highlight ? .18 : 1;
    drawFlowerCell(ctx, BY_ID.get(id), ox + x * s, oy + y * s, s);
  }
  ctx.globalAlpha = 1;
}
/* Orthogonal neighbours that form a recipe and have a free orthogonal neighbour cell. Paths count as free. */
export function breedingPairs(a) {
  const pairs = [];
  const taken = new Set(Object.values(GROUNDS).filter(g => g.takesRoom).flatMap(g => a[g.list]));
  const free = (x, y) => x >= 0 && y >= 0 && x < a.w && y < a.h && !a.cells[x + ',' + y] && !taken.has(x + ',' + y);
  const hasRoom = (x, y) => free(x - 1, y) || free(x + 1, y) || free(x, y - 1) || free(x, y + 1);
  for (const [key, id] of Object.entries(a.cells)) {
    const [x, y] = key.split(',').map(Number);
    for (const [nx, ny] of [[x + 1, y], [x, y + 1]]) {
      const other = a.cells[nx + ',' + ny];
      if (!other || !PAIR_KEYS.has([id, other].sort().join('|'))) continue;
      if (hasRoom(x, y) || hasRoom(nx, ny)) pairs.push({ x, y, nx, ny, a: id, b: other });
    }
  }
  return pairs;
}
export const childrenOf = (a, b) => [...new Set(BREEDING.filter(([p, q]) => (p === a && q === b) || (p === b && q === a)).map(r => r[2]))];
