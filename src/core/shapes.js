/* Which cells a rectangle, ellipse or triangle covers inside a w x h box. No DOM access. */
export function shapeCells(w, h, { kind = 'rect', filled = true, width = 1, dir = 'up' } = {}) {
  /* Triangles are computed pointing up and then turned. */
  const sideways = dir === 'left' || dir === 'right';
  const across = sideways ? h : w, down = sideways ? w : h;
  const inside = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    if (kind === 'ellipse') return ((2 * x + 1 - w) / w) ** 2 + ((2 * y + 1 - h) / h) ** 2 <= 1;
    if (kind === 'triangle') {
      const u = sideways ? y : x, v = dir === 'up' ? y : dir === 'down' ? h - 1 - y : dir === 'left' ? x : w - 1 - x;
      const half = Math.max(.5, (across / 2) * ((v + 1) / down));
      return Math.abs(u + .5 - across / 2) <= half + 1e-9;
    }
    return true;
  };
  let left = new Set();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inside(x, y)) left.add(x + ',' + y);
  const all = [...left];
  const pair = key => key.split(',').map(Number);
  if (filled) return all.map(pair);
  /* The outline is what comes off when the shape is peeled `width` times. */
  for (let i = 0; i < width && left.size; i++) {
    const inner = new Set();
    for (const key of left) {
      const [x, y] = pair(key);
      if (left.has((x - 1) + ',' + y) && left.has((x + 1) + ',' + y) && left.has(x + ',' + (y - 1)) && left.has(x + ',' + (y + 1))) inner.add(key);
    }
    left = inner;
  }
  return all.filter(key => !left.has(key)).map(pair);
}

/*
 * The square block a brush of the given size covers around a cell, clipped to the grid. An even size
 * has no middle cell: `c.left` and `c.up` say in which half of the cell the pointer is, and the block
 * reaches that way, so it stays centred on the pointer. Without them it reaches right and down.
 */
export function footprint(c, size, a) {
  const from = Math.floor((size - 1) / 2), cells = [], even = size % 2 === 0;
  const x0 = c.x - from - (even && c.left ? 1 : 0), y0 = c.y - from - (even && c.up ? 1 : 0);
  for (let y = y0; y < y0 + size; y++) for (let x = x0; x < x0 + size; x++)
    if (x >= 0 && y >= 0 && x < a.w && y < a.h) cells.push({ x, y });
  return cells;
}
