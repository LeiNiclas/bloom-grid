/*
 * Ground is what a cell holds instead of a flower. Each kind is stored as its own list of cell keys
 * in an arrangement, so older saves with only `paths` stay valid. No DOM access.
 */
import { t } from './i18n.js';
export const GROUNDS = {
  path: { list: 'paths', label: t('ground.path'), takesRoom: false },
  /* A new flower cannot sprout on water. */
  water: { list: 'water', label: t('ground.water'), takesRoom: true }
};
export const groundAt = (a, key) => Object.keys(GROUNDS).find(kind => a[GROUNDS[kind].list].includes(key)) || null;
export const groundCells = a => Object.values(GROUNDS).flatMap(g => a[g.list]);
