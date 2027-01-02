/** Reine, unit-testbare 3-6-9-Logik. Einzige Quelle der Wahrheit ist die Menge gesammelter IDs. */
export const POSTERS_PER_LEVEL = 9;
export const BATCH = 3;
const idOf = (level: number, n: number): string => `l${String(level).padStart(2, '0')}-p${String(n).padStart(2, '0')}`,
  known = new Map<number, readonly string[]>();
/** Die neun IDs eines Levels. Einmal gebildet: das Spiel fragt sie in jedem Schritt ab. */
export function levelIds(level: number): readonly string[] {
  let r = known.get(level);
  if (!r) known.set(level, (r = Array.from({ length: POSTERS_PER_LEVEL }, (_, i) => idOf(level, i + 1))));
  return r;
}
export const posterId = (level: number, n: number): string => levelIds(level)[n - 1] ?? idOf(level, n);
/** Nur gueltige, eindeutige IDs dieses Levels. */
export function sanitize(level: number, ids: Iterable<string>): Set<string> {
  const ok = new Set(levelIds(level));
  const r = new Set<string>();
  for (const i of ids) if (ok.has(i)) r.add(i);
  return r;
}
/** Freigeschaltete Gruppe 0..2, 3 = alles gesammelt. */
export function activeBatch(level: number, collected: ReadonlySet<string>): number {
  const ids = levelIds(level);
  for (let k = 0; k < ids.length; k++) if (!collected.has(ids[k])) return Math.floor(k / BATCH);
  return POSTERS_PER_LEVEL / BATCH;
}
/** IDs, die jetzt auf der Karte markiert und einsammelbar sind. */
export function activeMarkers(level: number, collected: ReadonlySet<string>): string[] {
  const g = activeBatch(level, collected);
  return levelIds(level)
    .slice(g * BATCH, (g + 1) * BATCH)
    .filter((i) => !collected.has(i));
}
export const canCollect = (level: number, collected: ReadonlySet<string>, id: string): boolean =>
  !collected.has(id) && Math.floor(levelIds(level).indexOf(id) / BATCH) === activeBatch(level, collected);
/** Sammeln; liefert eine neue Menge oder null, wenn unzulaessig (doppelt, falsche Gruppe, fremde ID). */
export function collect(level: number, collected: ReadonlySet<string>, id: string): Set<string> | null {
  if (!canCollect(level, collected, id)) return null;
  const n = new Set(collected);
  n.add(id);
  return n;
}
export const exitUnlocked = (level: number, collected: ReadonlySet<string>): boolean =>
  activeBatch(level, collected) === POSTERS_PER_LEVEL / BATCH;
