import type { GameSession } from './session';
/** Reine Projektion Welt -> Papierkarte. Norden (-z) ist oben; gleiche Achsen und Skala wie die Geometrie. */
export class MapProjection {
  readonly k: number;
  constructor(
    readonly half: number,
    readonly size: number,
    readonly pad = 0.05,
  ) {
    this.k = (size * (1 - 2 * pad)) / (2 * half);
  }
  x(wx: number): number {
    return this.size / 2 + wx * this.k;
  }
  y(wz: number): number {
    return this.size / 2 + wz * this.k;
  }
  inverse(px: number, py: number): [number, number] {
    return [(px - this.size / 2) / this.k, (py - this.size / 2) / this.k];
  }
  /** Bildschirmwinkel (0 = oben, im Uhrzeigersinn) aus Spieler-Yaw. */ heading(yaw: number): number {
    return -yaw;
  }
}
export interface Marker {
  kind: 'poster' | 'exit' | 'player' | 'landmark';
  id: string;
  x: number;
  y: number;
  z: number;
  wx: number;
  level: number;
}
/** Immer frisch aus dem Sitzungszustand abgeleitet; es gibt keinen zwischengespeicherten Marker-Layer. */
export function markers(s: GameSession, P: MapProjection): Marker[] {
  const p = s.player,
    r: Marker[] = s.active.map((id) => {
      const q = s.spot(id);
      return { kind: 'poster' as const, id, x: P.x(q.x), y: P.y(q.z), wx: q.x, z: q.z, level: q.y - 1.55 };
    });
  for (const l of s.level.b.landmarks) r.push({ kind: 'landmark', id: l.name, x: P.x(l.x), y: P.y(l.z), wx: l.x, z: l.z, level: 0 });
  if (s.exitOpen) {
    const e = s.level.b.exit;
    r.push({ kind: 'exit', id: 'exit', x: P.x(e.x), y: P.y(e.z), wx: e.x, z: e.z, level: e.y });
  }
  r.push({ kind: 'player', id: 'player', x: P.x(p.x), y: P.y(p.z), wx: p.x, z: p.z, level: p.y });
  return r;
}
