/* The row under the grid with the settings of the current tool. */
import { $ } from '../core/dom.js';
import { ui } from '../core/ui.js';
import { renderGrid } from '../grid/renderer.js';
import { renderBrushChip } from './collection.js';
import { renderOrganiser } from './organiser.js';

export function renderToolOptions() {
  const brush = ui.tool === 'paint' || ui.tool === 'erase' || ui.tool === 'ground';
  $('toolOptions').hidden = !brush && ui.tool !== 'shape' && ui.tool !== 'fill' && ui.tool !== 'area';
  $('fillOptions').hidden = ui.tool !== 'fill';
  $('sizeOptions').hidden = !brush;
  $('shapeOptions').hidden = ui.tool !== 'shape';
  $('selectOptions').hidden = ui.tool !== 'area';
  $('groundPanel').hidden = ui.tool !== 'ground';
  const mark = (attr, value) => {
    for (const b of document.querySelectorAll(`[data-${attr}]`)) {
      const on = b.dataset[attr] === String(value);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
    }
  };
  if (brush) mark('size', ui.size[ui.tool]);
  mark('ground', ui.ground);
  mark('with', ui.fillWith);
  $('fillGradient').checked = ui.fillGradient;
  /* A gradient brings its own flowers. */
  for (const b of document.querySelectorAll('[data-with]')) b.disabled = ui.fillGradient;
  $('groundOverwrite').checked = ui.overwrite;
  $('clearGround').textContent = `Remove all ${ui.ground === 'water' ? 'water' : 'paths'}`;
  mark('shape', ui.shape.kind);
  mark('fill', ui.shape.filled ? 'filled' : 'outline');
  $('shapeWidthLabel').hidden = ui.shape.filled;
  $('shapeDir').hidden = ui.shape.kind !== 'triangle';
  mark('select', ui.select.kind);
  $('selectDir').hidden = ui.select.kind !== 'triangle';
}

export function initToolOptions() {
  const on = (selector, fn) => {
    for (const b of document.querySelectorAll(selector)) b.onclick = () => { fn(b.dataset); renderToolOptions(); renderGrid(); };
  };
  on('[data-size]', d => { ui.size[ui.tool] = Number(d.size); });
  on('[data-ground]', d => { ui.ground = ui.material = ui.fillWith = d.ground; renderBrushChip(); });
  on('[data-with]', d => { ui.fillWith = d.with; if (d.with !== 'erase') ui.material = d.with; renderBrushChip(); });
  $('fillGradient').onchange = () => { ui.fillGradient = $('fillGradient').checked; ui.region = null; renderToolOptions(); renderOrganiser(); renderGrid(); };
  on('[data-shape]', d => { ui.shape.kind = d.shape; });
  on('[data-fill]', d => { ui.shape.filled = d.fill === 'filled'; });
  on('[data-select]', d => { ui.select.kind = d.select; });
  $('selectDir').onchange = () => { ui.select.dir = $('selectDir').value; };
  $('selectSquare').onchange = () => { ui.select.square = $('selectSquare').checked; };
  $('groundOverwrite').onchange = () => { ui.overwrite = $('groundOverwrite').checked; };
  $('shapeWidth').onchange = () => { ui.shape.width = Number($('shapeWidth').value); };
  $('shapeDir').onchange = () => { ui.shape.dir = $('shapeDir').value; };
  $('shapeSquare').onchange = () => { ui.shape.square = $('shapeSquare').checked; };
}
