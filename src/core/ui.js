import { FLOWERS } from '../data/flowers.js';

export const ui = {
  tool: 'paint', brush: FLOWERS[0].id, selected: FLOWERS[0].id, cell: 34,
  picked: new Set(), area: null, hover: null, drag: null, cursor: null, reverse: false,
  inspect: null,      /* inspected cell */
  highlight: null,    /* flower id whose cells stay bright while all others are dimmed */
  lifted: null,       /* tap-to-move: the picked up cells */
  sheet: null,        /* open sheet on phones */
  returnToGradient: false,
  keys: false,        /* last grid input came from the keyboard */
  excluded: new Set(), /* flowers the user removed from gradients */
  clip: null,         /* copied block, same shape as a small arrangement */
  pasting: false,
  stamp: null, /* the block being placed while pasting: the clipboard or a breeding pair */
  openPaths: new Set(),
  size: { paint: 1, erase: 1, ground: 1 },
  ground: 'path',     /* what the Ground tool lays */
  overwrite: false,   /* whether path and water replace flowers */
  fillWith: 'flower', /* what Fill places: 'flower' (the brush), 'path', 'water' or 'erase' */
  fillGradient: false, /* Fill marks an area for the gradient instead of filling it */
  region: null,       /* the connected area marked for a gradient, a Set of cell keys */
  material: 'flower', /* what Shape and Fill place: 'flower' (the brush), 'path' or 'water' */
  shape: { kind: 'rect', filled: true, width: 1, dir: 'up', square: false },
  select: { kind: 'rect', dir: 'up', square: false }, /* what the Area tool drags out */
  plantOpen: null /* null: open on desktop, closed on phones */
};
export const phone = window.matchMedia('(max-width: 760px), (pointer: coarse) and (max-height: 500px)');
export const coarse = window.matchMedia('(pointer: coarse)');
