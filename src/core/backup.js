/*
 * The backup reminder: gardens live only in this browser, so after a while without an export the
 * Garden menu nags quietly. Timestamps live in the UI preferences, never in the saved gardens.
 * No DOM access.
 */
export const BACKUP_DAYS = 14;
const DAY_MS = 864e5;

/* A garden counts as content when it has any flower, path or water cell. */
export const hasContent = state => state.arrangements.some(a => Object.keys(a.cells).length || a.paths.length || a.water.length);

/*
 * Due when there is something to lose and the last full export is at least BACKUP_DAYS old. Without
 * an export, the count starts at the first run of this version (backup.firstRun).
 */
export function backupDue(state, backup, now) {
  if (!hasContent(state)) return false;
  const since = backup.exported || backup.firstRun;
  return Boolean(since) && now - since >= BACKUP_DAYS * DAY_MS;
}
