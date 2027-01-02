import { portals } from '../enemies/plan';
import type { Militia } from '../enemies/militia';
import { beats, CAMP, type Beat } from './pursuit';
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
  /** Zuletzt bewachte Orte und wie lange sie noch frei bleiben. Gilt fuer alle Beamten: Abloesung vor dem Ziel waere dasselbe Belagern */
  private rest: { x: number; z: number; t: number }[] = [];
  /** Andere Zugaenge und Abkuerzungen; fuer den Weg weg vom Ziel */ readonly gates: readonly Pos[];
  private cache: { t: number; L: Pos[] } = { t: -1, L: [] };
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
    this.gates = [...this.links, ...this.doors];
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
    if (!this.rest.length) return;
    for (const q of this.rest) q.t -= dt;
    if (this.rest.some((q) => q.t <= 0)) this.rest = this.rest.filter((q) => q.t > 0);
  }
  /** Dieselben Ziele, hoechstens viermal je Sekunde neu zusammengestellt */
  get current(): readonly Pos[] {
    const C = this.cache;
    if (C.t < 0 || this.s.time - C.t > 0.25 || this.s.time < C.t) {
      C.t = this.s.time;
      C.L = this.targets();
    }
    return C.L;
  }
  /** Er war hier: diesen Ort meidet er jetzt eine Weile, damit er niemals besetzt bleibt. */
  left(E: Militia, at: { x: number; z: number }): void {
    void E;
    const [a, b] = CAMP.rest[this.s.difficulty];
    this.rest = this.rest.filter((q) => q.t > 0 && Math.hypot(q.x - at.x, q.z - at.z) > 1);
    this.rest.push({ x: at.x, z: at.z, t: a + this.s.rng() * (b - a) });
  }
  /**
   * Hier war gerade jemand, ein anderer Beamter ist schon dort oder dorthin unterwegs, oder der Weg fuehrte mitten durch ein Ziel, das
   * gerade frei bleiben soll.
   */
  tired(q: { x: number; z: number }, E?: Militia): boolean {
    const near = (a: { x: number; z: number }, r: number): boolean => Math.hypot(a.x - q.x, a.z - q.z) < r;
    if (this.rest.some((r) => near(r, 12))) return true;
    if (!E) return false;
    for (const o of this.s.foes) if (o !== E && o.visible && (near(o, 14) || (o.beat && near(o.beat.at, 12)))) return true;
    const dx = q.x - E.x,
      dz = q.z - E.z,
      l = dx * dx + dz * dz || 1;
    return this.rest.some((r) => {
      const u = ((r.x - E.x) * dx + (r.z - E.z) * dz) / l;
      return u > 0.05 && u < 1 && Math.hypot(E.x + dx * u - r.x, E.z + dz * u - r.z) < 7;
    });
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
          if (d < 5 || d > 130 || this.tired(q, E)) continue;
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
