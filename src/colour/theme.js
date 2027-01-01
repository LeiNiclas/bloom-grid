/*
 * Colour themes. Every colour of the interface and the grid comes from the tokens here; CSS gets
 * them as variables, the canvases read `theme`. No DOM access.
 */
const DARK = {
  scheme: 'dark',
  bg: '#101214', panel: '#171a1d', raised: '#22262b', hover: '#2c3237', line: '#2a2f34', border: '#3a4148', ring: '#4a525a',
  text: '#e6e8ea', muted: '#8d959d', accent: '#8fd18a', onAccent: '#0d1a0c', warn: '#e8b45a', danger: '#e47c7c',
  cell: '#181b1f', gridline: '#2c3136', path: '#8b7d63', water: '#3d7ea6', frame: 'rgba(255,255,255,.4)', veil: 'rgba(16,18,20,.72)',
  select: '#6cc4ff', pair: '#ffd75e'
};
const LIGHT = {
  scheme: 'light',
  bg: '#eef1ee', panel: '#ffffff', raised: '#e6ebe6', hover: '#d9e0da', line: '#d5dcd6', border: '#c3ccc5', ring: '#98a39b',
  text: '#1b211d', muted: '#5c665f', accent: '#2f7d3a', onAccent: '#ffffff', warn: '#8a5a00', danger: '#b3261e',
  cell: '#dde2dd', gridline: '#c2cac3', path: '#a5906b', water: '#5b9fcb', frame: 'rgba(0,0,0,.38)', veil: 'rgba(238,241,238,.72)',
  select: '#0a6fc2', pair: '#a87400'
};

/* The dialog fills two columns row by row: light themes on the left, dark ones on the right. */
export const PRESETS = {
  light: { label: 'Light', tokens: { ...LIGHT } },
  dark: { label: 'Dark', tokens: { ...DARK } },
  petals: {
    label: 'Pastel petals',
    tokens: {
      ...LIGHT, bg: '#e6bccb', panel: '#fffafc', raised: '#f8e0e9', hover: '#f3d2de', line: '#f0d5df', border: '#e5bccb', ring: '#b98798',
      text: '#3a1f2a', muted: '#6a4452', accent: '#ad3a6b', cell: '#f6dde6', gridline: '#e3bdca', path: '#bd9c86', water: '#79aed6',
      veil: 'rgba(230,188,203,.72)'
    }
  },
  garden: {
    label: 'Night garden',
    tokens: {
      ...DARK, bg: '#0f1512', panel: '#17201b', raised: '#212d25', hover: '#2b3a30', line: '#28362d', border: '#3a4c40', ring: '#4d6354',
      muted: '#8fa095', accent: '#9bc98a', onAccent: '#0e1a0b', cell: '#221c18', gridline: '#3a302a', path: '#9a8465', water: '#44868f'
    }
  },
  ice: {
    label: 'Ice crystal',
    tokens: {
      ...LIGHT, bg: '#c0e7e8', panel: '#fbffff', raised: '#ddf2f3', hover: '#cdebec', line: '#d3ebec', border: '#b3dcde', ring: '#7fa9ac',
      text: '#142e31', muted: '#416064', accent: '#6addec', onAccent: '#142e31', cell: '#def3f3', gridline: '#bfdfe0', path: '#b7a588', water: '#5fa6d6',
      veil: 'rgba(192,231,232,.72)'
    }
  },
  twilight: {
    label: 'Twilight',
    tokens: {
      ...DARK, bg: '#13111c', panel: '#1b1828', raised: '#272338', hover: '#322d47', line: '#2e2a41', border: '#433d5c', ring: '#554e73',
      muted: '#9a94b3', accent: '#c3a6ff', onAccent: '#1c1036', cell: '#1e1a2e', gridline: '#332d4a', path: '#8f7f94', water: '#4f6fb0'
    }
  }
};

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const hex = parts => '#' + parts.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const q = rgb(b); return hex(rgb(a).map((v, i) => v + (q[i] - v) * t)); };
const luminance = color => {
  const [r, g, b] = rgb(color).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
};
export const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (hi + .05) / (lo + .05);
};

/*
 * The accent fills buttons as it is. As lettering on a panel a pale one would vanish, so there it
 * is blended into the text colour until it reads.
 */
function accentText({ accent, text, panel, raised }) {
  let color = accent;
  for (let t = .05; t <= 1 && Math.min(contrast(color, panel), contrast(color, raised)) < 4.5; t += .05) color = mix(accent, text, t);
  return color;
}
for (const { tokens } of Object.values(PRESETS)) tokens.accentText = accentText(tokens);

/* A whole theme from the two colours the user picks. */
export function customTokens(background, accent) {
  const dark = contrast(background, '#ffffff') >= contrast(background, '#000000');
  const base = dark ? DARK : LIGHT, away = dark ? '#000000' : '#ffffff', toward = base.text;
  /* A mid-tone cannot carry text, so it is pushed lighter or darker until it can. */
  let bg = background;
  for (let i = 0; i < 20 && contrast(bg, base.text) < 10; i++) bg = mix(bg, away, .12);
  const step = t => mix(bg, toward, t);
  const tokens = {
    ...base, bg,
    panel: dark ? step(.035) : mix(bg, '#ffffff', .6),
    raised: step(.085), hover: step(.13), line: step(.11), border: step(.18), ring: step(.28),
    muted: mix(toward, bg, .32), cell: step(.05), gridline: step(.14), accent,
    onAccent: contrast(accent, '#ffffff') > contrast(accent, '#0b0f0c') ? '#ffffff' : '#0b0f0c'
  };
  return { ...tokens, accentText: accentText(tokens) };
}

export const theme = { ...PRESETS.dark.tokens, key: 'dark' };
export function useTheme(id, custom) {
  const tokens = id === 'custom' ? customTokens(custom.bg, custom.accent) : (PRESETS[id] || PRESETS.dark).tokens;
  Object.assign(theme, tokens, { key: id === 'custom' ? `custom ${custom.bg} ${custom.accent}` : id });
}
