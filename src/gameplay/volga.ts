import { angDiff, clamp, damp, rng, type Rng } from '../engine/math';
import type { BuiltLevel } from '../levels/types';
import { along, type RidePose } from './film';

/**
 * Schwarzer Dienstwagen. Er faehrt nur auf den gebauten Strassen, rechts, und nur dort, wo auf ganzer Laenge Platz ist.
 * Er taucht nie im Blick auf und verschwindet nie im Blick: Anfang und Ende jeder Fahrt liegen im Nebel oder hinter Haeusern.
 */
export const CAR = { L: 4.74, w: 0.9, axle: 1.4, r: 0.335 };
/**
 * wait: haelt nur, harmlos. watch: haelt und beobachtet wirklich. shadow: faehrt im Schritt mit. drop: ein Ermittler steigt aus.
 * visit: kommt nach einem Anruf zu einem gemeldeten Haus.
 */
export type CarMode = 'wait' | 'watch' | 'shadow' | 'drop' | 'visit';
export type CarState = 'none' | 'in' | 'stand' | 'follow' | 'out';
interface Pt {
  x: number;
  z: number;
  h: number;
}
interface Lane {
  p: Pt[];
  /** Laengste freie Abschnitte, in Metern */ a: number;
  b: number;
}
interface Who {
  x: number;
  z: number;
}
type Eye = Who & { eye: number; vx: number; vz: number };
const BRAKE = 1.5;
export class Volga {
  state: CarState = 'none';
  mode: CarMode = 'wait';
  d = 0;
  v = 0;
  readonly lanes: Lane[] = [];
  /** Tuer des Beifahrers, 0 zu bis 1 offen */ door = 0;
  /** Beifahrer sitzt noch im Wagen */ mate = true;
  /** Fenster einen Spalt offen, Glut einer Zigarette */ ember = 0;
  /** Zweimal kurz aufgeblendet: Er hat etwas gesehen und gemeldet */ blink = 0;
  /** Dieser Halt hat schon etwas gemeldet */ told = false;
  private lane: Lane | null = null;
  private a = 0;
  private t = 0;
  private stopD = 0;
  private stay = 0;
  private gone = false;
  private r: Rng;
  constructor(
    private L: BuiltLevel,
    seed: number,
    skip: number[] = [],
  ) {
    this.r = rng(seed ^ 0x24a7);
    const { b } = L,
      F = L.def.night.film,
      far = [...L.b.exits, { x: F.board[0], z: F.board[1] }];
    b.paths
      .filter((q) => q.kind === 'road')
      .forEach((q, n) => {
        if (skip.includes(n)) return;
        for (const dir of [1, -1]) {
          const P = dir > 0 ? q.pts : [...q.pts].reverse(),
            off = clamp(q.w / 4, 1.15, 3.2),
            p: Pt[] = [];
          for (let d = 0; d < 420; d++) {
            const c = along(P, d);
            if (d > 2 && Math.hypot(c.x - along(P, d - 1).x, c.z - along(P, d - 1).z) < 0.05) break;
            p.push({ x: c.x + Math.sin(c.h) * off, z: c.z + Math.cos(c.h) * off, h: c.h });
          }
          // Freie Stuecke suchen: der ganze Wagen muss Platz haben, mit etwas Rand
          let s = -1;
          for (let i = 0; i <= p.length; i++) {
            const ok = i < p.length && this.fits(p[i]) && !far.some((f) => Math.hypot(f.x - p[i].x, f.z - p[i].z) < 9);
            if (ok && s < 0) s = i;
            if (!ok && s >= 0) {
              if (i - 1 - s >= 34) this.lanes.push({ p, a: s, b: i - 1 });
              s = -1;
            }
          }
        }
      });
  }
  private fits(q: Pt): boolean {
    const col = this.L.b.col,
      H = this.L.b.baseH(q.x, q.z);
    for (const k of [-1.7, 0, 1.7]) {
      const x = q.x + Math.cos(q.h) * k,
        z = q.z - Math.sin(q.h) * k;
      if (!col.clear(x, z, 1.02, H + 0.1, 1.4).ok) return false;
      if (Math.abs(this.L.b.baseH(x, z) - H) > 0.5) return false;
    }
    return true;
  }
  get active(): boolean {
    return this.state !== 'none';
  }
  private at(l: Lane, d: number): Pt {
    const i = clamp(Math.floor(d), 0, l.p.length - 2),
      u = clamp(d - i, 0, 1),
      p = l.p[i],
      q = l.p[i + 1];
    return { x: p.x + (q.x - p.x) * u, z: p.z + (q.z - p.z) * u, h: p.h + angDiff(p.h, q.h) * u };
  }
  /** Lage mit Vorder- und Hinterachse auf der Spur */
  private lie(l: Lane, d: number): Pt {
    const p = this.at(l, d),
      f = this.at(l, d + CAR.axle),
      r = this.at(l, d - CAR.axle);
    return {
      x: (f.x + r.x) / 2,
      z: (f.z + r.z) / 2,
      h: Math.hypot(f.x - r.x, f.z - r.z) > 0.5 ? Math.atan2(-(f.z - r.z), f.x - r.x) : p.h,
    };
  }
  /** Kann der Spieler den Wagen an dieser Stelle sehen? */
  private hiddenAt(l: Lane, d: number, p: Eye): boolean {
    const q = this.at(l, d),
      e = Math.hypot(q.x - p.x, q.z - p.z);
    if (e > this.L.def.env.vis * 1.35) return true;
    if (e < 15) return false;
    const y = this.L.b.baseH(q.x, q.z);
    return [-2.4, 0, 2.4].every((k) => {
      const w = this.at(l, clamp(d + k, 0, l.p.length - 1));
      return [0.6, 1.4].every((h) => !this.L.b.col.los(p.x, p.eye, p.z, w.x, y + h, w.z));
    });
  }
  near(x: number, z: number, r: number): boolean {
    if (this.state === 'none') return false;
    const q = this.pose();
    return Math.hypot(q.x - x, q.z - z) < r;
  }
  /** Losfahren zu einem Halt in Sichtweite des Spielers. false = heute nicht, er kaeme aus dem Nichts. */
  start(p: Eye, mode: CarMode, near?: Who): boolean {
    if (this.active) return false;
    const C: { l: Lane; s: number; e: number }[] = [];
    for (const l of this.lanes)
      for (let d = l.a + 12; d <= l.b - 4; d += 3) {
        const q = this.at(l, d),
          e = Math.hypot(q.x - p.x, q.z - p.z);
        if (near) {
          // Zu einem Haus gerufen: so nah an den Eingang, wie die Strasse es hergibt, aber nie vor die Fuesse des Spielers
          const n = Math.hypot(q.x - near.x, q.z - near.z);
          if (n > 120 || e < 13) continue;
          C.push({ l, s: d, e: n + this.r() * 4 });
          continue;
        }
        if (e < (mode === 'drop' ? 11 : 9) || e > 27) continue;
        C.push({ l, s: d, e: e + this.r() * 9 });
      }
    C.sort((a, b) => a.e - b.e);
    for (const c of C.slice(0, 24))
      for (let d = c.s - 10; d >= c.l.a; d -= 4)
        if (this.hiddenAt(c.l, d, p)) {
          Object.assign(this, {
            state: 'in',
            mode,
            lane: c.l,
            d,
            stopD: c.s,
            v: 4,
            a: 0,
            t: 0,
            door: 0,
            mate: true,
            gone: false,
            told: false,
            blink: 0,
          });
          this.stay =
            mode === 'wait' ? 14 + this.r() * 14 : mode === 'watch' ? 20 + this.r() * 14 : mode === 'drop' ? 13 : mode === 'visit' ? 34 : 0;
          return true;
        }
    return false;
  }
  /** Sofort wegfahren lassen, z. B. wenn die Endflucht beginnt. */
  leave(): void {
    if (this.state === 'stand' || this.state === 'follow' || this.state === 'in') Object.assign(this, { state: 'out', t: 0 });
  }
  /** Meldet einmalig 'open', sobald die Tuer offen steht und jemand aussteigen kann. */
  update(dt: number, p: Eye, folk: readonly Who[]): 'open' | null {
    const l = this.lane;
    if (this.state === 'none' || !l) return null;
    this.t += dt;
    this.blink = Math.max(0, this.blink - dt);
    let want = 0,
      ev: 'open' | null = null;
    if (this.state === 'in') {
      const left = this.stopD - this.d;
      want = Math.min(5.4, Math.sqrt(Math.max(0, 2 * BRAKE * 0.7 * left)) + 0.1);
      if (this.mode === 'shadow' && left < 14) Object.assign(this, { state: 'follow', t: 0 });
      else if (left < 0.08) Object.assign(this, { state: 'stand', t: 0, v: 0, a: 0 });
    } else if (this.state === 'follow') {
      // Im Schritt neben oder hinter dem Spieler her; bleibt er stehen, bleibt auch der Wagen stehen
      let best = 1e9,
        at = this.d;
      for (let d = Math.max(l.a, this.d - 6); d < Math.min(l.b, this.d + 34); d++) {
        const e = Math.hypot(l.p[d | 0].x - p.x, l.p[d | 0].z - p.z);
        if (e < best) [best, at] = [e, d];
      }
      const lead = at - this.d - 7;
      want = Math.hypot(p.vx, p.vz) < 0.4 && best < 24 ? 0 : clamp(lead * 0.6, 0, 3.6);
      if (this.t > 26 || best > 30 || this.d > l.b - 6) Object.assign(this, { state: 'out', t: 0 });
    } else if (this.state === 'stand') {
      if (this.mode === 'drop' || this.mode === 'visit') {
        const was = this.door;
        // Oeffnen, warten, zuziehen
        this.door = this.t < 5 ? clamp((this.t - 1.6) / 0.9, 0, 1) : 1 - clamp((this.t - 5) / 0.6, 0, 1);
        if (was < 1 && this.door === 1 && this.mate) {
          this.mate = false;
          ev = 'open';
        }
      } else this.ember = this.t > 3 ? 0.5 + 0.5 * Math.sin(this.t * 0.8) ** 3 : 0;
      if (this.t > this.stay) Object.assign(this, { state: 'out', t: 0, door: 0, ember: 0 });
    } else {
      want = Math.min(7.5, Math.sqrt(2 * BRAKE * Math.max(0, l.b - 0.6 - this.d)));
      // Am Ende der freien Strecke wartet er im Dunkeln, bis niemand hinsieht
      if (this.t > 3 && this.hiddenAt(l, this.d, p)) {
        this.state = 'none';
        this.lane = null;
        return null;
      }
      if (this.d > l.b - 1.5) this.gone = true;
    }
    if (this.state !== 'stand') {
      if (this.blocked([p, ...folk])) want = 0;
      const a = clamp((want - this.v) / Math.max(dt, 1e-4), want === 0 ? -4 : -BRAKE * 1.3, 1.1);
      this.a = damp(this.a, a, 8, dt);
      this.v = Math.max(0, this.v + a * dt);
      this.d = Math.min(this.d + this.v * dt, l.b);
    } else this.a = 0;
    return ev;
  }
  /** Steht am Ende der Strecke mit laufendem Motor und wartet auf einen unbeobachteten Moment. */
  get parked(): boolean {
    return this.gone;
  }
  private blocked(W: readonly Who[]): boolean {
    const q = this.pose(),
      c = Math.cos(q.h),
      s = Math.sin(q.h),
      reach = CAR.L / 2 + 1.4 + (this.v * this.v) / 6;
    return W.some((w) => {
      const dx = w.x - q.x,
        dz = w.z - q.z,
        f = dx * c - dz * s,
        l = dx * s + dz * c;
      // Wer neben dem Wagen steht, haelt ihn nicht auf; nur vor dem Bug zaehlt der Sicherheitsabstand
      return f > 0 && f < reach && Math.abs(l) < CAR.w + (f > CAR.L / 2 - 0.2 ? 0.5 : 0.05);
    });
  }
  /** Karosserie: schiebt einen Punkt nach draussen; true, wenn er im Wagen gestanden haette. */
  push(w: Who, r = 0.32, slip = 0): boolean {
    if (this.state === 'none') return false;
    const q = this.pose(),
      c = Math.cos(q.h),
      s = Math.sin(q.h),
      dx = w.x - q.x,
      dz = w.z - q.z,
      f = dx * c - dz * s,
      l = dx * s + dz * c,
      X = CAR.L / 2 + r - Math.abs(f),
      Z = CAR.w + r - Math.abs(l);
    if (X <= 0 || Z <= 0) return false;
    let nf = X < Z ? f + Math.sign(f || 1) * X : f,
      nl = X < Z ? l : l + Math.sign(l || 1) * Z;
    // Wer nicht selbst ausweicht, gleitet an der Seite entlang zum naeheren Ende
    const e = slip && X >= Z ? Math.sign(f || 1) * slip : 0,
      g = slip && X < Z ? Math.sign(l || 1) * slip : 0;
    nf += e;
    nl += g;
    w.x = q.x + nf * c + nl * s;
    w.z = q.z - nf * s + nl * c;
    return true;
  }
  /**
   * Sieht jemand im Wagen diesen Punkt? Nach vorn und zu den Seiten, durch keine Wand, hoechstens dreissig Meter. Schraeg hinter dem
   * Wagen ist man sicher.
   */
  spies(p: Eye & { y: number }): boolean {
    if (this.state !== 'stand' && this.state !== 'follow') return false;
    const q = this.pose(),
      dx = p.x - q.x,
      dz = p.z - q.z,
      d = Math.hypot(dx, dz);
    if (d > 30 || d < 0.5) return false;
    if ((dx * Math.cos(q.h) - dz * Math.sin(q.h)) / d < -0.35) return false;
    return this.L.b.col.los(q.x, this.L.b.baseH(q.x, q.z) + 1.25, q.z, p.x, p.y + 1.2, p.z);
  }
  /** Platz neben der Beifahrertuer (rechts) */
  get exit(): { x: number; z: number; yaw: number } {
    const q = this.pose(),
      f = 0.1,
      l = CAR.w + 0.62;
    return {
      x: q.x + f * Math.cos(q.h) + l * Math.sin(q.h),
      z: q.z - f * Math.sin(q.h) + l * Math.cos(q.h),
      yaw: Math.atan2(Math.sin(q.h), Math.cos(q.h)),
    };
  }
  pose(): RidePose & { mate: boolean; ember: number } {
    const l = this.lane;
    if (!l) return { x: 0, z: 0, h: 0, d: 0, v: 0, a: 0, steer: 0, door: 0, light: 0, gate: 0, mate: true, ember: 0 };
    const p = this.lie(l, this.d),
      f = this.at(l, this.d + CAR.axle + 1);
    return {
      ...p,
      d: this.d,
      v: this.v,
      a: this.a,
      steer: clamp(angDiff(p.h, f.h) * 1.4, -0.5, 0.5),
      door: this.door,
      light: this.blink > 0 && Math.sin(this.blink * 13) > 0 ? 2.4 : 1,
      gate: 0,
      mate: this.mate,
      ember: this.ember,
    };
  }
}
