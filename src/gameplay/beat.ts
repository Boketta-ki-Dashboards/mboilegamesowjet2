import { portals } from '../enemies/plan';
import type { Militia } from '../enemies/militia';
import { beats, WATCHING, type Beat } from './pursuit';
import type { GameSession } from './session';

interface Pos {
  x: number;
  y: number;
  z: number;
}
export interface Round {
  k: Beat;
  at: Pos;
  /** Bei einer Schrankkontrolle: welcher */ locker?: number;
}
/**
 * Strategische Streife (0.16): Welcher Ort lohnt sich als naechstes? Der Beamte kennt die Stadt, die haengenden Plakate, die
 * Aufgaben der Nacht und das, was ihm gemeldet wurde. Wo der Spieler gerade ist, weiss er nicht; seine Vermutung darf falsch sein.
 */
export class Rounds {
  /** Zuletzt bewachte Orte und wie lange er sie noch meidet */ private readonly rest = new WeakMap<
    Militia,
    { x: number; z: number; t: number }[]
  >();
  /** Nur fuer Auswertung und Tests */ readonly count: Record<Beat, number> = { mission: 0, shortcut: 0, building: 0, closet: 0, free: 0 };
  private readonly links: Pos[];
  private readonly doors: (Pos & { zone: number })[];
  constructor(private s: GameSession) {
    const b = s.level.b;
    this.links = [
      ...b.vaults.flatMap((v) => [v.a, v.b]),
      ...(s.night.cuts ?? []).map((q) => ({ x: q.x, y: q.y ?? b.baseH(q.x, q.z), z: q.z })),
    ];
    const seen = new Set<number>();
    this.doors = [];
    for (let z = 1; z < b.zones.length; z++) {
      const h = b.house(z);
      if (seen.has(h)) continue;
      seen.add(h);
      for (const q of portals(s.level, h)) this.doors.push({ x: q.x, y: q.y, z: q.z, zone: h });
    }
  }
  /** Missionsziele, an denen es sich zu warten lohnt: das naechste Plakat, der Stromkasten, der Schalter. */
  targets(): Pos[] {
    const s = this.s,
      b = s.level.b,
      e = b.exit;
    return [
      ...(s.goal?.marks ?? []).map((q) => ({ x: q.x, y: q.y - 1, z: q.z })),
      ...(s.goal
        ? []
        : s.active.map((id) => {
            const q = s.spot(id);
            return { x: q.x + q.nx * 2.4, y: q.y - 1.4, z: q.z + q.nz * 2.4 };
          })),
      // Den Ausgang selbst belagert er nie
    ].filter((q) => Math.hypot(q.x - e.x, q.z - e.z) > 14);
  }
  update(dt: number): void {
    for (const E of this.s.foes) {
      const R = this.rest.get(E);
      if (R) for (const q of R) q.t -= dt;
    }
  }
  /** Er war hier: diesen Ort meidet er jetzt eine Weile, damit er niemals besetzt bleibt. */
  left(E: Militia, at: { x: number; z: number }): void {
    const R = (this.rest.get(E) ?? []).filter((q) => q.t > 0);
    R.push({ x: at.x, z: at.z, t: WATCHING.rest });
    this.rest.set(E, R);
  }
  private tired(E: Militia, q: { x: number; z: number }): boolean {
    return (this.rest.get(E) ?? []).some((r) => r.t > 0 && Math.hypot(r.x - q.x, r.z - q.z) < 12);
  }
  next(E: Militia, rng: () => number): Round | null {
    const s = this.s,
      hint = E.hintAge < 40,
      w = beats({ stage: s.stage, suspicion: s.bureau.susp.level, indoors: hint && E.hintZone > 0, d: s.difficulty });
    // Ist eine Art gerade nicht moeglich, faellt die Wahl auf die naechste; „frei“ geht immer
    const order: Beat[] = [];
    const left = { ...w };
    while (Object.keys(left).length) {
      const K = Object.keys(left) as Beat[],
        sum = K.reduce((a, k) => a + left[k], 0);
      let r = rng() * sum,
        k = K[K.length - 1];
      for (const q of K)
        if ((r -= left[q]) <= 0) {
          k = q;
          break;
        }
      order.push(k);
      delete (left as Partial<Record<Beat, number>>)[k];
      if (k === 'free') break;
    }
    for (const k of order) {
      if (k === 'free') break;
      const R = this.pick(k, E, rng);
      if (!R) continue;
      this.count[k]++;
      return R;
    }
    this.count.free++;
    return null;
  }
  private pick(k: Exclude<Beat, 'free'>, E: Militia, rng: () => number): Round | null {
    const s = this.s,
      far = (q: Pos): number => Math.hypot(q.x - E.x, q.z - E.z) + Math.abs(q.y - E.y) * 3,
      best = <T extends Pos>(L: T[], score: (q: T) => number): T | null => {
        let b: T | null = null,
          bs = -1e9;
        for (const q of L) {
          const d = far(q);
          if (d < 5 || d > 130 || this.tired(E, q)) continue;
          const v = score(q) - d * 0.22 + rng() * 26;
          if (v > bs) {
            bs = v;
            b = q;
          }
        }
        return b;
      };
    if (k === 'mission') {
      const q = best(this.targets(), () => 0);
      return q && { k, at: q };
    }
    if (k === 'shortcut') {
      // Eine Abkuerzung lohnt sich, wenn sie nahe an einem Ziel liegt
      const T = this.targets(),
        q = best(this.links, (v) => -Math.min(40, ...T.map((t) => Math.hypot(t.x - v.x, t.z - v.z))) * 0.4);
      return q && { k, at: q };
    }
    if (k === 'building') {
      const h = E.hintAge < 40 ? s.level.b.house(E.hintZone) : 0,
        q = best(this.doors, (v) => (h > 0 && v.zone === h ? 24 : 0));
      if (!q) return null;
      // Mal der Eingang, mal ein Stockwerk darueber
      const N = s.level.nav;
      if (rng() < 0.55)
        for (let i = 0; i < 60; i++) {
          const n = Math.floor(rng() * N.size);
          if (N.zone[n] === q.zone && !s.level.sealed[n] && N.tight[n] < 1.2) return { k, at: { x: N.x[n], y: N.y[n], z: N.z[n] } };
        }
      return { k, at: q };
    }
    const L = s.level.b.lockers.map((l) => ({ x: l.x + Math.sin(l.yaw) * 0.85, y: l.y, z: l.z + Math.cos(l.yaw) * 0.85, id: l.id })),
      q = best(
        L.filter((l) => !E.knows(l.id) && far(l) < 60),
        () => 0,
      );
    return q && { k, at: q, locker: q.id };
  }
}
