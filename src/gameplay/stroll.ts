import { angDiff, rng, type Rng } from '../engine/math';
import { NO_INPUT, type GameSession, type InputFrame } from './session';

/**
 * Spaziergaenger fuer Messungen und Tests: geht in ruhigem Tempo ueber die Strassen, bleibt ab und zu stehen, antwortet auf Fragen
 * nach einer Lesepause und verfolgt kein Ziel. So laesst sich zaehlen, was beim Spieler wirklich ankommt.
 */
export class Stroll {
  private path: { x: number; y: number; z: number; door?: number }[] = [];
  private i = 0;
  private rest = 0;
  private stuck = 0;
  private read = 0;
  private r: Rng;
  constructor(
    private s: GameSession,
    seed = 1,
    private pause = 0.25,
  ) {
    this.r = rng(seed ^ 0x1f2e);
  }
  step(): InputFrame {
    const s = this.s,
      p = s.player,
      N = s.level.nav,
      f: InputFrame = { ...NO_INPUT };
    if (s.talk?.opts) {
      if (++this.read > 130) {
        this.read = 0;
        const good = s.talk.opts.flatMap((o, i) => (o.leave || o.tone ? [] : [i]));
        f.answer = ((good[Math.floor(this.r() * good.length)] ?? 0) + 1) as 1 | 2 | 3 | 4;
      }
    } else this.read = 0;
    if (this.rest > 0) {
      this.rest--;
      return f;
    }
    while (this.i < this.path.length && Math.hypot(this.path[this.i].x - p.x, this.path[this.i].z - p.z) < 0.5) this.i++;
    const w = this.path[this.i];
    if (!w || this.stuck > 90) {
      this.stuck = 0;
      if (this.path.length && this.r() < this.pause) this.rest = 60 + Math.floor(this.r() * 180);
      for (let k = 0; k < 40; k++) {
        const n = Math.floor(this.r() * N.size),
          d = Math.hypot(N.x[n] - p.x, N.z[n] - p.z);
        if (N.zone[n] || s.level.sealed[n] || d < 18 || d > 60 || N.tight[n] > 1.2) continue;
        const q = N.path(p.x, p.y, p.z, N.x[n], N.y[n], N.z[n], 40000);
        if (!q || q.some((o) => o.door >= 0)) continue;
        this.path = q;
        this.i = 1;
        break;
      }
      return f;
    }
    const e = angDiff(p.yaw, Math.atan2(-(w.x - p.x), -(w.z - p.z)));
    f.lookX = -Math.max(-0.09, Math.min(0.09, e));
    if (Math.abs(e) < 0.7) f.mz = -1;
    this.stuck = p.speed < 0.3 ? this.stuck + 1 : 0;
    return f;
  }
}
