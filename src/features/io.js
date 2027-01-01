import { theme } from '../colour/theme.js';
import { $, el } from '../core/dom.js';
import { arr, owned, sanitize, state, uid } from '../core/state.js';
import { snapshot } from '../core/history.js';
import { switchTo, uniqueName } from '../ui/toolbar.js';
import { BY_ID, FLOWERS } from '../data/flowers.js';
import { drawBoard, drawFlowerCell } from '../grid/draw.js';
import { toast } from '../ui/dialogs.js';
import { markAllExported } from '../ui/backup.js';

export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
export const fileName = s => s.replace(/[^\p{L}\p{N} _.-]+/gu, '').trim().replace(/\s+/g, '-') || 'garden';
export function exportJSON(onlyCurrent) {
  state.owned = [...owned];
  const data = onlyCurrent ? { ...state, arrangements: [arr()] } : state;
  download(new Blob([JSON.stringify({ app: 'bloom-grid', ...data }, null, 2)], { type: 'application/json' }),
    onlyCurrent ? fileName(arr().name) + '.json' : 'bloom-grid-backup.json');
}
/* Import never deletes: arrangements are added, ownership is merged, imported colours win. */
export function importData(data) {
  const incoming = sanitize(data);
  let first = null;
  for (const a of incoming.arrangements) {
    const same = state.arrangements.find(b => b.name === a.name && snapshot(b) === snapshot(a));
    if (same) { Object.assign(same.planted, a.planted); first = first || same.id; continue; }
    a.id = uid();
    a.name = uniqueName(a.name);
    state.arrangements.push(a);
    first = first || a.id;
  }
  incoming.owned.forEach(id => owned.add(id));
  Object.assign(state.colors, incoming.colors);
  switchTo(first);
  return incoming.arrangements.length;
}
export function renderPNG() {
  const a = arr(), s = Math.max(16, Math.min(56, Math.floor(2400 / Math.max(a.w, a.h))));
  const counts = new Map();
  for (const id of Object.values(a.cells)) counts.set(id, (counts.get(id) || 0) + 1);
  const ids = FLOWERS.filter(f => counts.has(f.id)).map(f => f.id);
  const pad = 24, head = 44, boardW = a.w * s, width = Math.max(boardW, 640) + pad * 2;
  const colW = 270, cols = Math.max(1, Math.floor((width - pad * 2) / colW)), rowH = 30;
  const legend = ids.length ? Math.ceil(ids.length / cols) * rowH + 40 : 0;
  const c = document.createElement('canvas');
  c.width = width; c.height = head + a.h * s + legend + pad * 2;
  const g = c.getContext('2d');
  g.fillStyle = theme.bg;
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = theme.text;
  g.textBaseline = 'middle';
  g.font = '600 20px system-ui, sans-serif';
  g.fillText(a.name, pad, pad + 12, width - pad * 2);
  drawBoard(g, a, Math.floor((width - boardW) / 2), pad + head, s);
  if (ids.length) {
    const top = pad + head + a.h * s + 24;
    g.fillStyle = theme.muted;
    g.font = '12px system-ui, sans-serif';
    g.fillText('Solid tile: owned. Pale symbol with dashed border: not owned.', pad, top);
    ids.forEach((id, i) => {
      const x = pad + (i % cols) * colW, y = top + 18 + Math.floor(i / cols) * rowH;
      drawFlowerCell(g, BY_ID.get(id), x, y, 26);
      g.fillStyle = theme.text;
      g.font = '12px system-ui, sans-serif';
      g.fillText(`${BY_ID.get(id).name} x${counts.get(id)}`, x + 34, y + 13, colW - 44);
    });
  }
  return c;
}

export function initIo() {
  $('exportAll').onclick = () => { exportJSON(false); markAllExported(); };
  $('exportOne').onclick = () => exportJSON(true);
  $('importBtn').onclick = () => $('importFile').click();
  $('importFile').onchange = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 5e6) throw new Error('File is too large');
      const n = importData(JSON.parse(await file.text()));
      toast(`Imported ${n} garden(s). Existing ones were kept.`);
    } catch (err) {
      toast('Import failed: ' + err.message);
    }
  };
  $('exportPng').onclick = () => renderPNG().toBlob(blob => blob ? download(blob, fileName(arr().name) + '.png') : toast('PNG export failed.'), 'image/png');
}
