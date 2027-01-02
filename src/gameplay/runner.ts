import { angDiff, rng, type Rng } from '../engine/math';
import { NO_INPUT, type GameSession, type InputFrame } from './session';

/**
 * Fluechtender fuer Messungen und Tests: bricht die Sicht, nimmt Ecken, Tueren und Umwege, rennt nur, solange er gejagt wird und
 * Ausdauer hat, und schleicht danach. Er blendet hoechstens `lamp`-mal, benutzt keinen Schrank und weiss nur, was ein Spieler sieht.
 */
export class Runner {
  private path: { x: number; y: number; z: number; door?: number }[] = [];
  private i = 0;
  private stuck = 0;
  private press = 0;
  private safe = 0;
  private aimed = false;
  private r: Rng;
  constructor(
    private s: GameSession,
    seed = 1,
    private lamp = 0,
  ) {
    this.r = rng(seed ^ 0x6b21);
  }
  /** Ein Ort ausser Sicht, der weiter vom Verfolger weg liegt als vom Spieler */
  private pick(): void {
    const s = this.s,
      N = s.level.nav,
      p = s.player,
      E = s.enemy;
    let bs = -1e9;
    for (let k = 0; k < 26; k++) {
      const n = Math.floor(this.r() * N.size),
        d = Math.hypot(N.x[n] - p.x, N.z[n] - p.z);
      if (d < 9 || d > 42 || s.level.sealed[n] || N.tight[n] > 1.4) continue;
      const q = N.path(p.x, p.y, p.z, N.x[n], N.y[n], N.z[n], 60000, (j) => (Math.hypot(N.x[j] - E.x, N.z[j] - E.z) < 5 ? 8 : 1));
      if (!q || q.length < 2) continue;
      let len = 0,
        turns = 0,
        cut = 0;
      for (let j = 1; j < q.length; j++) {
        len += Math.hypot(q[j].x - q[j - 1].x, q[j].z - q[j - 1].z);
        if (
          j > 1 &&
          Math.abs(
            angDiff(Math.atan2(q[j].x - q[j - 1].x, q[j].z - q[j - 1].z), Math.atan2(q[j - 1].x - q[j - 2].x, q[j - 1].z - q[j - 2].z)),
          ) > 0.9
        )
          turns++;
        cut = Math.min(cut, Math.hypot(q[j].x - E.x, q[j].z - E.z) - 5);
      }
      const v =
        Math.hypot(N.x[n] - E.x, N.z[n] - E.z) * 0.5 +
        Math.min(5, turns) * 4 +
        cut * 12 -
        len * 0.12 +
        (s.level.b.col.los(E.x, E.y + 1.7, E.z, N.x[n], N.y[n] + 1.4, N.z[n]) ? -10 : 8);
      if (v > bs) {
        bs = v;
        this.path = q;
        this.i = 1;
      }
    }
  }
  step(): InputFrame {
    const s = this.s,
      p = s.player,
      f: InputFrame = { ...NO_INPUT };
    if (this.press > 0) this.press--;
    // Kommt er nah, haelt er ihm die Lampe ins Gesicht, bis er geblendet ist
    const E = s.enemy;
    if (
      this.lamp > 0 &&
      E.state === 'CHASE' &&
      E.dist(p) < 5 &&
      (s.light.stunReady || s.beam) &&
      s.level.b.col.los(p.x, p.eye, p.z, E.x, E.y + 1.5, E.z)
    ) {
      const a = angDiff(p.yaw, Math.atan2(-(E.x - p.x), -(E.z - p.z))),
        b = Math.atan2(E.y + 1.5 - p.eye, E.dist(p)) - p.pitch;
      f.lookX = -Math.max(-0.3, Math.min(0.3, a));
      f.lookY = -Math.max(-0.2, Math.min(0.2, b));
      if (Math.abs(a) < 0.12 && !s.beam && !this.press) {
        f.light = true;
        this.press = 16;
      }
      f.mz = 1;
      this.aimed = true;
      return f;
    }
    if (this.aimed && E.state === 'STUNNED') {
      this.lamp--;
      this.i = this.path.length;
    }
    this.aimed = false;
    const seen = s.foes.some((o) => o.state === 'CHASE' && o.sinceSeen < 1);
    this.safe = seen ? 0 : this.safe + 1 / 60;
    if (this.i >= this.path.length || this.stuck > 50) {
      this.stuck = 0;
      // Ausser Sicht und am Ziel: still warten, solange niemand kommt
      if (this.safe > 2 && !s.canSee && !seen) return { ...f, crouch: true };
      this.pick();
    }
    while (this.i < this.path.length && Math.hypot(this.path[this.i].x - p.x, this.path[this.i].z - p.z) < 0.45) this.i++;
    const w = this.path[this.i];
    if (!w) return f;
    for (const q of this.path.slice(this.i, this.i + 3))
      if (q.door !== undefined && q.door >= 0 && !s.doorOn[q.door]) {
        const D = s.level.b.doors[q.door];
        if (Math.hypot(D.x - p.x, D.z - p.z) < 1.7) {
          const e = angDiff(p.yaw, Math.atan2(-(D.x - p.x), -(D.z - p.z)));
          f.lookX = -Math.max(-0.3, Math.min(0.3, e));
          if (Math.abs(e) < 0.15 && !this.press) {
            f.interact = true;
            this.press = 14;
          }
          this.stuck++;
          return f;
        }
      }
    const e = angDiff(p.yaw, Math.atan2(-(w.x - p.x), -(w.z - p.z)));
    f.lookX = -Math.max(-0.22, Math.min(0.22, e));
    if (Math.abs(e) < 1) f.mz = -1;
    f.sprint = this.safe < 2.2;
    f.crouch = this.safe > 5;
    this.stuck = p.speed < 0.3 ? this.stuck + 1 : 0;
    return f;
  }
}
