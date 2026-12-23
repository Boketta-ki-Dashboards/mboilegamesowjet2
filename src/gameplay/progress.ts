/** Reine, unit-testbare 3-6-9-Logik. Einzige Quelle der Wahrheit ist die Menge gesammelter IDs. */
export const POSTERS_PER_LEVEL = 9;
export const BATCH = 3;
export const posterId = (level: number, n: number): string => `l${String(level).padStart(2, '0')}-p${String(n).padStart(2, '0')}`;
export const levelIds = (level: number): string[] => Array.from({ length: POSTERS_PER_LEVEL }, (_, i) => posterId(level, i + 1));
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
  for (let g = 0; g < POSTERS_PER_LEVEL / BATCH; g++) if (ids.slice(g * BATCH, (g + 1) * BATCH).some((i) => !collected.has(i))) return g;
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
  activeMarkers(level, collected).includes(id);
/** Sammeln; liefert eine neue Menge oder null, wenn unzulaessig (doppelt, falsche Gruppe, fremde ID). */
export function collect(level: number, collected: ReadonlySet<string>, id: string): Set<string> | null {
  if (!canCollect(level, collected, id)) return null;
  const n = new Set(collected);
  n.add(id);
  return n;
}
export const exitUnlocked = (level: number, collected: ReadonlySet<string>): boolean =>
  activeBatch(level, collected) === POSTERS_PER_LEVEL / BATCH;
