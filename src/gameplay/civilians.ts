import { angDiff, clamp, damp, rng, type Rng } from '../engine/math';
import type { BuiltLevel } from '../levels/types';
import type { Militia } from '../enemies/militia';

/**
 * Zivile Bewohner. Keine Gegner und nie ein Hindernis: sie weichen aus, blockieren keine Tueren und verschwinden nur ungesehen.
 * Eigener Zufallsgenerator, damit sie den Ablauf der Miliz nicht veraendern.
 */
export type CivKind = 'miner' | 'man' | 'woman' | 'worker' | 'janitor' | 'clerk';
export type CivPose = 'walk' | 'stand' | 'smoke' | 'watch' | 'wait';
export interface Civilian {
  id: number;
  kind: CivKind;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  walked: number;
  pose: CivPose;
  /** Kopfdrehung, z. B. kurzer Blick zum Spieler */ head: number;
  /** Koerpergroesse relativ */ size: number;
  tint: number;
  pace: number;
  flee: boolean;
  leaving: boolean;
  t: number;
  path: { x: number; y: number; z: number }[];
  i: number;
  freeze: number;
  glance: number;
}
/** Passanten je Plakatstufe fuer Workuta; andere Staedte skalieren ueber `density`. */
export const DENSITY = [5, 4, 4, 3, 3, 2, 1, 1, 0, 0];
const KINDS: CivKind[] = ['miner', 'man', 'woman', 'worker', 'janitor', 'clerk'];
interface P3 {
  x: number;
  y: number;
  z: number;
}
export class Civilians {
  list: Civilian[] = [];
  private r: Rng;
  private next = 0;
  private spawnT = 0;
  private started = false;
  onLeave: (c: Civilian) => void = () => {};
  constructor(
    private L: BuiltLevel,
    seed: number,
    private density = 1,
  ) {
    this.r = rng(seed ^ 0x2c17);
  }
  target(stage: number): number {
    return Math.round(DENSITY[clamp(stage, 0, 9)] * this.density);
  }
  /** Freier Punkt draussen: nicht vor Tueren, Plakaten, Schraenken, Ausgang oder am Start. */
  private free(k: number): boolean {
    const { b, nav: N, sealed } = this.L,
      x = N.x[k],
      z = N.z[k];
    if (N.zone[k] !== 0 || N.door[k] >= 0 || N.tight[k] > 1.05 || sealed[k]) return false;
    const far = (q: { x: number; z: number }, d: number): boolean => Math.hypot(q.x - x, q.z - z) > d;
    return (
      b.doors.every((q) => far(q, 2.6)) &&
      b.posters.every((q) => far(q, 2.8)) &&
      b.lockers.every((q) => far(q, 2)) &&
      b.batteries.every((q) => far(q, 1.6)) &&
      far(b.exit, 9) &&
      far(b.spawn, 5)
    );
  }
  private node(p: P3, min: number, max: number, ok: (k: number) => boolean = () => true): number {
    const N = this.L.nav;
    for (let i = 0; i < 60; i++) {
      const k = Math.floor(this.r() * N.size),
        d = Math.hypot(N.x[k] - p.x, N.z[k] - p.z);
      if (d >= min && d <= max && this.free(k) && ok(k)) return k;
    }
    return -1;
  }
  private route(c: Civilian, k: number): boolean {
    const N = this.L.nav,
      q = N.path(c.x, c.y, c.z, N.x[k], N.y[k], N.z[k], 9000);
    if (!q || q.length < 2 || q.some((n) => n.door >= 0)) return false;
    c.path = q;
    c.i = 1;
    c.pose = 'walk';
    return true;
  }
  private spawn(k: number): Civilian {
    const N = this.L.nav,
      r = this.r,
      kind = KINDS[Math.floor(r() * KINDS.length)],
      c: Civilian = {
        id: this.next++,
        kind,
        x: N.x[k],
        y: N.y[k],
        z: N.z[k],
        yaw: r() * 6.28,
        speed: 0,
        walked: r() * 3,
        pose: 'stand',
        head: 0,
        size: (kind === 'woman' ? 0.92 : 0.97) + r() * 0.07,
        tint: r(),
        pace: kind === 'woman' ? 0.75 + r() * 0.2 : 0.95 + r() * 0.35,
        flee: false,
        leaving: false,
        t: 1 + r() * 5,
        path: [],
        i: 0,
        freeze: 0,
        glance: 4 + r() * 9,
      };
    this.list.push(c);
    return c;
  }
  /** Sirene: wer sie hoert, bleibt stehen und dreht den Kopf. */
  siren(x: number, z: number): void {
    for (const c of this.list)
      if (!c.flee && this.r() < 0.8) {
        c.freeze = 2.5 + this.r() * 3;
        c.head = clamp(angDiff(c.yaw, Math.atan2(x - c.x, z - c.z)), -1.1, 1.1);
      }
  }
  /** Eine entfernte Person bleibt mitten in der Bewegung stehen und sieht den Spieler an. */
  stare(p: P3): Civilian | null {
    const c = this.list.find((q) => !q.flee && Math.hypot(q.x - p.x, q.z - p.z) > 8 && Math.hypot(q.x - p.x, q.z - p.z) < 26);
    if (!c) return null;
    c.freeze = 5;
    c.yaw = Math.atan2(p.x - c.x, p.z - c.z);
    c.head = 0;
    return c;
  }
  update(dt: number, stage: number, p: { x: number; y: number; z: number; eye: number; yaw: number }, E: Militia): void {
    const col = this.L.b.col,
      N = this.L.nav,
      seen = (x: number, y: number, z: number): boolean => {
        const d = Math.hypot(x - p.x, z - p.z),
          f = (-(x - p.x) * Math.sin(p.yaw) - (z - p.z) * Math.cos(p.yaw)) / Math.max(d, 0.01);
        return d < 70 && f > 0.25 && col.los(p.x, p.eye, p.z, x, y + 1.5, z);
      };
    const want = this.target(stage),
      stay = this.list.filter((c) => !c.leaving);
    if (!this.started) {
      this.started = true;
      for (let i = 0; i < want; i++) {
        const k = this.node(p, 9, 34);
        if (k >= 0) this.spawn(k);
      }
    }
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = 2.5;
      if (stay.length > want) {
        const c = stay.sort((a, b) => Math.hypot(b.x - p.x, b.z - p.z) - Math.hypot(a.x - p.x, a.z - p.z))[0];
        this.goHome(c, p);
      } else if (this.list.length < want) {
        const k = this.node(p, 20, 46, (n) => !seen(N.x[n], N.y[n], N.z[n]) && (!E.visible || E.dist({ x: N.x[n], z: N.z[n] }) > 12));
        if (k >= 0) this.spawn(k);
      }
      // Weit zurueckgelassene Bewohner ruecken unbemerkt nach
      for (const c of this.list) if (Math.hypot(c.x - p.x, c.z - p.z) > 62 && !seen(c.x, c.y, c.z)) c.t = -999;
      this.list = this.list.filter((c) => c.t !== -999);
    }
    const hunt = E.visible && (E.state === 'CHASE' || E.state === 'ALERT');
    for (const c of this.list) {
      const dp = Math.hypot(c.x - p.x, c.z - p.z),
        de = E.visible ? E.dist(c) : 99;
      if (hunt && de < 20 && !c.flee) {
        c.flee = c.leaving = true;
        c.freeze = 0.25 + this.r() * 0.4;
        c.path = [];
      } else if (E.visible && de < 6 && !c.flee && c.pose !== 'walk') {
        // Der Miliz weicht man aus
        const k = this.node(c, 6, 14, (n) => E.dist({ x: N.x[n], z: N.z[n] }) > de + 4);
        if (k >= 0) this.route(c, k);
      }
      if (c.freeze > 0) {
        c.freeze -= dt;
        c.speed = damp(c.speed, 0, 9, dt);
        continue;
      }
      if (c.flee && c.i >= c.path.length) {
        const k = this.node(c, 14, 34, (n) => Math.hypot(N.x[n] - E.x, N.z[n] - E.z) > de + 6);
        if (k < 0 || !this.route(c, k)) c.t = 0;
      }
      const w = c.path[c.i];
      if (w) {
        const dx = w.x - c.x,
          dz = w.z - c.z,
          d = Math.hypot(dx, dz);
        if (d < 0.35) {
          c.i++;
          if (c.i >= c.path.length) {
            c.t = 6 + this.r() * 16;
            c.pose = (['stand', 'smoke', 'watch', 'wait'] as const)[Math.floor(this.r() * 4)];
          }
        } else {
          const a = Math.atan2(dx, dz),
            turn = angDiff(c.yaw, a);
          c.yaw += turn * (1 - Math.exp(-4 * dt));
          c.speed = damp(c.speed, (c.flee ? 3.5 : c.pace) * (Math.abs(turn) > 1 ? 0.3 : 1), 4, dt);
          const s = Math.min(c.speed * dt, d),
            q = col.resolve(c.x + (dx / d) * s, c.z + (dz / d) * s, 0.26, c.y),
            g = col.ground(q.x, q.z, c.y);
          if (Math.abs(g.y - c.y) < 0.55) {
            c.walked += Math.hypot(q.x - c.x, q.z - c.z);
            c.x = q.x;
            c.z = q.z;
            c.y = g.y;
          } else c.i = c.path.length;
        }
      } else {
        c.speed = damp(c.speed, 0, 7, dt);
        c.t -= dt;
        if (c.t <= 0 && !c.leaving) {
          const k = this.node(c, 7, 24);
          if (k < 0 || !this.route(c, k)) c.t = 3;
        }
      }
      // Kurzer Blick zum Spieler, dann wieder weg
      c.glance -= dt;
      const look = angDiff(c.yaw, Math.atan2(p.x - c.x, p.z - c.z));
      c.head = damp(c.head, !c.flee && dp < 13 && c.glance < 2.2 && Math.abs(look) < 1.6 ? clamp(look, -1.1, 1.1) : 0, 4, dt);
      if (c.glance <= 0) c.glance = 7 + this.r() * 12;
      // Platz machen: der Bewohner tritt zur Seite, nie der Spieler
      if (dp < 0.62 && Math.abs(c.y - p.y) < 1.2) {
        const q = col.resolve(p.x + ((c.x - p.x) / Math.max(dp, 0.01)) * 0.64, p.z + ((c.z - p.z) / Math.max(dp, 0.01)) * 0.64, 0.24, c.y);
        c.x = q.x;
        c.z = q.z;
      }
    }
    // Verabschiedete verschwinden erst ausser Sicht
    const gone = this.list.filter(
      (c) => c.leaving && (c.i >= c.path.length || c.flee) && !seen(c.x, c.y, c.z) && Math.hypot(c.x - p.x, c.z - p.z) > 9,
    );
    if (gone.length) {
      gone.forEach((c) => this.onLeave(c));
      this.list = this.list.filter((c) => !gone.includes(c));
    }
  }
  private goHome(c: Civilian, p: P3): void {
    c.leaving = true;
    const N = this.L.nav,
      col = this.L.b.col,
      k = this.node(c, 6, 26, (n) => !col.los(p.x, p.y + 1.6, p.z, N.x[n], N.y[n] + 1.4, N.z[n]));
    if (k >= 0) this.route(c, k);
  }
}
