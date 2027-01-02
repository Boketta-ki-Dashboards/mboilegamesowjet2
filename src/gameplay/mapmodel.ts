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
  kind: 'poster' | 'exit' | 'player' | 'landmark' | 'friend';
  /** Ziel eines Unterwegs-Zeichens */ to?: { x: number; y: number };
  id: string;
  x: number;
  y: number;
  z: number;
  wx: number;
  level: number;
  /** Innenraum: Geschoss (1 = Erdgeschoss) und naechster Eingang auf der Karte */ floor?: number;
  door?: { x: number; y: number };
}
/** Geschoss eines Punkts in einem Raum; Untergeschosse zaehlen negativ. */
export function floorOf(s: GameSession, zone: number, y: number): number {
  const z = s.level.b.zones[zone],
    f = Math.round((y - z.y0 - 1.1) / 2.8);
  return f < 0 ? f : f + 1;
}
function inside(s: GameSession, P: MapProjection, q: { x: number; y: number; z: number; zone: number }): Pick<Marker, 'floor' | 'door'> {
  if (!q.zone) return {};
  const D = s.level.b.doors
    .filter((d) => d.zone === q.zone && !d.locked)
    .sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) + Math.abs(a.y - q.y) - Math.hypot(b.x - q.x, b.z - q.z) - Math.abs(b.y - q.y))[0];
  return { floor: floorOf(s, q.zone, q.y - 1.5), door: D ? { x: P.x(D.x), y: P.y(D.z) } : undefined };
}
/** Immer frisch aus dem Sitzungszustand abgeleitet; es gibt keinen zwischengespeicherten Marker-Layer. */
export function markers(s: GameSession, P: MapProjection): Marker[] {
  const p = s.player,
    r: Marker[] = s.active.map((id) => {
      const q = s.spot(id);
      return { kind: 'poster' as const, id, x: P.x(q.x), y: P.y(q.z), wx: q.x, z: q.z, level: q.y - 1.55, ...inside(s, P, q) };
    });
  // Zusatzkampagne: die Ziele der laufenden Aufgabe statt der Plakate
  if (s.goal && !s.done)
    for (const q of s.goal.marks)
      r.push({ kind: 'poster', id: q.id, x: P.x(q.x), y: P.y(q.z), wx: q.x, z: q.z, level: q.y - 1.3, ...inside(s, P, q) });
  for (const l of s.level.b.landmarks) r.push({ kind: 'landmark', id: l.name, x: P.x(l.x), y: P.y(l.z), wx: l.x, z: l.z, level: 0 });
  // Mischa steht immer dort auf der Karte, wo er wirklich ist; unterwegs zeigt ein Pfeil auf sein Ziel
  const f = s.friend,
    to = f.phase === 'moving' ? { x: P.x(f.meetAt.x), y: P.y(f.meetAt.z) } : undefined;
  // Mit Auftrag und ausser Sicht zeigt die Karte den letzten bekannten Treffpunkt, nicht seinen geheimen Aufenthaltsort
  if (s.state !== 'complete' && !f.dead) {
    const q = f.phase === 'order' ? f.known : f;
    r.push({ kind: 'friend', id: 'friend', x: P.x(q.x), y: P.y(q.z), wx: q.x, z: q.z, level: q.y, to });
  }
  // Mit dem neunten Plakat steht der Ausgang sofort auf der Karte, kein leerer Zwischenzustand
  if (s.done) {
    const e = s.level.b.exit;
    r.push({ kind: 'exit', id: 'exit', x: P.x(e.x), y: P.y(e.z), wx: e.x, z: e.z, level: e.y });
  }
  r.push({ kind: 'player', id: 'player', x: P.x(p.x), y: P.y(p.z), wx: p.x, z: p.z, level: p.y });
  return r;
}
