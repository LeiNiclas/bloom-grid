/*
 * Ground is what a cell holds instead of a flower. Each kind is stored as its own list of cell keys
 * in an arrangement, so older saves with only `paths` stay valid. No DOM access.
 */
export const GROUNDS = { path: { list: 'paths', label: 'Path' }, water: { list: 'water', label: 'Water' } };
export const groundAt = (a, key) => Object.keys(GROUNDS).find(kind => a[GROUNDS[kind].list].includes(key)) || null;
export const groundCells = a => Object.values(GROUNDS).flatMap(g => a[g.list]);
