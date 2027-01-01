/* Line icons, drawn for this app. Buttons ask for one with data-icon. */
const dot = x => `<circle cx="${x}" cy="12" r="1.7" fill="currentColor" stroke="none"/>`;
const frame = d => `<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="${d}"/>`;
const ICONS = {
  inspect: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20.5 20.5"/>',
  paint: '<path d="M15 4.5 19.5 9 9.5 19H5v-4.5zM12.5 7 17 11.5"/>',
  move: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
  erase: '<path d="M4 15 13.5 5.5 19 11l-9 9H8zM9 10l5.5 5.5M10 20h10"/>',
  shape: '<rect x="3.5" y="3.5" width="11" height="11" rx="1.5"/><circle cx="15" cy="15" r="5.5"/>',
  ground: '<rect x="3.5" y="5" width="7" height="6" rx="2"/><rect x="13.5" y="5" width="7" height="6" rx="2"/><path d="M3 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
  area: '<rect x="4" y="4" width="16" height="16" rx="1" stroke-dasharray="3.4 2.9"/>',
  plant: '<path d="M12 21v-8M12 13c0-4-3-6-7-6 0 4 3 6 7 6zM12 11c0-4 3-7 7-7 0 4-3 7-7 7z"/>',
  undo: '<path d="M8 5 4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-3"/>',
  redo: '<path d="m16 5 4 4-4 4M20 9H10a5.5 5.5 0 0 0 0 11h3"/>',
  dots: dot(5) + dot(12) + dot(19),
  panel: frame('M14.5 4v16'),
  atlas: frame('M9.5 4v16'),
  fit: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  swap: '<path d="M7 4v15M3.5 15.5 7 19l3.5-3.5M17 20V5M13.5 8.5 17 5l3.5 3.5"/>',
  rect: '<rect x="3.5" y="6" width="17" height="12" rx="1"/>',
  ellipse: '<ellipse cx="12" cy="12" rx="9" ry="7"/>',
  triangle: '<path d="M12 4.5 21 19.5H3z"/>',
  filled: '<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>',
  outline: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
  gradient: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M8 5v14M12 5v14M17 5v14" opacity=".8"/>',
  fill: '<path d="m5 11 6.5-6.5 7 7L12 18zM5 11.5h13M20 15.5c1.2 1.6 1.6 2.4 1.6 3.1a1.6 1.6 0 0 1-3.2 0c0-.7.4-1.500 1.6-3.100z"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a1 1 0 0 1 1-1h9"/>',
  mirrorRight: '<path d="M12 3v3M12 10v4M12 18v3M9 7l-5 5 5 5zM15 7l5 5-5 5z"/>',
  mirrorDown: '<path d="M3 12h3M10 12h4M18 12h3M7 9l5-5 5 5zM7 15l5 5 5-5z"/>',
  rotate: '<path d="M20 12a8 8 0 1 1-2.4-5.7M19 3v5h-5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  caret: '<path d="m7 14 5-5 5 5"/>'
};

export function icon(name) {
  const box = document.createElement('template');
  box.innerHTML = `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
  return box.content.firstChild;
}

/* The button text stays as its name: visible where the CSS says so, always read out. */
export function initSvgIcons() {
  for (const node of document.querySelectorAll('[data-icon]')) {
    const text = node.textContent.trim();
    node.textContent = '';
    node.append(icon(node.dataset.icon));
    if (!text) continue;
    const label = document.createElement('span');
    label.className = 'lbl';
    label.textContent = text;
    node.append(label);
    if (!node.title && !node.hasAttribute('aria-label')) node.setAttribute('aria-label', text);
  }
}
