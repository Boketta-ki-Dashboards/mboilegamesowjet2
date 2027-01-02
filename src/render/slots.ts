import type { Civilian, CivKind } from '../gameplay/civilians';
import type { CharName } from './characters';

/**
 * Welche Figur zeichnet welche Person? Es gibt weniger Modelle als moegliche Leute. Wer nahe ist, bekommt immer eines; faehrt
 * die Zahl knapp, verliert es der Fernste. Frauen und Maenner werden nie vertauscht, sonst passte die Stimme nicht mehr.
 */
export interface SlotLike {
  id: number;
  name: CharName;
}
const KIND: Record<CivKind, CharName> = {
  miner: 'miner_npc',
  man: 'man',
  woman: 'woman',
  worker: 'worker',
  janitor: 'worker',
  clerk: 'woman',
  misha: 'misha',
};
/** Passende Modelle in der Reihenfolge ihrer Eignung */
export function models(c: Pick<Civilian, 'kind' | 'role' | 'persona'>): CharName[] {
  if (c.persona && (c.persona.voice === 'kgb' || c.role === 'agent') && c.persona.duty !== 'covert') return ['agent'];
  const k = KIND[c.kind];
  if (k === 'misha') return ['misha'];
  return k === 'woman' ? ['woman'] : [...new Set<CharName>([k, 'man', 'worker', 'miner_npc'])];
}
/** Ordnet jeder Person in Reichweite einen Platz zu; gibt die Zuordnung Platznummer -> Person zurueck. */
export function assign(
  slots: readonly SlotLike[],
  live: readonly Civilian[],
  p: { x: number; z: number },
  reach = 78,
): Map<number, Civilian> {
  const d = (c: Civilian): number => Math.hypot(c.x - p.x, c.z - p.z),
    R = new Map<number, Civilian>(),
    near = live.filter((c) => d(c) < reach).sort((a, b) => d(a) - d(b)),
    at = new Map(slots.map((s, i) => [s.id, i]));
  // Wer schon ein Modell hat, behaelt es, solange kein Naeherer es braucht
  for (const c of near) {
    const i = at.get(c.id);
    if (i !== undefined && models(c).includes(slots[i].name)) R.set(i, c);
  }
  for (const c of near) {
    if ([...R.values()].includes(c)) continue;
    const M = models(c);
    let to = -1;
    for (const m of M) {
      to = slots.findIndex((s, i) => s.name === m && !R.has(i));
      if (to >= 0) break;
    }
    if (to < 0) {
      // Drei Meter Vorsprung, damit zwei gleich Ferne nicht in jedem Bild tauschen
      let far = d(c) + 3;
      for (const [i, o] of R) if (M.includes(slots[i].name) && d(o) > far) [to, far] = [i, d(o)];
    }
    if (to >= 0) R.set(to, c);
  }
  return R;
}
