/* The row under the grid with the settings of the current tool. */
import { $ } from '../core/dom.js';
import { ui } from '../core/ui.js';
import { renderGrid } from '../grid/renderer.js';

export function renderToolOptions() {
  const brush = ui.tool === 'paint' || ui.tool === 'erase';
  $('toolOptions').hidden = !brush && ui.tool !== 'shape' && ui.tool !== 'path';
  $('sizeOptions').hidden = !brush;
  $('shapeOptions').hidden = ui.tool !== 'shape';
  $('pathPanel').hidden = ui.tool !== 'path';
  const mark = (attr, value) => {
    for (const b of document.querySelectorAll(`[data-${attr}]`)) {
      const on = b.dataset[attr] === String(value);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
    }
  };
  if (brush) mark('size', ui.size[ui.tool]);
  mark('shape', ui.shape.kind);
  mark('fill', ui.shape.filled ? 'filled' : 'outline');
  $('shapeWidthLabel').hidden = ui.shape.filled;
  $('shapeDir').hidden = ui.shape.kind !== 'triangle';
}

export function initToolOptions() {
  const on = (selector, fn) => {
    for (const b of document.querySelectorAll(selector)) b.onclick = () => { fn(b.dataset); renderToolOptions(); renderGrid(); };
  };
  on('[data-size]', d => { ui.size[ui.tool] = Number(d.size); });
  on('[data-shape]', d => { ui.shape.kind = d.shape; });
  on('[data-fill]', d => { ui.shape.filled = d.fill === 'filled'; });
  $('shapeWidth').onchange = () => { ui.shape.width = Number($('shapeWidth').value); };
  $('shapeDir').onchange = () => { ui.shape.dir = $('shapeDir').value; };
  $('shapeSquare').onchange = () => { ui.shape.square = $('shapeSquare').checked; };
}
